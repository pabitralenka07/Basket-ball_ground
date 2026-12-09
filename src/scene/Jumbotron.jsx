import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ARENA_CONFIG } from "../config/arena";
import { useArenaStore } from "../store/useArenaStore";
import { createJumbotronTexture, createRibbonTexture } from "./textures";

const rigMetalMat = new THREE.MeshStandardMaterial({ color: "#191c24", roughness: 0.4, metalness: 0.75 });

export function Jumbotron() {
  const eventId = useArenaStore((s) => s.eventId);
  const ev = ARENA_CONFIG.events.find((e) => e.id === eventId);

  const screenTex = useMemo(() => createJumbotronTexture(ev), [ev]);
  const ringTex = useMemo(
    () =>
      createRibbonTexture(
        [
          { text: ARENA_CONFIG.name, color: ARENA_CONFIG.brand.accent },
          {
            text: ev.type === "concert" ? ev.artist : `${ARENA_CONFIG.short} ${ARENA_CONFIG.brand.teamHome}`,
            color: "#fff",
          },
        ],
        { h: 64, seg: 640 },
      ),
    [ev],
  );

  useEffect(
    () => () => {
      screenTex.dispose();
      ringTex.dispose();
    },
    [screenTex, ringTex],
  );

  useFrame((_, delta) => {
    ringTex.offset.x = (ringTex.offset.x + delta * 0.05) % 1;
  });

  const screenMat = <meshBasicMaterial map={screenTex} toneMapped={false} color={[1.5, 1.5, 1.5]} />;
  const w = 8;
  const d = 5.4;
  const h = 4.3;
  const y = 17.5;
  const groupRef = useRef();

  useFrame(({ camera }) => {
    if (groupRef.current) {
      groupRef.current.visible = camera.position.y < 34 && useArenaStore.getState().mode === "seat";
    }
  });

  return (
    <group ref={groupRef} position={[0, y, 0]}>
      <mesh material={rigMetalMat}>
        <boxGeometry args={[w - 0.05, h - 0.05, d - 0.05]} />
      </mesh>
      <mesh position={[0, 0, d / 2 + 0.01]}>
        <planeGeometry args={[w - 0.3, h - 0.3]} />
        {screenMat}
      </mesh>
      <mesh position={[0, 0, -d / 2 - 0.01]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[w - 0.3, h - 0.3]} />
        {screenMat}
      </mesh>
      <mesh position={[w / 2 + 0.01, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[d - 0.3, h - 0.3]} />
        {screenMat}
      </mesh>
      <mesh position={[-w / 2 - 0.01, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[d - 0.3, h - 0.3]} />
        {screenMat}
      </mesh>
      <mesh position={[0, -h / 2 - 0.45, 0]}>
        <cylinderGeometry args={[3.3, 3.3, 0.7, 64, 1, true]} />
        <meshBasicMaterial map={ringTex} toneMapped={false} color={[1.3, 1.3, 1.3]} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, h / 2 + 0.35, 0]} material={rigMetalMat}>
        <boxGeometry args={[w + 0.4, 0.6, d + 0.4]} />
      </mesh>
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sz]) => (
        <mesh key={`${sx}${sz}`} position={[sx * 3.4, h / 2 + 6, sz * 2.2]} material={rigMetalMat}>
          <cylinderGeometry args={[0.03, 0.03, 12, 6]} />
        </mesh>
      ))}
    </group>
  );
}
