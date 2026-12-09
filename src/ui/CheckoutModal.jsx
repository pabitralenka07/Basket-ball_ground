import { ARENA_CONFIG } from "../config/arena";
import { t } from "../lib/i18n";
import { useArenaStore } from "../store/useArenaStore";

export function CheckoutModal() {
  const checkout = useArenaStore((s) => s.checkout);
  const setCheckout = useArenaStore((s) => s.setCheckout);
  const dict = t();

  if (!checkout) return null;

  return (
    <div className="modal-wrap" onClick={() => setCheckout(false)}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <span className="kicker">{ARENA_CONFIG.name}</span>
        <h3>{dict.demoTitle}</h3>
        <p>{dict.demoBody}</p>
        <button className="btn primary wide" onClick={() => setCheckout(false)}>
          {dict.demoOk}
        </button>
      </div>
    </div>
  );
}
