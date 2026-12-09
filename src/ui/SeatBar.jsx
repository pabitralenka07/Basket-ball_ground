import { CATEGORIES_BY_ID } from "../config/arena";
import { getEventInventory, seatPrice } from "../lib/inventory";
import { formatMoney, formatRow, formatSeat, t } from "../lib/i18n";
import { useArenaStore } from "../store/useArenaStore";
import { Icons } from "./Icons";
import { seatDetails } from "./helpers";

export function SeatBar() {
  const mode = useArenaStore((s) => s.mode);
  const hoverSeat = useArenaStore((s) => s.hoverSeat);
  const focusSeat = useArenaStore((s) => s.focusSeat);
  const viewSeat = useArenaStore((s) => s.viewSeat);
  const picked = useArenaStore((s) => s.picked);
  const eventId = useArenaStore((s) => s.eventId);

  const store = useArenaStore.getState();
  const dict = t();
  const inv = getEventInventory(eventId);

  let seatId = null;
  if (mode === "seat") seatId = viewSeat;
  else if (mode === "section") seatId = hoverSeat ?? focusSeat;
  if (seatId == null) return null;

  const info = seatDetails(seatId, dict);
  const sold = inv.sold[seatId] === 1;
  const isPicked = picked.includes(seatId);

  return (
    <div className={`seatbar ${mode === "seat" ? "in-view" : ""}`}>
      {mode === "seat" && (
        <button className="btn icon" onClick={store.backFromView} title={dict.backSection}>
          {Icons.back}
        </button>
      )}
      <div className="sb-info">
        <span className="kicker">
          {info.tier} · <i style={{ background: CATEGORIES_BY_ID[info.cat].color }} />
          {dict.cats[info.cat]}
        </span>
        <b>
          {info.name} · {formatRow(dict, info.row)} · {formatSeat(dict, info.num)}
        </b>
      </div>
      <div className="sb-price">
        {sold && !isPicked ? (
          <span className="sold">{dict.legendSold}</span>
        ) : (
          formatMoney(seatPrice(inv, seatId))
        )}
      </div>
      {mode !== "seat" && (
        <button className="btn ghost" onClick={() => store.viewFrom(seatId)}>
          {Icons.eye}
          <span>{dict.view}</span>
        </button>
      )}
      {(!sold || isPicked) && (
        <button
          className={`btn ${isPicked ? "ghost" : "primary"}`}
          onClick={() => store.togglePick(seatId)}
        >
          {isPicked ? dict.removeSeat : dict.addSeat}
        </button>
      )}
    </div>
  );
}
