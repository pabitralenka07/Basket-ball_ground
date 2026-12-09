import { t } from "../lib/i18n";
import { useArenaStore } from "../store/useArenaStore";

export function Hint() {
  const mode = useArenaStore((s) => s.mode);
  const dict = t();

  const text =
    mode === "seat"
      ? dict.viewHint
      : mode === "section"
        ? dict.seatHint
        : mode === "overview"
          ? dict.hint
          : null;

  return text ? <div className="hint">{text}</div> : null;
}
