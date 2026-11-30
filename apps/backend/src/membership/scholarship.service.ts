import { Injectable, Logger } from '@nestjs/common';
import { type Prisma, type ScholarshipApplication } from '@prisma/client';
import { AnalyticsService } from '../analytics/analytics.service';
import { AuditService } from '../audit/audit.service';
import { ApiException } from '../common/api.exception';
import { pageMeta, toSkipTake } from '../common/pagination';
import { PlatformSettingsService } from '../feature-flags/platform-settings.service';
import { MediaService } from '../media/media.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import {
  type AdminScholarshipDto,
  type AdminScholarshipsQueryDto,
  type ApplyScholarshipDto,
  type ScholarshipApplicationDto,
  type ScholarshipEvidenceUploadDto,
  type ScholarshipEvidenceUrlDto,
} from './membership.dto';
import { MembershipService, SCHOLARSHIP_MONTHS_KEY, type Actor } from './membership.service';

const EVIDENCE_URL_TTL_SECONDS = 300;
const MEMBERSHIP_LINK = '/settings/membership';

export function applicationDto(a: ScholarshipApplication): ScholarshipApplicationDto {
  return {
    id: a.id,
    category: a.category,
    institution: a.institution,
    statement: a.statement,
    hasEvidence: a.evidenceMediaId !== null,
    status: a.status,
    decisionNote: a.decisionNote,
    grantedMonths: a.grantedMonths,
    createdAt: a.createdAt,
    decidedAt: a.decidedAt,
  };
}

/** Scholarship applications: the member side (apply, withdraw, evidence upload) and the staff review queue. */
@Injectable()
export class ScholarshipService {
  private readonly log = new Logger(ScholarshipService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly settings: PlatformSettingsService,
    private readonly media: MediaService,
    private readonly storage: StorageService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
    private readonly analytics: AnalyticsService,
  ) {}

  // ---- member ----

  /** Evidence goes to the private evidence bucket: only reviewers can open it, with a short-lived address. */
  evidenceUpload(userId: string, dto: ScholarshipEvidenceUploadDto) {
    return this.media.requestUpload(
      userId,
      { kind: dto.kind, mimeType: dto.mimeType, sizeBytes: dto.sizeBytes, visibility: 'PRIVATE' },
      { evidence: true },
    );
  }

  async mine(userId: string): Promise<ScholarshipApplicationDto | null> {
    const a = await this.prisma.scholarshipApplication.findFirst({
      where: { applicantId: userId },
      orderBy: { createdAt: 'desc' },
    });
    return a ? applicationDto(a) : null;
  }

  async apply(userId: string, dto: ApplyScholarshipDto): Promise<ScholarshipApplicationDto> {
    const { entitled } = await this.membership.current(userId);
    if (entitled) {
      throw ApiException.invalidState(
        'You already have Pro, so there is nothing to apply for right now.',
      );
    }
    const open = await this.prisma.scholarshipApplication.findFirst({
      where: { applicantId: userId, status: 'SUBMITTED' },
      select: { id: true },
    });
    if (open) {
      throw ApiException.conflict('You already have an application waiting for review.', {
        applicationId: open.id,
      });
    }
    if (dto.evidenceMediaId) {
      const asset = await this.prisma.mediaAsset.findFirst({
        where: {
          id: dto.evidenceMediaId,
          ownerId: userId,
          bucket: 'EVIDENCE',
          deletedAt: null,
          status: { in: ['UPLOADED', 'PROCESSING', 'READY'] },
        },
        select: { id: true },
      });
      if (!asset) {
        throw ApiException.validation(
          'Upload your evidence file first, then send the application.',
          {
            field: 'evidenceMediaId',
          },
        );
      }
    }
    try {
      const a = await this.prisma.scholarshipApplication.create({
        data: {
          applicantId: userId,
          category: dto.category,
          institution: dto.institution.trim(),
          statement: dto.statement.trim(),
          evidenceMediaId: dto.evidenceMediaId ?? null,
        },
      });
      return applicationDto(a);
    } catch (e) {
      // The partial unique index: two submissions racing for the one open slot.
      if ((e as { code?: string }).code === 'P2002') {
        throw ApiException.conflict('You already have an application waiting for review.');
      }
      throw e;
    }
  }

  async withdraw(userId: string): Promise<ScholarshipApplicationDto> {
    const open = await this.prisma.scholarshipApplication.findFirst({
      where: { applicantId: userId, status: 'SUBMITTED' },
    });
    if (!open) throw ApiException.notFound('You have no application waiting for review.');
    const n = await this.prisma.scholarshipApplication.updateMany({
      where: { id: open.id, status: 'SUBMITTED' },
      data: { status: 'WITHDRAWN', decidedAt: this.membership.clock.now() },
    });
    if (n.count === 0) throw ApiException.conflict('That application was just decided.');
    return applicationDto({ ...open, status: 'WITHDRAWN' });
  }

  // ---- staff ----

  private async adminDto(
    a: ScholarshipApplication & { applicant: { fullName: string; email: string | null } },
  ): Promise<AdminScholarshipDto> {
    const { entitled } = await this.membership.current(a.applicantId);
    return {
      ...applicationDto(a),
      applicantId: a.applicantId,
      applicantName: a.applicant.fullName,
      applicantEmail: a.applicant.email,
      reviewerId: a.reviewerId,
      alreadyEntitled: entitled,
    };
  }

