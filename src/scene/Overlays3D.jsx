import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, Line } from "@react-three/drei";
import * as THREE from "three";
import { ARENA_CONFIG, CATEGORIES_BY_ID, TIERS_BY_ID } from "../config/arena";
import { ARENA_LAYOUT, buildSectionOverlayGeometry } from "../lib/geometry";
import { getEventInventory, seatPrice } from "../lib/inventory";
import { formatMoney, formatRow, formatSeat, t } from "../lib/i18n";
import { useArenaStore } from "../store/useArenaStore";

const { sections, seats } = ARENA_LAYOUT;
const accentColor = new THREE.Color(ARENA_CONFIG.brand.accent);
const goldColor = new THREE.Color(ARENA_CONFIG.brand.accent2);

function nearestSeat(sec, point) {
  let bestIdx = -1;
  let bestD2 = Infinity;
  for (let i = sec.seatStart; i < sec.seatStart + sec.seatCount; i++) {
    const dx = seats.x[i] - point.x;
    const dy = (seats.y[i] + 0.7 - point.y) * 1.4;
    const dz = seats.z[i] - point.z;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < bestD2) {
      bestD2 = d2;
      bestIdx = i;
    }
  }
  return bestD2 < 0.9 ? bestIdx : null;
}

function SectionOverlay({ sec, geo }) {
  const matRef = useRef();
  const isHovered = useArenaStore((s) => s.hoverSec === sec.idx);
  const isSelected = useArenaStore((s) => s.sec === sec.idx);
  const mode = useArenaStore((s) => s.mode);
  const isBlocked = useArenaStore((s) => getEventInventory(s.eventId).blockedSec[sec.idx] === 1);
  const isDimmed = useArenaStore((s) => s.cats.length > 0 && !s.cats.includes(sec.cat));
  const targetOpacity = useRef(0);

  targetOpacity.current = isBlocked || isSelected ? 0 : isHovered ? (mode === "section" ? 0.12 : 0.24) : 0;

  useFrame((_, delta) => {
    if (!matRef.current) return;
    matRef.current.opacity = THREE.MathUtils.damp(matRef.current.opacity, targetOpacity.current, 14, delta);
    matRef.current.visible = matRef.current.opacity > 0.004;
  });

  const onPointerMove = (e) => {
    e.stopPropagation();
    const state = useArenaStore.getState();
    if (state.camBusy) return;

    if (state.mode === "section" && state.sec === sec.idx) {
      if (state.hoverSec !== null) state.setHoverSec(null);
      const seatIdx = nearestSeat(sec, e.point);
      if (seatIdx !== state.hoverSeat) state.setHoverSeat(seatIdx);
      state.setPointer([e.nativeEvent.clientX, e.nativeEvent.clientY]);
      document.body.style.cursor =
        seatIdx !== null && !getEventInventory(state.eventId).sold[seatIdx] ? "pointer" : "default";
      return;
    }

    if (state.hoverSeat !== null) state.setHoverSeat(null);
    state.setHoverSec(isBlocked || isDimmed ? null : sec.idx, [e.nativeEvent.clientX, e.nativeEvent.clientY]);
    document.body.style.cursor = isBlocked || isDimmed ? "not-allowed" : "pointer";
  };

  const onPointerOut = () => {
    const state = useArenaStore.getState();
    if (state.hoverSec === sec.idx) state.setHoverSec(null);
    if (state.sec === sec.idx && state.hoverSeat !== null) state.setHoverSeat(null);
    document.body.style.cursor = "default";
  };

  const onClick = (e) => {
    if (e.delta > 6) return;
    e.stopPropagation();
    const state = useArenaStore.getState();
    if (state.camBusy || isBlocked) return;

    if (state.mode === "section" && state.sec === sec.idx) {
      const seatIdx = nearestSeat(sec, e.point);
      if (seatIdx !== null) state.togglePick(seatIdx);
      return;
    }
    if (!isDimmed) state.openSection(sec.idx);
  };

  return (
    <group>
      <mesh geometry={geo} onPointerMove={onPointerMove} onPointerOut={onPointerOut} onClick={onClick}>
        <meshBasicMaterial
          ref={matRef}
          color={accentColor}
          transparent
          opacity={0}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
      {(isHovered || isSelected) && !isBlocked && (
        <Line
          points={geo.userData.outline}
          color={isSelected ? goldColor : accentColor}
          lineWidth={isSelected ? 2.4 : 2}
          transparent
          opacity={0.95}
          toneMapped={false}
        />
      )}
    </group>
  );
}

