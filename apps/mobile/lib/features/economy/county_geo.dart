import 'dart:convert';
import 'dart:math' as math;
import 'dart:ui';

/// One county outline from the bundled, simplified GeoJSON (`assets/geo/kenya_counties.json`, DEC-221).
/// Coordinates are `[longitude, latitude]`; a county can have several polygons (islands, exclaves).
class CountyShape {
  const CountyShape({
    required this.code,
    required this.name,
    required this.number,
    required this.polygons,
  });

  /// Atarah's three-letter code, the join key to the API's counties.
  final String code;
  final String name;
  final int number;
  final List<List<List<double>>> polygons;
}

/// The 47 county outlines, parsed from the bundled file.
class KenyaGeo {
  const KenyaGeo(this.counties);

  final List<CountyShape> counties;

  factory KenyaGeo.parse(String source) {
    final doc = jsonDecode(source) as Map<String, dynamic>;
    final out = <CountyShape>[];
    for (final f in (doc['features'] as List<dynamic>)) {
      final feature = f as Map<String, dynamic>;
      final props = feature['properties'] as Map<String, dynamic>;
      final geometry = feature['geometry'] as Map<String, dynamic>;
      final polygons = <List<List<double>>>[];
      for (final poly in (geometry['coordinates'] as List<dynamic>)) {
        // Only the outer ring: holes do not matter at this scale.
        final ring = (poly as List<dynamic>).first as List<dynamic>;
        polygons.add([
          for (final p in ring)
            [
              ((p as List<dynamic>)[0] as num).toDouble(),
              (p[1] as num).toDouble(),
            ],
        ]);
      }
      out.add(
        CountyShape(
          code: props['code'] as String,
          name: props['name'] as String,
          number: (props['number'] as num).toInt(),
          polygons: polygons,
        ),
      );
    }
    return KenyaGeo(out);
  }
}

/// A county laid out for one canvas size: its paths, where its pin sits and its tap area.
class LaidOutCounty {
  LaidOutCounty({
    required this.shape,
    required this.path,
    required this.anchor,
    required this.bounds,
  });

  final CountyShape shape;
  final Path path;

  /// A point inside the county (near its centre) where the pin is drawn and a small county is tapped.
  final Offset anchor;
  final Rect bounds;

  String get code => shape.code;

  /// Counties narrower than the minimum touch target are found by their anchor as well as by their outline.
  bool get isSmall => bounds.shortestSide < minTapSize;
}

/// The smallest comfortable touch target in logical pixels.
const double minTapSize = 48;

/// The map's projection and hit-testing, kept apart from painting so it can be tested without a canvas.
///
/// Equirectangular with the longitude scaled by cos(latitude of the middle), which is accurate enough for a
/// country that straddles the equator.
class CountyMapLayout {
  CountyMapLayout._(this.size, this.counties);

  final Size size;
  final List<LaidOutCounty> counties;

  // Kenya's bounding box (degrees), padded a little.
  static const double _minLon = 33.8;
  static const double _maxLon = 42.0;
  static const double _minLat = -4.8;
  static const double _maxLat = 5.5;

  /// Width divided by height of the map for the projection used.
  static final double aspect =
      ((_maxLon - _minLon) * math.cos(0.35 * math.pi / 180)) /
      (_maxLat - _minLat);

  factory CountyMapLayout.build(KenyaGeo geo, Size size) {
    final scale = math.min(
      size.width / ((_maxLon - _minLon) * math.cos(0.35 * math.pi / 180)),
      size.height / (_maxLat - _minLat),
    );
    final xScale = scale * math.cos(0.35 * math.pi / 180);
    final offsetX = (size.width - (_maxLon - _minLon) * xScale) / 2;
    final offsetY = (size.height - (_maxLat - _minLat) * scale) / 2;
    Offset project(List<double> lonLat) => Offset(
      offsetX + (lonLat[0] - _minLon) * xScale,
      offsetY + (_maxLat - lonLat[1]) * scale,
    );

    final laid = <LaidOutCounty>[];
    for (final shape in geo.counties) {
      final path = Path();
      List<Offset>? largest;
      var largestArea = -1.0;
      for (final ring in shape.polygons) {
        final pts = ring.map(project).toList();
        path.addPolygon(pts, true);
        final a = _area(pts);
        if (a > largestArea) {
          largestArea = a;
          largest = pts;
        }
      }
      final bounds = path.getBounds();
      laid.add(
        LaidOutCounty(
          shape: shape,
          path: path,
          anchor: _anchor(path, largest!, bounds),
          bounds: bounds,
        ),
      );
    }
    return CountyMapLayout._(size, laid);
  }

  static double _area(List<Offset> pts) {
    var s = 0.0;
    for (var i = 0; i < pts.length; i++) {
      final a = pts[i];
      final b = pts[(i + 1) % pts.length];
      s += a.dx * b.dy - b.dx * a.dy;
    }
    return s.abs() / 2;
  }

  /// The point inside the county closest to the centre of its largest polygon (a centroid can fall outside a bent
  /// county, and a pin or tap must land inside it).
  static Offset _anchor(Path path, List<Offset> ring, Rect bounds) {
    var cx = 0.0, cy = 0.0, a2 = 0.0;
    for (var i = 0; i < ring.length; i++) {
      final p = ring[i];
      final q = ring[(i + 1) % ring.length];
      final cross = p.dx * q.dy - q.dx * p.dy;
      a2 += cross;
      cx += (p.dx + q.dx) * cross;
      cy += (p.dy + q.dy) * cross;
    }
    final centroid = a2.abs() < 1e-9
        ? bounds.center
        : Offset(cx / (3 * a2), cy / (3 * a2));
    if (path.contains(centroid)) return centroid;
    Offset? best;
    var bestD = double.infinity;
    const steps = 14;
    for (var i = 0; i <= steps; i++) {
      for (var j = 0; j <= steps; j++) {
        final p = Offset(
          bounds.left + bounds.width * i / steps,
          bounds.top + bounds.height * j / steps,
        );
        if (!path.contains(p)) continue;
        final d = (p - centroid).distanceSquared;
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
    }
    return best ?? ring.first;
  }

  /// Which county a tap at [p] means, or null for the sea and other countries.
  ///
  /// A tap inside an outline selects that county, except that a small county (under the 48 px touch target) also
  /// claims a tap within 24 px of its anchor, so Nairobi and Mombasa are as easy to hit as Turkana. A tap just
  /// outside every outline still selects a county when its anchor is within 24 px.
  LaidOutCounty? hit(Offset p) {
    const reach = minTapSize / 2;
    LaidOutCounty? inside;
    for (final c in counties) {
      if (c.bounds.inflate(1).contains(p) && c.path.contains(p)) {
        inside = c;
        break;
      }
    }
    if (inside != null && inside.isSmall) return inside;
    LaidOutCounty? nearSmall;
    var smallD = reach;
    for (final c in counties) {
      if (!c.isSmall) continue;
      final d = (c.anchor - p).distance;
      if (d <= smallD) {
        smallD = d;
        nearSmall = c;
      }
    }
    if (nearSmall != null && (inside == null || inside != nearSmall)) {
      return nearSmall;
    }
    if (inside != null) return inside;
    LaidOutCounty? near;
    var nearD = reach;
    for (final c in counties) {
      final d = (c.anchor - p).distance;
      if (d <= nearD) {
        nearD = d;
        near = c;
      }
    }
    return near;
  }

  LaidOutCounty? byCode(String code) {
    for (final c in counties) {
      if (c.code == code) return c;
    }
    return null;
  }
}
