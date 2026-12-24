import * as THREE from 'three';
import { SOIL_PROFILES } from './units.js';

// Uniform world scale: 1 scene unit === 2 ft (diorama slab 54 units wide = 108 ft bore span)
export const FT_PER_UNIT = 2.0;
export const UNITS_PER_FT = 0.5;
export const BORE_HALF_SPAN_UNITS = 21.0; // entry at -21, exit at +21 (84 ft horizontal crossing)
export const MIN_BEND_LIMIT_FT = 45; // conceptual HDPE/steel product pipe bend radius threshold for this scaled crossing

export const CROSSING_UTILITIES = [
  { id: 'gas',   name: 'Gas Main',   color: '#F0B830', x: -4.8, y: -3.0, r: 0.42 }, // 6 ft deep
  { id: 'water', name: 'Water Main', color: '#358CE0', x:  5.2, y: -4.0, r: 0.52 }, // 8 ft deep
];

/**
 * Computes a smooth, symmetric HDD bore profile curve (entry -> transition -> tangent -> exit)
 * plus engineering telemetry: min bend radius (ft), conceptual limit mud pressure (psi),
 * frac-out risk, and clearance gap to crossing subsurface utilities (ft).
 */
export function computeBoreProfile(state, outPoints, sampleCount = 48) {
  const targetY = -state.coverFt * UNITS_PER_FT;
  const entryRad = THREE.MathUtils.degToRad(state.entryAngleDeg);
  const tanEntry = Math.tan(entryRad);

  // Control points shape an authentic catenary-like HDD profile (steep entry/exit, flat road crossing)
  const x0 = -BORE_HALF_SPAN_UNITS;
  const x3 = BORE_HALF_SPAN_UNITS;
  const slopeSpan = Math.min(13.5, Math.max(4.5, Math.abs(targetY) / Math.max(0.18, tanEntry)));

  const p0 = new THREE.Vector3(x0, 0.0, 0.0);
  const p1 = new THREE.Vector3(x0 + slopeSpan * 0.85, targetY * 1.12, 0.0);
  const p2 = new THREE.Vector3(x3 - slopeSpan * 0.85, targetY * 1.12, 0.0);
  const p3 = new THREE.Vector3(x3, 0.0, 0.0);

  const curve = new THREE.CubicBezierCurve3(p0, p1, p2, p3);
  outPoints.length = 0;
  for (let i = 0; i <= sampleCount; i++) {
    outPoints.push(curve.getPoint(i / sampleCount));
  }

  // Evaluate discrete minimum bend radius (ft) along sampled bore points
  let minRadiusFt = Infinity;
  let minRadiusPt = outPoints[0];
  for (let i = 1; i < outPoints.length - 1; i++) {
    const a = outPoints[i - 1];
    const b = outPoints[i];
    const c = outPoints[i + 1];
    const ab = a.distanceTo(b);
    const bc = b.distanceTo(c);
    const ca = c.distanceTo(a);
    const s = 0.5 * (ab + bc + ca);
    const areaSq = Math.max(0, s * (s - ab) * (s - bc) * (s - ca));
    const area = Math.sqrt(areaSq);
    if (area > 1e-6) {
      const rUnits = (ab * bc * ca) / (4 * area);
      const rFt = rUnits * FT_PER_UNIT;
      if (rFt < minRadiusFt) {
        minRadiusFt = rFt;
        minRadiusPt = b;
      }
    }
  }

  // Evaluate minimum gap to crossing gas/water mains (ft)
  let minUtilGapFt = Infinity;
  let nearestUtil = CROSSING_UTILITIES[0];
  for (let u = 0; u < CROSSING_UTILITIES.length; u++) {
    const util = CROSSING_UTILITIES[u];
    for (let i = 0; i < outPoints.length; i++) {
      const p = outPoints[i];
      const d = Math.hypot(p.x - util.x, p.y - util.y) - util.r - 0.25;
      const dFt = Math.max(0, d * FT_PER_UNIT);
      if (dFt < minUtilGapFt) {
        minUtilGapFt = dFt;
        nearestUtil = util;
      }
    }
  }

  // Conceptual max fluid containment pressure based on effective cover depth under the highway
  const soil = SOIL_PROFILES[state.soilType] || SOIL_PROFILES.mixed;
  const highwayPoints = outPoints.filter((p) => p.x >= -7.5 && p.x <= 7.5);
  const avgCoverUnits = highwayPoints.reduce((acc, p) => acc + Math.abs(p.y), 0) / Math.max(1, highwayPoints.length);
  const effectiveCoverFt = avgCoverUnits * FT_PER_UNIT;
  const maxPressurePsi = Math.max(35, effectiveCoverFt * soil.psiPerFt);

  const isFracOut = state.mudPressurePsi > maxPressurePsi;
  const isBendTight = minRadiusFt < MIN_BEND_LIMIT_FT;
  const isUtilClash = minUtilGapFt <= 0.35;

  // Locate weakest frac-out spot (near highway edge / mid-bore)
  const fracIndex = Math.round(outPoints.length * (state.progress * 0.65 + 0.18));
  const fracOrigin = outPoints[Math.min(outPoints.length - 1, Math.max(4, fracIndex))].clone();
  // Keep frac-out visibly near or under the highway corridor
  if (fracOrigin.x < -7.5) fracOrigin.x = -5.5;
  if (fracOrigin.x > 7.5) fracOrigin.x = 5.5;

  return {
    curve,
    minRadiusFt,
    minRadiusPt,
    minUtilGapFt,
    nearestUtil,
    maxPressurePsi,
    effectiveCoverFt,
    isFracOut,
    isBendTight,
    isUtilClash,
    fracOrigin,
  };
}
