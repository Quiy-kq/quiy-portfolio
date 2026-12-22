// ─── 拖拽导入遮罩（仅编辑模式生效）──────────────────────────────────────────────

import React from "react";
import { ImagePlus } from "lucide-react";

interface DropOverlayProps {
  visible: boolean;
  hint: string;
  /** 命中的目标画框名称 */
  hoverFrameName: string | null;
}

export default function DropOverlay({ visible, hint, hoverFrameName }: DropOverlayProps) {
  if (!visible) return null;

  return (
    <div
      data-canvas-drop-overlay="true"
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 60,
        pointerEvents: "none",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(13,13,13,0.55)",
        backdropFilter: "blur(2px)",
        fontFamily: "var(--fontSans)",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
          padding: "28px 40px",
          borderRadius: 12,
          border: "1px dashed rgba(255,255,255,0.4)",
          background: "rgba(20,20,20,0.9)",
          boxShadow: "0 10px 40px rgba(0,0,0,0.6)",
        }}
      >
        <ImagePlus size={26} style={{ color: "rgba(255,255,255,0.85)" }} />
        <div
          style={{
            fontSize: 14,
            color: "rgba(255,255,255,0.95)",
            letterSpacing: "0.06em",
          }}
        >
          {hint}
        </div>
        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", letterSpacing: "0.1em" }}>
          支持 PNG / JPG / WebP / GIF
        </div>
        {hoverFrameName && (
          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.6)", letterSpacing: "0.06em" }}>
            目标画框：{hoverFrameName}
          </div>
        )}
      </div>
    </div>
  );
}