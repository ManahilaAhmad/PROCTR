import { useRef, useState } from "react";
import { C } from "../../theme/colors";

// Double-click safe: while the click handler's work (a returned promise) is running, further
// clicks are ignored. A ref is used so two clicks in the same instant cannot both get through.
// Very fast repeat clicks on handlers that return nothing are also ignored for a moment.
const REPEAT_CLICK_MS = 400;

export default function Btn({ children, variant = "primary", onClick, style = {}, size = "md", disabled = false, type, title }) {
  const pendingRef = useRef(false);
  const lastClickRef = useRef(0);
  const [pending, setPending] = useState(false);

  const handleClick = event => {
    if (!onClick) return;
    const now = Date.now();
    if (pendingRef.current || now - lastClickRef.current < REPEAT_CLICK_MS) {
      event.preventDefault();
      return;
    }
    lastClickRef.current = now;
    const result = onClick(event);
    if (result && typeof result.then === "function") {
      pendingRef.current = true;
      setPending(true);
      Promise.resolve(result).catch(() => {}).finally(() => {
        pendingRef.current = false;
        setPending(false);
      });
    }
  };

  const isDisabled = disabled || pending;
  const pad = size === "sm" ? "7px 16px" : size === "lg" ? "13px 28px" : "9px 20px";
  const base = { border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 600, fontSize: size === "sm" ? 13 : 14, padding: pad, transition: "opacity .15s", display: "inline-flex", alignItems: "center", gap: 6, ...style };
  const variants = {
    primary: { background: C.teal, color: C.white },
    navy: { background: C.navy, color: C.white },
    outline: { background: "transparent", color: C.navy, border: `2px solid ${C.navy}` },
    ghost: { background: "transparent", color: C.grey500, border: `1.5px solid ${C.grey200}` },
    danger: { background: C.red, color: C.white },
    success: { background: C.green, color: C.white },
  };
  return <button type={type} title={title} aria-busy={pending || undefined} className={`proctr-btn-${variant}`} disabled={isDisabled} style={{ ...base, ...variants[variant], ...(isDisabled ? { opacity: 0.5, cursor: 'wait' } : {}) }} onClick={handleClick}>{children}</button>;
}
