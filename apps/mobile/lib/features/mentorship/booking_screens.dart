import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:share_plus/share_plus.dart';

import '../../core/api/generated/export.dart';
import '../../core/connectivity/connectivity_provider.dart';
import '../../core/design_system/design_system.dart';
import '../../core/l10n/app_localizations.dart';
import '../../core/routing/routes.dart';
import '../account/account_common.dart' show showNotice;
import '../discover/discover_common.dart';
import '../payments/payment_models.dart';
import 'booking_logic.dart';
import 'booking_repository.dart';
import 'mentorship_common.dart';
import 'mentorship_repository.dart';
import 'slot_picker.dart';

const _horizonDays = 28;

/// `book`: pick a day and a time (in the member's time zone), say what the session is for, then "Review booking", which
/// holds the slot for ten minutes and opens the order summary.
class BookScreen extends ConsumerStatefulWidget {
  const BookScreen({
    super.key,
    required this.mentorId,
    required this.sessionTypeId,
  });

  final String mentorId;
  final String sessionTypeId;

  @override
  ConsumerState<BookScreen> createState() => _BookScreenState();
}

class _BookScreenState extends ConsumerState<BookScreen> {
  final _objective = TextEditingController();
  List<DateTime>? _slots;
  Object? _loadError;
  DateTime? _selected;
  bool _busy = false;
  String? _error;
  String _key = newIdempotencyKey();

  @override
  void initState() {
    super.initState();
    unawaited(_load());
  }

  @override
  void dispose() {
    _objective.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _slots = null;
      _loadError = null;
    });
    final now = DateTime.now().toUtc();
    try {
      final s = await ref
          .read(bookingRepositoryProvider)
          .slots(
            widget.mentorId,
            widget.sessionTypeId,
            from: now,
            to: now.add(const Duration(days: _horizonDays)),
          );
      if (!mounted) return;
      setState(() {
        _slots = s;
        if (_selected != null && !s.contains(_selected)) _selected = null;
      });
    } on Object catch (e) {
      if (mounted) setState(() => _loadError = e);
    }
  }

  Future<void> _review() async {
    final at = _selected;
    if (at == null || _busy) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final b = await ref
          .read(bookingRepositoryProvider)
          .create(
            key: _key,
            mentorId: widget.mentorId,
            sessionTypeId: widget.sessionTypeId,
            startsAt: at,
            objective: _objective.text,
            timeZone: null,
          );
      if (!mounted) return;
      setState(() => _busy = false);
      await context.push(Routes.bookingPath(b.id));
      if (mounted) unawaited(_load());
    } on Object catch (e) {
      if (!mounted) return;
      _key = newIdempotencyKey();
      setState(() {
        _busy = false;
        _error = failureMessage(e);
      });
      unawaited(_load());
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final mentor = ref.watch(mentorDetailProvider(widget.mentorId));
    final type = mentor.asData?.value.sessionTypes
        .where((t) => t.id == widget.sessionTypeId)
        .firstOrNull;
    return MentorshipScaffold(
      title: BookingStrings.bookTitle,
      fallbackRoute: Routes.mentorPath(widget.mentorId),
      bottom: MentorshipBottomBar(
        child: AtButton(
          // Booking holds a slot on the server, so it needs a connection.
          label: ref.watch(isOfflineProvider)
              ? l10n.stOfflineNeedsConnection
              : _selected == null
              ? BookingStrings.pickTime
              : BookingStrings.review,
          loading: _busy,
          onPressed: _selected == null || ref.watch(isOfflineProvider)
              ? null
              : _review,
        ),
      ),
      body: ListView(
        padding: mentorshipPadding,
        children: [
          if (mentor.asData != null && type != null)
            AtCard(
              child: Row(
                children: [
                  Portrait(
                    name: mentor.asData!.value.displayName,
                    url: mentor.asData!.value.avatarUrl,
                    size: 48,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          mentor.asData!.value.displayName,
                          style: AtTextStyles.cardTitle.copyWith(
                            color: context.at.ink,
                          ),
                        ),
                        Text(
                          '${type.name} · ${BookingStrings.minutes(type.durationMinutes)}',
                          style: AtTextStyles.meta.copyWith(
                            color: context.at.body,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Text(
                    formatMoney(type.priceMinor, type.currency),
                    style: AtTextStyles.cardTitle.copyWith(
                      color: context.at.ink,
                    ),
                  ),
                ],
              ),
            ),
          const SizedBox(height: 16),
          if (_loadError != null)
            loadFailure(_loadError!, _load, l10n)
          else if (_slots == null)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 32),
              child: Center(child: CircularProgressIndicator()),
            )
          else if (_slots!.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 24),
              child: Text(
                BookingStrings.noSlotsAny,
                textAlign: TextAlign.center,
                style: AtTextStyles.body.copyWith(color: context.at.body),
              ),
            )
          else ...[
            SlotPicker(
              slots: _slots!,
              selected: _selected,
              onSelected: (s) => setState(() => _selected = s),
            ),
            const SizedBox(height: 20),
            AtTextField(
              label: BookingStrings.objectiveLabel,
              hint: BookingStrings.objectiveHint,
              controller: _objective,
              minLines: 3,
              maxLines: 5,
              maxLength: 1000,
            ),
          ],
          if (_error != null) ...[
            const SizedBox(height: 12),
            Text(
              _error!,
              style: AtTextStyles.body.copyWith(color: context.at.coral),
            ),
          ],
        ],
      ),
    );
  }
}

