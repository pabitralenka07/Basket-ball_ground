import { useEffect, useState } from "react";
import { ARENA_CONFIG } from "../config/arena";
import { ARENA_LAYOUT } from "../lib/geometry";

const { sections, seats } = ARENA_LAYOUT;

export function Stepper({ value, onChange, min = 1, max = ARENA_CONFIG.maxTickets }) {
  return (
    <div className="stepper">
      <button onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="-">
        −
      </button>
      <span>{value}</span>
      <button onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="+">
        +
      </button>
    </div>
  );
}

export function useHoldCountdown(holdUntil) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!holdUntil) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [holdUntil]);

  if (!holdUntil) return null;
  const ms = Math.max(0, holdUntil - now);
  const mins = Math.floor(ms / 60000);
  const secs = String(Math.floor((ms % 60000) / 1000)).padStart(2, "0");
  return { ms, label: `${mins}:${secs}` };
}

export function sectionLabel(secIdx, dict) {
  if (secIdx === "GA") return dict.ga;
  const sec = sections[secIdx];
  return sec.kind === "suite" ? `${dict.suite} ${sec.id.slice(1)}` : `${dict.section} ${sec.id}`;
}

export function seatDetails(seatIdx, dict) {
  const sec = sections[seats.sec[seatIdx]];
  return {
    name: sec.kind === "suite" ? `${dict.suite} ${sec.id.slice(1)}` : sec.id,
    row: seats.row[seatIdx],
    num: seats.num[seatIdx],
    tier: dict.tiers[sec.tier],
    cat: sec.cat,
  };
}
