import { useEffect, useRef, useState } from "react";
import { ARENA_CONFIG, CATEGORIES_BY_ID } from "../config/arena";
import { ARENA_LAYOUT } from "../lib/geometry";
import { eventPrice, getEventInventory } from "../lib/inventory";
import { formatEventDate, formatMoney, formatRow, formatSeat, t } from "../lib/i18n";
import { useArenaStore } from "../store/useArenaStore";
import { Icons } from "./Icons";
import { sectionLabel, Stepper } from "./helpers";

const { sections, seats } = ARENA_LAYOUT;

function CategoryList() {
  const cats = useArenaStore((s) => s.cats);
  const toggleCat = useArenaStore((s) => s.toggleCat);
  const clearCats = useArenaStore((s) => s.clearCats);
  const eventId = useArenaStore((s) => s.eventId);
  const dict = t();
  const inv = getEventInventory(eventId);
  const ev = ARENA_CONFIG.events.find((e) => e.id === eventId);

  const items = ARENA_CONFIG.categories
    .filter((c) => (c.id === "GA" ? ev.type === "concert" : true))
    .map((c) => {
      let free = 0;
      if (c.id === "GA") {
        free = 1;
      } else {
        sections.forEach((sec) => {
          if (sec.cat === c.id && !inv.blockedSec[sec.idx]) free += inv.secFree[sec.idx];
        });
      }
      const price = c.id === "GA" ? inv.gaPrice : eventPrice(c.price, ev.priceFactor);
      return { ...c, free, price };
    });

  return (
    <div className="cats">
      <div className="label-row">
        <span className="label">{dict.priceCats}</span>
        {cats.length > 0 && (
          <button className="link" onClick={clearCats}>
            {dict.allCats}
          </button>
        )}
      </div>

      {items.map((item) => (
        <button
          key={item.id}
          className={`cat ${cats.includes(item.id) ? "on" : ""} ${
            cats.length && !cats.includes(item.id) ? "dim" : ""
          }`}
          onClick={() => toggleCat(item.id)}
          disabled={!item.free}
        >
          <i style={{ background: item.color }} />
          <span className="cat-name">{dict.cats[item.id]}</span>
          <span className="cat-price">
            {item.free ? formatMoney(item.price) : dict.soldOut}
          </span>
        </button>
      ))}
    </div>
  );
}

function OverviewPanel() {
  const qty = useArenaStore((s) => s.qty);
  const setQty = useArenaStore((s) => s.setQty);
  const best = useArenaStore((s) => s.best);
  const eventId = useArenaStore((s) => s.eventId);
  const dict = t();
  const ev = ARENA_CONFIG.events.find((e) => e.id === eventId);
  const inv = getEventInventory(eventId);
  const totalFree = Array.from(inv.secFree).reduce((sum, n) => sum + n, 0);

  return (
    <>
      <div className="ev-card">
        <span className="kicker">{ev.subtitle}</span>
        <h1>{ev.title}</h1>
        <p>
          {formatEventDate(ev.date)} · {ARENA_CONFIG.name}
        </p>
        <div className="avail">
          <span className="live" />
          {totalFree.toLocaleString(ARENA_CONFIG.locale)} {dict.available} {dict.seats}
        </div>
      </div>

      <div className="qty-row">
        <span className="label">{dict.qty}</span>
        <Stepper value={qty} onChange={setQty} />
      </div>

      <button className="btn primary wide" onClick={best}>
        {Icons.spark}
        <span>{dict.bestAvailable}</span>
      </button>
      <p className="micro">{dict.bestHint}</p>

      <CategoryList />
    </>
  );
}

