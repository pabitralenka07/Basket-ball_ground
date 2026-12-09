import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const PART_SKIN = 0;
const PART_SHIRT = 1;
const PART_PANTS = 2;
const PART_HAIR = 3;
const PART_SHOE = 4;
const PART_PHONE = 5;

const SHOULDER = new THREE.Vector3(0.205, 1.41, 0);
const POSES = {
  down: { r: [[0.24, 1.13, 0.02], [0.25, 0.88, 0.07], false], l: [[0.24, 1.13, 0.02], [0.25, 0.88, 0.07], false] },
  one: { r: [[0.27, 1.67, 0.05], [0.25, 1.94, 0.1], true], l: [[0.24, 1.13, 0.03], [0.24, 0.89, 0.08], false] },
  both: { r: [[0.31, 1.65, 0.04], [0.38, 1.9, 0.07], true], l: [[0.31, 1.65, 0.04], [0.38, 1.9, 0.07], true] },
  phone: { r: [[0.2, 1.48, 0.24], [0.13, 1.71, 0.36], false], l: [[0.24, 1.13, 0.02], [0.25, 0.88, 0.07], false], phone: true },
  clap: { r: [[0.22, 1.18, 0.15], [0.06, 1.33, 0.28], false], l: [[0.22, 1.18, 0.15], [0.06, 1.33, 0.28], false] },
};

const POSE_WEIGHTS = [
  ["down", 0.36],
  ["one", 0.2],
  ["both", 0.14],
  ["phone", 0.12],
  ["clap", 0.18],
];

const UP = new THREE.Vector3(0, 1, 0);
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();

function tagPart(geo, part, arm = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute("uv");
  const n = g.attributes.position.count;
  g.setAttribute("part", new THREE.Float32BufferAttribute(new Float32Array(n).fill(part), 1));
  g.setAttribute("arm", new THREE.Float32BufferAttribute(new Float32Array(n).fill(arm), 1));
  return g;
}

function limb(from, to, radius, part, arm = 0, taper = 0.85) {
  const p0 = new THREE.Vector3(...from);
  const p1 = new THREE.Vector3(...to);
  const dir = p1.clone().sub(p0);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(radius * taper, radius, len, 7, 1, true);
  tmpQ.setFromUnitVectors(UP, dir.normalize());
  geo.applyMatrix4(tmpM.compose(p0.clone().add(p1).multiplyScalar(0.5), tmpQ, new THREE.Vector3(1, 1, 1)));
  return tagPart(geo, part, arm);
}

function joint(pos, radius, part, arm = 0) {
  return tagPart(new THREE.SphereGeometry(radius, 7, 4).translate(...pos), part, arm);
}

function latheTorso(points, segs, part, zScale) {
  const g = new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segs);
  g.scale(1, 1, zScale);
  return tagPart(g, part);
}

