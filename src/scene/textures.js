import * as THREE from "three";
import { ARENA_CONFIG } from "../config/arena";

const DISPLAY_FONT = '"Barlow Condensed", "Arial Narrow", sans-serif';

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
}

function toTexture(canvas, { repeat = false, aniso = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  if (repeat) tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () =>
    ((s = (Math.imul(s ^ (s >>> 15), 2246822507) + 2654435769) >>> 0)) / 4294967295;
}

export function createCourtTexture() {
  const [canvas, ctx] = makeCanvas(2048, 1216);
  const px = (x) => (x + 16) * 64;
  const py = (z) => (z + 9.5) * 64;
  const brand = ARENA_CONFIG.brand;

  ctx.fillStyle = brand.navy;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const rand = seededRand(7);
  const plankH = 0.075 * 64;
  for (let y = py(-7.5); y < py(7.5); y += plankH) {
    let x = px(-14);
    while (x < px(14)) {
      const len = (1.2 + rand() * 2.2) * 64;
      const lum = 58 + rand() * 8;
      ctx.fillStyle = `hsl(${30 + rand() * 5}, ${50 + rand() * 10}%, ${lum}%)`;
      ctx.fillRect(x, y, Math.min(len, px(14) - x), plankH - 1);
      x += len;
    }
  }

  const grad = ctx.createRadialGradient(px(0), py(0), 2 * 64, px(0), py(0), 16 * 64);
  grad.addColorStop(0, "rgba(255,240,215,0.18)");
  grad.addColorStop(1, "rgba(60,30,10,0.18)");
  ctx.fillStyle = grad;
  ctx.fillRect(px(-14), py(-7.5), 28 * 64, 15 * 64);

  ctx.fillStyle = brand.navy;
  for (const side of [-1, 1]) {
    const endX = side * 14;
    ctx.fillRect(Math.min(px(endX), px(endX - side * 5.8)), py(-2.45), 5.8 * 64, 4.9 * 64);
  }

  ctx.beginPath();
  ctx.arc(px(0), py(0), 1.8 * 64, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 0.05 * 64;
  ctx.strokeRect(px(-14), py(-7.5), 28 * 64, 15 * 64);

  ctx.beginPath();
  ctx.moveTo(px(0), py(-7.5));
  ctx.lineTo(px(0), py(7.5));
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(px(0), py(0), 1.8 * 64, 0, Math.PI * 2);
  ctx.stroke();

  for (const side of [-1, 1]) {
    const endX = side * 14;
    const hoopX = endX - side * 1.575;
    ctx.strokeRect(Math.min(px(endX), px(endX - side * 5.8)), py(-2.45), 5.8 * 64, 4.9 * 64);

    ctx.beginPath();
    ctx.arc(px(endX - side * 5.8), py(0), 1.8 * 64, 0, Math.PI * 2);
    ctx.stroke();

    const cornerZ = 6.6;
    const arcAng = Math.asin(cornerZ / 6.75);
    const arcJoinX = hoopX - side * Math.cos(arcAng) * 6.75;

    ctx.beginPath();
    ctx.moveTo(px(endX), py(-cornerZ));
    ctx.lineTo(px(arcJoinX), py(-cornerZ));
    if (side > 0) ctx.arc(px(hoopX), py(0), 6.75 * 64, Math.PI + arcAng, Math.PI - arcAng, true);
    else ctx.arc(px(hoopX), py(0), 6.75 * 64, -arcAng, arcAng, false);
    ctx.lineTo(px(endX), py(cornerZ));
    ctx.stroke();

    ctx.beginPath();
    if (side > 0) ctx.arc(px(hoopX), py(0), 1.25 * 64, Math.PI / 2, (3 * Math.PI) / 2);
    else ctx.arc(px(hoopX), py(0), 1.25 * 64, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  }

  ctx.fillStyle = brand.accent;
  ctx.font = `700 ${0.95 * 64}px ${DISPLAY_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(ARENA_CONFIG.short, px(0), py(0));

  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = `700 ${1.1 * 64}px ${DISPLAY_FONT}`;
  ctx.save();
  ctx.translate(px(0), py(8.55));
  ctx.fillText(`${ARENA_CONFIG.short} ${brand.teamHome}`, 0, 0);
  ctx.restore();

  ctx.save();
  ctx.translate(px(0), py(-8.55));
  ctx.rotate(Math.PI);
  ctx.fillText(ARENA_CONFIG.name, 0, 0);
  ctx.restore();

  ctx.font = `700 ${0.8 * 64}px ${DISPLAY_FONT}`;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(px(side * 15), py(0));
    ctx.rotate((side * Math.PI) / 2);
    ctx.fillStyle = brand.accent;
    ctx.fillText(brand.teamHome, 0, 0);
    ctx.restore();
  }

  return toTexture(canvas, { aniso: 16 });
}

export function createRibbonTexture(items, { h = 96, seg = 760, bg = "#05070d" } = {}) {
  const w = seg * items.length;
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  items.forEach((item, idx) => {
    const x0 = idx * seg;
    if (item.fill) {
      const grad = ctx.createLinearGradient(x0, 0, x0 + seg, 0);
      grad.addColorStop(0, item.fill[0]);
      grad.addColorStop(1, item.fill[1]);
      ctx.fillStyle = grad;
      ctx.fillRect(x0, 0, seg, h);
    }
    ctx.fillStyle = item.color || "#fff";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.font = `700 ${h * 0.56}px ${DISPLAY_FONT}`;
    ctx.fillText(item.text, x0 + seg / 2, h * 0.53);

    if (item.dot) {
      ctx.fillStyle = item.dot;
      ctx.beginPath();
      ctx.arc(x0 + 26, h / 2, h * 0.11, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x0 + seg - 26, h / 2, h * 0.11, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  ctx.fillStyle = "rgba(0,0,0,0.28)";
  for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);

  const tex = toTexture(canvas, { repeat: true });
  tex.userData = { segments: items.length, seg };
  return tex;
}

export function createJumbotronTexture(ev) {
  const [canvas, ctx] = makeCanvas(1024, 576);
  const brand = ARENA_CONFIG.brand;
  const bg = ctx.createLinearGradient(0, 0, 1024, 576);
  bg.addColorStop(0, "#0a1a3d");
  bg.addColorStop(1, "#03060f");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 576);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (ev.type === "concert") {
    const rad = ctx.createRadialGradient(512, 288, 20, 512, 288, 560);
    rad.addColorStop(0, "#ff4f8b");
    rad.addColorStop(0.45, "#6d28d9");
    rad.addColorStop(1, "#050816");
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 1024, 576);

    ctx.fillStyle = "#fff";
    ctx.font = `800 150px ${DISPLAY_FONT}`;
    ctx.fillText(ev.artist, 512, 250);

    ctx.font = `600 56px ${DISPLAY_FONT}`;
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fillText("NEON TOUR · 2026", 512, 390);
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(0, 410, 1024, 166);

    ctx.font = `800 92px ${DISPLAY_FONT}`;
    ctx.fillStyle = brand.accent;
    ctx.fillText(ev.home.split(" ").pop(), 256, 120);
    ctx.fillStyle = "#9fc2ff";
    ctx.fillText(ev.away.split(" ").pop(), 768, 120);

    ctx.fillStyle = "#fff";
    ctx.font = `800 230px ${DISPLAY_FONT}`;
    ctx.fillText("0", 256, 290);
    ctx.fillText("0", 768, 290);

    ctx.font = `700 70px ${DISPLAY_FONT}`;
    ctx.fillStyle = "#ffd166";
    ctx.fillText("12:00", 512, 290);

    ctx.font = `600 44px ${DISPLAY_FONT}`;
    ctx.fillStyle = "#fff";
    ctx.fillText(`TIP-OFF ${ev.date.slice(11, 16)}`, 512, 493);
  }

  ctx.fillStyle = "rgba(0,0,0,0.22)";
  for (let y = 0; y < 576; y += 3) ctx.fillRect(0, y, 1024, 1);

  return toTexture(canvas);
}

export function createStageScreenTexture(ev) {
  const [canvas, ctx] = makeCanvas(1600, 640);
  const grad = ctx.createLinearGradient(0, 0, 1600, 640);
  grad.addColorStop(0, "#1b0b3a");
  grad.addColorStop(0.5, "#a3195b");
  grad.addColorStop(1, "#0b1a4a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1600, 640);

  for (let i = 0; i < 26; i++) {
    ctx.strokeStyle = `rgba(255,255,255,${0.04 + (i % 4) * 0.02})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(800, 330, 120 + i * 48, 50 + i * 18, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 210px ${DISPLAY_FONT}`;
  ctx.fillText(ev.artist || ARENA_CONFIG.short, 800, 320);

  ctx.fillStyle = "rgba(0,0,0,0.25)";
  for (let y = 0; y < 640; y += 4) ctx.fillRect(0, y, 1600, 1);

  return toTexture(canvas);
}
