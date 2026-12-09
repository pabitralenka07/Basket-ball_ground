import { ARENA_CONFIG, CATEGORIES_BY_ID } from "../config/arena";
import { getEventInventory, seatPrice } from "../lib/inventory";
import { formatEventDate, formatMoney, formatRow, formatSeat, t } from "../lib/i18n";
import { useArenaStore } from "../store/useArenaStore";
import { Icons } from "./Icons";
import { seatDetails, useHoldCountdown } from "./helpers";

export function CartDrawer() {
  const cartOpen = useArenaStore((s) => s.cartOpen);
  const picked = useArenaStore((s) => s.picked);
  const ga = useArenaStore((s) => s.ga);
  const eventId = useArenaStore((s) => s.eventId);
  const holdUntil = useArenaStore((s) => s.holdUntil);

  const store = useArenaStore.getState();
  const hold = useHoldCountdown(holdUntil);
  const dict = t();
  const inv = getEventInventory(eventId);
  const ev = ARENA_CONFIG.events.find((e) => e.id === eventId);
  const totals = store.totals();

  return (
    <>
      <div className={`scrim ${cartOpen ? "on" : ""}`} onClick={() => store.setCart(false)} />
      <aside className={`cart ${cartOpen ? "on" : ""}`} aria-hidden={!cartOpen}>
        <div className="cart-head">
          <div>
            <span className="kicker">{dict.cart}</span>
            <h3>{ev.title}</h3>
            <small>{formatEventDate(ev.date)}</small>
          </div>
          <button className="btn icon" onClick={() => store.setCart(false)}>
            {Icons.x}
          </button>
        </div>

        {hold && totals.count > 0 && (
          <div className={`hold ${hold.ms < 120000 ? "warn" : ""}`}>
            {Icons.clock}
            <span>{dict.hold}</span>
            <b>{hold.label}</b>
          </div>
        )}

        <div className="cart-list">
          {totals.count === 0 && <p className="empty">{dict.empty}</p>}

          {picked.map((seatId) => {
            const info = seatDetails(seatId, dict);
            return (
              <div className="cart-item" key={seatId}>
                <i style={{ background: CATEGORIES_BY_ID[info.cat].color }} />
                <div>
                  <b>
                    {info.name} · {formatRow(dict, info.row)} · {formatSeat(dict, info.num)}
                  </b>
                  <small>
                    {info.tier} · {dict.cats[info.cat]}
                  </small>
                </div>
                <span className="ci-price">{formatMoney(seatPrice(inv, seatId))}</span>
                <button
                  className="ci-x"
                  onClick={() => store.unpick(seatId)}
                  title={dict.remove}
                >
                  {Icons.x}
                </button>
              </div>
            );
          })}

          {ga > 0 && (
            <div className="cart-item">
              <i style={{ background: CATEGORIES_BY_ID.GA.color }} />
              <div>
                <b>
                  {ga} × {dict.ga}
                </b>
                <small>{dict.floor}</small>
              </div>
              <span className="ci-price">{formatMoney(ga * inv.gaPrice)}</span>
              <button className="ci-x" onClick={() => store.setGA(0)} title={dict.remove}>
                {Icons.x}
              </button>
            </div>
          )}
        </div>

        <div className="cart-foot">
          <div className="sum">
            <span>
              {dict.subtotal} ({totals.count})
            </span>
            <span>{formatMoney(totals.sub)}</span>
          </div>
          <div className="sum">
            <span>{dict.fee}</span>
            <span>{formatMoney(totals.fee)}</span>
          </div>
          <div className="sum total">
            <span>{dict.total}</span>
            <span>{formatMoney(totals.total)}</span>
          </div>
          <button
            className="btn primary wide"
            disabled={!totals.count}
            onClick={() => store.setCheckout(true)}
          >
            {dict.checkout}
          </button>
        </div>
      </aside>
    </>
  );
}
