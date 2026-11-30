import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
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
import 'mentorship_repository.dart';

/// Mentor tools "Booking requests": confirmed bookings with Accept, Decline (full automatic refund) and the
/// per-booking meeting link.
class MentorRequestsScreen extends ConsumerWidget {
  const MentorRequestsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final async = ref.watch(bookingRequestsProvider);
    return MentorshipScaffold(
      title: l10n.mnRequestsTitle,
      fallbackRoute: Routes.mentorTools,
      body: async.when(
        skipLoadingOnReload: true,
        loading: () => const AtLoadingBody(),
        error: (e, _) =>
            loadFailure(e, () => ref.invalidate(bookingRequestsProvider), l10n),
        data: (items) => items.isEmpty
            ? AtEmptyState(
                icon: LucideIcons.inbox,
                title: l10n.mnRequestsEmpty,
                body: l10n.mnRequestsEmptyBody,
              )
            : ListView(
                padding: mentorshipPadding,
                children: [for (final r in items) RequestCard(request: r)],
              ),
      ),
    );
  }
}

/// One booking request with its actions.
class RequestCard extends ConsumerStatefulWidget {
  const RequestCard({super.key, required this.request});

  final BookingRequestDto request;

  @override
  ConsumerState<RequestCard> createState() => _RequestCardState();
}

class _RequestCardState extends ConsumerState<RequestCard> {
  bool _busy = false;

  Future<void> _run(Future<void> Function() action) async {
    setState(() => _busy = true);
    try {
      await action();
      ref.invalidate(bookingRequestsProvider);
    } on Object catch (e) {
      if (mounted) showNotice(context, failureMessage(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _decline() async {
    final yes = await showAtModal<bool>(
      context: context,
      builder: (ctx) => Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            BookingStrings.declineTitle,
            style: AtTextStyles.cardTitle.copyWith(color: ctx.at.ink),
          ),
          const SizedBox(height: 8),
          Text(
            BookingStrings.declineBody,
            style: AtTextStyles.body.copyWith(color: ctx.at.body),
          ),
          const SizedBox(height: 16),
          AtButton(
            label: BookingStrings.declineConfirm,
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
    if (yes == true) {
      await _run(
        () => ref.read(bookingRepositoryProvider).decline(widget.request.id),
      );
    }
  }

  Future<void> _editLink() async {
    final link = await showAtBottomSheet<String>(
      context: context,
      title: BookingStrings.meetingLink,
      builder: (_) => _LinkSheet(initial: widget.request.meetingLink),
    );
    if (link == null) return;
    await _run(
      () => ref
          .read(bookingRepositoryProvider)
          .setMeetingLink(widget.request.id, link.isEmpty ? null : link),
    );
  }

  @override
  Widget build(BuildContext context) {
    final r = widget.request;
    final link = r.meetingLink;
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: AtCard(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    '${r.menteeName} · ${r.sessionName}',
                    style: AtTextStyles.cardTitle.copyWith(
                      color: context.at.ink,
                    ),
                  ),
                ),
                AtStatusPill(
                  label: r.accepted ? BookingStrings.accepted : 'New',
                  tone: r.accepted ? AtTone.success : AtTone.warning,
                ),
              ],
            ),
            const SizedBox(height: 4),
            Text(
              '${formatSlot(context, r.startsAt)} · ${BookingStrings.minutes(r.durationMinutes)} · ${formatMoney(r.priceMinor, r.currency)}',
              style: AtTextStyles.meta.copyWith(color: context.at.body),
            ),
            if (r.objective != null && r.objective!.isNotEmpty) ...[
              const SizedBox(height: 8),
              Text(
                '${BookingStrings.objectiveTitle}: ${r.objective}',
                style: AtTextStyles.body.copyWith(color: context.at.ink),
              ),
            ],
            const SizedBox(height: 8),
            Row(
              children: [
                const Icon(LucideIcons.link, size: 16),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    link == null || link.isEmpty ? '—' : link,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AtTextStyles.meta.copyWith(color: context.at.body),
                  ),
                ),
                TextButton(
                  onPressed: _busy ? null : _editLink,
                  child: const Text(BookingStrings.editLink),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                if (!r.accepted)
                  Expanded(
                    child: AtButton(
                      label: BookingStrings.requestsAccept,
                      size: AtButtonSize.sm,
                      loading: _busy,
                      onPressed: () => _run(
                        () => ref.read(bookingRepositoryProvider).accept(r.id),
                      ),
                    ),
                  ),
                if (!r.accepted) const SizedBox(width: 8),
                if (r.canCancel)
                  Expanded(
                    child: AtButton(
                      label: BookingStrings.requestsDecline,
                      variant: AtButtonVariant.secondary,
                      size: AtButtonSize.sm,
                      onPressed: _busy ? null : _decline,
                    ),
                  ),
              ],
            ),
            if (link != null && link.isNotEmpty)
              TextButton(
                onPressed: () => launchUrl(
                  Uri.parse(link),
                  mode: LaunchMode.externalApplication,
                ),
                child: const Text(BookingStrings.joinCall),
              ),
          ],
        ),
      ),
    );
  }
}

class _LinkSheet extends StatefulWidget {
  const _LinkSheet({this.initial});

  final String? initial;

  @override
  State<_LinkSheet> createState() => _LinkSheetState();
}

class _LinkSheetState extends State<_LinkSheet> {
  late final _c = TextEditingController(text: widget.initial ?? '');
  String? _error;

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  void _save() {
    final v = _c.text.trim();
    if (v.isNotEmpty && !v.startsWith('https://')) {
      setState(() => _error = BookingStrings.meetingLinkError);
      return;
    }
    Navigator.of(context).pop(v);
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
        AtTextField(
          label: BookingStrings.meetingLink,
          hint: BookingStrings.meetingLinkHint,
          controller: _c,
          keyboardType: TextInputType.url,
          errorText: _error,
        ),
        const SizedBox(height: 12),
        AtButton(label: BookingStrings.saveLink, onPressed: _save),
      ],
    ),
  );
}
