import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(rootDir, 'public/geo');
const outFile = resolve(outDir, 'earth-50m.json');

const BASE_URL =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson';

function round2(n) {
  return Math.round(n * 100) / 100;
}

function perpDistSq(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    const px = p[0] - a[0];
    const py = p[1] - a[1];
    return px * px + py * py;
  }
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lenSq));
  const projX = a[0] + t * dx;
  const projY = a[1] + t * dy;
  const ex = p[0] - projX;
  const ey = p[1] - projY;
  return ex * ex + ey * ey;
}

function simplifyDP(points, tolerance) {
  if (points.length <= 2) return points;
  const tolSq = tolerance * tolerance;
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;

  const stack = [[0, points.length - 1]];
  while (stack.length > 0) {
    const [start, end] = stack.pop();
    let maxD = 0;
    let maxIdx = -1;
    for (let i = start + 1; i < end; i += 1) {
      const d = perpDistSq(points[i], points[start], points[end]);
      if (d > maxD) {
        maxD = d;
        maxIdx = i;
      }
    }
    if (maxD > tolSq && maxIdx !== -1) {
      keep[maxIdx] = 1;
      if (maxIdx - start > 1) stack.push([start, maxIdx]);
      if (end - maxIdx > 1) stack.push([maxIdx, end]);
    }
  }

  const out = [];
  for (let i = 0; i < points.length; i += 1) {
    if (keep[i]) {
      const rx = round2(points[i][0]);
      const ry = round2(points[i][1]);
      const prev = out[out.length - 1];
      if (!prev || prev[0] !== rx || prev[1] !== ry) {
        out.push([rx, ry]);
      }
    }
  }
  return out;
}

function collectRings(geojson, tolerance, closeRing) {
  const shapes = [];
  for (const feature of geojson.features || []) {
    const geom = feature.geometry;
    if (!geom) continue;

    if (geom.type === 'Polygon') {
      for (const ring of geom.coordinates) {
        const simplified = simplifyDP(ring, tolerance);
        if (simplified.length >= 4) {
          if (closeRing) {
            const first = simplified[0];
            const last = simplified[simplified.length - 1];
            if (first[0] !== last[0] || first[1] !== last[1]) {
              simplified.push([first[0], first[1]]);
            }
          }
          shapes.push(simplified);
        }
      }
    } else if (geom.type === 'MultiPolygon') {
      for (const poly of geom.coordinates) {
        for (const ring of poly) {
          const simplified = simplifyDP(ring, tolerance);
          if (simplified.length >= 4) {
            if (closeRing) {
              const first = simplified[0];
              const last = simplified[simplified.length - 1];
              if (first[0] !== last[0] || first[1] !== last[1]) {
                simplified.push([first[0], first[1]]);
              }
            }
            shapes.push(simplified);
          }
        }
      }
    } else if (geom.type === 'LineString') {
      const simplified = simplifyDP(geom.coordinates, tolerance);
      if (simplified.length >= 2) {
        shapes.push(simplified);
      }
    } else if (geom.type === 'MultiLineString') {
      for (const line of geom.coordinates) {
        const simplified = simplifyDP(line, tolerance);
        if (simplified.length >= 2) {
          shapes.push(simplified);
        }
      }
    }
  }
  return shapes;
}

function sampleCoastalSparks(landRings, targetCount = 260) {
  const candidates = [];
  for (const ring of landRings) {
    if (ring.length < 10) continue;
    for (let i = 0; i < ring.length - 1; i += 3) {
      const [lon, lat] = ring[i];
      // Focus inhabited/navigable latitudes so coastlines glow cleanly
      if (lat > -56 && lat < 69) {
        candidates.push([lon, lat]);
      }
    }
  }

  const picked = [];
  const minSpacingSq = 4.2 * 4.2;
  const stride = Math.max(1, Math.floor(candidates.length / (targetCount * 2)));

  for (let i = 0; i < candidates.length && picked.length < targetCount; i += stride) {
    const pt = candidates[i];
    let tooClose = false;
    for (let j = 0; j < picked.length; j += 1) {
      const dx = pt[0] - picked[j][0];
      const dy = pt[1] - picked[j][1];
      if (dx * dx + dy * dy < minSpacingSq) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) {
      picked.push(pt);
    }
  }
  return picked;
}

async function fetchJson(filename) {
  const url = `${BASE_URL}/${filename}`;
  console.log(`Fetching ${url}...`);
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

async function main() {
  const [landRaw, lakesRaw, riversRaw] = await Promise.all([
    fetchJson('ne_50m_land.geojson'),
    fetchJson('ne_50m_lakes.geojson'),
    fetchJson('ne_50m_rivers_lake_centerlines.geojson'),
  ]);

  const land = collectRings(landRaw, 0.08, true);
  const lakes = collectRings(lakesRaw, 0.07, true);
  const rivers = collectRings(riversRaw, 0.11, false);
  const coastalSparks = sampleCoastalSparks(land, 260);

  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    outFile,
    JSON.stringify({ land, lakes, rivers, coastalSparks }),
    'utf8',
  );

  const bytes = statSync(outFile).size;
  console.log(
    `Built ${outFile} (${(bytes / 1024).toFixed(1)} KB): ` +
      `${land.length} land rings, ${lakes.length} lakes, ${rivers.length} rivers, ${coastalSparks.length} coastal sparks.`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
