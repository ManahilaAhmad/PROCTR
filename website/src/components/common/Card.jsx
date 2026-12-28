import { C } from "../../theme/colors";

export default function Card({ children, style = {}, className = '', onClick }) {
  const clickable = onClick ? {
    onClick,
    role: "button",
    tabIndex: 0,
    onKeyDown: event => {
      if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        onClick(event);
      }
    },
  } : {};
  return (
    <div {...clickable} className={`proctr-card ${className}`.trim()} style={{ background: C.white, borderRadius: 14, border: `1px solid ${C.grey200}`, padding: 24, ...style }}>
      {children}
    </div>
  );
}
