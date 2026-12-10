import * as THREE from 'three';

interface OceanWaypoint {
  id: string;
  lat: number;
  lon: number;
}

const WAYPOINTS: OceanWaypoint[] = [
  // East Asia & West Pacific
  { id: 'ecs-shanghai', lat: 30.8, lon: 124.2 },
  { id: 'yellow-sea', lat: 36.2, lon: 124.5 },
  { id: 'korea-strait', lat: 34.1, lon: 129.3 },
  { id: 'sea-japan', lat: 38.5, lon: 134.8 },
  { id: 'kuroshio-east', lat: 33.2, lon: 141.5 },
  { id: 'taiwan-strait', lat: 24.4, lon: 119.8 },
  { id: 'ryukyu-east', lat: 25.5, lon: 128.5 },
  { id: 'luzon-strait', lat: 20.5, lon: 121.6 },
  { id: 'scs-north', lat: 20.8, lon: 115.2 },
  { id: 'scs-mid', lat: 12.2, lon: 113.4 },
  { id: 'scs-south', lat: 3.4, lon: 106.8 },
  { id: 'philippine-sea', lat: 18.0, lon: 135.5 },

  // SE Asia & Indian Ocean
  { id: 'singapore', lat: 1.2, lon: 103.9 },
  { id: 'malacca-west', lat: 5.8, lon: 98.4 },
  { id: 'andaman-sea', lat: 8.6, lon: 94.0 },
  { id: 'sri-lanka-s', lat: 5.4, lon: 80.5 },
  { id: 'arabian-sea', lat: 13.5, lon: 64.5 },
  { id: 'gulf-aden', lat: 12.2, lon: 46.8 },
  { id: 'bab-el-mandeb', lat: 12.7, lon: 43.3 },
  { id: 'red-sea-mid', lat: 21.2, lon: 38.2 },
  { id: 'suez-canal', lat: 30.2, lon: 32.5 },
  { id: 'indian-central', lat: -8.5, lon: 78.0 },
  { id: 'java-trench', lat: -9.8, lon: 106.2 },
  { id: 'timor-sea', lat: -11.5, lon: 126.5 },
  { id: 'cape-leeuwin', lat: -35.8, lon: 114.8 },
  { id: 'bight-south', lat: -36.5, lon: 134.0 },
  { id: 'bass-strait', lat: -39.2, lon: 146.5 },
  { id: 'tasman-sea', lat: -37.2, lon: 158.0 },
  { id: 'nz-south', lat: -46.8, lon: 168.5 },
  { id: 'coral-sea', lat: -19.5, lon: 155.5 },
  { id: 'mozambique', lat: -18.5, lon: 41.2 },
  { id: 'good-hope', lat: -35.6, lon: 20.0 },

  // Mediterranean & Europe & Atlantic
  { id: 'med-east', lat: 33.8, lon: 26.8 },
  { id: 'med-central', lat: 36.2, lon: 16.0 },
  { id: 'med-west', lat: 37.8, lon: 4.5 },
  { id: 'gibraltar', lat: 35.9, lon: -5.8 },
  { id: 'biscay', lat: 45.8, lon: -7.5 },
  { id: 'english-chan', lat: 49.8, lon: -3.2 },
  { id: 'north-sea', lat: 55.8, lon: 4.8 },
  { id: 'iceland-south', lat: 62.2, lon: -20.5 },
  { id: 'north-atl-mid', lat: 42.5, lon: -38.5 },
  { id: 'us-east', lat: 38.5, lon: -71.5 },
  { id: 'caribbean', lat: 16.5, lon: -75.0 },
  { id: 'panama', lat: 9.0, lon: -79.6 },
  { id: 'south-atl-mid', lat: -22.5, lon: -24.0 },
  { id: 'argentina-shelf', lat: -38.5, lon: -54.5 },
  { id: 'cape-horn', lat: -56.8, lon: -67.5 },

  // Pacific Ocean
  { id: 'hawaii-mid', lat: 22.8, lon: -156.5 },
  { id: 'north-pac-mid', lat: 39.2, lon: -168.0 },
  { id: 'calif-coast', lat: 36.2, lon: -124.2 },
  { id: 'panama-pac', lat: 6.8, lon: -82.5 },
  { id: 'chile-offshore', lat: -24.0, lon: -74.5 },
  { id: 'south-pac-mid', lat: -30.5, lon: -128.0 },
];