function buildPersonGeometry(poseKey) {
  const pose = POSES[poseKey];
  const parts = [];

  for (const s of [-1, 1]) {
    parts.push(limb([s * 0.085, 0.9, 0], [s * 0.088, 0.49, 0.02], 0.082, PART_PANTS, 0, 0.78));
    parts.push(joint([s * 0.088, 0.49, 0.02], 0.064, PART_PANTS));
    parts.push(limb([s * 0.088, 0.49, 0.02], [s * 0.092, 0.08, -0.005], 0.062, PART_PANTS, 0, 0.75));
    const shoe = new THREE.SphereGeometry(1, 6, 3);
    shoe.scale(0.056, 0.05, 0.13);
    shoe.translate(s * 0.094, 0.045, 0.045);
    parts.push(tagPart(shoe, PART_SHOE));
  }

  parts.push(
    latheTorso(
      [[0.001, 0.8], [0.15, 0.83], [0.17, 0.92], [0.162, 0.99], [0.001, 0.99]],
      8,
      PART_PANTS,
      0.66,
    ),
  );
  parts.push(
    latheTorso(
      [
        [0.001, 0.95], [0.163, 0.96], [0.156, 1.08], [0.172, 1.24],
        [0.2, 1.37], [0.19, 1.44], [0.11, 1.49], [0.05, 1.51], [0.001, 1.51],
      ],
      9,
      PART_SHIRT,
      0.62,
    ),
  );

  const neck = new THREE.CylinderGeometry(0.046, 0.052, 0.12, 7);
  neck.translate(0, 1.54, 0);
  parts.push(tagPart(neck, PART_SKIN));

  const head = new THREE.SphereGeometry(0.105, 10, 7);
  head.scale(0.86, 1.1, 0.98);
  head.translate(0, 1.67, 0.008);
  parts.push(tagPart(head, PART_SKIN));

  const hair = new THREE.SphereGeometry(0.113, 10, 5, 0, Math.PI * 2, 0, Math.PI * 0.56);
  hair.rotateX(-0.32);
  hair.scale(0.88, 1.08, 1);
  hair.translate(0, 1.685, -0.008);
  parts.push(tagPart(hair, PART_HAIR));

  for (const [side, armSpec] of [[1, pose.r], [-1, pose.l]]) {
    const [elbow, hand, wave] = armSpec;
    const pShoulder = [side * SHOULDER.x, SHOULDER.y, SHOULDER.z];
    const pElbow = [side * elbow[0], elbow[1], elbow[2]];
    const pHand = [side * hand[0], hand[1], hand[2]];
    const armFlag = wave ? side : 0;

    parts.push(joint(pShoulder, 0.06, PART_SHIRT, armFlag));
    parts.push(limb(pShoulder, pElbow, 0.052, PART_SHIRT, armFlag));
    parts.push(joint(pElbow, 0.042, PART_SKIN, armFlag));
    parts.push(limb(pElbow, pHand, 0.042, PART_SKIN, armFlag, 0.78));
    parts.push(joint(pHand, 0.047, PART_SKIN, armFlag));

    if (pose.phone && side === 1) {
      const phone = new THREE.BoxGeometry(0.075, 0.15, 0.012);
      phone.rotateX(-0.25);
      phone.translate(pHand[0], pHand[1] + 0.07, pHand[2] + 0.02);
      parts.push(tagPart(phone, PART_PHONE, armFlag));
    }
  }

  const merged = mergeGeometries(parts);
  merged.computeBoundingSphere();
  return merged;
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s ^ (s >>> 15), 2246822507) + 2654435769) >>> 0)) / 4294967295;
}

const SKIN_PALETTE = ["#f1c7a5", "#e5b48f", "#d29d74", "#b97f56", "#8d5a3a", "#5e3b26", "#f6d3b8", "#c98e66"];
const HAIR_PALETTE = ["#120d0a", "#22170f", "#3b2615", "#5a3a1f", "#8a6239", "#c9a26b", "#1a1a1d", "#6b2318", "#d9d3c7"];
const SHIRT_PALETTE = [
  "#0b0c10", "#101219", "#16181f", "#1d2230", "#f2f2f0", "#e8e2d6", "#b3122e", "#1f4fd1",
  "#e4b21b", "#2d6b3c", "#ff4f8b", "#6b4bd8", "#3a3f4f", "#7a1d2c", "#0f2a4a", "#cfd6e0",
];
const PANTS_PALETTE = ["#14161d", "#1b2233", "#24324f", "#2c3a57", "#0e0f13", "#3b3226", "#4a4f5c", "#1e2b45"];

function generateCrowd(density) {
  const rand = seededRand(917);
  const people = [];
  const step = 0.5;
  let row = 0;

  for (let x = -8.3; x <= 14.6; x += step * 0.87, row++) {
    for (let z = -8.5 + (row % 2) * step * 0.5; z <= 8.5; z += step) {
      const px = x + (rand() - 0.5) * 0.38;
      const pz = z + (rand() - 0.5) * 0.38;
      const progress = (px + 8.3) / 22.9;

      if (
        rand() > density * (0.8 - progress * 0.4) ||
        (px < 0.7 && Math.abs(pz) < 1.6) ||
        Math.hypot(px + 0.6, pz) < 2.65 ||
        (px > 9.25 && px < 12.75 && Math.abs(pz) < 2.55)
      ) {
        continue;
      }

      let pick = rand() * (1 - (1 - progress) * 0.25);
      if (progress < 0.35 && rand() < 0.25) pick = 0.4 + rand() * 0.35;

      let pose = "down";
      let acc = 0;
      for (const [key, w] of POSE_WEIGHTS) {
        acc += w;
        if (pick <= acc) {
          pose = key;
          break;
        }
      }

      const yaw = Math.atan2(-14 - px, -pz * 0.35) + (rand() - 0.5) * 0.5;
      const jumper = rand() < 0.16;

      people.push({
        x: px,
        z: pz,
        pose,
        yaw,
        h: 0.9 + rand() * 0.17,
        w: 0.92 + rand() * 0.16,
        skin: SKIN_PALETTE[Math.floor(rand() * SKIN_PALETTE.length)],
        hair: HAIR_PALETTE[Math.floor(rand() * HAIR_PALETTE.length)],
        shirt: SHIRT_PALETTE[Math.floor(Math.pow(rand(), 1.35) * SHIRT_PALETTE.length)],
        pants: PANTS_PALETTE[Math.floor(rand() * PANTS_PALETTE.length)],
        phase: rand(),
        jump: jumper ? 0.1 + rand() * 0.08 : 0.012 + rand() * 0.025,
      });
    }
  }
  return people;
}

