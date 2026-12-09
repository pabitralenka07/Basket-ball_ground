import { CATEGORIES_BY_ID } from "../config/arena";
import { ARENA_LAYOUT } from "../lib/geometry";
import { getEventInventory } from "../lib/inventory";
import { formatFromPrice, t } from "../lib/i18n";
import { useArenaStore } from "../store/useArenaStore";
import { sectionLabel } from "./helpers";

const { sections } = ARENA_LAYOUT;

export function HoverTip() {
  const hoverSec = useArenaStore((s) => s.hoverSec);
  const pointer = useArenaStore((s) => s.pointer);
  const mode = useArenaStore((s) => s.mode);
  const eventId = useArenaStore((s) => s.eventId);
  const activeSec = useArenaStore((s) => s.sec);

  if (hoverSec === null || (mode !== "overview" && mode !== "section") || hoverSec === activeSec) {
    return null;
  }

  const dict = t();
  const inv = getEventInventory(eventId);
  const isGA = hoverSec === "GA";
  const sec = isGA ? null : sections[hoverSec];
  const cat = CATEGORIES_BY_ID[isGA ? "GA" : sec.cat];
  const x = Math.min(pointer[0] + 18, window.innerWidth - 250);
  const y = Math.max(pointer[1] - 20, 70);

  return (
    <div className="tip" style={{ transform: `translate(${x}px, ${y}px)` }}>
      <span className="kicker">{isGA ? dict.floor : dict.tiers[sec.tier]}</span>
      <b className="tip-title">{sectionLabel(hoverSec, dict)}</b>
      <div className="tip-cat">
        <i style={{ background: cat.color }} />
        {dict.cats[cat.id]}
      </div>
      <div className="tip-row">
        <span>{formatFromPrice(isGA ? inv.gaPrice : inv.secMin[hoverSec])}</span>
        {!isGA && (
          <span className="tip-free">
            {inv.secFree[hoverSec]} {dict.available}
          </span>
        )}
      </div>
    </div>
  );
}
