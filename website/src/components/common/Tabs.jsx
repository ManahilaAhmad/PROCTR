import { C } from "../../theme/colors";

// On narrow screens the tab row scrolls sideways instead of wrapping or running off the edge.
export default function Tabs({ tabs, active, onChange }) {
  return (
    <div className="proctr-tabs" role="tablist" style={{ display: "flex", gap: 4, marginBottom: 28, borderBottom: `2px solid ${C.grey200}`, paddingBottom: 0, overflowX: "auto", overflowY: "hidden", scrollbarWidth: "none" }}>
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={active === t.id} className={`proctr-tab${active === t.id ? " active" : ""}`} onClick={() => onChange(t.id)}
          style={{ padding: "10px 20px", border: "none", background: "none", cursor: "pointer", fontWeight: 700, fontSize: 14, color: active === t.id ? C.teal : C.grey500, borderBottom: `2px solid ${active === t.id ? C.teal : "transparent"}`, marginBottom: -2, transition: "all .15s", whiteSpace: "nowrap", flexShrink: 0 }}>
          {t.label}
        </button>
      ))}
    </div>
  );
}
