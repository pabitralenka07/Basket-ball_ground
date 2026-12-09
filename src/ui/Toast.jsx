import { useEffect } from "react";
import { useArenaStore } from "../store/useArenaStore";

export function Toast() {
  const toast = useArenaStore((s) => s.toast);
  const dismissToast = useArenaStore((s) => s.dismissToast);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(dismissToast, 4200);
    return () => clearTimeout(id);
  }, [toast, dismissToast]);

  if (!toast) return null;

  return (
    <div className={`toast ${toast.ok ? "ok" : ""}`} key={toast.id}>
      {toast.text}
    </div>
  );
}
