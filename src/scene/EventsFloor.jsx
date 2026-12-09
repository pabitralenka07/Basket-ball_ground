import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ARENA_CONFIG } from "../config/arena";
import { useArenaStore } from "../store/useArenaStore";
import { Crowd } from "./Crowd";
import { createCourtTexture, createRibbonTexture, createStageScreenTexture } from "./textures";

const metalMat = new THREE.MeshStandardMaterial({ color: "#1c2029", roughness: 0.35, metalness: 0.8 });
const navyMat = new THREE.MeshStandardMaterial({ color: ARENA_CONFIG.brand.navy, roughness: 0.6 });
const stageDarkMat = new THREE.MeshStandardMaterial({ color: "#07080c", roughness: 0.25, metalness: 0.4 });
const neonColor = (hex, mult = 3) => new THREE.Color(hex).multiplyScalar(mult);

function Hoop({ side }) {
  const baseX = side * 16.1;
  const boardX = side * 12.8;
  return (
    <group>
      <mesh position={[baseX, 0.55, 0]} material={navyMat}>
        <boxGeometry args={[1.6, 1.1, 1.3]} />
      </mesh>
      <mesh position={[baseX - side * 0.2, 2.1, 0]} material={metalMat}>
        <boxGeometry args={[0.35, 2.4, 0.35]} />
      </mesh>
      <mesh position={[(baseX + boardX) / 2, 3.25, 0]} rotation={[0, 0, side * -0.18]} material={metalMat}>
        <boxGeometry args={[3.4, 0.22, 0.22]} />
      </mesh>
      <mesh position={[boardX, 3.45, 0]}>
        <boxGeometry args={[0.04, 1.05, 1.8]} />
        <meshStandardMaterial color="#dfefff" transparent opacity={0.28} roughness={0.05} metalness={0.1} depthWrite={false} />
      </mesh>
      <mesh position={[boardX - side * 0.01, 3.3, 0]}>
        <boxGeometry args={[0.03, 0.45, 0.59]} />
        <meshBasicMaterial color="#ffffff" wireframe />
      </mesh>
      <mesh position={[boardX - side * 0.38, 3.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.23, 0.012, 8, 32]} />
        <meshStandardMaterial color="#ff5a1f" roughness={0.4} metalness={0.5} />
      </mesh>
    </group>
  );
}

function BasketballCourt({ visible }) {
  const courtTex = useMemo(() => createCourtTexture(), []);
  const tableTex = useMemo(
    () =>
      createRibbonTexture(
        [
          { text: ARENA_CONFIG.name, color: ARENA_CONFIG.brand.accent },
          { text: `${ARENA_CONFIG.short} ${ARENA_CONFIG.brand.teamHome}`, color: "#fff" },
        ],
        { h: 96, seg: 900 },
      ),
    [],
  );

  useEffect(
    () => () => {
      courtTex.dispose();
      tableTex.dispose();
    },
    [courtTex, tableTex],
  );

  useFrame((_, delta) => {
    tableTex.offset.x = (tableTex.offset.x + delta * 0.03) % 1;
  });

  return (
    <group visible={visible}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <planeGeometry args={[32, 19]} />
        <meshStandardMaterial
          map={courtTex}
          roughness={0.5}
          metalness={0}
          envMapIntensity={0.7}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>

      <Hoop side={1} />
      <Hoop side={-1} />

      <mesh position={[0, 0.38, -8.45]} material={navyMat}>
        <boxGeometry args={[9, 0.76, 0.75]} />
      </mesh>
      <mesh position={[0, 0.77, -8.45]}>
        <boxGeometry args={[9.1, 0.03, 0.8]} />
        <meshStandardMaterial color="#d9dee8" roughness={0.3} />
      </mesh>

      {[-8.06, -8.84].map((z) => (
        <mesh key={z} position={[0, 0.38, z]} rotation={[0, z < -8.5 ? Math.PI : 0, 0]}>
          <planeGeometry args={[9, 0.56]} />
          <meshBasicMaterial map={tableTex} toneMapped={false} color={[1.4, 1.4, 1.4]} />
        </mesh>
      ))}

      {[-1, 1].flatMap((side) =>
        Array.from({ length: 8 }, (_, idx) => (
          <group key={`${side}${idx}`} position={[side * (5.6 + idx * 0.62), 0, -8.75]}>
            <mesh position={[0, 0.45, 0]} material={navyMat}>
              <boxGeometry args={[0.5, 0.1, 0.48]} />
            </mesh>
            <mesh position={[0, 0.78, -0.22]} material={navyMat}>
              <boxGeometry args={[0.5, 0.6, 0.08]} />
            </mesh>
            <mesh position={[0, 0.2, 0]} material={metalMat}>
              <boxGeometry args={[0.06, 0.4, 0.06]} />
            </mesh>
          </group>
        )),
      )}
    </group>
  );
}

