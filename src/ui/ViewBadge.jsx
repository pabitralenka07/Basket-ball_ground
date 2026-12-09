import { t } from "../lib/i18n";
import { useArenaStore } from "../store/useArenaStore";
import { Icons } from "./Icons";

export function ViewBadge() {
  const mode = useArenaStore((s) => s.mode);
  const backFromView = useArenaStore((s) => s.backFromView);
  const dict = t();

  if (mode !== "seat") return null;

  return (
    <div className="view-badge">
      <button className="back" onClick={backFromView}>
        {Icons.back}
        {dict.backSection}
      </button>
      <span className="rec">
        <i />
        {dict.viewFrom} 360°
      </span>
    </div>
  );
}
