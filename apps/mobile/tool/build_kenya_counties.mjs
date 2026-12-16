// Builds apps/mobile/assets/geo/kenya_counties.json (P3-M3, DEC-221).
// Input: geoBoundaries gbOpen KEN ADM1 (simplified) GeoJSON, CC BY 4.0, https://www.geoboundaries.org/ (Runfola et al. 2020).
// Usage: node tool/build_kenya_counties.mjs <geoBoundaries-KEN-ADM1_simplified.geojson>
// The output is a further-simplified (Douglas-Peucker, ~1 km) rendering aid for a tappable map. It is NOT a survey boundary.
import fs from 'node:fs';

const COUNTIES = [
  ['MSA', 'Mombasa'], ['KWL', 'Kwale'], ['KLF', 'Kilifi'], ['TNR', 'Tana River'], ['LMU', 'Lamu'],
  ['TTV', 'Taita-Taveta'], ['GRS', 'Garissa'], ['WJR', 'Wajir'], ['MDR', 'Mandera'], ['MRB', 'Marsabit'],
  ['ISL', 'Isiolo'], ['MRU', 'Meru'], ['THN', 'Tharaka-Nithi'], ['EMB', 'Embu'], ['KTI', 'Kitui'],
  ['MCK', 'Machakos'], ['MKN', 'Makueni'], ['NDR', 'Nyandarua'], ['NYR', 'Nyeri'], ['KRG', 'Kirinyaga'],
  ['MRG', "Murang'a"], ['KBU', 'Kiambu'], ['TRK', 'Turkana'], ['WPK', 'West Pokot'], ['SMB', 'Samburu'],
  ['TNZ', 'Trans Nzoia'], ['UGS', 'Uasin Gishu'], ['EMK', 'Elgeyo-Marakwet'], ['NND', 'Nandi'], ['BRG', 'Baringo'],
  ['LKP', 'Laikipia'], ['NKR', 'Nakuru'], ['NRK', 'Narok'], ['KJD', 'Kajiado'], ['KRC', 'Kericho'],
  ['BMT', 'Bomet'], ['KKG', 'Kakamega'], ['VHG', 'Vihiga'], ['BGM', 'Bungoma'], ['BSA', 'Busia'],
  ['SYA', 'Siaya'], ['KSM', 'Kisumu'], ['HMB', 'Homa Bay'], ['MGR', 'Migori'], ['KSI', 'Kisii'],
  ['NYM', 'Nyamira'], ['NBI', 'Nairobi'],
];
const TOL = 0.01;
const DECIMALS = 2;

function dp(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let max = 0, idx = -1;
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
    for (let i = a + 1; i < b; i++) {
      const d = len < 1e-9 ? Math.hypot(pts[i][0] - ax, pts[i][1] - ay) : Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / len;
      if (d > max) { max = d; idx = i; }
    }
    if (max > tol) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const round = (n) => Number(n.toFixed(DECIMALS));
function ringArea(r) { let s = 0; for (let i = 0; i < r.length - 1; i++) s += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; return Math.abs(s / 2); }

const src = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const features = [];
for (const f of src.features) {
  const norm = (n) => n.toLowerCase().replace(/[^a-z]/g, '');
  const ALIAS = { tharaka: "tharakanithi", taitataveta: "taitataveta" };
  const key = ALIAS[norm(f.properties.shapeName)] ?? norm(f.properties.shapeName);
  const idx = COUNTIES.findIndex(([, n]) => norm(n) === key);
  if (idx < 0) throw new Error("No county for " + f.properties.shapeName);
  const num = idx + 1;
  const [code, name] = COUNTIES[idx];
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const out = [];
  for (const poly of polys) {
    const outer = dp(poly[0], TOL).map(([x, y]) => [round(x), round(y)]);
    if (outer.length < 4 || ringArea(outer) < 0.0004) continue; // drop slivers and specks
    out.push([outer]); // holes dropped: none matter at this scale
  }
  if (!out.length) { // keep the largest original ring so no county disappears
    const largest = polys.map((p) => p[0]).sort((a, b) => ringArea(b) - ringArea(a))[0];
    out.push([largest.map(([x, y]) => [round(x), round(y)])]);
  }
  features.push({ type: 'Feature', properties: { code, name, number: num }, geometry: { type: 'MultiPolygon', coordinates: out } });
}
features.sort((a, b) => a.properties.number - b.properties.number);
if (features.length !== 47) throw new Error(`Expected 47 counties, got ${features.length}`);
const doc = {
  type: 'FeatureCollection',
  attribution: 'Boundaries: geoBoundaries gbOpen KEN ADM1, CC BY 4.0, simplified for display by Atarah (not a survey boundary).',
  features,
};
fs.writeFileSync(new URL('../assets/geo/kenya_counties.json', import.meta.url), JSON.stringify(doc));
console.log('counties', features.length, 'bytes', JSON.stringify(doc).length);
