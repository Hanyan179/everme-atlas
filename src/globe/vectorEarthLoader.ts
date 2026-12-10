import * as THREE from 'three';

export interface VectorEarthData {
  land: Array<Array<[number, number]>>;
  lakes: Array<Array<[number, number]>>;
  rivers: Array<Array<[number, number]>>;
  coastalSparks: Array<[number, number]>;
}

export interface VectorMiniMapGeometry {
  landPath: string;
  coastPath: string;
  riversPath: string;
  centerLat: number;
  centerLon: number;
  spanLat: number;
  spanLon: number;
}

let cachedEarthData: VectorEarthData | null = null;
let loadPromise: Promise<VectorEarthData> | null = null;

/**
 * Augments dataset coastal sparks up to ~920 coastal harbor points
 * directly along Natural Earth vector coastlines for dense luminous shoreline texture.
 */
function buildDenseCoastalSparks(data: VectorEarthData, targetCount = 920): Array<[number, number]> {
  const seen = new Set<string>();
  const sparks: Array<[number, number]> = [];

  const pushPt = (lon: number, lat: number) => {
    if (lat < -56 || lat > 72) return;
    const key = `${Math.round(lon * 2)}:${Math.round(lat * 2)}`;
    if (seen.has(key)) return;
    seen.add(key);
    sparks.push([lon, lat]);
  };

  for (const [lon, lat] of data.coastalSparks) {
    pushPt(lon, lat);
  }

  // Deterministic pseudo-random stride along landmass perimeter rings
  let strideAcc = 0;
  for (let rIdx = 0; rIdx < data.land.length && sparks.length < targetCount; rIdx += 1) {
    const ring = data.land[rIdx];
    if (ring.length < 6) continue;
    const step = ring.length > 180 ? Math.max(3, Math.floor(ring.length / 36)) : Math.max(2, Math.floor(ring.length / 8));
    for (let i = 0; i < ring.length && sparks.length < targetCount; i += step) {
      strideAcc = (strideAcc + 13) % 17;
      if (strideAcc < 12) {
        pushPt(ring[i][0], ring[i][1]);
      }
    }
  }

  return sparks;
}

