import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { ARENA_CONFIG } from "../config/arena";

export const TWO_PI = Math.PI * 2;
export const { a: SHAPE_A, b: SHAPE_B, n: SHAPE_N } = ARENA_CONFIG.shape;

/** Sample a superellipse point offset outward by d. */
export function superellipse(theta, d = 0) {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const exp = 2 / SHAPE_N;
  return [
    (SHAPE_A + d) * Math.sign(c) * Math.pow(Math.abs(c), exp),
    (SHAPE_B + d) * Math.sign(s) * Math.pow(Math.abs(s), exp),
  ];
}

const ARC_TABLE = (() => {
  const M = 4096;
  const th = new Float64Array(M + 1);
  const len = new Float64Array(M + 1);
  let prev = superellipse(0);
  let total = 0;
  for (let i = 1; i <= M; i++) {
    const t = (i / M) * TWO_PI;
    const p = superellipse(t);
    total += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    th[i] = t;
    len[i] = total;
    prev = p;
  }
  return { th, len, total, M };
})();

/** Map normalized perimeter fraction [0..1] to superellipse angle. */
export function angleAtFraction(u) {
  const whole = Math.floor(u);
  const target = (u - whole) * ARC_TABLE.total;
  let lo = 0;
  let hi = ARC_TABLE.M;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (ARC_TABLE.len[mid] < target) lo = mid;
    else hi = mid;
  }
  const alpha =
    (target - ARC_TABLE.len[lo]) /
    (ARC_TABLE.len[hi] - ARC_TABLE.len[lo] || 1);
  return whole * TWO_PI + ARC_TABLE.th[lo] + alpha * (ARC_TABLE.th[hi] - ARC_TABLE.th[lo]);
}

export function perimeterAngles(count) {
  const out = [];
  for (let i = 0; i <= count; i++) out.push(angleAtFraction(i / count));
  return out;
}

function inwardNormal(pos, tangent) {
  let nx = -tangent[1];
  let nz = tangent[0];
  if (nx * -pos[0] + nz * -pos[1] < 0) {
    nx = -nx;
    nz = -nz;
  }
  const len = Math.hypot(nx, nz) || 1;
  return [nx / len, nz / len];
}

