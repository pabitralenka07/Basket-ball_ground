import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { CameraControls } from "@react-three/drei";
import CameraControlsLib from "camera-controls";
import { ARENA_LAYOUT } from "../lib/geometry";
import { useArenaStore } from "../store/useArenaStore";

const { sections, seats } = ARENA_LAYOUT;
const INTRO_POSE = { pos: [-90, 190, 210], target: [0, 0, 0] };

const isPortrait = (size) => size.width / size.height < 0.9;
const fovForSize = (size) => (isPortrait(size) ? 52 : 38);

function overviewPose(size) {
  const aspect = size.width / size.height;
  if (isPortrait(size)) {
    const dist = 60 / (Math.tan((fovForSize(size) * Math.PI) / 360) * aspect);
    const elev = 1.2;
    return { pos: [0, Math.sin(elev) * dist, Math.cos(elev) * dist], target: [0, -2, 0] };
  }
  const dist = 165 * Math.max(1, 1.5 / aspect);
  const elev = 0.92;
  return {
    pos: [0, Math.sin(elev) * dist, Math.cos(elev) * dist - 3],
    target: [0, -2, -3],
  };
}

function applyPanelFocalOffset(ctrl, camera, size, pose, mode = "overview") {
  const dist = pose
    ? Math.hypot(
        pose.pos[0] - pose.target[0],
        pose.pos[1] - pose.target[1],
        pose.pos[2] - pose.target[2],
      )
    : ctrl.distance;
  const viewH = 2 * dist * Math.tan((camera.fov * Math.PI) / 360);
  if (size.width < 760) {
    ctrl.setFocalOffset(0, viewH * (mode === "overview" ? 0.2 : -0.07), 0, true);
    return;
  }
  const viewW = viewH * (size.width / size.height);
  ctrl.setFocalOffset((-190 / size.width) * viewW, 0, 0, true);
}

const raceTimeout = (promise, ms) =>
  Promise.race([promise, new Promise((resolve) => setTimeout(resolve, ms))]);

function sectionPose(secIdx) {
  if (secIdx === "GA") return { pos: [30, 26, 30], target: [2, 0, 0] };
  const sec = sections[secIdx];
  if (sec.kind === "suite") {
    return {
      pos: [sec.center[0] + sec.normal[0] * 20, sec.center[1] + 5, sec.center[2] + sec.normal[1] * 20],
      target: [sec.center[0], sec.center[1] - 0.5, sec.center[2]],
    };
  }
  const [cx, cy, cz] = sec.center;
  const [nx, nz] = sec.normal;
  const back = sec.tier === "upper" ? 40 : 36;
  const up = sec.tier === "upper" ? 15 : 14;
  return {
    pos: [cx + nx * back, cy + up, cz + nz * back],
    target: [cx - nx * 1.5, cy - 1.5, cz - nz * 1.5],
  };
}

function seatViewPose(seatIdx) {
  const yaw = seats.yaw[seatIdx];
  const sx = Math.sin(yaw);
  const sz = Math.cos(yaw);
  const eye = [seats.x[seatIdx] - sx * 0.05, seats.y[seatIdx] + 1.17, seats.z[seatIdx] - sz * 0.05];
  const dx = -eye[0] * 0.85;
  const dy = 1.2 - eye[1];
  const dz = -eye[2] * 0.85;
  const len = Math.hypot(dx, dy, dz);
  const step = 0.15 / len;
  return {
    eye,
    look: [eye[0] + dx * step, eye[1] + dy * step, eye[2] + dz * step],
    dir: [dx / len, dy / len, dz / len],
  };
}

function configureOrbitLimits(ctrl, camera) {
  ctrl.minDistance = 14;
  ctrl.maxDistance = 320;
  ctrl.minPolarAngle = 0.08;
  ctrl.maxPolarAngle = 1.3;
  ctrl.minAzimuthAngle = -Infinity;
  ctrl.maxAzimuthAngle = Infinity;
  ctrl.azimuthRotateSpeed = 0.6;
  ctrl.polarRotateSpeed = 0.6;
  ctrl.dollySpeed = 0.6;
  ctrl.mouseButtons.left = CameraControlsLib.ACTION.ROTATE;
  ctrl.mouseButtons.right = CameraControlsLib.ACTION.NONE;
  ctrl.mouseButtons.middle = CameraControlsLib.ACTION.DOLLY;
  ctrl.mouseButtons.wheel = CameraControlsLib.ACTION.DOLLY;
  ctrl.touches.one = CameraControlsLib.ACTION.TOUCH_ROTATE;
  ctrl.touches.two = CameraControlsLib.ACTION.TOUCH_DOLLY;
  ctrl.touches.three = CameraControlsLib.ACTION.NONE;
  if (camera.zoom !== 1) ctrl.zoomTo(1, true);
}

