import { useEffect, useState } from "react";
import { ARENA_CONFIG } from "../config/arena";
import { t } from "../lib/i18n";
import { useArenaStore } from "../store/useArenaStore";
import { BrandMark } from "./Icons";

export function Loader() {
  const ready = useArenaStore((s) => s.ready);
  const dict = t();
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => setGone(true), 1400);
    return () => clearTimeout(id);
  }, [ready]);

  if (gone) return null;

  return (
    <div className={`loader ${ready ? "out" : ""}`}>
      <BrandMark />
      <b>{ARENA_CONFIG.name}</b>
      <small>{dict.loading}</small>
      <span className="bar">
        <i />
      </span>
    </div>
  );
}