function distributeSeatsAlongRow(t0, t1, d, spacing, margin) {
  const pts = [];
  const cum = [0];
  for (let i = 0; i <= 72; i++) {
    pts.push(superellipse(t0 + ((t1 - t0) * i) / 72, d));
  }
  for (let i = 1; i <= 72; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const usable = cum[72] - 2 * margin;
  const count = Math.max(0, Math.floor(usable / spacing));
  const start = margin + (usable - count * spacing) / 2 + spacing / 2;
  const result = [];
  let cursor = 1;
  for (let i = 0; i < count; i++) {
    const s = start + i * spacing;
    while (cursor < 72 && cum[cursor] < s) cursor++;
    const ratio = (s - cum[cursor - 1]) / (cum[cursor] - cum[cursor - 1] || 1);
    const a = pts[cursor - 1];
    const b = pts[cursor];
    const p = [a[0] + (b[0] - a[0]) * ratio, a[1] + (b[1] - a[1]) * ratio];
    const tan = [b[0] - a[0], b[1] - a[1]];
    result.push({ p, n: inwardNormal(p, tan) });
  }
  return result;
}

export function rowOffset(tier, rowIdx) {
  return tier.d0 + rowIdx * tier.rowDepth;
}

export function rowElevation(tier, rowIdx) {
  return tier.y0 + rowIdx * tier.rise;
}

function categoryForSection(tier, x, z) {
  if (tier.kind === "suite") return "P";
  const deg = (Math.atan2(Math.abs(z) / SHAPE_B, Math.abs(x) / SHAPE_A) * 180) / Math.PI;
  if (tier.id === "lower") {
    return deg > 58 ? "1" : deg > 30 ? "2" : "3";
  }
  return deg > 48 ? "4" : "5";
}

function buildArenaLayout() {
  const sections = [];
  const rawSeats = [];
  const sectionsByTier = {};

  ARENA_CONFIG.tiers.forEach((tier, tierIdx) => {
    sectionsByTier[tier.id] = [];
    const nSec = tier.sections;
    const baseOffset = 0.25;

    for (let sIdx = 0; sIdx < nSec; sIdx++) {
      const u = baseOffset + sIdx / nSec;
      let t0 = angleAtFraction(u - 0.5 / nSec);
      let t1 = angleAtFraction(u + 0.5 / nSec);
      const tc = angleAtFraction(u);
      if (t1 < t0) t1 += TWO_PI;

      const secId =
        tier.kind === "suite"
          ? `${tier.prefix}${sIdx + 1}`
          : `${tier.prefix}${String(sIdx + 1).padStart(2, "0")}`;

      const midRow = (tier.rows - 1) / 2;
      const midPt = superellipse(tc, rowOffset(tier, midRow) + tier.rowDepth / 2);
      const frontPt = superellipse(tc, rowOffset(tier, 0));
      const eps = 0.002;
      const pMinus = superellipse(tc - eps, 0);
      const pPlus = superellipse(tc + eps, 0);
      const normal = inwardNormal(midPt, [pPlus[0] - pMinus[0], pPlus[1] - pMinus[1]]);

      const section = {
        idx: sections.length,
        id: secId,
        tier: tier.id,
        tierIdx,
        kind: tier.kind,
        t0,
        t1,
        tc,
        rows: [],
        center: [midPt[0], rowElevation(tier, midRow) + 0.6, midPt[1]],
        front: [frontPt[0], rowElevation(tier, 0), frontPt[1]],
        normal,
        cat: categoryForSection(tier, midPt[0], midPt[1]),
        seatStart: rawSeats.length,
        seatCount: 0,
      };

      for (let r = 0; r < tier.rows; r++) {
        const d = rowOffset(tier, r) + tier.rowDepth * (tier.kind === "suite" ? 0.55 : 0.6);
        const y = rowElevation(tier, r);
        const rowSeats = distributeSeatsAlongRow(t0, t1, d, tier.seatSpacing, tier.aisle / 2);
        const rowStart = rawSeats.length;

        rowSeats.forEach((seat, seatIdx) => {
          rawSeats.push({
            x: seat.p[0],
            y,
            z: seat.p[1],
            yaw: Math.atan2(seat.n[0], seat.n[1]),
            sec: section.idx,
            row: r + 1,
            num: seatIdx + 1,
            style: tier.seatStyle,
          });
        });

        section.rows.push({ row: r + 1, start: rowStart, count: rowSeats.length });
      }

      section.seatCount = rawSeats.length - section.seatStart;
      sections.push(section);
      sectionsByTier[tier.id].push(section);
    }
  });

  const count = rawSeats.length;
  const seats = {
    count,
    x: new Float32Array(count),
    y: new Float32Array(count),
    z: new Float32Array(count),
    yaw: new Float32Array(count),
    sec: new Uint16Array(count),
    row: new Uint8Array(count),
    num: new Uint16Array(count),
    suite: new Uint8Array(count),
  };

  rawSeats.forEach((s, idx) => {
    seats.x[idx] = s.x;
    seats.y[idx] = s.y;
    seats.z[idx] = s.z;
    seats.yaw[idx] = s.yaw;
    seats.sec[idx] = s.sec;
    seats.row[idx] = s.row;
    seats.num[idx] = s.num;
    seats.suite[idx] = s.style === "suite" ? 1 : 0;
  });

  return { sections, seats, sectionsByTier };
}

export const ARENA_LAYOUT = buildArenaLayout();

const RING_SEGMENTS = 360;
const RING_ANGLES = perimeterAngles(RING_SEGMENTS);

class QuadMeshBuilder {
  constructor() {
    this.pos = [];
    this.uv = [];
  }

  quad(a, b, c, d, uv = [0, 0, 1, 0, 1, 1, 0, 1]) {
    this.pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    this.uv.push(uv[0], uv[1], uv[2], uv[3], uv[4], uv[5], uv[0], uv[1], uv[4], uv[5], uv[6], uv[7]);
  }

  build() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    geo.computeVertexNormals();
    return geo;
  }
}

const pt3 = (theta, d, y) => {
  const p = superellipse(theta, d);
  return [p[0], y, p[1]];
};

function addRingFloor(builder, dInner, dOuter, y, angles = RING_ANGLES) {
  for (let i = 0; i < angles.length - 1; i++) {
    const t0 = angles[i];
    const t1 = angles[i + 1];
    builder.quad(pt3(t0, dInner, y), pt3(t0, dOuter, y), pt3(t1, dOuter, y), pt3(t1, dInner, y));
  }
}