function FloorGAZone() {
  const matRef = useRef();
  const isHovered = useArenaStore((s) => s.hoverSec === "GA");
  const isSelected = useArenaStore((s) => s.sec === "GA");
  const isDimmed = useArenaStore((s) => s.cats.length > 0 && !s.cats.includes("GA"));

  useFrame((_, delta) => {
    if (matRef.current) {
      matRef.current.opacity = THREE.MathUtils.damp(
        matRef.current.opacity,
        isDimmed ? 0.02 : isHovered ? 0.32 : isSelected ? 0.24 : 0.09,
        12,
        delta,
      );
    }
  });

  const outline = useMemo(
    () => [
      [-8.6, 0.06, -8.8],
      [15.2, 0.06, -8.8],
      [15.2, 0.06, 8.8],
      [-8.6, 0.06, 8.8],
      [-8.6, 0.06, -8.8],
    ],
    [],
  );

  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[3.3, 0.04, 0]}
        onPointerMove={(e) => {
          e.stopPropagation();
          const state = useArenaStore.getState();
          if (state.camBusy || isDimmed) return;
          state.setHoverSec("GA", [e.nativeEvent.clientX, e.nativeEvent.clientY]);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          const state = useArenaStore.getState();
          if (state.hoverSec === "GA") state.setHoverSec(null);
          document.body.style.cursor = "default";
        }}
        onClick={(e) => {
          if (e.delta > 6 || isDimmed) return;
          e.stopPropagation();
          useArenaStore.getState().openSection("GA");
        }}
      >
        <planeGeometry args={[23.8, 17.6]} />
        <meshBasicMaterial
          ref={matRef}
          color={CATEGORIES_BY_ID.GA.color}
          transparent
          opacity={0.09}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <Line
        points={outline}
        color={CATEGORIES_BY_ID.GA.color}
        lineWidth={isHovered || isSelected ? 2.4 : 1.2}
        toneMapped={false}
      />
    </group>
  );
}

function SeatMarkers() {
  const picked = useArenaStore((s) => s.picked);
  const hoverSeat = useArenaStore((s) => s.hoverSeat);
  const eventId = useArenaStore((s) => s.eventId);
  const dict = t();
  const inv = getEventInventory(eventId);

  return (
    <>
      {picked.map((id) => (
        <Html
          key={id}
          position={[seats.x[id], seats.y[id] + 1.25, seats.z[id]]}
          center
          zIndexRange={[20, 0]}
          style={{ pointerEvents: "none" }}
        >
          <div className="pin">
            <span>{seats.num[id]}</span>
          </div>
        </Html>
      ))}
      {hoverSeat !== null && !picked.includes(hoverSeat) && (
        <Html
          position={[seats.x[hoverSeat], seats.y[hoverSeat] + 1.1, seats.z[hoverSeat]]}
          center
          zIndexRange={[30, 0]}
          style={{ pointerEvents: "none" }}
        >
          <div className={`seat-tip ${inv.sold[hoverSeat] ? "is-sold" : ""}`}>
            <b>
              {formatRow(dict, seats.row[hoverSeat])} · {formatSeat(dict, seats.num[hoverSeat])}
            </b>
            <span>{inv.sold[hoverSeat] ? dict.legendSold : formatMoney(seatPrice(inv, hoverSeat))}</span>
          </div>
        </Html>
      )}
    </>
  );
}

export function Overlays3D() {
  const mode = useArenaStore((s) => s.mode);
  const eventId = useArenaStore((s) => s.eventId);
  const isConcert = ARENA_CONFIG.events.find((e) => e.id === eventId).type === "concert";

  const overlays = useMemo(
    () =>
      sections.map((sec) =>
        buildSectionOverlayGeometry(sec, TIERS_BY_ID[sec.tier], sec.kind === "suite" ? 0.9 : 0.75),
      ),
    [],
  );

  const active = mode === "overview" || mode === "section";

  return (
    <group visible={active}>
      {active && sections.map((sec) => <SectionOverlay key={sec.idx} sec={sec} geo={overlays[sec.idx]} />)}
      {active && isConcert && <FloorGAZone />}
      {active && <SeatMarkers />}
    </group>
  );
}