const EDGES: Array<[string, string]> = [
  ['ecs-shanghai', 'yellow-sea'],
  ['ecs-shanghai', 'korea-strait'],
  ['ecs-shanghai', 'taiwan-strait'],
  ['ecs-shanghai', 'ryukyu-east'],
  ['yellow-sea', 'korea-strait'],
  ['korea-strait', 'sea-japan'],
  ['korea-strait', 'kuroshio-east'],
  ['sea-japan', 'kuroshio-east'],
  ['ryukyu-east', 'kuroshio-east'],
  ['ryukyu-east', 'luzon-strait'],
  ['ryukyu-east', 'philippine-sea'],
  ['taiwan-strait', 'scs-north'],
  ['taiwan-strait', 'luzon-strait'],
  ['luzon-strait', 'scs-north'],
  ['luzon-strait', 'philippine-sea'],
  ['scs-north', 'scs-mid'],
  ['scs-mid', 'scs-south'],
  ['scs-south', 'singapore'],
  ['scs-south', 'java-trench'],
  ['singapore', 'malacca-west'],
  ['malacca-west', 'andaman-sea'],
  ['andaman-sea', 'sri-lanka-s'],
  ['sri-lanka-s', 'arabian-sea'],
  ['sri-lanka-s', 'indian-central'],
  ['arabian-sea', 'gulf-aden'],
  ['arabian-sea', 'indian-central'],
  ['gulf-aden', 'bab-el-mandeb'],
  ['gulf-aden', 'mozambique'],
  ['bab-el-mandeb', 'red-sea-mid'],
  ['red-sea-mid', 'suez-canal'],
  ['suez-canal', 'med-east'],
  ['med-east', 'med-central'],
  ['med-central', 'med-west'],
  ['med-west', 'gibraltar'],
  ['gibraltar', 'biscay'],
  ['gibraltar', 'north-atl-mid'],
  ['biscay', 'english-chan'],
  ['biscay', 'north-atl-mid'],
  ['english-chan', 'north-sea'],
  ['english-chan', 'iceland-south'],
  ['north-sea', 'iceland-south'],
  ['iceland-south', 'north-atl-mid'],
  ['north-atl-mid', 'us-east'],
  ['north-atl-mid', 'caribbean'],
  ['us-east', 'caribbean'],
  ['caribbean', 'panama'],
  ['caribbean', 'south-atl-mid'],
  ['panama', 'panama-pac'],
  ['panama-pac', 'calif-coast'],
  ['panama-pac', 'chile-offshore'],
  ['calif-coast', 'hawaii-mid'],
  ['calif-coast', 'north-pac-mid'],
  ['hawaii-mid', 'north-pac-mid'],
  ['hawaii-mid', 'philippine-sea'],
  ['hawaii-mid', 'coral-sea'],
  ['hawaii-mid', 'south-pac-mid'],
  ['north-pac-mid', 'kuroshio-east'],
  ['kuroshio-east', 'philippine-sea'],
  ['philippine-sea', 'coral-sea'],
  ['philippine-sea', 'timor-sea'],
  ['coral-sea', 'tasman-sea'],
  ['coral-sea', 'timor-sea'],
  ['tasman-sea', 'bass-strait'],
  ['tasman-sea', 'nz-south'],
  ['tasman-sea', 'south-pac-mid'],
  ['nz-south', 'south-pac-mid'],
  ['nz-south', 'cape-horn'],
  ['south-pac-mid', 'chile-offshore'],
  ['south-pac-mid', 'cape-horn'],
  ['chile-offshore', 'cape-horn'],
  ['cape-horn', 'argentina-shelf'],
  ['argentina-shelf', 'south-atl-mid'],
  ['south-atl-mid', 'good-hope'],
  ['good-hope', 'mozambique'],
  ['good-hope', 'indian-central'],
  ['good-hope', 'cape-leeuwin'],
  ['indian-central', 'java-trench'],
  ['indian-central', 'cape-leeuwin'],
  ['java-trench', 'timor-sea'],
  ['java-trench', 'cape-leeuwin'],
  ['cape-leeuwin', 'bight-south'],
  ['bight-south', 'bass-strait'],
];

const WP_MAP = new Map(WAYPOINTS.map((w) => [w.id, w]));
const ADJ = new Map<string, Array<{ to: string; weight: number }>>();

function latLonToUnit(latDeg: number, lonDeg: number): THREE.Vector3 {
  const phi = ((lonDeg + 180) / 360) * Math.PI * 2;
  const theta = ((90 - latDeg) / 180) * Math.PI;
  const sinTheta = Math.sin(theta);
  return new THREE.Vector3(
    -Math.cos(phi) * sinTheta,
    Math.cos(theta),
    Math.sin(phi) * sinTheta,
  );
}

function angularDist(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const va = latLonToUnit(a.lat, a.lon);
  const vb = latLonToUnit(b.lat, b.lon);
  return Math.acos(Math.max(-1, Math.min(1, va.dot(vb))));
}

for (const wp of WAYPOINTS) {
  ADJ.set(wp.id, []);
}
for (const [u, v] of EDGES) {
  const wu = WP_MAP.get(u);
  const wv = WP_MAP.get(v);
  if (!wu || !wv) continue;
  const w = angularDist(wu, wv);
  ADJ.get(u)!.push({ to: v, weight: w });
  ADJ.get(v)!.push({ to: u, weight: w });
}

function findNearestWaypoint(lat: number, lon: number): OceanWaypoint {
  let best = WAYPOINTS[0];
  let bestD = Infinity;
  for (const wp of WAYPOINTS) {
    const d = angularDist({ lat, lon }, wp);
    if (d < bestD) {
      bestD = d;
      best = wp;
    }
  }
  return best;
}

