import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ARENA_CONFIG } from "../config/arena";
import {
  ARENA_LAYOUT,
  buildFarSeatGeometry,
  buildStandardSeatGeometry,
  buildSuiteSeatGeometry,
} from "../lib/geometry";
import { getEventInventory } from "../lib/inventory";
import { useArenaStore } from "../store/useArenaStore";

const { seats, sections } = ARENA_LAYOUT;
const CAT_COLORS = Object.fromEntries(ARENA_CONFIG.categories.map((c) => [c.id, new THREE.Color(c.color)]));
const TIER_COLORS = Object.fromEntries(ARENA_CONFIG.tiers.map((t) => [t.id, new THREE.Color(ARENA_CONFIG.brand[t.color])]));

const SEAT_AO = new Float32Array(seats.count);
for (let i = 0; i < seats.count; i++) {
  const dist = Math.hypot(seats.x[i] / 1.15, seats.z[i]);
  SEAT_AO[i] = Math.max(0.5, Math.min(1.15, 1.32 - dist / 62));
}

const NEAR_POOL = 1400;
const tmpMatrix = new THREE.Matrix4();
const tmpQuat = new THREE.Quaternion();
const tmpPos = new THREE.Vector3();
const SCALE_ONE = new THREE.Vector3(1, 1, 1);
const SCALE_SUITE_FAR = new THREE.Vector3(1.3, 1.15, 1.3);
const SCALE_ZERO = new THREE.Vector3(0, 0, 0);
const UP = new THREE.Vector3(0, 1, 0);

function composeSeatMatrix(idx, hidden = false, scaleSuite = false) {
  tmpQuat.setFromAxisAngle(UP, seats.yaw[idx]);
  tmpPos.set(seats.x[idx], seats.y[idx], seats.z[idx]);
  const scale = hidden ? SCALE_ZERO : scaleSuite && seats.suite[idx] ? SCALE_SUITE_FAR : SCALE_ONE;
  return tmpMatrix.compose(tmpPos, tmpQuat, scale);
}

function makeColorizer(state) {
  const inv = getEventInventory(state.eventId);
  const picked = new Set(state.picked);
  const gold = new THREE.Color(ARENA_CONFIG.brand.accent2).multiplyScalar(1.6);
  const white = new THREE.Color("#ffffff").multiplyScalar(1.8);
  const soldCol = new THREE.Color("#2b3140");
  const blockedCol = new THREE.Color("#0d1016");
  const inAmbientMode = state.mode === "seat" || state.mode === "intro";
  const hasFilter = state.cats.length > 0;

  return (idx, out) => {
    const secIdx = seats.sec[idx];
    const sec = sections[secIdx];
    const base = TIER_COLORS[sec.tier];

    if (picked.has(idx)) return out.copy(gold);
    if (idx === state.hoverSeat) return out.copy(white);
    if (inv.blockedSec[secIdx]) return out.copy(blockedCol);
    if (inAmbientMode) return out.copy(base).multiplyScalar(0.35 + 0.65 * SEAT_AO[idx]);

    const matchFilter = !hasFilter || state.cats.includes(sec.cat);
    if (state.mode === "section" && state.sec !== null) {
      return secIdx === state.sec
        ? out.copy(inv.sold[idx] ? soldCol : base).multiplyScalar(inv.sold[idx] ? 1 : 1.35)
        : out.copy(base).multiplyScalar(inv.sold[idx] ? 0.14 : 0.24);
    }

    if (!matchFilter) return out.copy(base).multiplyScalar(0.16);

    out
      .copy(base)
      .multiplyScalar((inv.sold[idx] ? 0.42 : secIdx === state.hoverSec ? 1.5 : 1) * SEAT_AO[idx]);
    if (hasFilter && !inv.sold[idx]) out.lerp(CAT_COLORS[sec.cat], 0.45);
    return out;
  };
}