export async function loadVectorEarthData(
  url = '/geo/earth-50m.json',
): Promise<VectorEarthData> {
  if (cachedEarthData) return cachedEarthData;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Failed to load vector earth data (${res.status})`);
    }
    const raw = (await res.json()) as VectorEarthData;
    const denseSparks = buildDenseCoastalSparks(raw, 920);
    cachedEarthData = {
      ...raw,
      coastalSparks: denseSparks,
    };
    return cachedEarthData;
  })();

  return loadPromise;
}

/**
 * Rasterizes crisp Natural Earth 1:50m vector land & lake polygons onto
 * a 4096x2048 CanvasTexture mask (R=255 for land, 0 for ocean/lakes).
 * Zero JPEG blur, zero political boundaries.
 */
export function buildVectorLandTexture(data: VectorEarthData): THREE.CanvasTexture {
  const width = 4096;
  const height = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  const toX = (lon: number) => ((lon + 180) / 360) * width;
  const toY = (lat: number) => ((90 - lat) / 180) * height;

  // Fill continents & islands
  ctx.fillStyle = '#ffffff';
  for (const ring of data.land) {
    if (ring.length < 3) continue;
    ctx.beginPath();
    ctx.moveTo(toX(ring[0][0]), toY(ring[0][1]));
    for (let i = 1; i < ring.length; i += 1) {
      ctx.lineTo(toX(ring[i][0]), toY(ring[i][1]));
    }
    ctx.closePath();
    ctx.fill();
  }

  // Punch out major lakes & inland seas cleanly
  ctx.fillStyle = '#000000';
  for (const ring of data.lakes) {
    if (ring.length < 3) continue;
    ctx.beginPath();
    ctx.moveTo(toX(ring[0][0]), toY(ring[0][1]));
    for (let i = 1; i < ring.length; i += 1) {
      ctx.lineTo(toX(ring[i][0]), toY(ring[i][1]));
    }
    ctx.closePath();
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = true;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

type Pt2 = [number, number];

function clipPolygonRect(
  poly: Pt2[],
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
): Pt2[] {
  const clipEdge = (
    pts: Pt2[],
    inside: (p: Pt2) => boolean,
    intersect: (a: Pt2, b: Pt2) => Pt2,
  ): Pt2[] => {
    if (pts.length === 0) return [];
    const out: Pt2[] = [];
    let prev = pts[pts.length - 1];
    let prevIn = inside(prev);
    for (let i = 0; i < pts.length; i += 1) {
      const cur = pts[i];
      const curIn = inside(cur);
      if (curIn) {
        if (!prevIn) out.push(intersect(prev, cur));
        out.push(cur);
      } else if (prevIn) {
        out.push(intersect(prev, cur));
      }
      prev = cur;
      prevIn = curIn;
    }
    return out;
  };

  let res = clipEdge(
    poly,
    (p) => p[0] >= xMin,
    (a, b) => {
      const t = (xMin - a[0]) / (b[0] - a[0] || 1e-6);
      return [xMin, a[1] + t * (b[1] - a[1])];
    },
  );
  res = clipEdge(
    res,
    (p) => p[0] <= xMax,
    (a, b) => {
      const t = (xMax - a[0]) / (b[0] - a[0] || 1e-6);
      return [xMax, a[1] + t * (b[1] - a[1])];
    },
  );
  res = clipEdge(
    res,
    (p) => p[1] >= yMin,
    (a, b) => {
      const t = (yMin - a[1]) / (b[1] - a[1] || 1e-6);
      return [a[0] + t * (b[0] - a[0]), yMin];
    },
  );
  res = clipEdge(
    res,
    (p) => p[1] <= yMax,
    (a, b) => {
      const t = (yMax - a[1]) / (b[1] - a[1] || 1e-6);
      return [a[0] + t * (b[0] - a[0]), yMax];
    },
  );
  return res;
}

function fmtPath(pts: Pt2[], closed: boolean): string {
  if (pts.length < (closed ? 3 : 2)) return '';
  let d = `M${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 1; i < pts.length; i += 1) {
    d += `L${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)}`;
  }
  if (closed) d += 'Z';
  return d;
}

/**
 * Extracts crisp clipped Natural Earth vector land/coastline/river SVG paths
 * inside a 100 x 66 viewport centered on (centerLat, centerLon).
 */