/// `pay_summary`: the held booking as an order, with a ten-minute countdown and "Continue to payment".
class BookingSummaryScreen extends ConsumerStatefulWidget {
  const BookingSummaryScreen({super.key, required this.bookingId});

  final String bookingId;

  @override
  ConsumerState<BookingSummaryScreen> createState() =>
      _BookingSummaryScreenState();
}

class _BookingSummaryScreenState extends ConsumerState<BookingSummaryScreen> {
  Timer? _tick;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _tick = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) setState(() {});
    });
  }

  @override
  void dispose() {
    _tick?.cancel();
    super.dispose();
  }

  Future<void> _pay(BookingDto b) async {
    final outcome = await context.push<PaymentOutcome>(
      Routes.pay,
      extra: PaymentRequest(
        purpose: InitiatePaymentDtoPurpose.mentorship,
        title: '${b.sessionName} · ${b.mentor.name}',
        subtitle: BookingStrings.minutes(b.durationMinutes),
        amountLabel: formatMoney(b.totalMinor, b.currency),
        referenceId: b.id,
      ),
    );
    if (!mounted) return;
    ref.invalidate(bookingProvider(widget.bookingId));
    if (outcome != null) context.go(Routes.bookingDonePath(b.id));
  }

  Future<void> _release(BookingDto b) async {
    setState(() => _busy = true);
    try {
      await ref.read(bookingRepositoryProvider).cancel(b.id);
      if (!mounted) return;
      context.canPop() ? context.pop() : context.go(Routes.mentorship);
    } on Object catch (e) {
      if (mounted) {
        setState(() => _busy = false);
        showNotice(context, failureMessage(e));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final async = ref.watch(bookingProvider(widget.bookingId));
    return MentorshipScaffold(
      title: BookingStrings.summaryTitle,
      fallbackRoute: Routes.mentorship,
      body: async.when(
        skipLoadingOnReload: true,
        loading: () => const AtLoadingBody(),
        error: (e, _) => loadFailure(
          e,
          () => ref.invalidate(bookingProvider(widget.bookingId)),
          l10n,
        ),
        data: (b) {
          if (b.status == BookingStatus.confirmed ||
              b.status == BookingStatus.completed) {
            WidgetsBinding.instance.addPostFrameCallback((_) {
              if (mounted) context.go(Routes.bookingDonePath(b.id));
            });
            return const AtLoadingBody();
          }
          final left = b.holdExpiresAt?.difference(DateTime.now());
          final live =
              b.status == BookingStatus.pendingPayment &&
              left != null &&
              !left.isNegative;
          if (!live) {
            return AtEmptyState(
              icon: LucideIcons.timerOff,
              title: BookingStrings.holdEnded,
              body: BookingStrings.holdEndedBody,
              ctaLabel: BookingStrings.pickAnotherTime,
              onCta: () => context.go(Routes.mentorPath(b.mentor.id)),
            );
          }
          return Column(
            children: [
              Expanded(
                child: ListView(
                  padding: mentorshipPadding,
                  children: [
                    AtCard(
                      child: Row(
                        children: [
                          const Icon(LucideIcons.timer, size: 18),
                          const SizedBox(width: 8),
                          Text(
                            BookingStrings.holdTimer(countdown(left)),
                            style: AtTextStyles.body.copyWith(
                              color: context.at.ink,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),
                    AtCard(
                      child: Column(
                        children: [
                          _Line(BookingStrings.mentor, b.mentor.name),
                          _Line(BookingStrings.session, b.sessionName),
                          _Line(
                            BookingStrings.date,
                            formatSlot(context, b.startsAt).split(',').first,
                          ),
                          _Line(BookingStrings.time, clock(b.startsAt)),
                          _Line(
                            BookingStrings.duration,
                            BookingStrings.minutes(b.durationMinutes),
                          ),
                          const _Line(
                            BookingStrings.format,
                            BookingStrings.videoCall,
                          ),
                          const Divider(),
                          _Line(
                            BookingStrings.sessionPrice,
                            formatMoney(b.priceMinor, b.currency),
                          ),
                          _Line(BookingStrings.serviceFee, b.feeLabel),
                          _Line(
                            BookingStrings.total,
                            formatMoney(b.totalMinor, b.currency),
                            strong: true,
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),
                    AtCard(
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Icon(LucideIcons.info, size: 18),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              BookingStrings.cancelPolicy(
                                b.policy.freeHours.toInt(),
                                b.policy.lateRefundPercent.toInt(),
                              ),
                              style: AtTextStyles.body.copyWith(
                                color: context.at.body,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 8),
                    AtButton(
                      label: BookingStrings.releaseHold,
                      variant: AtButtonVariant.tertiary,
                      loading: _busy,
                      onPressed: () => _release(b),
                    ),
                  ],
                ),
              ),
              MentorshipBottomBar(
                child: AtButton(
                  label: ref.watch(isOfflineProvider)
                      ? AppLocalizations.of(context).stOfflineNeedsConnection
                      : BookingStrings.continueToPayment,
                  onPressed: _busy || ref.watch(isOfflineProvider)
                      ? null
                      : () => _pay(b),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

class _Line extends StatelessWidget {
  const _Line(this.label, this.value, {this.strong = false});

  final String label;
  final String value;
  final bool strong;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 6),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          child: Text(
            label,
            style: AtTextStyles.body.copyWith(color: context.at.body),
          ),
        ),
        const SizedBox(width: 12),
        Flexible(
          child: Text(
            value,
            textAlign: TextAlign.end,
            style: AtTextStyles.body.copyWith(
              color: context.at.ink,
              fontWeight: strong ? FontWeight.w800 : FontWeight.w600,
            ),
          ),
        ),
      ],
    ),
  );
}

/// `pay_done`: "Booking confirmed", when and paid tiles, "Add to calendar" and a way to My mentorship.
class BookingDoneScreen extends ConsumerWidget {
  const BookingDoneScreen({super.key, required this.bookingId});

  final String bookingId;

  Future<void> _calendar(BuildContext context, BookingDto b) async {
    final ics = buildSessionIcs(
      uid: b.id,
      startsAt: b.startsAt,
      endsAt: b.endsAt,
      title: '${b.sessionName} with ${b.mentor.name}',
      description: 'Atarah mentorship session. Join from the Atarah app 15 minutes before it starts.',
    );
    try {
      await SharePlus.instance.share(
        ShareParams(
          files: [
            XFile.fromData(
              utf8.encode(ics),
              mimeType: 'text/calendar',
              name: 'atarah-session.ics',
            ),
          ],
          fileNameOverrides: const ['atarah-session.ics'],
        ),
      );
    } on Object {
      if (context.mounted) showNotice(context, BookingStrings.calendarFailed);
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final async = ref.watch(bookingProvider(bookingId));
    return MentorshipScaffold(
      title: '',
      fallbackRoute: Routes.mySessions,
      body: async.when(
        loading: () => const AtLoadingBody(),
        error: (e, _) => loadFailure(
          e,
          () => ref.invalidate(bookingProvider(bookingId)),
          l10n,
        ),
        data: (b) => ListView(
          padding: mentorshipPadding,
          children: [
            const SizedBox(height: 24),
            const Icon(LucideIcons.circleCheck, size: 64),
            const SizedBox(height: 12),
            Text(
              BookingStrings.confirmedTitle,
              textAlign: TextAlign.center,
              style: AtTextStyles.tabTitle.copyWith(color: context.at.ink),
            ),
            const SizedBox(height: 8),
            Text(
              BookingStrings.paymentReceived(b.mentor.name),
              textAlign: TextAlign.center,
              style: AtTextStyles.body.copyWith(color: context.at.body),
            ),
            const SizedBox(height: 20),
            Row(
              children: [
                Expanded(
                  child: AtStatTile(
                    value: formatSlot(context, b.startsAt),
                    label: BookingStrings.when,
                    icon: LucideIcons.calendar,
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: AtStatTile(
                    value: formatMoney(b.totalMinor, b.currency),
                    label: BookingStrings.paid,
                    icon: LucideIcons.receipt,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),
            AtButton(
              label: BookingStrings.addToCalendar,
              icon: LucideIcons.calendarPlus,
              variant: AtButtonVariant.secondary,
              onPressed: () => _calendar(context, b),
            ),
            const SizedBox(height: 8),
            AtButton(
              label: BookingStrings.goToMentorship,
              onPressed: () => context.go(Routes.mySessions),
            ),
          ],
        ),
      ),
    );
  }
}