export function Seats({ detail = 2 }) {
  const farRef = useRef();
  const stdShellRef = useRef();
  const stdFrameRef = useRef();
  const suiteShellRef = useRef();
  const suiteFrameRef = useRef();
  const nearCache = useRef({ std: [], suite: [], set: new Set() });
  const lastFocus = useRef(new THREE.Vector3(1e9, 0, 0));

  const geos = useMemo(
    () => ({
      far: buildFarSeatGeometry(),
      std: buildStandardSeatGeometry(detail),
      suite: buildSuiteSeatGeometry(detail),
    }),
    [detail],
  );

  const mats = useMemo(
    () => ({
      shell: new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0 }),
      frame: new THREE.MeshStandardMaterial({ color: "#1a1d24", roughness: 0.35, metalness: 0.7 }),
      suiteFrame: new THREE.MeshStandardMaterial({ color: "#2a1d18", roughness: 0.6, metalness: 0.1 }),
    }),
    [],
  );

  const repaint = useCallback(() => {
    if (!farRef.current) return;
    const colorOf = makeColorizer(useArenaStore.getState());
    const tmp = new THREE.Color();

    for (let i = 0; i < seats.count; i++) farRef.current.setColorAt(i, colorOf(i, tmp));
    farRef.current.instanceColor.needsUpdate = true;

    const { std, suite } = nearCache.current;
    std.forEach((id, i) => stdShellRef.current.setColorAt(i, colorOf(id, tmp)));
    suite.forEach((id, i) => suiteShellRef.current.setColorAt(i, colorOf(id, tmp)));
    if (std.length) stdShellRef.current.instanceColor.needsUpdate = true;
    if (suite.length) suiteShellRef.current.instanceColor.needsUpdate = true;
  }, []);

  useLayoutEffect(() => {
    for (let i = 0; i < seats.count; i++) farRef.current.setMatrixAt(i, composeSeatMatrix(i, false, true));
    farRef.current.instanceMatrix.needsUpdate = true;
    farRef.current.computeBoundingSphere();
    for (const ref of [stdShellRef, stdFrameRef, suiteShellRef, suiteFrameRef]) ref.current.count = 0;
    repaint();
  }, [repaint]);

  const updateNearSeats = useCallback(
    (center) => {
      const count = seats.count;
      const d2 = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        const dx = seats.x[i] - center.x;
        const dy = seats.y[i] - center.y;
        const dz = seats.z[i] - center.z;
        d2[i] = dx * dx + dy * dy + dz * dz;
      }

      const candidates = [];
      for (let i = 0; i < count; i++) {
        if (d2[i] < 1600) candidates.push(i);
      }
      candidates.sort((a, b) => d2[a] - d2[b]);
      const near = candidates.slice(0, NEAR_POOL);
      const prevSet = nearCache.current.set;
      const nextSet = new Set(near);

      prevSet.forEach((id) => {
        if (!nextSet.has(id)) farRef.current.setMatrixAt(id, composeSeatMatrix(id, false, true));
      });
      nextSet.forEach((id) => {
        if (!prevSet.has(id)) farRef.current.setMatrixAt(id, composeSeatMatrix(id, true));
      });
      farRef.current.instanceMatrix.needsUpdate = true;

      const std = [];
      const suite = [];
      near.forEach((id) => (seats.suite[id] ? suite : std).push(id));

      std.forEach((id, i) => {
        const m = composeSeatMatrix(id);
        stdShellRef.current.setMatrixAt(i, m);
        stdFrameRef.current.setMatrixAt(i, m);
      });
      suite.forEach((id, i) => {
        const m = composeSeatMatrix(id);
        suiteShellRef.current.setMatrixAt(i, m);
        suiteFrameRef.current.setMatrixAt(i, m);
      });

      stdShellRef.current.count = stdFrameRef.current.count = std.length;
      suiteShellRef.current.count = suiteFrameRef.current.count = suite.length;
      for (const ref of [stdShellRef, stdFrameRef, suiteShellRef, suiteFrameRef]) {
        ref.current.instanceMatrix.needsUpdate = true;
      }

      nearCache.current = { std, suite, set: nextSet };
      repaint();
    },
    [repaint],
  );

  const probe = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ camera, controls }) => {
    if (controls && controls.distance > 12) controls.getTarget(probe);
    else probe.copy(camera.position);

    if (probe.distanceToSquared(lastFocus.current) > 9) {
      lastFocus.current.copy(probe);
      updateNearSeats(probe);
    }
  });

  useLayoutEffect(
    () =>
      useArenaStore.subscribe((next, prev) => {
        if (
          next.mode !== prev.mode ||
          next.sec !== prev.sec ||
          next.hoverSeat !== prev.hoverSeat ||
          next.picked !== prev.picked ||
          next.cats !== prev.cats ||
          next.eventId !== prev.eventId ||
          next.hoverSec !== prev.hoverSec
        ) {
          repaint();
        }
      }),
    [repaint],
  );

  return (
    <group>
      <instancedMesh ref={farRef} args={[geos.far, mats.shell, seats.count]} frustumCulled={false} />
      <instancedMesh ref={stdShellRef} args={[geos.std.shell, mats.shell, NEAR_POOL]} frustumCulled={false} />
      <instancedMesh ref={stdFrameRef} args={[geos.std.frame, mats.frame, NEAR_POOL]} frustumCulled={false} />
      <instancedMesh ref={suiteShellRef} args={[geos.suite.shell, mats.shell, NEAR_POOL]} frustumCulled={false} />
      <instancedMesh ref={suiteFrameRef} args={[geos.suite.frame, mats.suiteFrame, NEAR_POOL]} frustumCulled={false} />
    </group>
  );
}
