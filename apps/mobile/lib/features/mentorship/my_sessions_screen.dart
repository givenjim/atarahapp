import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/api/generated/export.dart';
import '../../core/design_system/design_system.dart';
import '../../core/l10n/app_localizations.dart';
import '../../core/routing/routes.dart';
import '../account/account_common.dart' show showNotice;
import '../discover/discover_common.dart';
import 'booking_logic.dart';
import 'booking_repository.dart';
import 'mentorship_common.dart';
import 'slot_picker.dart';

/// Pill label and tone for a booking status.
(String, AtTone) bookingStatusLabel(BookingDto b) => switch (b.status) {
  BookingStatus.confirmed => (
    b.accepted ? BookingStrings.accepted : BookingStrings.awaiting,
    b.accepted ? AtTone.success : AtTone.warning,
  ),
  BookingStatus.pendingPayment => ('Awaiting payment', AtTone.warning),
  BookingStatus.completed => ('Completed', AtTone.success),
  BookingStatus.cancelledByMentee => ('Cancelled', AtTone.neutral),
  BookingStatus.cancelledByMentor => ('Cancelled by mentor', AtTone.coral),
  BookingStatus.declinedByMentor => ('Declined by mentor', AtTone.coral),
  BookingStatus.noShow => ('No-show', AtTone.coral),
  BookingStatus.paymentFailed => ('Payment failed', AtTone.coral),
  BookingStatus.$unknown => ('Unknown', AtTone.neutral),
};

/// `my_mentorship`: Upcoming, Past, Payments and Your mentors.
class MySessionsScreen extends ConsumerStatefulWidget {
  const MySessionsScreen({super.key});

  @override
  ConsumerState<MySessionsScreen> createState() => _MySessionsScreenState();
}

class _MySessionsScreenState extends ConsumerState<MySessionsScreen> {
  int _tab = 0;

  @override
  Widget build(BuildContext context) {
    const labels = [
      BookingStrings.tabUpcoming,
      BookingStrings.tabPast,
      BookingStrings.tabPayments,
      BookingStrings.tabMentors,
    ];
    return MentorshipScaffold(
      title: BookingStrings.myTitle,
      fallbackRoute: Routes.mentorship,
      body: Column(
        children: [
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(
              horizontal: AtSpacing.gutter,
              vertical: 8,
            ),
            child: Row(
              children: [
                for (var i = 0; i < labels.length; i++) ...[
                  AtChip(
                    label: labels[i],
                    selected: _tab == i,
                    onTap: () => setState(() => _tab = i),
                  ),
                  const SizedBox(width: 8),
                ],
              ],
            ),
          ),
          Expanded(
            child: switch (_tab) {
              0 => const _BookingList(tab: Tab3.upcoming),
              1 => const _BookingList(tab: Tab3.past),
              2 => const _PaymentsList(),
              _ => const _MentorsList(),
            },
          ),
        ],
      ),
    );
  }
}

class _BookingList extends ConsumerWidget {
  const _BookingList({required this.tab});

  final Tab3 tab;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final async = ref.watch(myBookingsProvider(tab));
    return async.when(
      skipLoadingOnReload: true,
      loading: () => const AtLoadingBody(),
      error: (e, _) =>
          loadFailure(e, () => ref.invalidate(myBookingsProvider(tab)), l10n),
      data: (items) => items.isEmpty
          ? AtEmptyState(
              icon: LucideIcons.calendar,
              title: tab == Tab3.upcoming
                  ? BookingStrings.emptyUpcoming
                  : BookingStrings.emptyPast,
              body: tab == Tab3.upcoming
                  ? BookingStrings.emptyUpcomingBody
                  : null,
              ctaLabel: tab == Tab3.upcoming ? BookingStrings.findMentor : null,
              onCta: tab == Tab3.upcoming
                  ? () => context.push(Routes.mentorDirectory)
                  : null,
            )
          : RefreshIndicator(
              onRefresh: () async =>
                  ref.refresh(myBookingsProvider(tab).future),
              child: ListView(
                padding: mentorshipPadding,
                children: [
                  for (final b in items) _BookingCard(booking: b, tab: tab),
                ],
              ),
            ),
    );
  }
}

