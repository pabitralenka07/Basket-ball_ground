import { useEffect, useRef, useState } from "react";
import { ARENA_CONFIG } from "../config/arena";
import { getEventInventory } from "../lib/inventory";
import { formatEventDate, formatFromPrice, t } from "../lib/i18n";
import { useArenaStore } from "../store/useArenaStore";
import { BrandMark, Icons } from "./Icons";
import { useHoldCountdown } from "./helpers";

function EventSwitcher() {
  const eventId = useArenaStore((s) => s.eventId);
  const setEvent = useArenaStore((s) => s.setEvent);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef();
  const current = ARENA_CONFIG.events.find((e) => e.id === eventId);

  useEffect(() => {
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, []);

  return (
    <div className="ev-switch" ref={wrapRef}>
      <button className="ev-btn" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="ev-type">{current.type === "concert" ? "♪" : "●"}</span>
        <span className="ev-txt">
          <b>{current.title}</b>
          <small>{formatEventDate(current.date)}</small>
        </span>
        {Icons.chev}
      </button>

      {open && (
        <div className="ev-menu">
          {ARENA_CONFIG.events.map((ev) => {
            const inv = getEventInventory(ev.id);
            const minPrice = Math.min(
              ...Array.from(inv.secMin).filter((_, idx) => !inv.blockedSec[idx]),
            );
            return (
              <button
                key={ev.id}
                className={ev.id === eventId ? "on" : ""}
                onClick={() => {
                  setEvent(ev.id);
                  setOpen(false);
                }}
              >
                <span className="ev-date">
                  <b>{new Date(ev.date).getDate()}</b>
                  <small>
                    {new Intl.DateTimeFormat(ARENA_CONFIG.locale, { month: "short" }).format(
                      new Date(ev.date),
                    )}
                  </small>
                </span>
                <span className="ev-txt">
                  <b>{ev.title}</b>
                  <small>{ev.subtitle}</small>
                </span>
                <span className="ev-price">{formatFromPrice(minPrice)}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Topbar() {
  const setCart = useArenaStore((s) => s.setCart);
  const count = useArenaStore((s) => s.picked.length + s.ga);
  const holdUntil = useArenaStore((s) => s.holdUntil);
  const hold = useHoldCountdown(holdUntil);
  const dict = t();

  return (
    <header className="topbar">
      <div className="brand">
        <BrandMark />
        <div>
          <b>{ARENA_CONFIG.name}</b>
          <small>{ARENA_CONFIG.city}</small>
        </div>
      </div>

      <EventSwitcher />

      <div className="top-right">
        <button className={`cart-btn ${count ? "has" : ""}`} onClick={() => setCart(true)}>
          {Icons.bag}
          <span className="cart-lbl">{dict.cart}</span>
          {count > 0 && <em>{count}</em>}
          {hold && count > 0 && (
            <span className="cart-timer">
              {Icons.clock}
              {hold.label}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
