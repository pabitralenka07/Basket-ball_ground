import { ARENA_CONFIG } from "../config/arena";

export const DICT = {
  tickets: "Tickets",
  cart: "Cart",
  qty: "Number of tickets",
  priceCats: "Price categories",
  allCats: "All",
  bestAvailable: "Best available seats",
  bestHint: "Seats together with the best view",
  noBest: "Not enough adjacent seats available for this filter.",
  from: "",
  fromPrefix: "from ",
  available: "available",
  soldOut: "Sold out",
  blocked: "Not on sale",
  section: "Section",
  row: "row",
  rowCap: "Row",
  seat: "seat",
  seatCap: "Seat",
  suite: "Suite",
  floor: "Floor",
  ga: "General admission",
  gaDesc: "Standing area in front of the stage.",
  view: "View from seat",
  viewSection: "View from section",
  addSeat: "Select seat",
  remove: "Remove",
  removeSeat: "Cancel",
  back: "Back to map",
  backSection: "Back to section",
  hint: "Drag to rotate · scroll to zoom · click a section",
  seatHint: "Click an available seat to select it",
  viewHint: "Drag to look around · scroll to zoom",
  legendFree: "Available",
  legendSold: "Sold",
  legendSel: "Selected",
  yourSeats: "Your seats",
  empty: "No seats selected yet. Click a section on the map.",
  subtotal: "Tickets",
  fee: "Service fee",
  total: "Total",
  checkout: "Continue to payment",
  hold: "Your seats are held for",
  holdExpired: "Your hold expired and the seats were released.",
  added: "seats added",
  limit: "You can buy up to {n} tickets at once.",
  tiers: {
    lower: "Lower bowl",
    suite: "Premium suite",
    upper: "Upper level",
    floor: "Floor",
  },
  cats: {
    P: "Premium suite",
    1: "Category 1",
    2: "Category 2",
    3: "Category 3",
    4: "Category 4",
    5: "Category 5",
    GA: "General admission",
  },
  perks: {
    P: "Padded leather seat · lounge · welcome drink",
    1: "Center section on the long side, best view",
    2: "Corner section, diagonal view",
    3: "End section, facing down the length of the floor",
    4: "Upper level, center",
    5: "Upper level, panorama",
    GA: "Floor in front of the stage",
  },
  demoTitle: "Demo checkout",
  demoBody:
    "In production this connects to the ticketing system and payment provider (e.g. Stripe, Adyen). Selected seats are reserved in real time.",
  demoOk: "Got it",
  seats: "seats",
  ticket: "ticket",
  stage: "STAGE",
  changeEvent: "Change event",
  rowsFree: "seats available in this section",
  loading: "Loading arena",
  viewFrom: "View",
  selectedN: "selected",
};

export function t() {
  return DICT;
}

export function formatRow(_dict, row) {
  return `Row ${row}`;
}

export function formatSeat(_dict, num) {
  return `Seat ${num}`;
}

export function formatSeatRange(_dict, from, to) {
  const span = from === to ? from : `${from}–${to}`;
  return `Seat${from === to ? "" : "s"} ${span}`;
}

export function formatMoney(amount) {
  const decimals = Number.isInteger(amount) ? 0 : 2;
  return new Intl.NumberFormat(ARENA_CONFIG.locale, {
    style: "currency",
    currency: ARENA_CONFIG.currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

export function formatFromPrice(amount) {
  return `${DICT.fromPrefix}${formatMoney(amount)}${DICT.from}`;
}

export function formatEventDate(iso) {
  return new Intl.DateTimeFormat(ARENA_CONFIG.locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}
