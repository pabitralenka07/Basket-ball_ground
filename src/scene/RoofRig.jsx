import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { perimeterAngles, superellipse } from "../lib/geometry";

const rigMat = new THREE.MeshStandardMaterial({ color: "#191c24", roughness: 0.4, metalness: 0.75 });

export function RoofRig() {
  const lightsRef = useRef();
  const rigRef = useRef();

  const lightPositions = useMemo(() => {
    const pts = [];
    const angles = perimeterAngles(64);
    for (let i = 0; i < 64; i++) {
      const p = superellipse(angles[i], -3.5);
      pts.push([p[0], 26.3, p[1]]);
    }
    return pts;
  }, []);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const euler = new THREE.Euler(Math.PI, 0, 0);
    lightPositions.forEach((pos, idx) => {
      q.setFromEuler(euler);
      m.compose(new THREE.Vector3(...pos), q, new THREE.Vector3(1, 1, 1));
      lightsRef.current.setMatrixAt(idx, m);
    });
    lightsRef.current.instanceMatrix.needsUpdate = true;
  }, [lightPositions]);

  const beams = useMemo(() => {
    const list = [];
    for (let x = -42; x <= 42; x += 7) list.push({ p: [x, 28.8, 0], s: [0.5, 0.9, 82] });
    for (let z = -35; z <= 35; z += 10) list.push({ p: [0, 29.4, z], s: [96, 0.5, 0.4] });
    return list;
  }, []);

  const ringTube = useMemo(() => {
    const pts = perimeterAngles(128).map((a) => {
      const p = superellipse(a, -3.5);
      return new THREE.Vector3(p[0], 26.6, p[1]);
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 256, 0.18, 6, true);
  }, []);

  useFrame(({ camera }) => {
    if (rigRef.current) rigRef.current.visible = camera.position.y < 28;
  });

  return (
    <group ref={rigRef}>
      {beams.map((b, idx) => (
        <mesh key={idx} position={b.p} material={rigMat}>
          <boxGeometry args={b.s} />
        </mesh>
      ))}
      <mesh geometry={ringTube} material={rigMat} />
      <instancedMesh ref={lightsRef} args={[null, null, lightPositions.length]}>
        <cylinderGeometry args={[0.32, 0.22, 0.4, 12]} />
        <meshBasicMaterial color={[4, 3.8, 3.4]} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
