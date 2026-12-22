// ─── 历史记录面板（PS 风格）──────────────────────────────────────────────────────

import React, { useEffect, useRef, useState } from "react";
import { useCanvas } from "./CanvasContext";
import { History as HistoryIcon, Undo2, Redo2, Trash2, ChevronDown, SlidersHorizontal } from "lucide-react";

/**
 * PS 风格 History 面板：
 * - 深色背景、白/灰文字
 * - 操作按时间顺序列出，最新的在底部
 * - 点击任意条目跳转到该状态
 * - 当前条目高亮（左侧白竖线 + 浅底）
 * - 仅在 editMode 下显示
 */
export default function HistoryPanel({
  forceHidden = false,
  onSwitchToProperties,
}: {
  forceHidden?: boolean;
  onSwitchToProperties?: () => void;
} = {}) {
  const {
    editMode,
    history,
    historyIndex,
    jumpHistory,
    undo,
    redo,
    canUndo,
    canRedo,
    clearHistory,
  } = useCanvas();

  const listRef = useRef<HTMLDivElement>(null);
  // 窄屏（手机）默认收起，避免遮挡画布
  const [isCollapsed, setCollapsed] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 768
  );
  const [isNarrow, setIsNarrow] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 768
  );

  // 视口变化时同步窄屏状态
  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // 当前条目变化时：若列表本来就在底部附近则跟随滚动
  useEffect(() => {
    const container = listRef.current;
    if (!container) return;
    const isNearBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight < 80;
    if (isNearBottom) {
      container.scrollTop = container.scrollHeight;
    }
  }, [historyIndex, history.length]);

  if (!editMode || forceHidden) return null;

  return (
    <div
      data-canvas-history-panel="true"
      style={{
        position: "absolute",
        top: 60,
        right: 8,
        bottom: 64,
        // 桌面固定 220px，窄屏收到 150px 左右
        width: isCollapsed ? 40 : (isNarrow ? 150 : 220),
        maxWidth: "58vw",
        zIndex: 25,
        background: "rgba(13,13,13,0.92)",
        backdropFilter: "blur(12px)",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 8,
        display: "flex",
        flexDirection: "column",
        fontFamily: "var(--fontSans)",
        boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
        pointerEvents: "auto",
        transition: "width 0.2s ease",
      }}
    >
      {/* ── 标题栏 ── */}
      <div
        style={{
          padding: isNarrow ? "8px 8px" : "10px 12px",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 4,
          flexShrink: 0,
        }}
      >
        {!isCollapsed && (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <HistoryIcon size={12} style={{ color: "rgba(255,255,255,0.5)" }} />
              <span
                style={{
                  fontSize: 10,
                  color: "rgba(255,255,255,0.7)",
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                }}
              >
                历史记录
              </span>
            </div>
          </>
        )}

        <div style={{ display: "flex", gap: 3, flex: 1, justifyContent: "flex-end" }}>
          {!isCollapsed && (
            <>
              {onSwitchToProperties && (
                <PanelBtn title="打开属性面板" onClick={onSwitchToProperties}>
                  <SlidersHorizontal size={11} />
                </PanelBtn>
              )}
              <PanelBtn title="撤销 (Ctrl+Z)" disabled={!canUndo} onClick={undo}>
                <Undo2 size={11} />
              </PanelBtn>
              <PanelBtn title="重做 (Ctrl+Shift+Z / Ctrl+Y)" disabled={!canRedo} onClick={redo}>
                <Redo2 size={11} />
              </PanelBtn>
              <PanelBtn title="清空历史记录" disabled={history.length <= 1} onClick={clearHistory}>
                <Trash2 size={11} />
              </PanelBtn>
            </>
          )}
          <PanelBtn
            title={isCollapsed ? "展开历史记录" : "收起历史记录"}
            onClick={() => setCollapsed((c) => !c)}
          >
            <ChevronDown
              size={11}
              style={{
                transform: isCollapsed ? "rotate(180deg)" : "none",
                transition: "transform 0.2s ease",
              }}
            />
          </PanelBtn>
        </div>
      </div>

      {/* ── 列表 ── */}
      {!isCollapsed && (
        <div
          ref={listRef}
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "4px 0",
          }}
        >
          {history.length === 0 && (
            <div
              style={{
                padding: "16px",
                fontSize: 11,
                color: "rgba(255,255,255,0.3)",
                textAlign: "center",
              }}
            >
              暂无历史记录
            </div>
          )}

          {history.map((entry, idx) => {
            const isCurrent = idx === historyIndex;
            return (
              <button
                key={entry.id}
                data-hid={entry.id}
                onClick={() => jumpHistory(idx)}
                title={`跳转到「${entry.label}」`}
                style={{
                  width: "100%",
                  padding: isNarrow ? "6px 8px 6px 10px" : "7px 12px 7px 14px",
                  background: isCurrent
                    ? "rgba(255,255,255,0.09)"
                    : idx % 2 === 0
                    ? "rgba(255,255,255,0.015)"
                    : "transparent",
                  border: "none",
                  cursor: "pointer",
                  textAlign: "left",
                  position: "relative",
                  fontFamily: "var(--fontSans)",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  transition: "background 0.12s",
                }}
                onMouseEnter={(e) => {
                  if (!isCurrent)
                    (e.currentTarget as HTMLButtonElement).style.background =
                      "rgba(255,255,255,0.05)";
                }}
                onMouseLeave={(e) => {
                  if (!isCurrent) {
                    (e.currentTarget as HTMLButtonElement).style.background =
                      idx % 2 === 0 ? "rgba(255,255,255,0.015)" : "transparent";
                  }
                }}
              >
                {isCurrent && (
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 4,
                      bottom: 4,
                      width: 2,
                      background: "#ffffff",
                      borderRadius: 1,
                    }}
                  />
                )}
                <span
                  style={{
                    width: 14,
                    fontSize: 9,
                    color: isCurrent ? "rgba(255,255,255,0.65)" : "rgba(255,255,255,0.25)",
                    fontFamily: "monospace",
                    textAlign: "right",
                    flexShrink: 0,
                  }}
                >
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span
                  style={{
                    flex: 1,
                    fontSize: 11,
                    color: isCurrent ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.55)",
                    fontWeight: isCurrent ? 600 : 400,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    letterSpacing: "0.02em",
                  }}
                >
                  {entry.label}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* ── 底部快捷键说明 ── */}
      {!isCollapsed && (
        <div
          style={{
            padding: "8px 12px",
            borderTop: "1px solid rgba(255,255,255,0.06)",
            fontSize: 9,
            color: "rgba(255,255,255,0.3)",
            letterSpacing: "0.1em",
            display: "flex",
            flexDirection: "column",
            gap: 2,
            flexShrink: 0,
          }}
        >
          <div>
            <Kbd>Ctrl</Kbd>+<Kbd>Z</Kbd> 撤销 · <Kbd>Shift</Kbd> 重做
          </div>
          <div>
            按住 <Kbd>Shift</Kbd> 拖动对齐 · 缩放等比
          </div>
        </div>
      )}
    </div>
  );
}

function PanelBtn({
  children,
  title,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  title: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      title={title}
      disabled={disabled}
      onClick={onClick}
      style={{
        background: "rgba(255,255,255,0.06)",
        border: "1px solid rgba(255,255,255,0.1)",
        color: disabled ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.7)",
        cursor: disabled ? "not-allowed" : "pointer",
        padding: "3px 6px",
        borderRadius: 4,
        display: "flex",
        alignItems: "center",
        fontFamily: "var(--fontSans)",
        transition: "all 0.15s",
      }}
      onMouseEnter={(e) => {
        if (disabled) return;
        (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.12)";
        (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.95)";
      }}
      onMouseLeave={(e) => {
        if (disabled) return;
        (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.06)";
        (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.7)";
      }}
    >
      {children}
    </button>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <span
      style={{
        fontSize: 9,
        padding: "0 4px",
        margin: "0 2px",
        background: "rgba(255,255,255,0.08)",
        border: "1px solid rgba(255,255,255,0.12)",
        borderRadius: 2,
        color: "rgba(255,255,255,0.65)",
        fontFamily: "monospace",
      }}
    >
      {children}
    </span>
  );
}
