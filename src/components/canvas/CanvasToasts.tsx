// ─── 画布右下角轻量 toast（自实现，避免与已有 sonner 冲突；只在画布内显示）──────

import React, { useEffect, useState } from "react";
import { useCanvas } from "./CanvasContext";
import { CheckCircle2 } from "lucide-react";

export default function CanvasToasts() {
  const { toasts, dismissToast } = useCanvas();

  // 窄屏时上移，避开底部缩放指示
  const [isNarrow, setIsNarrow] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 768
  );
  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      data-canvas-toasts="true"
      style={{
        position: "absolute",
        right: isNarrow ? 8 : 16,
        bottom: isNarrow ? 56 : 70,
        zIndex: 30,
        display: "flex",
        flexDirection: "column",
        gap: 8,
        alignItems: "flex-end",
        pointerEvents: "auto",
        fontFamily: "var(--fontSans)",
        maxWidth: "80vw",
      }}
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          onClick={() => dismissToast(t.id)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: isNarrow ? "6px 10px" : "7px 14px",
            background: "rgba(0,0,0,0.88)",
            backdropFilter: "blur(10px)",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: 6,
            color: "rgba(255,255,255,0.95)",
            fontSize: isNarrow ? 11 : 12,
            letterSpacing: "0.04em",
            boxShadow: "0 6px 18px rgba(0,0,0,0.55)",
            cursor: "pointer",
            animation: "canvas-toast-in 0.22s ease-out both",
            whiteSpace: "nowrap",
          }}
        >
          <CheckCircle2 size={13} style={{ color: "rgba(255,255,255,0.7)", flexShrink: 0 }} />
          <span>{t.text}</span>
        </div>
      ))}

      <style>{`
        @keyframes canvas-toast-in {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