function createCrowdMaterial(uniforms) {
  const mat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.82, metalness: 0 });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uTime;
        attribute float part; attribute float arm;
        attribute vec3 aSkin; attribute vec3 aShirt; attribute vec3 aPants; attribute vec3 aHair;
        attribute vec2 aMotion;
        varying vec3 vCol; varying float vGlow;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        float ph = aMotion.x * 6.2831;
        float beat = uTime * 6.702 + ph * 0.35; // 128 BPM
        // waving arm around shoulder pivot
        if (abs(arm) > 0.5) {
          vec2 piv = vec2(arm * 0.205, 1.41);
          float a = sin(uTime * 2.4 + ph) * 0.3 * arm;
          vec2 d = transformed.xy - piv;
          transformed.xy = piv + vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a));
        }
        // beat-synced bounce/jump + subtle side sway
        float b = max(0.0, sin(beat));
        transformed.y += b * b * aMotion.y;
        transformed.x += sin(uTime * 1.1 + ph) * 0.035 * smoothstep(0.7, 1.7, position.y);
        vCol = part < 0.5 ? aSkin : part < 1.5 ? aShirt : part < 2.5 ? aPants : part < 3.5 ? aHair : vec3(0.025);
        vGlow = part > 4.5 ? 0.75 + 0.25 * sin(uTime * 1.7 + ph * 3.0) : 0.0;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vCol; varying float vGlow;`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        diffuseColor.rgb *= vCol;`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += vGlow * vec3(2.3, 2.5, 3.0);`,
      );
  };
  mat.customProgramCacheKey = () => "orion-crowd";
  return mat;
}

const DENSITY_BY_QUALITY = { high: 1, medium: 0.82, low: 0.55 };

export function Crowd({ quality = "high" }) {
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const material = useMemo(() => createCrowdMaterial(uniforms), [uniforms]);

  const groups = useMemo(() => {
    const all = generateCrowd(DENSITY_BY_QUALITY[quality] ?? 1);
    const byPose = POSE_WEIGHTS.map(([pose]) => {
      const list = all.filter((p) => p.pose === pose);
      const geo = buildPersonGeometry(pose);
      const cap = Math.max(1, list.length);
      const makeAttr = (size) => new THREE.InstancedBufferAttribute(new Float32Array(cap * size), size);
      const attrs = {
        aSkin: makeAttr(3),
        aShirt: makeAttr(3),
        aPants: makeAttr(3),
        aHair: makeAttr(3),
        aMotion: makeAttr(2),
      };
      const col = new THREE.Color();
      list.forEach((p, idx) => {
        attrs.aSkin.setXYZ(idx, ...col.set(p.skin).toArray());
        attrs.aShirt.setXYZ(idx, ...col.set(p.shirt).toArray());
        attrs.aPants.setXYZ(idx, ...col.set(p.pants).toArray());
        attrs.aHair.setXYZ(idx, ...col.set(p.hair).toArray());
        attrs.aMotion.setXY(idx, p.phase, p.jump);
      });
      for (const [name, attr] of Object.entries(attrs)) geo.setAttribute(name, attr);
      return { pose, list, geo };
    });

    window.__crowd = byPose.reduce(
      (acc, g) => ({
        people: acc.people + g.list.length,
        tris: acc.tris + (g.list.length * g.geo.attributes.position.count) / 3,
      }),
      { people: 0, tris: 0 },
    );

    return byPose;
  }, [quality]);

  const meshRefs = useRef([]);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();

    groups.forEach(({ list }, gIdx) => {
      const mesh = meshRefs.current[gIdx];
      if (!mesh) return;
      list.forEach((p, i) => {
        q.setFromAxisAngle(UP, p.yaw);
        mesh.setMatrixAt(i, m.compose(pos.set(p.x, 0, p.z), q, scl.set(p.w, p.h, p.w)));
      });
      mesh.count = list.length;
      mesh.instanceMatrix.needsUpdate = true;
    });
  }, [groups]);

  useFrame(({ clock }) => {
    uniforms.uTime.value = clock.elapsedTime;
  });

  return (
    <group>
      {groups.map(({ pose, list, geo }, idx) => (
        <instancedMesh
          key={`${pose}-${quality}`}
          ref={(el) => {
            meshRefs.current[idx] = el;
          }}
          args={[geo, material, Math.max(1, list.length)]}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}
