import { Injectable } from '@nestjs/common';
import { type LegalDocumentType } from '@prisma/client';
import { ApiException } from '../common/api.exception';
import { PrismaService } from '../prisma/prisma.service';

export const MARKETING_PURPOSE = 'MARKETING';

export interface ConsentItem {
  documentType: LegalDocumentType;
  acceptedVersion: string | null;
  acceptedAt: Date | null;
  currentVersion: string | null;
  /** A newer published version exists than the one the member accepted. */
  needsReaccept: boolean;
}

export interface ConsentOverview {
  documents: ConsentItem[];
  marketing: { granted: boolean; since: Date | null };
}

/** Consent records (Kenya Data Protection Act, 2019): what the member accepted and when, and optional-consent changes. */
@Injectable()
export class ConsentService {
  constructor(private readonly prisma: PrismaService) {}

  async overview(userId: string): Promise<ConsentOverview> {
    const [records, published, last] = await Promise.all([
      this.prisma.consentRecord.findMany({
        where: { userId },
        orderBy: { acceptedAt: 'desc' },
      }),
      this.prisma.legalDocument.findMany({
        where: { status: 'PUBLISHED' },
        orderBy: [{ effectiveAt: 'desc' }, { createdAt: 'desc' }],
      }),
      this.prisma.consentEvent.findFirst({
        where: { userId, purpose: MARKETING_PURPOSE },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    const types = new Set<LegalDocumentType>([
      ...records.map((r) => r.documentType),
      ...published.map((p) => p.type),
    ]);
    const documents = [...types].sort().map((documentType) => {
      const accepted = records.find((r) => r.documentType === documentType) ?? null;
      const current = published.find((p) => p.type === documentType) ?? null;
      return {
        documentType,
        acceptedVersion: accepted?.version ?? null,
        acceptedAt: accepted?.acceptedAt ?? null,
        currentVersion: current?.version ?? null,
        needsReaccept: !!current && accepted?.version !== current.version,
      };
    });
    return {
      documents,
      marketing: { granted: last?.granted === true, since: last?.createdAt ?? null },
    };
  }

  /** The member accepts the version of a document that is published now (never an arbitrary or draft one). */
  async accept(
    userId: string,
    documentType: LegalDocumentType,
    version: string,
    ip?: string,
  ): Promise<ConsentOverview> {
    const doc = await this.prisma.legalDocument.findFirst({
      where: { type: documentType, version, status: 'PUBLISHED' },
      select: { id: true },
    });
    if (!doc) throw ApiException.validation('That version is not published.', { field: 'version' });
    const existing = await this.prisma.consentRecord.findFirst({
      where: { userId, documentType, version },
      select: { id: true },
    });
    if (!existing) {
      await this.prisma.consentRecord.create({
        data: { userId, documentType, version, ip: ip ?? null, source: 'app' },
      });
    }
    return this.overview(userId);
  }

  /** Ledger row for an optional consent. Only writes when the choice actually changes. */
  async recordMarketing(
    userId: string,
    granted: boolean,
    source = 'app',
    ip?: string,
  ): Promise<void> {
    const last = await this.prisma.consentEvent.findFirst({
      where: { userId, purpose: MARKETING_PURPOSE },
      orderBy: { createdAt: 'desc' },
      select: { granted: true },
    });
    if ((last?.granted ?? false) === granted) return;
    await this.prisma.consentEvent.create({
      data: { userId, purpose: MARKETING_PURPOSE, granted, source, ip: ip ?? null },
    });
  }
}
