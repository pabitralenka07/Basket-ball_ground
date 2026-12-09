import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ARENA_CONFIG, TIERS_BY_ID } from "../config/arena";
import {
  ARENA_LAYOUT,
  buildGlassRingGeometry,
  buildRibbonGeometry,
  buildRoofGeometry,
  buildStructureGeometry,
  buildSuitePartitionsGeometry,
  buildTierGeometry,
  rowElevation,
  rowOffset,
} from "../lib/geometry";
import { getEventInventory } from "../lib/inventory";
import { formatMoney, t } from "../lib/i18n";
import { useArenaStore } from "../store/useArenaStore";
import { createRibbonTexture } from "./textures";

const SECTION_TIERS = ARENA_LAYOUT.sections.map((s) => s.tier);

const bowlMat = new THREE.MeshStandardMaterial({
  color: "#2a2f3a",
  roughness: 0.92,
  metalness: 0,
  side: THREE.DoubleSide,
});

const structureMat = new THREE.MeshStandardMaterial({
  color: "#10141d",
  roughness: 0.85,
  side: THREE.DoubleSide,
});

const roofMat = new THREE.MeshStandardMaterial({
  color: "#07090e",
  roughness: 1,
  side: THREE.DoubleSide,
});

function LedRibbon({ d, y1, y2, items, speed = 0.6 }) {
  const ref = useRef();
  const tex = useMemo(() => createRibbonTexture(items), [items]);
  const geo = useMemo(() => buildRibbonGeometry(d, y1, y2, 9 * items.length), [d, y1, y2, items.length]);

  useEffect(() => () => tex.dispose(), [tex]);

  useFrame((_, delta) => {
    tex.offset.x = (tex.offset.x + delta * speed * 0.012) % 1;
  });

  return (
    <mesh ref={ref} geometry={geo}>
      <meshBasicMaterial map={tex} toneMapped={false} color={[1.35, 1.35, 1.35]} side={THREE.DoubleSide} />
    </mesh>
  );
}

export function ArenaBowl() {
  const eventId = useArenaStore((s) => s.eventId);
  const dict = t();
  const inv = getEventInventory(eventId);
  const { lower, suite, upper } = TIERS_BY_ID;
  const roofRef = useRef();

  useFrame(({ camera }) => {
    if (roofRef.current) roofRef.current.visible = camera.position.y < 29.5;
  });

  const geos = useMemo(
    () => ({
      lower: buildTierGeometry(lower),
      suite: buildTierGeometry(suite),
      upper: buildTierGeometry(upper),
      structure: buildStructureGeometry([lower, suite, upper]),
      roof: buildRoofGeometry(rowOffset(upper, upper.rows) + 1.7, 31),
      glass: buildGlassRingGeometry(suite.d0 + 0.06, suite.y0, suite.y0 + 1.05),
      parts: buildSuitePartitionsGeometry(suite),
    }),
    [],
  );

  const ribbons = useMemo(() => {
    const brand = ARENA_CONFIG.brand;
    const ev = ARENA_CONFIG.events.find((e) => e.id === eventId);
    const minPriceForTier = (tierId) => {
      let min = Infinity;
      inv.secMin.forEach((p, idx) => {
        if (SECTION_TIERS[idx] === tierId && !inv.blockedSec[idx]) min = Math.min(min, p);
      });
      return min;
    };
    const short = ARENA_CONFIG.short;
    const headline = ev.type === "concert" ? ev.artist : `${short} ${brand.teamHome}`;

    return {
      court: [
        { text: headline, color: "#fff", fill: [brand.navy, "#15306b"] },
        { text: ARENA_CONFIG.name, color: brand.accent },
        {
          text:
            ev.type === "concert"
              ? "NEON TOUR 2026"
              : `${ev.home.split(" ").pop()} × ${ev.away.split(" ").pop()}`,
          color: "#fff",
          dot: brand.accent,
        },
        { text: `${short} · ${ARENA_CONFIG.city.toUpperCase()}`, color: "#9fc2ff" },
      ],
      suite: [
        {
          text: `${dict.tiers.lower.toUpperCase()} · ${dict.fromPrefix.toUpperCase()}${formatMoney(minPriceForTier("lower"))}${dict.from}`,
          color: "#fff",
        },
        { text: headline, color: brand.accent, dot: brand.accent },
        {
          text: `${dict.tiers.suite.toUpperCase()} · ${dict.fromPrefix.toUpperCase()}${formatMoney(minPriceForTier("suite"))}${dict.from}`,
          color: "#ffd9c2",
        },
        { text: ARENA_CONFIG.name, color: "#9fc2ff" },
      ],
      upper: [
        {
          text: `${dict.tiers.upper.toUpperCase()} · ${dict.fromPrefix.toUpperCase()}${formatMoney(minPriceForTier("upper"))}${dict.from}`,
          color: "#fff",
        },
        { text: headline, color: brand.accent, dot: brand.accent },
        { text: ARENA_CONFIG.name, color: "#fff", fill: ["#0b1630", "#102a5c"] },
        { text: `${short} · ${ARENA_CONFIG.city.toUpperCase()}`, color: "#9fc2ff" },
      ],
    };
  }, [eventId]);

  const lowerTopY = rowElevation(lower, lower.rows - 1);

  return (
    <group>
      <mesh geometry={geos.lower} material={bowlMat} />
      <mesh geometry={geos.suite}>
        <meshStandardMaterial color="#3b2a26" roughness={0.75} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geos.upper} material={bowlMat} />
      <mesh geometry={geos.structure} material={structureMat} />
      <mesh ref={roofRef} geometry={geos.roof} material={roofMat} />
      <mesh geometry={geos.parts}>
        <meshStandardMaterial color="#1b1f29" roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh geometry={geos.glass}>
        <meshStandardMaterial
          color="#a8c8ff"
          transparent
          opacity={0.12}
          roughness={0.05}
          metalness={0.2}
          depthWrite={false}
        />
      </mesh>
      <LedRibbon d={lower.d0 - 0.04} y1={0.12} y2={lower.y0 - 0.12} items={ribbons.court} speed={1} />
      <LedRibbon d={suite.d0 - 0.03} y1={lowerTopY + 0.55} y2={suite.y0 - 0.2} items={ribbons.suite} speed={0.7} />
      <LedRibbon d={upper.d0 - 0.03} y1={upper.y0 - 0.95} y2={upper.y0 - 0.12} items={ribbons.upper} speed={0.5} />
    </group>
  );
}