  async list(q: AdminScholarshipsQueryDto) {
    const where: Prisma.ScholarshipApplicationWhereInput = { status: q.status ?? 'SUBMITTED' };
    const [rows, total] = await Promise.all([
      this.prisma.scholarshipApplication.findMany({
        where,
        orderBy: { createdAt: q.status && q.status !== 'SUBMITTED' ? 'desc' : 'asc' },
        include: { applicant: { select: { fullName: true, email: true } } },
        ...toSkipTake(q),
      }),
      this.prisma.scholarshipApplication.count({ where }),
    ]);
    return {
      items: await Promise.all(rows.map((r) => this.adminDto(r))),
      meta: pageMeta(q, total),
    };
  }

  async get(id: string): Promise<AdminScholarshipDto> {
    const a = await this.prisma.scholarshipApplication.findUnique({
      where: { id },
      include: { applicant: { select: { fullName: true, email: true } } },
    });
    if (!a) throw ApiException.notFound('We could not find that application.');
    return this.adminDto(a);
  }

  /** A short-lived address for the evidence file. Opening it is audited. */
  async evidenceUrl(actor: Actor, id: string): Promise<ScholarshipEvidenceUrlDto> {
    const a = await this.prisma.scholarshipApplication.findUnique({ where: { id } });
    if (!a || !a.evidenceMediaId)
      throw ApiException.notFound('This application has no evidence file.');
    const asset = await this.prisma.mediaAsset.findFirst({
      where: { id: a.evidenceMediaId, bucket: 'EVIDENCE', deletedAt: null },
    });
    if (!asset) throw ApiException.notFound('We could not find that file.');
    const url = await this.storage.signedDownloadUrl(
      'evidence',
      asset.objectKey,
      EVIDENCE_URL_TTL_SECONDS,
    );
    await this.audit.record({
      actorType: 'ADMIN',
      actorId: actor.userId,
      action: 'scholarship.evidence.view',
      entityType: 'scholarship_application',
      entityId: a.id,
      ip: actor.ip ?? null,
      requestId: actor.requestId ?? null,
    });
    return {
      url,
      expiresAt: new Date(Date.now() + EVIDENCE_URL_TTL_SECONDS * 1000),
      mimeType: asset.mimeType,
    };
  }

  /** Approval grants Pro with the SCHOLARSHIP source for a set period, atomically with the decision. */
  async approve(
    actor: Actor,
    id: string,
    note: string,
    months?: number,
  ): Promise<AdminScholarshipDto> {
    const granted = months ?? (await this.settings.get<number>(SCHOLARSHIP_MONTHS_KEY, 6));
    const applicantId = await this.prisma.transaction(async (tx) => {
      const a = await tx.scholarshipApplication.findUnique({ where: { id } });
      if (!a) throw ApiException.notFound('We could not find that application.');
      if (a.status !== 'SUBMITTED')
        throw ApiException.invalidState('That application was already decided.');
      // Separation of duties (P2-M8): nobody grants themselves Pro.
      if (a.applicantId === actor.userId)
        throw ApiException.forbidden('You cannot decide your own scholarship application.');
      const m = await this.membership.grantWithin(tx, {
        userId: a.applicantId,
        months: granted,
        source: 'SCHOLARSHIP',
        actorId: actor.userId,
        reason: `Scholarship ${a.id}: ${note}`,
      });
      await tx.scholarshipApplication.update({
        where: { id },
        data: {
          status: 'APPROVED',
          reviewerId: actor.userId,
          decisionNote: note,
          grantedMonths: granted,
          membershipId: m.id,
          decidedAt: this.membership.clock.now(),
        },
      });
      await this.audit.record(
        {
          actorType: 'ADMIN',
          actorId: actor.userId,
          action: 'scholarship.approve',
          entityType: 'scholarship_application',
          entityId: id,
          after: { months: granted, membershipId: m.id, note },
          ip: actor.ip ?? null,
          requestId: actor.requestId ?? null,
        },
        tx,
      );
      return a.applicantId;
    });
    this.analytics.track('scholarship_granted', {}, applicantId);
    this.analytics.track('pro_started', { source: 'SCHOLARSHIP' }, applicantId);
    await this.tell(
      applicantId,
      'Your scholarship was approved',
      `You have Atarah Pro for ${granted} month${granted === 1 ? '' : 's'}. ${note}`,
      'membership.scholarship',
    );
    return this.get(id);
  }

  async reject(actor: Actor, id: string, note: string): Promise<AdminScholarshipDto> {
    const a = await this.prisma.scholarshipApplication.findUnique({ where: { id } });
    if (!a) throw ApiException.notFound('We could not find that application.');
    if (a.applicantId === actor.userId)
      throw ApiException.forbidden('You cannot decide your own scholarship application.');
    const n = await this.prisma.scholarshipApplication.updateMany({
      where: { id, status: 'SUBMITTED' },
      data: {
        status: 'REJECTED',
        reviewerId: actor.userId,
        decisionNote: note,
        decidedAt: this.membership.clock.now(),
      },
    });
    if (n.count === 0) throw ApiException.invalidState('That application was already decided.');
    await this.audit.record({
      actorType: 'ADMIN',
      actorId: actor.userId,
      action: 'scholarship.reject',
      entityType: 'scholarship_application',
      entityId: id,
      after: { note },
      ip: actor.ip ?? null,
      requestId: actor.requestId ?? null,
    });
    await this.tell(
      a.applicantId,
      'About your scholarship application',
      `We could not approve it this time. ${note}`,
      'membership.scholarship',
    );
    return this.get(id);
  }

  private async tell(userId: string, title: string, body: string, type: string): Promise<void> {
    try {
      await this.notifications.notify({
        userId,
        category: 'SYSTEM',
        type,
        title,
        body,
        deepLink: MEMBERSHIP_LINK,
        critical: true,
      });
    } catch (e) {
      this.log.warn(
        `Notification to ${userId} failed: ${e instanceof Error ? e.message : String(e)}`,
      );
    }
  }
}
