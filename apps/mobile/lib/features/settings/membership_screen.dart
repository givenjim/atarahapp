import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/api/generated/export.dart';
import '../../core/design_system/design_system.dart';
import '../../core/l10n/app_localizations.dart';
import '../../core/routing/routes.dart';
import '../account/account_common.dart';
import '../account/account_providers.dart';
import '../discover/discover_common.dart';
import '../membership/membership_providers.dart';
import '../membership/membership_strings.dart';
import '../payments/payment_models.dart';

/// Membership: the plan card, the Free versus Pro table, the scholarship box, billing, and the upgrade, renew, resume and
/// cancel actions. Prices and dates come from the server; the screen never decides what Pro costs or when it ends.
class MembershipScreen extends ConsumerStatefulWidget {
  const MembershipScreen({super.key});

  @override
  ConsumerState<MembershipScreen> createState() => _MembershipScreenState();
}

class _MembershipScreenState extends ConsumerState<MembershipScreen> {
  bool _busy = false;

  /// "KES 1,200" (the amount of one payment), from the server's price in minor units.
  String _amount(MembershipViewDto m) {
    final major = m.priceMinor / 100;
    final f = NumberFormat.decimalPatternDigits(
      locale: 'en_KE',
      decimalDigits: major == major.roundToDouble() ? 0 : 2,
    );
    return '${m.currency} ${f.format(major)}';
  }

  Future<void> _pay(MembershipViewDto m, {required bool renewal}) async {
    final outcome = await context.push<PaymentOutcome>(
      Routes.pay,
      extra: PaymentRequest(
        purpose: InitiatePaymentDtoPurpose.membership,
        title: MembershipStrings.paymentTitle,
        amountLabel: _amount(m),
      ),
    );
    if (!mounted) return;
    // The server has applied the payment by now (the screen only pops after the verified result); read the new state.
    ref.invalidate(membershipProvider);
    if (outcome != null) {
      showNotice(
        context,
        renewal ? MembershipStrings.renewed : MembershipStrings.welcome,
      );
    }
  }

