import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/design_system/design_system.dart';
import 'booking_logic.dart';

/// Month header, day grid (days without a free slot are disabled) and the times of the chosen day, all in the member's
/// own time zone. Used by `book` and by "Reschedule".
class SlotPicker extends StatefulWidget {
  const SlotPicker({
    super.key,
    required this.slots,
    required this.selected,
    required this.onSelected,
  });

  /// Free slot starts as UTC instants.
  final List<DateTime> slots;
  final DateTime? selected;
  final ValueChanged<DateTime> onSelected;

  @override
  State<SlotPicker> createState() => _SlotPickerState();
}

class _SlotPickerState extends State<SlotPicker> {
  late DateTime _month;
  DateTime? _day;

  List<SlotDay> get _days => groupSlotsByDay(widget.slots);

  @override
  void initState() {
    super.initState();
    final first = _days.firstOrNull?.date ?? DateTime.now();
    _month = DateTime(first.year, first.month);
    _day = widget.selected == null
        ? null
        : DateTime(
            widget.selected!.toLocal().year,
            widget.selected!.toLocal().month,
            widget.selected!.toLocal().day,
          );
  }

  @override
  void didUpdateWidget(SlotPicker old) {
    super.didUpdateWidget(old);
    if (_day != null && !_days.any((d) => d.date == _day)) _day = null;
  }

  @override
  Widget build(BuildContext context) {
    final days = {for (final d in _days) d.date: d};
    final firstOfMonth = DateTime(_month.year, _month.month);
    final daysInMonth = DateUtils.getDaysInMonth(_month.year, _month.month);
    final lead = firstOfMonth.weekday - 1; // Monday first
    final locale = Localizations.localeOf(context).toString();
    final shownDay = _day == null ? null : days[_day];
    final firstMonth = _days.isEmpty
        ? _month
        : DateTime(_days.first.date.year, _days.first.date.month);
    final lastMonth = _days.isEmpty
        ? _month
        : DateTime(_days.last.date.year, _days.last.date.month);
    final tz = DateTime.now().timeZoneName;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            IconButton(
              tooltip: 'Previous month',
              onPressed: _month.isAfter(firstMonth)
                  ? () => setState(
                      () => _month = DateTime(_month.year, _month.month - 1),
                    )
                  : null,
              icon: const Icon(LucideIcons.chevronLeft),
            ),
            Expanded(
              child: Text(
                DateFormat.yMMMM(locale).format(_month),
                textAlign: TextAlign.center,
                style: AtTextStyles.cardTitle.copyWith(color: context.at.ink),
              ),
            ),
            IconButton(
              tooltip: 'Next month',
              onPressed: _month.isBefore(lastMonth)
                  ? () => setState(
                      () => _month = DateTime(_month.year, _month.month + 1),
                    )
                  : null,
              icon: const Icon(LucideIcons.chevronRight),
            ),
          ],
        ),
        Row(
          children: [
            for (final w in const ['M', 'T', 'W', 'T', 'F', 'S', 'S'])
              Expanded(
                child: Center(
                  child: Text(
                    w,
                    style: AtTextStyles.meta.copyWith(color: context.at.body),
                  ),
                ),
              ),
          ],
        ),
        const SizedBox(height: 4),
        GridView.count(
          crossAxisCount: 7,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 4,
          crossAxisSpacing: 4,
          children: [
            for (var i = 0; i < lead; i++) const SizedBox.shrink(),
            for (var d = 1; d <= daysInMonth; d++)
              _DayCell(
                day: d,
                enabled: days.containsKey(
                  DateTime(_month.year, _month.month, d),
                ),
                selected: _day == DateTime(_month.year, _month.month, d),
                onTap: () => setState(
                  () => _day = DateTime(_month.year, _month.month, d),
                ),
              ),
          ],
        ),
        const SizedBox(height: 16),
        AtSectionHeader(
          title: '${BookingStrings.availableTimes} · $tz',
          compact: true,
        ),
        const SizedBox(height: 8),
        if (_day == null)
          Text(
            BookingStrings.chooseDay,
            style: AtTextStyles.body.copyWith(color: context.at.body),
          )
        else if (shownDay == null || shownDay.slots.isEmpty)
          Text(
            BookingStrings.noSlotsDay,
            style: AtTextStyles.body.copyWith(color: context.at.body),
          )
        else
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final s in shownDay.slots)
                AtChip(
                  label: clock(s),
                  selected: widget.selected?.toUtc() == s,
                  onTap: () => widget.onSelected(s),
                ),
            ],
          ),
      ],
    );
  }
}

class _DayCell extends StatelessWidget {
  const _DayCell({
    required this.day,
    required this.enabled,
    required this.selected,
    required this.onTap,
  });

  final int day;
  final bool enabled;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final fg = selected
        ? context.at.white
        : enabled
        ? context.at.ink
        : context.at.faint;
    return Semantics(
      button: enabled,
      enabled: enabled,
      selected: selected,
      label: '$day',
      child: InkWell(
        onTap: enabled ? onTap : null,
        borderRadius: BorderRadius.circular(999),
        child: Container(
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: selected ? context.at.primaryFill : null,
            shape: BoxShape.circle,
            border: enabled && !selected
                ? Border.all(color: context.at.cardBorder)
                : null,
          ),
          child: Text(
            '$day',
            style: AtTextStyles.body.copyWith(
              color: fg,
              fontWeight: enabled ? FontWeight.w600 : FontWeight.w400,
            ),
          ),
        ),
      ),
    );
  }
}
