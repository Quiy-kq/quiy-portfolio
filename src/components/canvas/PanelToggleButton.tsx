// ─── 面板隐藏 / 呼出按钮 ───────────────────────────────────────────────────────
//  图形：白色圆角矩形轮廓 + 一条竖线把矩形分成两半（类似 Figma 侧边栏收起图标）
//  点击后一键隐藏左侧 Pages 面板与右侧历史记录面板，画布占满屏幕
//  访客浏览模式与作者编辑模式下都可用，按钮始终显示

import React from "react";

interface PanelToggleButtonProps {
  hidden: boolean;
  onToggle: () => void;
  /** 是否位于顶部工具栏内 */
  compact?: boolean;
}

export default function PanelToggleButton({ hidden, onToggle, compact = false }: PanelToggleButtonProps) {
  return (
    <button
      data-canvas-panel-toggle="true"
      onClick={onToggle}
      title={hidden ? "显示 Pages 与历史记录面板" : "隐藏面板，全屏看作品"}
      aria-label={hidden ? "显示侧边面板" : "隐藏侧边面板"}
      aria-pressed={!hidden}
      style={{
        background: hidden ? "rgba(255,255,255,0.15)" : "rgba(20,20,20,0.85)",
        backdropFilter: "blur(12px)",
        border: `1px solid ${hidden ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.12)"}`,
        borderRadius: 8,
        padding: compact ? "6px 9px" : "8px 10px",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        gap: 6,
        transition: "background 0.2s, border-color 0.2s",
        fontFamily: "var(--fontSans)",
        flexShrink: 0,
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.18)";
        (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(255,255,255,0.35)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLButtonElement).style.background = hidden
          ? "rgba(255,255,255,0.15)"
          : "rgba(20,20,20,0.85)";
        (e.currentTarget as HTMLButtonElement).style.borderColor = hidden
          ? "rgba(255,255,255,0.35)"
          : "rgba(255,255,255,0.12)";
      }}
    >
      <PanelIcon active={!hidden} size={compact ? 15 : 17} />
      {!compact && (
        <span
          style={{
            fontSize: 11,
            color: "rgba(255,255,255,0.85)",
            letterSpacing: "0.08em",
            whiteSpace: "nowrap",
          }}
        >
          {hidden ? "显示面板" : "隐藏面板"}
        </span>
      )}
    </button>
  );
}

/** 白色圆角矩形 + 中间一条竖线（两栏面板隐喻） */
function PanelIcon({ active, size = 16 }: { active: boolean; size?: number }) {
  const dividerOpacity = active ? 0.9 : 0.55;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0, display: "block" }}
    >
      <rect
        x="1.25"
        y="2.75"
        width="13.5"
        height="10.5"
        rx="2"
        stroke="#ffffff"
        strokeOpacity={active ? 0.95 : 0.6}
        strokeWidth="1.2"
      />
      <line
        x1="6.5"
        y1="2.75"
        x2="6.5"
        y2="13.25"
        stroke="#ffffff"
        strokeOpacity={dividerOpacity}
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      {/* 收起时用一个小箭头提示「面板在画面外」 */}
      {!active && (
        <path
          d="M10.6 7.2 L13 5.6 M13 5.6 L13 8.8 M13 5.6 L10.6 4"
          stroke="#ffffff"
          strokeOpacity="0.75"
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}