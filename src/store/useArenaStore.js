import { create } from "zustand";
import { ARENA_CONFIG } from "../config/arena";
import { ARENA_LAYOUT } from "../lib/geometry";
import { findBestAvailable, getEventInventory, seatPrice } from "../lib/inventory";
import { formatRow, formatSeatRange, t } from "../lib/i18n";

export const useArenaStore = create((set, get) => ({
  eventId: ARENA_CONFIG.events[0].id,
  mode: "intro",
  hoverSec: null,
  pointer: [0, 0],
  sec: null,
  hoverSeat: null,
  focusSeat: null,
  viewSeat: null,
  picked: [],
  ga: 0,
  qty: 2,
  cats: [],
  cartOpen: false,
  holdUntil: null,
  toast: null,
  checkout: false,
  camBusy: false,
  ready: false,

  setReady: (ready) => set({ ready }),
  ev: () => ARENA_CONFIG.events.find((e) => e.id === get().eventId),
  inv: () => getEventInventory(get().eventId),

  setEvent: (eventId) =>
    set({
      eventId,
      picked: [],
      ga: 0,
      sec: null,
      focusSeat: null,
      viewSeat: null,
      hoverSec: null,
      mode: "overview",
      holdUntil: null,
      cats: [],
    }),

  setQty: (qty) => set({ qty: Math.max(1, Math.min(ARENA_CONFIG.maxTickets, qty)) }),

  toggleCat: (cat) =>
    set((state) => ({
      cats: state.cats.includes(cat)
        ? state.cats.filter((c) => c !== cat)
        : [...state.cats, cat],
    })),

  clearCats: () => set({ cats: [] }),

  setHoverSec: (hoverSec, pointer) =>
    set(pointer ? { hoverSec, pointer } : { hoverSec }),

  setPointer: (pointer) => set({ pointer }),
  setHoverSeat: (hoverSeat) => set({ hoverSeat }),

  openSection: (sec) =>
    set({
      sec,
      mode: "section",
      hoverSec: null,
      hoverSeat: null,
      focusSeat: null,
      viewSeat: null,
    }),

  overview: () =>
    set({
      sec: null,
      mode: "overview",
      hoverSeat: null,
      focusSeat: null,
      viewSeat: null,
    }),

  backFromView: () => {
    const state = get();
    set({
      mode: state.sec !== null ? "section" : "overview",
      viewSeat: null,
    });
  },

  viewFrom: (seatIdx) =>
    set({
      viewSeat: seatIdx,
      focusSeat: seatIdx,
      mode: "seat",
      sec: ARENA_LAYOUT.seats.sec[seatIdx],
      hoverSec: null,
      hoverSeat: null,
    }),

  viewSection: (secIdx) => {
    const sec = ARENA_LAYOUT.sections[secIdx];
    const inv = get().inv();
    const targetRowIdx = Math.floor(sec.rows.length * 0.35);
    const targetRow = sec.rows[targetRowIdx];
    let chosen = targetRow.start + Math.floor(targetRow.count / 2);

    outer: for (let delta = 0; delta < sec.rows.length; delta++) {
      for (const rIdx of [targetRowIdx + delta, targetRowIdx - delta]) {
        const row = sec.rows[rIdx];
        if (!row) continue;
        const mid = Math.floor(row.count / 2);
        for (let k = 0; k < row.count; k++) {
          const offset = k % 2 ? -((k + 1) >> 1) : k >> 1;
          const idx = row.start + mid + offset;
          if (idx >= row.start && idx < row.start + row.count && !inv.sold[idx]) {
            chosen = idx;
            break outer;
          }
        }
      }
    }
    get().viewFrom(chosen);
  },

  togglePick: (seatIdx) => {
    const state = get();
    if (state.inv().sold[seatIdx]) return;
    const dict = t();

    if (state.picked.includes(seatIdx)) {
      const next = state.picked.filter((id) => id !== seatIdx);
      set({
        picked: next,
        focusSeat: next.length ? next[next.length - 1] : null,
        holdUntil: next.length || state.ga ? state.holdUntil : null,
      });
      return;
    }

    if (state.picked.length + state.ga >= ARENA_CONFIG.maxTickets) {
      set({
        toast: {
          text: dict.limit.replace("{n}", ARENA_CONFIG.maxTickets),
          id: Date.now(),
        },
      });
      return;
    }

    set({
      picked: [...state.picked, seatIdx],
      focusSeat: seatIdx,
      holdUntil: state.holdUntil || Date.now() + ARENA_CONFIG.holdMinutes * 60000,
    });
  },

  unpick: (seatIdx) => get().togglePick(seatIdx),

  setGA: (count) => {
    const state = get();
    const next = Math.max(0, Math.min(ARENA_CONFIG.maxTickets - state.picked.length, count));
    set({
      ga: next,
      holdUntil:
        next || state.picked.length
          ? state.holdUntil || Date.now() + ARENA_CONFIG.holdMinutes * 60000
          : null,
    });
  },

  best: () => {
    const state = get();
    const dict = t();
    const remaining = ARENA_CONFIG.maxTickets - state.picked.length - state.ga;
    const count = Math.min(state.qty, remaining);

    if (count <= 0) {
      set({
        toast: {
          text: dict.limit.replace("{n}", ARENA_CONFIG.maxTickets),
          id: Date.now(),
        },
      });
      return;
    }

    const match = findBestAvailable(
      state.inv(),
      state.ev(),
      count,
      state.cats.filter((c) => c !== "GA"),
      new Set(state.picked),
    );

    if (!match) {
      set({ toast: { text: dict.noBest, id: Date.now() } });
      return;
    }

    const row = ARENA_LAYOUT.seats.row[match.ids[0]];
    const firstNum = ARENA_LAYOUT.seats.num[match.ids[0]];
    const lastNum = ARENA_LAYOUT.seats.num[match.ids[match.ids.length - 1]];

    set({
      picked: [...state.picked, ...match.ids],
      sec: match.sec.idx,
      mode: "section",
      focusSeat: match.ids[0],
      holdUntil: state.holdUntil || Date.now() + ARENA_CONFIG.holdMinutes * 60000,
      toast: {
        text: `${match.ids.length} ${dict.added}: ${match.sec.id} · ${formatRow(dict, row)} · ${formatSeatRange(dict, firstNum, lastNum)}`,
        id: Date.now(),
        ok: true,
      },
    });
  },

  totals: () => {
    const state = get();
    const inv = state.inv();
    const sub =
      state.picked.reduce((sum, idx) => sum + seatPrice(inv, idx), 0) +
      state.ga * inv.gaPrice;
    const fee = Math.round(sub * ARENA_CONFIG.serviceFeeRate * 100) / 100;
    return {
      sub,
      fee,
      total: sub + fee,
      count: state.picked.length + state.ga,
    };
  },

  expire: () => {
    const dict = t();
    set({
      picked: [],
      ga: 0,
      holdUntil: null,
      toast: { text: dict.holdExpired, id: Date.now() },
    });
  },

  setCart: (cartOpen) => set({ cartOpen }),
  setCheckout: (checkout) => set({ checkout }),
  dismissToast: () => set({ toast: null }),
  setCamBusy: (camBusy) => set({ camBusy }),
  setMode: (mode) => set({ mode }),
}));