  Future<void> _confirmCancel(MembershipViewDto m) async {
    final end = m.currentPeriodEnd;
    final yes = await showDialog<bool>(
      context: context,
      builder: (ctx) => Dialog(
        backgroundColor: Colors.transparent,
        child: AtModalFrame(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                MembershipStrings.cancelTitle,
                style: AtTextStyles.sectionTitleSm.copyWith(color: ctx.at.ink),
              ),
              const SizedBox(height: 8),
              Text(
                end == null
                    ? MembershipStrings.cancelBodyNoDate
                    : MembershipStrings.cancelBody(
                        shortDate(ctx, end.toLocal()),
                      ),
                style: AtTextStyles.bodySm.copyWith(color: ctx.at.body),
              ),
              const SizedBox(height: 18),
              AtButton(
                label: MembershipStrings.keepPro,
                onPressed: () => Navigator.of(ctx).pop(false),
              ),
              const SizedBox(height: 8),
              AtButton(
                label: MembershipStrings.cancelSubscription,
                variant: AtButtonVariant.destructive,
                onPressed: () => Navigator.of(ctx).pop(true),
              ),
            ],
          ),
        ),
      ),
    );
    if (yes != true || !mounted) return;
    await _run(
      () => ref.read(membershipRepositoryProvider).cancel(),
      MembershipStrings.cancelledDone,
    );
  }

  Future<void> _run(
    Future<MembershipViewDto> Function() call,
    String done,
  ) async {
    setState(() => _busy = true);
    try {
      await call();
      ref.invalidate(membershipProvider);
      if (mounted) showNotice(context, done);
    } on Object catch (e) {
      if (mounted) showNotice(context, failureMessage(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  String _planLine(BuildContext context, MembershipViewDto m) {
    final end = m.currentPeriodEnd?.toLocal();
    final date = end == null ? '' : shortDate(context, end);
    if (m.inGrace && m.graceEndsAt != null) {
      return MembershipStrings.proPastDue(
        shortDate(context, m.graceEndsAt!.toLocal()),
      );
    }
    if (end == null) return AppLocalizations.of(context).stPlanProBody;
    if (m.canResume) return MembershipStrings.proEnds(date);
    return switch (m.source) {
      MembershipViewDtoSource.paid => MembershipStrings.proRenews(
        date,
        m.proPriceLabel,
      ),
      MembershipViewDtoSource.scholarship => MembershipStrings.proUntil(
        date,
        MembershipStrings.sourceScholarship,
      ),
      MembershipViewDtoSource.partner => MembershipStrings.proUntil(
        date,
        MembershipStrings.sourcePartner,
      ),
      _ => MembershipStrings.proUntil(date, MembershipStrings.sourceGrant),
    };
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final async = ref.watch(membershipProvider);
    return SubPage(
      title: l10n.profileMembership,
      child: async.when(
        loading: () => const AtLoadingBody(),
        error: (e, _) =>
            loadFailure(e, () => ref.invalidate(membershipProvider), l10n),
        data: (m) {
          final pro = m.plan == MembershipViewDtoPlan.pro;
          return ListView(
            padding: const EdgeInsets.fromLTRB(
              AtSpacing.gutter,
              8,
              AtSpacing.gutter,
              32,
            ),
            children: [
              AtDarkCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      l10n.stCurrentPlan,
                      style: AtTextStyles.label.copyWith(
                        color: context.at.white.withValues(alpha: 0.75),
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      pro
                          ? l10n.profileMembershipPro
                          : l10n.profileMembershipFree,
                      style: AtTextStyles.tabTitle.copyWith(
                        color: context.at.white,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      pro
                          ? _planLine(context, m)
                          : m.status == MembershipViewDtoStatus.expired
                          ? MembershipStrings.expiredNote
                          : l10n.stPlanFreeBody,
                      style: AtTextStyles.bodySm.copyWith(
                        color: context.at.white.withValues(alpha: 0.85),
                      ),
                    ),
                  ],
                ),
              ),
              GroupLabel(l10n.stWhatsIncluded),
              _Comparison(m: m),
              const SizedBox(height: 14),
              _ScholarshipBox(m: m),
              if (pro || m.lastPayment != null) ...[
                const GroupLabel(MembershipStrings.billing),
                _Billing(m: m, amount: _amount(m)),
              ],
              const SizedBox(height: 20),
              if (m.canUpgrade) ...[
                AtButton(
                  label: l10n.stUpgrade(m.proPriceLabel),
                  loading: _busy,
                  onPressed: _busy ? null : () => _pay(m, renewal: false),
                ),
                const SizedBox(height: 8),
                Text(
                  l10n.stCancelAnytime,
                  textAlign: TextAlign.center,
                  style: AtTextStyles.metaSm.copyWith(color: context.at.muted),
                ),
              ],
              if (m.canRenew)
                AtButton(
                  label: MembershipStrings.renewNow(_amount(m)),
                  loading: _busy,
                  onPressed: _busy ? null : () => _pay(m, renewal: true),
                ),
              if (m.canResume)
                AtButton(
                  label: MembershipStrings.resumeSubscription,
                  loading: _busy,
                  onPressed: _busy
                      ? null
                      : () => _run(
                          () => ref.read(membershipRepositoryProvider).resume(),
                          MembershipStrings.resumedDone,
                        ),
                ),
              if (m.canCancel) ...[
                const SizedBox(height: 8),
                AtButton(
                  label: MembershipStrings.cancelSubscription,
                  variant: AtButtonVariant.tertiary,
                  onPressed: _busy ? null : () => _confirmCancel(m),
                ),
                const SizedBox(height: 4),
                Text(
                  l10n.stCancelAnytime,
                  textAlign: TextAlign.center,
                  style: AtTextStyles.metaSm.copyWith(color: context.at.muted),
                ),
              ],
            ],
          );
        },
      ),
    );
  }
}

class _Comparison extends StatelessWidget {
  const _Comparison({required this.m});

  final MembershipViewDto m;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return AtCard(
      padding: EdgeInsets.zero,
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
            decoration: BoxDecoration(
              color: context.at.mist,
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(20),
              ),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    l10n.stFeature,
                    style: AtTextStyles.label.copyWith(color: context.at.muted),
                  ),
                ),
                SizedBox(
                  width: 56,
                  child: Text(
                    l10n.profileMembershipFree,
                    style: AtTextStyles.label.copyWith(color: context.at.muted),
                  ),
                ),
                SizedBox(
                  width: 56,
                  child: Text(
                    l10n.profileMembershipPro,
                    style: AtTextStyles.label.copyWith(
                      color: context.at.primary,
                    ),
                  ),
                ),
              ],
            ),
          ),
          for (final row in m.comparison)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              decoration: BoxDecoration(
                border: Border(top: BorderSide(color: context.at.divider)),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      row.label,
                      style: AtTextStyles.bodySm.copyWith(
                        color: context.at.ink,
                      ),
                    ),
                  ),
                  SizedBox(width: 56, child: _Mark(on: row.free)),
                  SizedBox(width: 56, child: _Mark(on: row.pro, strong: true)),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

