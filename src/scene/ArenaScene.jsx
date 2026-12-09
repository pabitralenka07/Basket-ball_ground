import { Suspense, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { AdaptiveDpr } from "@react-three/drei";
import * as THREE from "three";
import { ARENA_CONFIG } from "../config/arena";
import { useArenaStore } from "../store/useArenaStore";
import { ArenaBowl } from "./ArenaBowl";
import { CameraRig } from "./CameraRig";
import { EventsFloor } from "./EventsFloor";
import { Jumbotron } from "./Jumbotron";
import { Lighting } from "./Lighting";
import { Overlays3D } from "./Overlays3D";
import { PostProcessing } from "./PostProcessing";
import { RoofRig } from "./RoofRig";
import { Seats } from "./Seats";

function DynamicNearClip() {
  useFrame(({ camera }) => {
    const targetNear =
      useArenaStore.getState().mode === "seat"
        ? 0.05
        : THREE.MathUtils.clamp(camera.position.length() * 0.004, 0.05, 1);
    if (Math.abs(camera.near - targetNear) > targetNear * 0.05) {
      camera.near = targetNear;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}

function ReadySignal() {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => useArenaStore.getState().setReady(true));
    });
    return () => cancelAnimationFrame(raf);
  }, [gl]);
  return null;
}

export function ArenaScene({ quality }) {
  const eventId = useArenaStore((s) => s.eventId);
  const concert = ARENA_CONFIG.events.find((e) => e.id === eventId).type === "concert";

  return (
    <Canvas
      className="scene"
      dpr={quality === "low" ? [1, 1.5] : [1, 1.75]}
      flat={quality !== "low"}
      gl={{ antialias: quality === "low", powerPreference: "high-performance" }}
      camera={{ fov: 38, near: 0.05, far: 900, position: [-90, 190, 210] }}
    >
      <color attach="background" args={["#04060b"]} />
      <fogExp2 attach="fog" args={["#05070d", 0.0021]} />
      <Suspense fallback={null}>
        <Lighting concert={concert} />
        <EventsFloor quality={quality} />
        <ArenaBowl />
        <Seats detail={quality === "low" ? 1 : 2} />
        <Jumbotron />
        <RoofRig />
        <Overlays3D />
        <CameraRig />
        <DynamicNearClip />
        <PostProcessing quality={quality} />
        <ReadySignal />
      </Suspense>
      <AdaptiveDpr pixelated={false} />
    </Canvas>
  );
}