function shortestSeaPath(startId: string, endId: string): OceanWaypoint[] {
  if (startId === endId) {
    const wp = WP_MAP.get(startId);
    return wp ? [wp] : [];
  }

  const dist = new Map<string, number>();
  const prev = new Map<string, string | null>();
  const visited = new Set<string>();

  for (const wp of WAYPOINTS) {
    dist.set(wp.id, Infinity);
    prev.set(wp.id, null);
  }
  dist.set(startId, 0);

  while (visited.size < WAYPOINTS.length) {
    let cur: string | null = null;
    let curD = Infinity;
    for (const [id, d] of dist) {
      if (!visited.has(id) && d < curD) {
        curD = d;
        cur = id;
      }
    }
    if (!cur || cur === endId) break;
    visited.add(cur);

    for (const edge of ADJ.get(cur) ?? []) {
      if (visited.has(edge.to)) continue;
      const nd = curD + edge.weight;
      if (nd < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, nd);
        prev.set(edge.to, cur);
      }
    }
  }

  const path: OceanWaypoint[] = [];
  let step: string | null = endId;
  while (step) {
    const wp = WP_MAP.get(step);
    if (wp) path.push(wp);
    step = prev.get(step) ?? null;
  }
  path.reverse();
  return path;
}

/**
 * Generates a smooth surface-hugging spherical Catmull-Rom corridor curve
 * routed through real ocean basins & straits so lines weave around continents
 * rather than stabbing inland in straight chords.
 */
export function buildOceanCorridorCurve(
  fromLat: number,
  fromLon: number,
  toLat: number,
  toLon: number,
  strandOffsetRad = 0,
  sampleCount = 64,
  useSeaRouting = true,
): { points: THREE.Vector3[]; arcLengthRad: number } {
  const startVec = latLonToUnit(fromLat, fromLon);
  const endVec = latLonToUnit(toLat, toLon);
  const directAngle = Math.acos(Math.max(-0.9999, Math.min(0.9999, startVec.dot(endVec))));

  const controlPts: THREE.Vector3[] = [startVec.clone()];

  const wpStart = findNearestWaypoint(fromLat, fromLon);
  const wpEnd = findNearestWaypoint(toLat, toLon);
  const nearOcean =
    angularDist({ lat: fromLat, lon: fromLon }, wpStart) < 0.25 &&
    angularDist({ lat: toLat, lon: toLon }, wpEnd) < 0.25;

  if (useSeaRouting && directAngle > 0.16 && nearOcean) {
    const seaHops = shortestSeaPath(wpStart.id, wpEnd.id);

    // Drop first/last waypoint if node is very close to it or would double back
    const filtered = seaHops.filter((wp, idx) => {
      if (idx === 0 && angularDist({ lat: fromLat, lon: fromLon }, wp) < 0.04) return false;
      if (idx === seaHops.length - 1 && angularDist({ lat: toLat, lon: toLon }, wp) < 0.04) {
        return false;
      }
      return true;
    });

    for (const wp of filtered) {
      const v = latLonToUnit(wp.lat, wp.lon);
      if (v.distanceTo(controlPts[controlPts.length - 1]) > 0.03) {
        controlPts.push(v);
      }
    }
  } else if (directAngle > 0.05) {
    // Gentle mid-ocean arc curve for short coastal links
    const mid = startVec.clone().add(endVec).normalize();
    const perp = new THREE.Vector3().crossVectors(startVec, endVec);
    if (perp.lengthSq() > 1e-6) {
      perp.normalize();
      mid.addScaledVector(perp, Math.sin(fromLat + toLon) * 0.025).normalize();
    }
    controlPts.push(mid);
  }

  if (endVec.distanceTo(controlPts[controlPts.length - 1]) > 0.02) {
    controlPts.push(endVec.clone());
  } else {
    controlPts[controlPts.length - 1] = endVec.clone();
  }

  const spline = new THREE.CatmullRomCurve3(controlPts, false, 'centripetal', 0.45);
  const sampled: THREE.Vector3[] = [];
  let totalAngle = 0;

  for (let i = 0; i <= sampleCount; i += 1) {
    const t = i / sampleCount;
    const p = spline.getPoint(t).normalize();

    // Apply subtle bundled lateral separation along local tangent normal, tapering to 0 at endpoints
    if (Math.abs(strandOffsetRad) > 1e-6) {
      const tangent = spline.getTangent(t).normalize();
      const side = new THREE.Vector3().crossVectors(p, tangent);
      if (side.lengthSq() > 1e-6) {
        side.normalize();
        const env = Math.sin(t * Math.PI);
        p.addScaledVector(side, strandOffsetRad * env).normalize();
      }
    }

    const r = 1.0022 + Math.sin(t * Math.PI) * 0.0042;
    p.multiplyScalar(r);

    if (sampled.length > 0) {
      totalAngle += sampled[sampled.length - 1].clone().normalize().angleTo(p.clone().normalize());
    }
    sampled.push(p);
  }

  return { points: sampled, arcLengthRad: Math.max(0.05, totalAngle) };
}