function NeonStrip({ from, to, color, w = 0.12 }) {
  const len = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const yaw = Math.atan2(to[0] - from[0], to[2] - from[2]);
  return (
    <mesh position={[(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2]} rotation={[0, yaw, 0]}>
      <boxGeometry args={[w, w, len]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  );
}

function ConcertStage({ visible, ev, quality }) {
  const screenTex = useMemo(() => createStageScreenTexture(ev), [ev]);
  const beamsRef = useRef();

  useEffect(() => () => screenTex.dispose(), [screenTex]);

  useFrame(({ clock }) => {
    if (!beamsRef.current) return;
    const t = clock.elapsedTime;
    beamsRef.current.children.forEach((cone, idx) => {
      cone.rotation.z = Math.sin(t * 0.6 + idx * 1.3) * 0.35;
      cone.rotation.x = Math.cos(t * 0.45 + idx) * 0.25;
    });
  });

  const pink = neonColor("#ff4f8b", 3.2);
  const purple = neonColor("#8b6cff", 3);
  const white = neonColor("#ffffff", 2.4);

  const stageH = 1.8;
  const xBack = -18.6;
  const xFront = -10.4;
  const halfW = 7.6;

  const rigLights = [];
  for (let z = -7; z <= 7; z += 2) rigLights.push([-11.2, z], [-17.4, z]);

  return (
    <group visible={visible}>
      <mesh position={[(xBack + xFront) / 2, stageH / 2, 0]} material={stageDarkMat}>
        <boxGeometry args={[xFront - xBack, stageH, halfW * 2]} />
      </mesh>
      <mesh position={[-5.6, 0.7, 0]} material={stageDarkMat}>
        <boxGeometry args={[9.6, 1.4, 2.4]} />
      </mesh>
      <mesh position={[-0.6, 0.7, 0]} material={stageDarkMat}>
        <cylinderGeometry args={[2.3, 2.3, 1.4, 48]} />
      </mesh>
      <mesh position={[-0.6, 1.41, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.05, 2.25, 64]} />
        <meshBasicMaterial color={pink} toneMapped={false} />
      </mesh>

      <NeonStrip from={[xFront, stageH, -halfW]} to={[xFront, stageH, -1.2]} color={pink} />
      <NeonStrip from={[xFront, stageH, 1.2]} to={[xFront, stageH, halfW]} color={pink} />
      <NeonStrip from={[xBack, stageH, -halfW]} to={[xFront, stageH, -halfW]} color={purple} />
      <NeonStrip from={[xBack, stageH, halfW]} to={[xFront, stageH, halfW]} color={purple} />
      <NeonStrip from={[xFront, 1.4, -1.2]} to={[-2.75, 1.4, -1.2]} color={white} w={0.08} />
      <NeonStrip from={[xFront, 1.4, 1.2]} to={[-2.75, 1.4, 1.2]} color={white} w={0.08} />

      <mesh position={[-18.3, 6.8, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[17, 9.2]} />
        <meshBasicMaterial map={screenTex} toneMapped={false} color={[1.5, 1.5, 1.5]} />
      </mesh>

      {[-1, 1].map((side) => (
        <group key={side} position={[-13, 8.4, side * 10.2]} rotation={[0, Math.PI / 2 - side * 0.5, 0]}>
          <mesh material={metalMat}>
            <boxGeometry args={[6.6, 4, 0.2]} />
          </mesh>
          <mesh position={[0, 0, 0.11]}>
            <planeGeometry args={[6.3, 3.7]} />
            <meshBasicMaterial map={screenTex} toneMapped={false} color={[1.4, 1.4, 1.4]} />
          </mesh>
        </group>
      ))}

      {[-8.6, 8.6].flatMap((z) =>
        [-17.8, -11].map((x) => (
          <mesh key={`${x}${z}`} position={[x, 6.4, z]} material={metalMat}>
            <boxGeometry args={[0.5, 12.8, 0.5]} />
          </mesh>
        )),
      )}
      {[-17.8, -11].map((x) => (
        <mesh key={x} position={[x, 12.8, 0]} material={metalMat}>
          <boxGeometry args={[0.5, 0.5, 17.7]} />
        </mesh>
      ))}
      {[-8.6, 0, 8.6].map((z) => (
        <mesh key={z} position={[-14.4, 12.8, z]} material={metalMat}>
          <boxGeometry args={[7.3, 0.5, 0.5]} />
        </mesh>
      ))}

      {rigLights.map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 12.45, z]}>
          <cylinderGeometry args={[0.22, 0.16, 0.36, 10]} />
          <meshBasicMaterial color={white} toneMapped={false} />
        </mesh>
      ))}

      <group ref={beamsRef}>
        {[-6, -3, 0, 3, 6].map((z, idx) => (
          <mesh key={z} position={[-11, 12.2, z]}>
            <coneGeometry args={[2.2, 12, 24, 1, true]} />
            <meshBasicMaterial
              color={idx % 2 ? "#ff4f8b" : "#7c5cff"}
              transparent
              opacity={0.05}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3.2, 0.03, 0]}>
        <planeGeometry args={[24.5, 19]} />
        <meshStandardMaterial
          color="#141823"
          roughness={0.9}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>

      <mesh position={[11, 0.55, 0]} material={navyMat}>
        <boxGeometry args={[3, 1.1, 4.4]} />
      </mesh>
      <NeonStrip from={[9.5, 1.1, -2.2]} to={[9.5, 1.1, 2.2]} color={purple} w={0.06} />

      <Crowd quality={quality} />
    </group>
  );
}

export function EventsFloor({ quality = "high" }) {
  const eventId = useArenaStore((s) => s.eventId);
  const ev = ARENA_CONFIG.events.find((e) => e.id === eventId);
  const isConcert = ev.type === "concert";

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#0d1018" roughness={0.9} />
      </mesh>
      <BasketballCourt visible={!isConcert} />
      {isConcert && <ConcertStage visible ev={ev} quality={quality} />}
    </group>
  );
}