class _BookingCard extends ConsumerStatefulWidget {
  const _BookingCard({required this.booking, required this.tab});

  final BookingDto booking;
  final Tab3 tab;

  @override
  ConsumerState<_BookingCard> createState() => _BookingCardState();
}

class _BookingCardState extends ConsumerState<_BookingCard> {
  bool _busy = false;

  void _refresh() {
    ref.invalidate(myBookingsProvider(Tab3.upcoming));
    ref.invalidate(myBookingsProvider(Tab3.past));
    ref.invalidate(bookingPaymentsProvider);
    ref.invalidate(yourMentorsProvider);
  }

  Future<void> _join(BookingDto b) async {
    final link = b.meetingLink;
    if (link == null || link.isEmpty) {
      showNotice(context, BookingStrings.noLinkYet);
      return;
    }
    final ok = await launchUrl(
      Uri.parse(link),
      mode: LaunchMode.externalApplication,
    );
    if (!ok && mounted) showNotice(context, BookingStrings.noLinkYet);
  }

  Future<void> _cancel(BookingDto b) async {
    final yes = await showAtModal<bool>(
      context: context,
      builder: (ctx) => Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            BookingStrings.cancelTitle,
            style: AtTextStyles.cardTitle.copyWith(color: ctx.at.ink),
          ),
          const SizedBox(height: 8),
          Text(
            BookingStrings.cancelBody(
              b.cancelPreview.percent.toInt(),
              formatMoney(b.cancelPreview.amountMinor, b.currency),
            ),
            style: AtTextStyles.body.copyWith(color: ctx.at.body),
          ),
          const SizedBox(height: 16),
          AtButton(
            label: BookingStrings.cancel,
            variant: AtButtonVariant.destructive,
            onPressed: () => Navigator.of(ctx).pop(true),
          ),
          const SizedBox(height: 8),
          AtButton(
            label: BookingStrings.keepSession,
            variant: AtButtonVariant.tertiary,
            onPressed: () => Navigator.of(ctx).pop(false),
          ),
        ],
      ),
    );
    if (yes != true || !mounted) return;
    await _run(() => ref.read(bookingRepositoryProvider).cancel(b.id));
  }

  Future<void> _run(Future<Object?> Function() action) async {
    setState(() => _busy = true);
    try {
      await action();
      _refresh();
    } on Object catch (e) {
      if (mounted) showNotice(context, failureMessage(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _reschedule(BookingDto b) async {
    final picked = await showAtBottomSheet<DateTime>(
      context: context,
      title: BookingStrings.rescheduleTitle,
      builder: (_) => _RescheduleSheet(booking: b),
    );
    if (picked == null || !mounted) return;
    await _run(
      () => ref.read(bookingRepositoryProvider).reschedule(b.id, picked),
    );
  }

  Future<void> _rate(BookingDto b) async {
    final done = await showAtBottomSheet<bool>(
      context: context,
      title: BookingStrings.ratePrompt,
      builder: (_) => _RateSheet(booking: b),
    );
    if (done == true && mounted) {
      showNotice(context, BookingStrings.thanks);
      _refresh();
    }
  }

  @override
  Widget build(BuildContext context) {
    final b = widget.booking;
    final (label, tone) = bookingStatusLabel(b);
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: AtCard(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Portrait(
                  name: b.mentor.name,
                  url: b.mentor.avatarUrl,
                  size: 44,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        b.sessionName,
                        style: AtTextStyles.cardTitle.copyWith(
                          color: context.at.ink,
                        ),
                      ),
                      Text(
                        BookingStrings.forMentee(b.mentor.name),
                        style: AtTextStyles.meta.copyWith(
                          color: context.at.body,
                        ),
                      ),
                    ],
                  ),
                ),
                AtStatusPill(label: label, tone: tone),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              '${formatSlot(context, b.startsAt)} · ${BookingStrings.minutes(b.durationMinutes)}',
              style: AtTextStyles.body.copyWith(color: context.at.ink),
            ),
            if (b.status == BookingStatus.pendingPayment) ...[
              const SizedBox(height: 12),
              AtButton(
                label: BookingStrings.continueToPayment,
                size: AtButtonSize.md,
                onPressed: () => context.push(Routes.bookingPath(b.id)),
              ),
            ],
            if (b.canJoin) ...[
              const SizedBox(height: 12),
              AtButton(
                label: BookingStrings.joinCall,
                icon: LucideIcons.video,
                size: AtButtonSize.md,
                onPressed: () => _join(b),
              ),
            ],
            if (b.canReschedule ||
                b.canCancel && b.status == BookingStatus.confirmed) ...[
              const SizedBox(height: 8),
              Row(
                children: [
                  if (b.canReschedule)
                    Expanded(
                      child: AtButton(
                        label: BookingStrings.reschedule,
                        variant: AtButtonVariant.secondary,
                        size: AtButtonSize.sm,
                        onPressed: _busy ? null : () => _reschedule(b),
                      ),
                    ),
                  if (b.canReschedule && b.canCancel) const SizedBox(width: 8),
                  if (b.canCancel)
                    Expanded(
                      child: AtButton(
                        label: BookingStrings.cancel,
                        variant: AtButtonVariant.tertiary,
                        size: AtButtonSize.sm,
                        onPressed: _busy ? null : () => _cancel(b),
                      ),
                    ),
                ],
              ),
            ],
            if (b.status == BookingStatus.completed) ...[
              const SizedBox(height: 12),
              if (b.canRate)
                AtButton(
                  label: BookingStrings.ratePrompt,
                  icon: LucideIcons.star,
                  variant: AtButtonVariant.secondary,
                  size: AtButtonSize.md,
                  onPressed: () => _rate(b),
                )
              else if (b.feedback != null)
                Text(
                  '${BookingStrings.rated}: ${'★' * b.feedback!.rating.toInt()}',
                  style: AtTextStyles.meta.copyWith(color: context.at.body),
                ),
            ],
            if (b.refundMinor != null && b.refundMinor! > 0) ...[
              const SizedBox(height: 8),
              Text(
                'Refund: ${formatMoney(b.refundMinor!, b.currency)}',
                style: AtTextStyles.meta.copyWith(color: context.at.body),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _RescheduleSheet extends ConsumerStatefulWidget {
  const _RescheduleSheet({required this.booking});

  final BookingDto booking;

  @override
  ConsumerState<_RescheduleSheet> createState() => _RescheduleSheetState();
}

class _RescheduleSheetState extends ConsumerState<_RescheduleSheet> {
  List<DateTime>? _slots;
  Object? _error;
  DateTime? _selected;

  @override
  void initState() {
    super.initState();
    unawaited(_load());
  }

  Future<void> _load() async {
    final now = DateTime.now().toUtc();
    try {
      final s = await ref
          .read(bookingRepositoryProvider)
          .slots(
            widget.booking.mentor.id,
            widget.booking.sessionTypeId,
            from: now.add(const Duration(hours: 24)),
            to: now.add(const Duration(days: 28)),
          );
      if (mounted) setState(() => _slots = s);
    } on Object catch (e) {
      if (mounted) setState(() => _error = e);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Padding(
      padding: const EdgeInsets.fromLTRB(
        AtSpacing.gutter,
        0,
        AtSpacing.gutter,
        24,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (_error != null)
            loadFailure(_error!, () {
              setState(() => _error = null);
              unawaited(_load());
            }, l10n)
          else if (_slots == null)
            const Padding(padding: EdgeInsets.all(24), child: AtLoadingBody())
          else if (_slots!.isEmpty)
            const Padding(
              padding: EdgeInsets.all(24),
              child: Text(BookingStrings.noSlotsAny),
            )
          else
            Flexible(
              child: SingleChildScrollView(
                child: SlotPicker(
                  slots: _slots!,
                  selected: _selected,
                  onSelected: (s) => setState(() => _selected = s),
                ),
              ),
            ),
          const SizedBox(height: 12),
          AtButton(
            label: BookingStrings.rescheduleConfirm,
            onPressed: _selected == null
                ? null
                : () => Navigator.of(context).pop(_selected),
          ),
        ],
      ),
    );
  }
}

class _RateSheet extends ConsumerStatefulWidget {
  const _RateSheet({required this.booking});

  final BookingDto booking;

  @override
  ConsumerState<_RateSheet> createState() => _RateSheetState();
}

class _RateSheetState extends ConsumerState<_RateSheet> {
  int _rating = 0;
  final _comment = TextEditingController();
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _comment.dispose();
    super.dispose();
  }

  Future<void> _send() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await ref
          .read(bookingRepositoryProvider)
          .feedback(widget.booking.id, _rating, _comment.text);
      if (mounted) Navigator.of(context).pop(true);
    } on Object catch (e) {
      if (mounted) {
        setState(() {
          _busy = false;
          _error = failureMessage(e);
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) => Padding(
    padding: EdgeInsets.fromLTRB(
      AtSpacing.gutter,
      0,
      AtSpacing.gutter,
      24 + MediaQuery.viewInsetsOf(context).bottom,
    ),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            for (var i = 1; i <= 5; i++)
              IconButton(
                tooltip: '$i',
                onPressed: () => setState(() => _rating = i),
                icon: Icon(
                  _rating >= i ? Icons.star : Icons.star_border,
                  size: 36,
                  color: context.at.primaryFill,
                ),
              ),
          ],
        ),
        AtTextField(
          label: BookingStrings.rateComment,
          controller: _comment,
          minLines: 2,
          maxLines: 4,
          maxLength: 1000,
        ),
        if (_error != null)
          Text(
            _error!,
            style: AtTextStyles.body.copyWith(color: context.at.coral),
          ),
        const SizedBox(height: 12),
        AtButton(
          label: BookingStrings.rateSubmit,
          loading: _busy,
          onPressed: _rating == 0 ? null : _send,
        ),
      ],
    ),
  );
}

class _PaymentsList extends ConsumerWidget {
  const _PaymentsList();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final async = ref.watch(bookingPaymentsProvider);
    return async.when(
      skipLoadingOnReload: true,
      loading: () => const AtLoadingBody(),
      error: (e, _) =>
          loadFailure(e, () => ref.invalidate(bookingPaymentsProvider), l10n),
      data: (items) => items.isEmpty
          ? const AtEmptyState(
              icon: LucideIcons.receipt,
              title: BookingStrings.emptyPayments,
            )
          : ListView(
              padding: mentorshipPadding,
              children: [
                for (final p in items)
                  AtListRow(
                    title: p.sessionName ?? BookingStrings.receipt,
                    subtitle: [
                      ?p.mentorName,
                      shortDate(context, p.paidAt.toLocal()),
                      if (p.receiptNumber != null) p.receiptNumber!,
                      if (p.refundedMinor > 0)
                        'Refunded ${formatMoney(p.refundedMinor, p.currency)}',
                    ].join(' · '),
                    icon: LucideIcons.receipt,
                    showChevron: false,
                    trailing: Text(
                      formatMoney(p.amountMinor, p.currency),
                      style: AtTextStyles.cardTitle.copyWith(
                        color: context.at.ink,
                      ),
                    ),
                  ),
              ],
            ),
    );
  }
}

class _MentorsList extends ConsumerWidget {
  const _MentorsList();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final async = ref.watch(yourMentorsProvider);
    return async.when(
      skipLoadingOnReload: true,
      loading: () => const AtLoadingBody(),
      error: (e, _) =>
          loadFailure(e, () => ref.invalidate(yourMentorsProvider), l10n),
      data: (items) => items.isEmpty
          ? AtEmptyState(
              icon: LucideIcons.users,
              title: BookingStrings.emptyMentors,
              ctaLabel: BookingStrings.findMentor,
              onCta: () => context.push(Routes.mentorDirectory),
            )
          : ListView(
              padding: mentorshipPadding,
              children: [
                for (final m in items)
                  AtListRow(
                    title: m.mentor.name,
                    subtitle:
                        '${m.mentor.headline} · ${BookingStrings.sessionsTogether(m.sessionsTogether.toInt())}',
                    icon: LucideIcons.user,
                    onTap: () => context.push(Routes.mentorPath(m.mentor.id)),
                  ),
              ],
            ),
    );
  }
}