function configureSeatPovLimits(ctrl) {
  ctrl.minDistance = ctrl.maxDistance = 0.15;
  ctrl.minPolarAngle = 0.55;
  ctrl.maxPolarAngle = 2;
  ctrl.azimuthRotateSpeed = 0.35;
  ctrl.polarRotateSpeed = 0.35;
  ctrl.mouseButtons.wheel = CameraControlsLib.ACTION.ZOOM;
  ctrl.mouseButtons.middle = CameraControlsLib.ACTION.ZOOM;
  ctrl.touches.two = CameraControlsLib.ACTION.TOUCH_ZOOM;
  ctrl.minZoom = 1;
  ctrl.maxZoom = 2.6;
  const az = ctrl.azimuthAngle;
  ctrl.minAzimuthAngle = az - 2;
  ctrl.maxAzimuthAngle = az + 2;
}

export function CameraRig() {
  const ref = useRef();
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const mode = useArenaStore((s) => s.mode);
  const sec = useArenaStore((s) => s.sec);
  const viewSeat = useArenaStore((s) => s.viewSeat);
  const ready = useArenaStore((s) => s.ready);
  const tokenRef = useRef(0);

  useEffect(() => {
    camera.fov = fovForSize(size);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);

  useEffect(() => {
    const ctrl = ref.current;
    configureOrbitLimits(ctrl, camera);
    ctrl.maxDistance = 400;
    ctrl.setLookAt(...INTRO_POSE.pos, ...INTRO_POSE.target, false);
  }, []);

  useEffect(() => {
    const ctrl = ref.current;
    if (!ctrl) return;
    const token = ++tokenRef.current;
    const store = useArenaStore.getState();
    const setBusy = (busy) => {
      if (tokenRef.current === token) store.setCamBusy(busy);
    };

    (async () => {
      setBusy(true);
      if (mode === "intro") {
        if (!ready) return;
        ctrl.smoothTime = 1.15;
        const pose = overviewPose(size);
        const anim = ctrl.setLookAt(...pose.pos, ...pose.target, true);
        applyPanelFocalOffset(ctrl, camera, size, pose);
        await raceTimeout(anim, 3200);
        if (tokenRef.current !== token) return;
        configureOrbitLimits(ctrl, camera);
        useArenaStore.getState().setMode("overview");
      } else if (mode === "overview") {
        ctrl.smoothTime = 0.55;
        configureOrbitLimits(ctrl, camera);
        const pose = overviewPose(size);
        const anim = ctrl.setLookAt(...pose.pos, ...pose.target, true);
        applyPanelFocalOffset(ctrl, camera, size, pose);
        await raceTimeout(anim, 1600);
      } else if (mode === "section" && sec !== null) {
        ctrl.smoothTime = 0.5;
        configureOrbitLimits(ctrl, camera);
        const pose = sectionPose(sec);
        const anim = ctrl.setLookAt(...pose.pos, ...pose.target, true);
        applyPanelFocalOffset(ctrl, camera, size, pose, "section");
        await raceTimeout(anim, 1600);
      } else if (mode === "seat" && viewSeat !== null) {
        const pose = seatViewPose(viewSeat);
        configureOrbitLimits(ctrl, camera);
        ctrl.maxDistance = 400;
        ctrl.smoothTime = 0.42;
        ctrl.setFocalOffset(0, 0, 0, true);

        const approach = [pose.eye[0] - pose.dir[0] * 9, pose.eye[1] + 7, pose.eye[2] - pose.dir[2] * 9];
        await raceTimeout(ctrl.setLookAt(...approach, 0, 2, 0, true), 1400);
        if (tokenRef.current !== token) return;

        ctrl.smoothTime = 0.38;
        ctrl.minDistance = 0.01;
        await raceTimeout(ctrl.setLookAt(...pose.eye, ...pose.look, true), 1400);
        if (tokenRef.current !== token) return;
        configureSeatPovLimits(ctrl);
      }
      setBusy(false);
    })();
  }, [mode, sec, viewSeat, ready, size.width, size.height]);

  return <CameraControls ref={ref} makeDefault draggingSmoothTime={0.12} />;
}