function SectionPanel() {
  const secIdx = useArenaStore((s) => s.sec);
  const eventId = useArenaStore((s) => s.eventId);
  const picked = useArenaStore((s) => s.picked);
  const overview = useArenaStore((s) => s.overview);
  const viewSection = useArenaStore((s) => s.viewSection);
  const unpick = useArenaStore((s) => s.unpick);
  const viewFrom = useArenaStore((s) => s.viewFrom);

  const dict = t();
  const inv = getEventInventory(eventId);
  const sec = sections[secIdx];
  const cat = CATEGORIES_BY_ID[sec.cat];
  const free = inv.secFree[secIdx];
  const mine = picked.filter((id) => seats.sec[id] === secIdx);

  return (
    <>
      <button className="back" onClick={overview}>
        {Icons.back}
        {dict.back}
      </button>

      <div className="sec-head">
        <span className="kicker">{dict.tiers[sec.tier]}</span>
        <h2>{sectionLabel(secIdx, dict)}</h2>
        <div className="sec-cat">
          <i style={{ background: cat.color }} />
          {dict.cats[sec.cat]}
          <b>{formatMoney(inv.secMin[secIdx])}</b>
        </div>
        <p className="perk">{dict.perks[sec.cat]}</p>
      </div>

      <div className="meter">
        <div className="meter-bar">
          <span style={{ width: `${(free / sec.seatCount) * 100}%` }} />
        </div>
        <small>
          <b>{free}</b> / {sec.seatCount} {dict.rowsFree}
        </small>
      </div>

      <div className="legend">
        <span>
          <i className="lg-free" />
          {dict.legendFree}
        </span>
        <span>
          <i className="lg-sold" />
          {dict.legendSold}
        </span>
        <span>
          <i className="lg-sel" />
          {dict.legendSel}
        </span>
      </div>

      <p className="micro">{dict.seatHint}</p>

      <button className="btn ghost wide" onClick={() => viewSection(secIdx)}>
        {Icons.eye}
        <span>{dict.viewSection}</span>
      </button>

      {mine.length > 0 && (
        <div className="mine">
          <span className="label">{dict.yourSeats}</span>
          {mine.map((seatId) => (
            <div className="mine-row" key={seatId}>
              <span>
                {formatRow(dict, seats.row[seatId])} · <b>{formatSeat(dict, seats.num[seatId])}</b>
              </span>
              <span className="mine-act">
                <button onClick={() => viewFrom(seatId)} title={dict.view}>
                  {Icons.eye}
                </button>
                <button onClick={() => unpick(seatId)} title={dict.remove}>
                  {Icons.x}
                </button>
              </span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function FloorGAPanel() {
  const ga = useArenaStore((s) => s.ga);
  const setGA = useArenaStore((s) => s.setGA);
  const overview = useArenaStore((s) => s.overview);
  const eventId = useArenaStore((s) => s.eventId);
  const pickedCount = useArenaStore((s) => s.picked.length);
  const dict = t();
  const inv = getEventInventory(eventId);

  return (
    <>
      <button className="back" onClick={overview}>
        {Icons.back}
        {dict.back}
      </button>

      <div className="sec-head">
        <span className="kicker">{dict.floor}</span>
        <h2>{dict.ga}</h2>
        <div className="sec-cat">
          <i style={{ background: CATEGORIES_BY_ID.GA.color }} />
          {dict.cats.GA}
          <b>{formatMoney(inv.gaPrice)}</b>
        </div>
        <p className="perk">{dict.gaDesc}</p>
      </div>

      <div className="qty-row">
        <span className="label">{dict.tickets}</span>
        <Stepper value={ga} onChange={setGA} min={0} max={ARENA_CONFIG.maxTickets - pickedCount} />
      </div>
    </>
  );
}

function SheetSummary() {
  const count = useArenaStore((s) => s.picked.length + s.ga);
  useArenaStore((s) => s.picked);
  const totals = useArenaStore((s) => s.totals);
  const setCart = useArenaStore((s) => s.setCart);
  const dict = t();

  if (!count) return null;
  const { total } = totals();

  return (
    <div className="sheet-sum">
      <div className="ss-info">
        <b>
          {count} {dict.selectedN}
        </b>
        <span>{formatMoney(total)}</span>
      </div>
      <button
        className="btn primary"
        onClick={(e) => {
          e.stopPropagation();
          setCart(true);
        }}
      >
        {Icons.bag}
        <span>{dict.cart}</span>
      </button>
    </div>
  );
}

export function Panel() {
  const mode = useArenaStore((s) => s.mode);
  const sec = useArenaStore((s) => s.sec);
  const count = useArenaStore((s) => s.picked.length + s.ga);
  const [open, setOpen] = useState(true);
  const touchY = useRef(null);

  useEffect(() => {
    if (window.innerWidth < 760) setOpen(mode === "overview");
  }, [mode, sec]);

  const onTouchStart = (e) => {
    touchY.current = e.touches[0].clientY;
  };

  const onTouchEnd = (e) => {
    if (touchY.current === null) return;
    const dy = e.changedTouches[0].clientY - touchY.current;
    touchY.current = null;
    if (dy < -24) setOpen(true);
    else if (dy > 24) setOpen(false);
  };

  let body = null;
  let bodyKey = "ov";
  if (mode === "section" && sec === "GA") {
    body = <FloorGAPanel />;
    bodyKey = "ga";
  } else if (mode === "section" && sec !== null) {
    body = <SectionPanel />;
    bodyKey = `s${sec}`;
  } else if (mode === "overview") {
    body = <OverviewPanel />;
  }

  if (!body) return null;

  return (
    <aside
      className={`panel ${open ? "open" : "closed"} ${count ? "has-sum" : ""} ${
        mode === "overview" ? "is-ov" : "is-sec"
      }`}
    >
      <div className="sheet-top" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <button
          className="sheet-handle"
          onClick={() => setOpen(!open)}
          aria-label="panel"
          aria-expanded={open}
        >
          <span />
        </button>
        <SheetSummary />
      </div>
      <div className="panel-body" key={bodyKey}>
        {body}
      </div>
    </aside>
  );
}