class _ScholarshipBox extends StatelessWidget {
  const _ScholarshipBox({required this.m});

  final MembershipViewDto m;

  @override
  Widget build(BuildContext context) {
    final s = m.scholarship;
    final status = switch (s.status) {
      ScholarshipStateDtoStatus.submitted => MembershipStrings.scholarshipOpen,
      ScholarshipStateDtoStatus.approved =>
        MembershipStrings.scholarshipApproved(s.decisionNote),
      ScholarshipStateDtoStatus.rejected =>
        MembershipStrings.scholarshipRejected(s.decisionNote),
      _ => null,
    };
    // A member who already has Pro (or a plain status) only needs the note; others can open the form.
    final showButton =
        m.plan == MembershipViewDtoPlan.free &&
        (s.canApply || s.status == ScholarshipStateDtoStatus.submitted);
    return AtCard(
      color: context.at.primaryTintFaint,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(
                LucideIcons.graduationCap,
                size: 18,
                color: context.at.primary,
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  m.scholarshipNote,
                  style: AtTextStyles.bodySm.copyWith(color: context.at.ink),
                ),
              ),
            ],
          ),
          if (status != null) ...[
            const SizedBox(height: 10),
            Text(
              status,
              style: AtTextStyles.bodySm.copyWith(
                color: context.at.ink,
                fontWeight: FontWeight.w600,
              ),
            ),
          ],
          if (showButton) ...[
            const SizedBox(height: 10),
            AtButton(
              label: s.status == ScholarshipStateDtoStatus.submitted
                  ? MembershipStrings.scholarshipStatus
                  : MembershipStrings.checkScholarship,
              variant: AtButtonVariant.secondary,
              size: AtButtonSize.md,
              onPressed: () => context.push(Routes.scholarship),
            ),
          ],
        ],
      ),
    );
  }
}

class _Billing extends StatelessWidget {
  const _Billing({required this.m, required this.amount});

  final MembershipViewDto m;
  final String amount;

  @override
  Widget build(BuildContext context) {
    final next = m.nextPayment;
    final last = m.lastPayment;
    final lines = <String>[
      if (next != null)
        MembershipStrings.nextPayment(
          next.amountLabel,
          shortDate(context, next.dueAt.toLocal()),
        ),
      if (last != null)
        MembershipStrings.lastPayment(
          last.amountLabel,
          shortDate(context, last.paidAt.toLocal()),
        ),
    ];
    final paid = m.source == MembershipViewDtoSource.paid;
    return AtCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          for (final line in lines) ...[
            Text(
              line,
              style: AtTextStyles.bodySm.copyWith(color: context.at.ink),
            ),
            const SizedBox(height: 6),
          ],
          if (lines.isEmpty)
            Text(
              MembershipStrings.noPaymentsYet,
              style: AtTextStyles.bodySm.copyWith(color: context.at.body),
            ),
          Text(
            paid || m.source == null
                ? MembershipStrings.mpesaRenewal
                : MembershipStrings.noBillingForGrant,
            style: AtTextStyles.metaSm.copyWith(color: context.at.muted),
          ),
        ],
      ),
    );
  }
}

class _Mark extends StatelessWidget {
  const _Mark({required this.on, this.strong = false});

  final bool on;
  final bool strong;

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: Alignment.centerLeft,
      child: Semantics(
        label: on
            ? AppLocalizations.of(context).stIncluded
            : AppLocalizations.of(context).stNotIncluded,
        child: Icon(
          on ? LucideIcons.check : LucideIcons.minus,
          size: 17,
          color: on
              ? (strong ? context.at.primary : context.at.successStrong)
              : context.at.muted,
        ),
      ),
    );
  }
}
