import { useLayoutEffect, useRef } from "react";
import { Environment, Lightformer } from "@react-three/drei";
import { ARENA_CONFIG } from "../config/arena";

function TargetedSpot({ target, ...props }) {
  const ref = useRef();
  useLayoutEffect(() => {
    ref.current.target.position.set(...target);
    ref.current.target.updateMatrixWorld();
  }, [target]);
  return <spotLight ref={ref} {...props} />;
}

export function Lighting({ concert }) {
  return (
    <>
      <hemisphereLight args={["#b9c8ff", "#0b0e16", 0.55]} />
      <ambientLight intensity={0.12} />
      <TargetedSpot
        position={[0, 27, 0]}
        angle={0.62}
        penumbra={0.7}
        intensity={concert ? 300 : 560}
        decay={1.6}
        distance={0}
        color="#fff4e6"
        target={[0, 0, 0]}
      />
      <TargetedSpot
        position={[0, 27, 14]}
        angle={0.9}
        penumbra={1}
        intensity={700}
        decay={1.6}
        color="#dfe6ff"
        target={[0, 6, -10]}
      />
      <TargetedSpot
        position={[0, 27, -14]}
        angle={0.9}
        penumbra={1}
        intensity={700}
        decay={1.6}
        color="#dfe6ff"
        target={[0, 6, 10]}
      />
      <directionalLight position={[10, 40, 18]} intensity={0.55} color="#cfd9ff" />

      {concert && <pointLight position={[-12, 9, 0]} intensity={600} decay={1.8} color="#ff4f8b" />}
      {concert && (
        <TargetedSpot
          position={[-2, 22, 0]}
          angle={0.5}
          penumbra={0.8}
          intensity={520}
          decay={1.6}
          color="#b9c4ff"
          target={[-13, 1.8, 0]}
        />
      )}

      <Environment resolution={256} frames={1} environmentIntensity={0.55}>
        <color attach="background" args={["#05070c"]} />
        <Lightformer
          form="rect"
          intensity={3}
          position={[0, 10, 0]}
          rotation-x={Math.PI / 2}
          scale={[20, 12, 1]}
          color="#fff2e0"
        />
        <Lightformer
          form="ring"
          intensity={1.4}
          position={[0, 8, 0]}
          rotation-x={Math.PI / 2}
          scale={18}
          color="#9fb6ff"
        />
        <Lightformer
          form="rect"
          intensity={0.6}
          position={[0, 2, -10]}
          scale={[30, 2, 1]}
          color={ARENA_CONFIG.brand.accent}
        />
        <Lightformer
          form="rect"
          intensity={0.6}
          position={[0, 2, 10]}
          rotation-y={Math.PI}
          scale={[30, 2, 1]}
          color="#3b6cff"
        />
      </Environment>
    </>
  );
}