export function extractVectorMiniMap(
  data: VectorEarthData | null,
  centerLat: number,
  centerLon: number,
  spanLat = 16,
  explicitSpanLon?: number,
): VectorMiniMapGeometry {
  const viewW = 100;
  const viewH = 66;
  const cosLat = Math.max(0.32, Math.cos((centerLat * Math.PI) / 180));
  const spanLon = explicitSpanLon ?? (spanLat * (viewW / viewH)) / cosLat;

  if (!data) {
    return { landPath: '', coastPath: '', riversPath: '', centerLat, centerLon, spanLat, spanLon };
  }

  const projectPt = (lon: number, lat: number, shift: number): Pt2 => {
    const x = 50 + ((lon + shift - centerLon) / spanLon) * viewW;
    const y = 33 - ((lat - centerLat) / spanLat) * viewH;
    return [x, y];
  };

  const margin = 8;
  const xMin = -margin;
  const xMax = viewW + margin;
  const yMin = -margin;
  const yMax = viewH + margin;

  const landParts: string[] = [];
  const coastParts: string[] = [];
  const riverParts: string[] = [];

  const processRing = (ring: Array<[number, number]>, target: string[], addOutline: boolean) => {
    if (ring.length < 4) return;
    // Skip Antarctica's -180..+180 south-pole closing line jump
    for (let i = 1; i < ring.length; i += 1) {
      if (Math.abs(ring[i][0] - ring[i - 1][0]) > 120) return;
    }

    for (const shift of [0, -360, 360]) {
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      const projected: Pt2[] = [];

      for (let i = 0; i < ring.length - 1; i += 1) {
        const pt = projectPt(ring[i][0], ring[i][1], shift);
        if (pt[0] < minX) minX = pt[0];
        if (pt[0] > maxX) maxX = pt[0];
        if (pt[1] < minY) minY = pt[1];
        if (pt[1] > maxY) maxY = pt[1];
        projected.push(pt);
      }

      if (maxX < xMin || minX > xMax || maxY < yMin || minY > yMax) continue;

      const clipped = clipPolygonRect(projected, xMin, xMax, yMin, yMax);
      if (clipped.length >= 3) {
        target.push(fmtPath(clipped, true));
      }

      if (addOutline) {
        for (let i = 0; i < ring.length - 1; i += 1) {
          const a = projectPt(ring[i][0], ring[i][1], shift);
          const b = projectPt(ring[i + 1][0], ring[i + 1][1], shift);
          if (
            (a[0] < xMin && b[0] < xMin) ||
            (a[0] > xMax && b[0] > xMax) ||
            (a[1] < yMin && b[1] < yMin) ||
            (a[1] > yMax && b[1] > yMax)
          ) {
            continue;
          }
          coastParts.push(`M${a[0].toFixed(2)} ${a[1].toFixed(2)}L${b[0].toFixed(2)} ${b[1].toFixed(2)}`);
        }
      }
    }
  };

  for (const ring of data.land) {
    processRing(ring, landParts, true);
  }

  for (const ring of data.rivers) {
    if (ring.length < 2) continue;
    for (const shift of [0, -360, 360]) {
      let segStr = '';
      for (let i = 0; i < ring.length - 1; i += 1) {
        if (Math.abs(ring[i + 1][0] - ring[i][0]) > 120) continue;
        const a = projectPt(ring[i][0], ring[i][1], shift);
        const b = projectPt(ring[i + 1][0], ring[i + 1][1], shift);
        if (
          (a[0] < xMin && b[0] < xMin) ||
          (a[0] > xMax && b[0] > xMax) ||
          (a[1] < yMin && b[1] < yMin) ||
          (a[1] > yMax && b[1] > yMax)
        ) {
          continue;
        }
        segStr += `M${a[0].toFixed(2)} ${a[1].toFixed(2)}L${b[0].toFixed(2)} ${b[1].toFixed(2)}`;
      }
      if (segStr) riverParts.push(segStr);
    }
  }

  return {
    landPath: landParts.join(''),
    coastPath: coastParts.join(''),
    riversPath: riverParts.join(''),
    centerLat,
    centerLon,
    spanLat,
    spanLon,
  };
}

/**
 * Computes a framing bounding window for an ocean corridor arc (handling antimeridian wrap).
 */
export function extractVectorRouteMiniMap(
  data: VectorEarthData | null,
  fromLat: number,
  fromLon: number,
  toLat: number,
  toLon: number,
): VectorMiniMapGeometry {
  const rawDeltaLon = ((((toLon - fromLon + 540) % 360) + 360) % 360) - 180;
  const centerLon = ((((fromLon + rawDeltaLon * 0.5 + 180) % 360) + 360) % 360) - 180;
  const centerLat = Math.max(-55, Math.min(62, (fromLat + toLat) * 0.5));
  const cosLat = Math.max(0.38, Math.cos((centerLat * Math.PI) / 180));
  const rawSpanLat = Math.abs(toLat - fromLat) * 1.65;
  const rawSpanLon = Math.abs(rawDeltaLon) * 1.48;
  const spanLat = Math.max(20, Math.min(82, Math.max(rawSpanLat, (rawSpanLon * cosLat) / (100 / 66))));
  const spanLon = Math.max(30, Math.min(175, Math.max(rawSpanLon, (spanLat * (100 / 66)) / cosLat)));
  return extractVectorMiniMap(data, centerLat, centerLon, spanLat, spanLon);
}