function addRingWall(builder, d, y0, y1, inward = true, angles = RING_ANGLES, tileLen = null) {
  let acc = 0;
  for (let i = 0; i < angles.length - 1; i++) {
    const t0 = angles[i];
    const t1 = angles[i + 1];
    const p0 = pt3(t0, d, 0);
    const p1 = pt3(t1, d, 0);
    const segLen = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
    const u0 = tileLen ? acc / tileLen : 0;
    const u1 = tileLen ? (acc + segLen) / tileLen : 1;
    acc += segLen;
    if (inward) {
      builder.quad(pt3(t0, d, y0), pt3(t1, d, y0), pt3(t1, d, y1), pt3(t0, d, y1), [u0, 0, u1, 0, u1, 1, u0, 1]);
    } else {
      builder.quad(pt3(t1, d, y0), pt3(t0, d, y0), pt3(t0, d, y1), pt3(t1, d, y1), [u1, 0, u0, 0, u0, 1, u1, 1]);
    }
  }
}

function ringPerimeter(d) {
  let total = 0;
  for (let i = 0; i < RING_ANGLES.length - 1; i++) {
    const a = superellipse(RING_ANGLES[i], d);
    const b = superellipse(RING_ANGLES[i + 1], d);
    total += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return total;
}

export function buildTierGeometry(tier, opts = {}) {
  const b = new QuadMeshBuilder();
  for (let r = 0; r < tier.rows; r++) {
    const d0 = rowOffset(tier, r);
    const d1 = rowOffset(tier, r + 1);
    const y = rowElevation(tier, r);
    addRingFloor(b, d0, d1, y);
    if (r < tier.rows - 1) addRingWall(b, d1, y, rowElevation(tier, r + 1));
  }
  if (opts.backWalk) {
    addRingFloor(b, rowOffset(tier, tier.rows), rowOffset(tier, tier.rows) + opts.backWalk, rowElevation(tier, tier.rows - 1));
  }
  return b.build();
}

export function buildStructureGeometry([lower, suite, upper]) {
  const b = new QuadMeshBuilder();
  const yLowerTop = rowElevation(lower, lower.rows - 1);
  const dLowerEnd = rowOffset(lower, lower.rows);
  addRingFloor(b, dLowerEnd, suite.d0, yLowerTop);
  addRingWall(b, suite.d0, yLowerTop, suite.y0);

  const dSuiteEnd = rowOffset(suite, suite.rows);
  const ySuiteTop = rowElevation(suite, suite.rows - 1);
  addRingFloor(b, dSuiteEnd, dSuiteEnd + 0.2, ySuiteTop);
  addRingWall(b, dSuiteEnd + 0.2, ySuiteTop, upper.y0 - 1);
  addRingFloor(b, dSuiteEnd + 0.2, upper.d0, upper.y0 - 1);

  const dUpperEnd = rowOffset(upper, upper.rows);
  const yUpperTop = rowElevation(upper, upper.rows - 1);
  addRingFloor(b, dUpperEnd, dUpperEnd + 1.6, yUpperTop);
  addRingWall(b, dUpperEnd + 1.6, yUpperTop, yUpperTop + 3.2);
  addRingWall(b, lower.d0 - 0.02, 0, lower.y0);
  return b.build();
}

export function buildRibbonGeometry(d, y0, y1, repeatLen = 1) {
  const b = new QuadMeshBuilder();
  const len = ringPerimeter(d);
  addRingWall(b, d, y0, y1, true, RING_ANGLES, repeatLen);
  const geo = b.build();
  geo.userData.length = len;
  return geo;
}

export function buildRoofGeometry(dOuter, y) {
  const b = new QuadMeshBuilder();
  for (let i = 0; i < RING_ANGLES.length - 1; i++) {
    const t0 = RING_ANGLES[i];
    const t1 = RING_ANGLES[i + 1];
    b.quad(pt3(t0, dOuter, y), [0, y, 0], [0, y, 0], pt3(t1, dOuter, y));
  }
  return b.build();
}

export function buildGlassRingGeometry(d, y0, y1) {
  const b = new QuadMeshBuilder();
  addRingWall(b, d, y0, y1, true);
  addRingWall(b, d, y0, y1, false);
  return b.build();
}

export function buildSuitePartitionsGeometry(suiteTier) {
  const parts = [];
  const n = suiteTier.sections;
  for (let i = 0; i < n; i++) {
    const t = angleAtFraction(0.25 + (i + 0.5) / n);
    const pIn = superellipse(t, suiteTier.d0 + 0.05);
    const pOut = superellipse(t, rowOffset(suiteTier, suiteTier.rows));
    const len = Math.hypot(pOut[0] - pIn[0], pOut[1] - pIn[1]);
    const box = new THREE.BoxGeometry(0.08, 1.3, len);
    const m = new THREE.Matrix4();
    const yaw = Math.atan2(pOut[0] - pIn[0], pOut[1] - pIn[1]);
    m.makeRotationY(yaw);
    m.setPosition((pIn[0] + pOut[0]) / 2, suiteTier.y0 + 0.65 + suiteTier.rise / 2, (pIn[1] + pOut[1]) / 2);
    box.applyMatrix4(m);
    parts.push(box);
  }
  return mergeGeometries(parts);
}

export function buildSectionOverlayGeometry(sec, tier, yOffset = 0.7) {
  const pos = [];
  const idx = [];
  const rows = tier.rows;
  for (let r = 0; r <= rows; r++) {
    const d = rowOffset(tier, r);
    const y = rowElevation(tier, Math.min(r, rows - 1)) + yOffset + (r === rows ? tier.rise * 0.5 : 0);
    for (let c = 0; c <= 24; c++) {
      const t = sec.t0 + ((sec.t1 - sec.t0) * c) / 24;
      pos.push(...pt3(t, d, y));
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < 24; c++) {
      const a = r * 25 + c;
      const b = a + 1;
      const d = a + 25;
      const e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const outline = [];
  for (let c = 0; c <= 24; c++) outline.push(pos.slice(c * 3, c * 3 + 3));
  for (let r = 1; r <= rows; r++) outline.push(pos.slice((r * 25 + 24) * 3, (r * 25 + 24) * 3 + 3));
  for (let c = 23; c >= 0; c--) outline.push(pos.slice((rows * 25 + c) * 3, (rows * 25 + c) * 3 + 3));
  for (let r = rows - 1; r >= 0; r--) outline.push(pos.slice(r * 25 * 3, r * 25 * 3 + 3));
  geo.userData.outline = outline.map((p) => new THREE.Vector3(p[0], p[1] + 0.05, p[2]));
  return geo;
}

function xform(geo, x, y, z, rx = 0) {
  geo.rotateX(rx);
  geo.translate(x, y, z);
  return geo;
}

export function buildStandardSeatGeometry(segments = 2) {
  const shell = mergeGeometries([
    xform(new RoundedBoxGeometry(0.47, 0.075, 0.43, segments, 0.03), 0, 0.45, 0.05, -0.05),
    xform(new RoundedBoxGeometry(0.47, 0.5, 0.07, segments, 0.03), 0, 0.76, -0.19, -0.2),
  ]);
  const frame = mergeGeometries([
    xform(new THREE.BoxGeometry(0.045, 0.035, 0.36), -0.262, 0.64, 0),
    xform(new THREE.BoxGeometry(0.045, 0.035, 0.36), 0.262, 0.64, 0),
    xform(new THREE.BoxGeometry(0.04, 0.64, 0.05), -0.262, 0.32, -0.12),
    xform(new THREE.BoxGeometry(0.04, 0.64, 0.05), 0.262, 0.32, -0.12),
  ]);
  return { shell, frame };
}

export function buildSuiteSeatGeometry(segments = 2) {
  const shell = mergeGeometries([
    xform(new RoundedBoxGeometry(0.6, 0.15, 0.56, segments, 0.06), 0, 0.46, 0.04),
    xform(new RoundedBoxGeometry(0.6, 0.6, 0.15, segments, 0.07), 0, 0.84, -0.25, -0.12),
    xform(new RoundedBoxGeometry(0.1, 0.24, 0.56, segments, 0.04), -0.35, 0.6, 0),
    xform(new RoundedBoxGeometry(0.1, 0.24, 0.56, segments, 0.04), 0.35, 0.6, 0),
  ]);
  const frame = mergeGeometries([xform(new THREE.BoxGeometry(0.66, 0.36, 0.5), 0, 0.2, 0)]);
  return { shell, frame };
}

export function buildFarSeatGeometry() {
  return mergeGeometries([
    xform(new THREE.BoxGeometry(0.47, 0.08, 0.43), 0, 0.45, 0.05),
    xform(new THREE.BoxGeometry(0.47, 0.5, 0.07), 0, 0.76, -0.19, -0.2),
  ]);
}
