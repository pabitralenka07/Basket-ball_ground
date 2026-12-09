import { ARENA_CONFIG, CATEGORIES_BY_ID } from "../config/arena";
import { ARENA_LAYOUT } from "./geometry";

function hashUnit(a, b, c, d) {
  let h = (a * 374761393 + b * 668265263 + c * 2246822519 + d * 3266489917) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function isSectionBlockedForEvent(ev, sec) {
  if (ev.type !== "concert" || sec.kind === "floor") return false;
  const [x, , z] = sec.center;
  const angle = Math.atan2(Math.abs(z), -x);
  return x < 0 && angle < (sec.tier === "upper" ? 0.62 : 0.72);
}

export function eventPrice(basePrice, priceFactor) {
  return Math.round(basePrice * priceFactor);
}

function buildEventInventory(ev) {
  const { seats, sections } = ARENA_LAYOUT;
  const sold = new Uint8Array(seats.count);
  const blockedSec = new Uint8Array(sections.length);
  const secFree = new Uint16Array(sections.length);
  const secMin = new Float64Array(sections.length);

  sections.forEach((sec) => {
    const blocked = isSectionBlockedForEvent(ev, sec);
    blockedSec[sec.idx] = blocked ? 1 : 0;

    const cat = CATEGORIES_BY_ID[sec.cat];
    secMin[sec.idx] = eventPrice(cat.price, ev.priceFactor);

    const catBias = { P: -0.05, 1: 0.18, 2: 0.08, 3: 0, 4: 0.04, 5: -0.08 }[sec.cat] || 0;
    let freeCount = 0;

    for (let i = sec.seatStart; i < sec.seatStart + sec.seatCount; i++) {
      if (blocked) {
        sold[i] = 1;
        continue;
      }
      const row = seats.row[i];
      const num = seats.num[i];
      const rowBias = sec.kind === "bowl" ? Math.max(0, 0.12 - row * 0.008) : 0;
      const target = Math.min(0.97, ev.demand + catBias + rowBias);
      const group = Math.floor(num / (2 + Math.floor(hashUnit(sec.idx, row, ev.seed, 7) * 3)));
      const isSold =
        hashUnit(sec.idx, row, group, ev.seed) < target * 0.92 ||
        hashUnit(i, ev.seed, 3, 9) < 0.07;

      sold[i] = isSold ? 1 : 0;
      if (!isSold) freeCount++;
    }
    secFree[sec.idx] = freeCount;
  });

  const gaPrice = eventPrice(CATEGORIES_BY_ID.GA.price, ev.priceFactor);
  return {
    evId: ev.id,
    sold,
    blockedSec,
    secFree,
    secMin,
    gaPrice,
  };
}

const inventoryCache = {};

export function getEventInventory(evId) {
  if (!inventoryCache[evId]) {
    const ev = ARENA_CONFIG.events.find((e) => e.id === evId);
    inventoryCache[evId] = buildEventInventory(ev);
  }
  return inventoryCache[evId];
}

export function seatPrice(inv, seatIdx) {
  return inv.secMin[ARENA_LAYOUT.seats.sec[seatIdx]];
}

export function findBestAvailable(inv, ev, qty, filterCats, excludedSet = new Set()) {
  const { sections } = ARENA_LAYOUT;
  const allowCat = (cat) => (filterCats.length ? filterCats.includes(cat) : cat !== "P");

  const rankedSections = sections
    .filter((s) => !inv.blockedSec[s.idx] && allowCat(s.cat))
    .map((s) => {
      const ang = Math.atan2(Math.abs(s.center[2]) / 13, Math.abs(s.center[0]) / 19.5);
      const penalty = ev.type === "concert" ? (s.center[0] + 40) / 80 : ang / (Math.PI / 2);
      return { s, score: CATEGORIES_BY_ID[s.cat].rank * 10 - penalty * 6 };
    })
    .sort((a, b) => a.score - b.score);

  const rowOrder = (totalRows) =>
    (totalRows > 10
      ? [4, 5, 6, 3, 7, 8, 2, 9, 10, 11, 1, 12, 13, 14, 15, 16, 17, 18]
      : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]
    ).filter((r) => r <= totalRows);

  for (const { s } of rankedSections) {
    for (const rNum of rowOrder(s.rows.length)) {
      const row = s.rows[rNum - 1];
      if (!row || row.count < qty) continue;

      let bestOffset = null;
      let bestDist = Infinity;

      for (let offset = 0; offset + qty <= row.count; offset++) {
        let ok = true;
        for (let k = 0; k < qty; k++) {
          const seatIdx = row.start + offset + k;
          if (inv.sold[seatIdx] || excludedSet.has(seatIdx)) {
            ok = false;
            break;
          }
        }
        if (!ok) continue;
        const dist = Math.abs(offset + qty / 2 - row.count / 2);
        if (dist < bestDist) {
          bestDist = dist;
          bestOffset = offset;
        }
      }

      if (bestOffset !== null && bestDist < row.count * 0.34) {
        const ids = [];
        for (let k = 0; k < qty; k++) ids.push(row.start + bestOffset + k);
        return { sec: s, ids };
      }
    }
  }

  return null;
}
