import { useEffect, useState } from "react";
import { ARENA_CONFIG } from "./config/arena";
import { ArenaScene } from "./scene/ArenaScene";
import { useArenaStore } from "./store/useArenaStore";
import { CartDrawer } from "./ui/CartDrawer";
import { CheckoutModal } from "./ui/CheckoutModal";
import { Hint } from "./ui/Hint";
import { HoverTip } from "./ui/HoverTip";
import { Loader } from "./ui/Loader";
import { Panel } from "./ui/Panel";
import { SeatBar } from "./ui/SeatBar";
import { Toast } from "./ui/Toast";
import { Topbar } from "./ui/Topbar";
import { ViewBadge } from "./ui/ViewBadge";

function detectQuality() {
  try {
    const q = new URLSearchParams(location.search).get("q");
    if (q === "low" || q === "medium" || q === "high") return q;
  } catch {}

  const coarse = window.matchMedia?.("(pointer: coarse)").matches;
  const smallScreen = Math.min(window.innerWidth, window.innerHeight) < 700;
  if (coarse || smallScreen) return "low";

  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    const ext = gl && gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "";
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    if (/intel|swiftshader|llvmpipe|basic render|mali|adreno|powervr/i.test(renderer)) {
      return "medium";
    }
  } catch {}

  return "high";
}

function GlobalShortcuts() {
  const holdUntil = useArenaStore((s) => s.holdUntil);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== "Escape") return;
      const state = useArenaStore.getState();
      if (state.checkout) state.setCheckout(false);
      else if (state.cartOpen) state.setCart(false);
      else if (state.mode === "seat") state.backFromView();
      else if (state.mode === "section") state.overview();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!holdUntil) return;
    const id = setTimeout(() => useArenaStore.getState().expire(), Math.max(0, holdUntil - Date.now()));
    return () => clearTimeout(id);
  }, [holdUntil]);

  return null;
}

function HUD() {
  const mode = useArenaStore((s) => s.mode);
  return (
    <div className={`ui mode-${mode}`}>
      <Topbar />
      <Panel />
      <HoverTip />
      <SeatBar />
      <ViewBadge />
      <Hint />
      <CartDrawer />
      <CheckoutModal />
      <Toast />
      <Loader />
      <GlobalShortcuts />
    </div>
  );
}

export default function App() {
  const [fontsReady, setFontsReady] = useState(false);
  const [quality] = useState(detectQuality);

  useEffect(() => {
    const brand = ARENA_CONFIG.brand;
    document.documentElement.style.setProperty("--accent", brand.accent);
    document.documentElement.style.setProperty("--gold", brand.accent2);

    Promise.race([
      Promise.all(
        ["600", "700", "800"].map((w) => document.fonts.load(`${w} 40px "Barlow Condensed"`)),
      ),
      new Promise((resolve) => setTimeout(resolve, 2500)),
    ]).finally(() => setFontsReady(true));
  }, []);

  return (
    <>
      {fontsReady && <ArenaScene quality={quality} />}
      <HUD />
    </>
  );
}
