import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../core/design_system/design_system.dart';
import 'county_geo.dart';

/// What the map needs to know about one county: how many creatives to size the pin by (null when the count is
/// hidden by the "Fewer than 5" rule, which still gets the smallest pin).
class CountyPin {
  const CountyPin({required this.code, required this.count});

  final String code;
  final num? count;
}

/// Pin radius in logical pixels: grows with the square root of the count so the area follows the number.
double pinRadius(num? count, num maxCount) {
  const min = 4.0, max = 12.0;
  if (count == null || maxCount <= 0) return min;
  return min +
      (max - min) * math.sqrt((count / maxCount).clamp(0.0, 1.0).toDouble());
}

/// The interactive county map (`economy`): the 47 outlines drawn on a canvas, a pin per county sized by its
/// creatives count, and a tap that opens the county.
///
/// The painting is for sighted users only: for a screen reader the whole map is one labelled element that points at
/// the county list below it, which carries the same information in words.
class CountyMap extends StatefulWidget {
  const CountyMap({
    super.key,
    required this.geo,
    required this.pins,
    required this.onSelect,
    required this.semanticLabel,
    this.selectedCode,
  });

  final KenyaGeo geo;
  final List<CountyPin> pins;
  final ValueChanged<String> onSelect;
  final String semanticLabel;
  final String? selectedCode;

  @override
  State<CountyMap> createState() => _CountyMapState();
}

class _CountyMapState extends State<CountyMap> {
  CountyMapLayout? _layout;
  String? _pressed;

  CountyMapLayout _layoutFor(Size size) {
    final cached = _layout;
    if (cached != null && cached.size == size) return cached;
    return _layout = CountyMapLayout.build(widget.geo, size);
  }

  @override
  void didUpdateWidget(CountyMap old) {
    super.didUpdateWidget(old);
    if (old.geo != widget.geo) _layout = null;
  }

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth;
        final height = math.min(width / CountyMapLayout.aspect, 520.0);
        final size = Size(width, height);
        final layout = _layoutFor(size);
        return Semantics(
          container: true,
          label: widget.semanticLabel,
          excludeSemantics: true,
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTapDown: (d) =>
                setState(() => _pressed = layout.hit(d.localPosition)?.code),
            onTapCancel: () => setState(() => _pressed = null),
            onTapUp: (d) {
              final hit = layout.hit(d.localPosition);
              setState(() => _pressed = null);
              if (hit != null) widget.onSelect(hit.code);
            },
            child: CustomPaint(
              key: const ValueKey('county-map-canvas'),
              size: size,
              painter: _MapPainter(
                layout: layout,
                pins: widget.pins,
                colors: context.at,
                highlighted: _pressed ?? widget.selectedCode,
              ),
            ),
          ),
        );
      },
    );
  }
}

class _MapPainter extends CustomPainter {
  _MapPainter({
    required this.layout,
    required this.pins,
    required this.colors,
    required this.highlighted,
  });

  final CountyMapLayout layout;
  final List<CountyPin> pins;
  final AtColors colors;
  final String? highlighted;

  @override
  void paint(Canvas canvas, Size size) {
    final byCode = {for (final p in pins) p.code: p};
    final maxCount = pins.fold<num>(0, (m, p) => math.max(m, p.count ?? 0));
    final fill = Paint()..style = PaintingStyle.fill;
    final border = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 0.8
      ..strokeJoin = StrokeJoin.round
      ..color = colors.surface;
    for (final c in layout.counties) {
      final on = c.code == highlighted;
      fill.color = on ? colors.primaryTintStrong : colors.primaryTint;
      canvas.drawPath(c.path, fill);
      canvas.drawPath(c.path, border);
    }
    final pinFill = Paint()..color = colors.primary;
    final pinRing = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5
      ..color = colors.surface;
    for (final c in layout.counties) {
      final pin = byCode[c.code];
      if (pin == null || pin.count == 0) continue;
      final r = pinRadius(pin.count, maxCount);
      canvas.drawCircle(c.anchor, r, pinFill);
      canvas.drawCircle(c.anchor, r, pinRing);
    }
    if (highlighted != null) {
      final c = layout.byCode(highlighted!);
      if (c != null) {
        canvas.drawPath(
          c.path,
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = 2
            ..color = colors.primary,
        );
      }
    }
  }

  @override
  bool shouldRepaint(_MapPainter old) =>
      old.layout != layout ||
      old.highlighted != highlighted ||
      old.pins != pins ||
      old.colors != colors;
}
