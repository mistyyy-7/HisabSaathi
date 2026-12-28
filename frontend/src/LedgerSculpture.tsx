import { useRef, useState, type CSSProperties } from "react";
import "./sculpture.css";

type Props = { compact?: boolean; variant?: string };
export default function LedgerSculpture({
  compact = false,
  variant = "Dashboard",
}: Props) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; tilt: typeof tilt } | null>(null);
  const clamp = (n: number) => Math.max(-18, Math.min(18, n));
  const label =
    variant === "Customers"
      ? "Customers"
      : variant === "Drafts"
        ? "Draft entries"
        : variant === "Reports"
          ? "Sales report"
          : "HisabSaathi";
  return (
    <div className={`ledger-sculpture ${compact ? "sculpture-compact" : ""}`}>
      <div
        className="sculpture-control"
        role="group"
        aria-label="Interactive 3D ledger. Drag or use arrow keys to rotate. Press Home to reset."
        tabIndex={0}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, tilt };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d)
            setTilt({
              x: clamp(d.tilt.x - (e.clientY - d.y) / 8),
              y: clamp(d.tilt.y + (e.clientX - d.x) / 8),
            });
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
        onDoubleClick={() => setTilt({ x: 0, y: 0 })}
        onKeyDown={(e) => {
          if (
            ![
              "ArrowUp",
              "ArrowDown",
              "ArrowLeft",
              "ArrowRight",
              "Home",
            ].includes(e.key)
          )
            return;
          e.preventDefault();
          if (e.key === "Home") setTilt({ x: 0, y: 0 });
          else
            setTilt((v) => ({
              x: clamp(
                v.x +
                  (e.key === "ArrowUp" ? 3 : e.key === "ArrowDown" ? -3 : 0),
              ),
              y: clamp(
                v.y +
                  (e.key === "ArrowRight" ? 3 : e.key === "ArrowLeft" ? -3 : 0),
              ),
            }));
        }}
      >
        <div className="sculpture-shadow" aria-hidden="true" />
        <div
          className="sculpture-book"
          aria-hidden="true"
          style={
            {
              "--tilt-x": `${tilt.x}deg`,
              "--tilt-y": `${tilt.y}deg`,
            } as CSSProperties
          }
        >
          <div className="book-cover" />
          <div className="book-spine" />
          {["left", "right"].map((side) => (
            <div className={`book-half book-${side}`} key={side}>
              {Array.from({ length: 10 }, (_, i) => (
                <div
                  className="book-sheet"
                  key={i}
                  style={{ transform: `translateZ(${3 + i * 1.6}px)` }}
                />
              ))}
              <div className="book-page">
                <div className="page-heading">
                  {side === "left" ? label : "Khata"}
                </div>
                <div className="page-rule" />
                {Array.from({ length: 6 }, (_, i) => (
                  <div className="ledger-rule" key={i}>
                    <i />
                    <i />
                    <i />
                  </div>
                ))}
                <span className="page-number">
                  {side === "left" ? "01" : "02"}
                </span>
              </div>
            </div>
          ))}
          <div className="book-ribbon" />
          <div className="sculpture-pen">
            <div className="pen-tip" />
            <div className="pen-body" />
            <div className="pen-band" />
            <div className="pen-cap" />
            <div className="pen-clip" />
          </div>
        </div>
      </div>
      {!compact && (
        <span className="sculpture-hint">
          Drag to explore · Arrow keys to rotate
        </span>
      )}
    </div>
  );
}
