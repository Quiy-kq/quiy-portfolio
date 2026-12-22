// ─── Figma 风格属性面板：选中图片 / 画框的数值调整 ───────────────────────────
//  · 与历史记录面板互斥：打开属性面板时收起历史记录（反之亦然）
//  · Position：X / Y 数值输入（Enter 或失焦提交）
//  · Dimensions：W / H 数值输入
//  · Alignment：选中图片时，一键对齐到所在画框（左/水平中/右/上/垂直中/下）

import React, { useEffect, useState } from "react";
import { useCanvas } from "./CanvasContext";
import { CanvasPage, FRAME_TITLE_BAR_H } from "./canvasTypes";
import {
  History as HistoryIcon,
  SlidersHorizontal,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignEndHorizontal,
  Link2,
  Link2Off,
} from "lucide-react";

interface PropertiesPanelProps {
  /** 是否激活（属性面板被选中显示） */
  active: boolean;
  onSwitchToHistory: () => void;
  currentPage: CanvasPage | null;
}

const PANEL_BTN: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "rgba(255,255,255,0.06)",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 4,
  color: "rgba(255,255,255,0.6)",
  cursor: "pointer",
  width: 26,
  height: 26,
  transition: "background 0.15s, color 0.15s",
};

/** 数字输入框：Enter / 失焦时提交；鼠标滚轮 ±1 实时调整（onLive，静默不写历史） */
function NumField({
  label,
  value,
  onCommit,
  onLive,
}: {
  label: string;
  value: number;
  onCommit: (n: number) => void;
  onLive?: (n: number) => void;
}) {
  const [text, setText] = useState(String(Math.round(value)));
  useEffect(() => {
    setText(String(Math.round(value)));
  }, [value]);

  const commit = () => {
    const n = parseInt(text, 10);
    if (!isNaN(n)) {
      onCommit(n);
    } else {
      setText(String(Math.round(value)));
    }
  };

  /** 滚轮：向上 +1，向下 -1，每次一格；阻止页面滚动，保持输入框焦点 */
  const handleWheel = (e: React.WheelEvent<HTMLInputElement>) => {
    if (!onLive) return;
    e.preventDefault();
    const dir = e.deltaY < 0 ? 1 : -1;
    onLive(Math.round(value) + dir);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 3, flex: 1 }}>
      <span
        style={{
          fontSize: 9,
          color: "rgba(255,255,255,0.4)",
          letterSpacing: "0.08em",
        }}
      >
        {label}
      </span>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onFocus={(e) => e.target.select()}
        onWheel={handleWheel}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          if (e.key === "Escape") setText(String(Math.round(value)));
        }}
        style={{
          width: "100%",
          background: "rgba(255,255,255,0.08)",
          border: "1px solid rgba(255,255,255,0.12)",
          borderRadius: 4,
          color: "rgba(255,255,255,0.85)",
          fontSize: 11,
          fontFamily: "var(--fontSans)",
          padding: "4px 6px",
          outline: "none",
          boxSizing: "border-box",
        }}
      />
    </div>
  );
}

function SectionTitle({
  children,
  action,
}: {
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        margin: "10px 0 6px",
      }}
    >
      <span
        style={{
          fontSize: 9,
          color: "rgba(255,255,255,0.35)",
          letterSpacing: "0.16em",
          textTransform: "uppercase",
          fontWeight: 600,
        }}
      >
        {children}
      </span>
      {action}
    </div>
  );
}

export default function PropertiesPanel({
  active,
  onSwitchToHistory,
  currentPage,
}: PropertiesPanelProps) {
  const {
    editMode,
    selectedFrameId,
    selectedImageId,
    selectedImageIds,
    updateFrame,
    updateFrameImage,
    updateFrameSilent,
    updateFrameImageSilent,
    pushToast,
  } = useCanvas();

  /** 宽高比锁定：默认锁定（改 W 自动按比例带出 H，反之亦然） */
  const [lockRatio, setLockRatio] = useState(true);

  const frame = currentPage?.frames.find((f) => f.id === selectedFrameId) ?? null;
  const image =
    selectedImageId && frame
      ? frame.images.find((im) => im.id === selectedImageId) ?? null
      : null;

  /** 多选组：当前画框内被选中的多张图片（>1 时进入组模式） */
  const multiImages =
    frame && selectedImageIds.length > 1
      ? frame.images.filter((im) => selectedImageIds.includes(im.id))
      : [];
  const isGroup = multiImages.length > 1;

  // 组包围盒（相对画框左上角）
  const groupBounds = (() => {
    if (!isGroup) return null;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const im of multiImages) {
      minX = Math.min(minX, im.x);
      minY = Math.min(minY, im.y);
      maxX = Math.max(maxX, im.x + im.width);
      maxY = Math.max(maxY, im.y + im.height);
    }
    return {
      minX,
      minY,
      bw: maxX - minX,
      bh: maxY - minY,
    };
  })();

  // 图片可放置区域高度 = 画框高度 - 标题栏
  const contentHeight = frame ? Math.max(0, frame.height - FRAME_TITLE_BAR_H) : 0;

  // 选中对象当前值（用于 NumField 的 value 同步；多选时显示组包围盒）
  const objX = isGroup && groupBounds ? groupBounds.minX : image ? image.x : frame ? frame.x : 0;
  const objY = isGroup && groupBounds ? groupBounds.minY : image ? image.y : frame ? frame.y : 0;
  const objW = isGroup && groupBounds ? groupBounds.bw : image ? image.width : frame ? frame.width : 0;
  const objH = isGroup && groupBounds ? groupBounds.bh : image ? image.height : frame ? frame.height : 0;

  const commitPosition = (key: "x" | "y") => (n: number) => {
    if (!frame || !currentPage) return;
    // 多选组：整体移动（保持组内相对位置）
    if (isGroup && groupBounds) {
      const dx = key === "x" ? n - groupBounds.minX : 0;
      const dy = key === "y" ? n - groupBounds.minY : 0;
      for (const im of multiImages) {
        const maxX = Math.max(0, frame.width - im.width);
        const maxY = Math.max(0, contentHeight - im.height);
        const nx = Math.round(Math.max(0, Math.min(maxX, im.x + dx)));
        const ny = Math.round(Math.max(0, Math.min(maxY, im.y + dy)));
        updateFrameImage(
          currentPage.id,
          frame.id,
          im.id,
          key === "x" ? { x: nx } : { y: ny },
          "调整属性"
        );
      }
      pushToast(`已更新 ${key.toUpperCase()}`);
      return;
    }
    if (image) {
      const maxX = Math.max(0, frame.width - image.width);
      const maxY = Math.max(0, contentHeight - image.height);
      const val =
        key === "x"
          ? Math.round(Math.max(0, Math.min(maxX, n)))
          : Math.round(Math.max(0, Math.min(maxY, n)));
      const upd = key === "x" ? { x: val } : { y: val };
      updateFrameImage(currentPage.id, frame.id, image.id, upd, "调整属性");
    } else {
      const upd = key === "x" ? { x: Math.round(n) } : { y: Math.round(n) };
      updateFrame(currentPage.id, frame.id, upd, "调整属性");
    }
    pushToast(`已更新 ${key.toUpperCase()}`);
  };

  /** 滚轮实时位置调整：静默更新，不写历史（失焦/Enter 时由 NumField 统一提交一条历史） */
  const livePosition = (key: "x" | "y") => (n: number) => {
    if (!frame || !currentPage) return;
    if (isGroup && groupBounds) {
      const dx = key === "x" ? n - groupBounds.minX : 0;
      const dy = key === "y" ? n - groupBounds.minY : 0;
      for (const im of multiImages) {
        const maxX = Math.max(0, frame.width - im.width);
        const maxY = Math.max(0, contentHeight - im.height);
        const nx = Math.round(Math.max(0, Math.min(maxX, im.x + dx)));
        const ny = Math.round(Math.max(0, Math.min(maxY, im.y + dy)));
        updateFrameImageSilent(
          currentPage.id,
          frame.id,
          im.id,
          key === "x" ? { x: nx } : { y: ny }
        );
      }
      return;
    }
    if (image) {
      const maxX = Math.max(0, frame.width - image.width);
      const maxY = Math.max(0, contentHeight - image.height);
      const val =
        key === "x"
          ? Math.round(Math.max(0, Math.min(maxX, n)))
          : Math.round(Math.max(0, Math.min(maxY, n)));
      updateFrameImageSilent(
        currentPage.id,
        frame.id,
        image.id,
        key === "x" ? { x: val } : { y: val }
      );
    } else {
      updateFrameSilent(
        currentPage.id,
        frame.id,
        key === "x" ? { x: Math.round(n) } : { y: Math.round(n) }
      );
    }
  };

  const commitSize = (key: "width" | "height") => (n: number) => {
    if (!frame || !currentPage) return;
    // 多选组：整组缩放（锁定比例时按组宽高比等比，未锁定时该维度独立拉伸）
    if (isGroup && groupBounds) {
      const b = groupBounds;
      const aspect = b.bw / b.bh;
      let newBw = b.bw;
      let newBh = b.bh;
      if (key === "width") {
        newBw = Math.max(24, Math.round(n));
        newBh = lockRatio ? Math.round(newBw / aspect) : b.bh;
      } else {
        newBh = Math.max(24, Math.round(n));
        newBw = lockRatio ? Math.round(newBh * aspect) : b.bw;
      }
      applyGroupScale(newBw, newBh, false);
      pushToast(`已更新 ${key === "width" ? "W" : "H"}`);
      return;
    }
    if (image) {
      const ratio =
        image.naturalWidth && image.naturalHeight
          ? image.naturalWidth / image.naturalHeight
          : image.width / image.height;
      let w = image.width;
      let h = image.height;
      if (key === "width") {
        w = Math.max(24, Math.round(n));
        h = lockRatio ? Math.max(24, Math.round(w / ratio)) : image.height;
      } else {
        h = Math.max(24, Math.round(n));
        w = lockRatio ? Math.max(24, Math.round(h * ratio)) : image.width;
      }
      updateFrameImage(currentPage.id, frame.id, image.id, { width: w, height: h }, "调整属性");
    } else {
      const minW = 200;
      const minH = 150;
      const ratio = frame.width / frame.height;
      let w = frame.width;
      let h = frame.height;
      if (key === "width") {
        w = Math.max(minW, Math.round(n));
        h = lockRatio ? Math.max(minH, Math.round(w / ratio)) : frame.height;
      } else {
        h = Math.max(minH, Math.round(n));
        w = lockRatio ? Math.max(minW, Math.round(h * ratio)) : frame.width;
      }
      updateFrame(currentPage.id, frame.id, { width: w, height: h }, "调整属性");
    }
    pushToast(`已更新 ${key === "width" ? "W" : "H"}`);
  };

  /** 整组等比/自由缩放：组内每张图按相对包围盒比例映射（silent=true 不写历史） */
  const applyGroupScale = (
    newBw: number,
    newBh: number,
    silent: boolean
  ) => {
    if (!frame || !currentPage || !groupBounds) return;
    const b = groupBounds;
    const scaleX = newBw / b.bw;
    const scaleY = newBh / b.bh;
    for (const im of multiImages) {
      const nx = Math.round(b.minX + (im.x - b.minX) * scaleX);
      const ny = Math.round(b.minY + (im.y - b.minY) * scaleY);
      const nw = Math.max(24, Math.round(im.width * scaleX));
      const nh = Math.max(24, Math.round(im.height * scaleY));
      const upd = { x: nx, y: ny, width: nw, height: nh };
      if (silent) {
        updateFrameImageSilent(currentPage.id, frame.id, im.id, upd);
      } else {
        updateFrameImage(currentPage.id, frame.id, im.id, upd, "调整属性");
      }
    }
  };

  /** 滚轮实时尺寸调整：静默更新 + 宽高比锁定按比例联动 */
  const liveSize = (key: "width" | "height") => (n: number) => {
    if (!frame || !currentPage) return;
    if (isGroup && groupBounds) {
      const b = groupBounds;
      const aspect = b.bw / b.bh;
      let newBw = b.bw;
      let newBh = b.bh;
      if (key === "width") {
        newBw = Math.max(24, n);
        newBh = lockRatio ? Math.round(newBw / aspect) : b.bh;
      } else {
        newBh = Math.max(24, n);
        newBw = lockRatio ? Math.round(newBh * aspect) : b.bw;
      }
      applyGroupScale(newBw, newBh, true);
      return;
    }
    if (image) {
      const ratio =
        image.naturalWidth && image.naturalHeight
          ? image.naturalWidth / image.naturalHeight
          : image.width / image.height;
      if (key === "width") {
        const w = Math.max(24, n);
        const h = lockRatio ? Math.max(24, Math.round(w / ratio)) : image.height;
        updateFrameImageSilent(currentPage.id, frame.id, image.id, { width: w, height: h });
      } else {
        const h = Math.max(24, n);
        const w = lockRatio ? Math.max(24, Math.round(h * ratio)) : image.width;
        updateFrameImageSilent(currentPage.id, frame.id, image.id, { width: w, height: h });
      }
    } else {
      const minW = 200;
      const minH = 150;
      const ratio = frame.width / frame.height;
      if (key === "width") {
        const w = Math.max(minW, n);
        const h = lockRatio ? Math.max(minH, Math.round(w / ratio)) : frame.height;
        updateFrameSilent(currentPage.id, frame.id, { width: w, height: h });
      } else {
        const h = Math.max(minH, n);
        const w = lockRatio ? Math.max(minW, Math.round(h * ratio)) : frame.width;
        updateFrameSilent(currentPage.id, frame.id, { width: w, height: h });
      }
    }
  };

  const alignTo = (mode: "left" | "centerX" | "right" | "top" | "centerY" | "bottom") => {
    if (!frame || !currentPage) return;
    // 多选组：整体对齐到画框（组内相对位置不变）
    if (isGroup && groupBounds) {
      const b = groupBounds;
      let dx = 0;
      let dy = 0;
      if (mode === "left") dx = -b.minX;
      if (mode === "centerX") dx = Math.round((frame.width - b.bw) / 2) - b.minX;
      if (mode === "right") dx = Math.round(frame.width - b.bw) - b.minX;
      if (mode === "top") dy = -b.minY;
      if (mode === "centerY") dy = Math.round((contentHeight - b.bh) / 2) - b.minY;
      if (mode === "bottom") dy = Math.round(contentHeight - b.bh) - b.minY;
      for (const im of multiImages) {
        const maxX = Math.max(0, frame.width - im.width);
        const maxY = Math.max(0, contentHeight - im.height);
        const nx = Math.round(Math.max(0, Math.min(maxX, im.x + dx)));
        const ny = Math.round(Math.max(0, Math.min(maxY, im.y + dy)));
        updateFrameImage(currentPage.id, frame.id, im.id, { x: nx, y: ny }, "对齐作品");
      }
      pushToast("已对齐");
      return;
    }
    if (!image) return;
    let x = image.x;
    let y = image.y;
    if (mode === "left") x = 0;
    if (mode === "centerX") x = Math.round((frame.width - image.width) / 2);
    if (mode === "right") x = Math.round(frame.width - image.width);
    if (mode === "top") y = 0;
    if (mode === "centerY") y = Math.round((contentHeight - image.height) / 2);
    if (mode === "bottom") y = Math.round(contentHeight - image.height);
    updateFrameImage(currentPage.id, frame.id, image.id, { x, y }, "对齐作品");
    pushToast("已对齐");
  };

  const alignBtns: { mode: Parameters<typeof alignTo>[0]; icon: React.ReactNode; title: string }[] = [
    { mode: "left", icon: <AlignStartVertical size={12} />, title: "左对齐" },
    { mode: "centerX", icon: <AlignCenterVertical size={12} />, title: "水平居中" },
    { mode: "right", icon: <AlignEndVertical size={12} />, title: "右对齐" },
    { mode: "top", icon: <AlignStartHorizontal size={12} />, title: "上对齐" },
    { mode: "centerY", icon: <AlignCenterHorizontal size={12} />, title: "垂直居中" },
    { mode: "bottom", icon: <AlignEndHorizontal size={12} />, title: "下对齐" },
  ];

  const isNarrow =
    typeof window !== "undefined" && window.innerWidth < 768;

  // 属性面板仅在编辑模式显示，且与历史记录互斥
  if (!editMode || !active) return null;

  return (
    <div
      data-canvas-properties-panel="true"
      style={{
        position: "absolute",
        top: 60,
        right: 8,
        bottom: 64,
        width: isNarrow ? 150 : 220,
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
      }}
    >
      {/* ── 标题栏：属性 + 切换到历史记录 ── */}
      <div
        style={{
          padding: "10px 12px",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 4,
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <SlidersHorizontal size={12} style={{ color: "rgba(255,255,255,0.5)" }} />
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
            属性
          </span>
        </div>
        <button
          onClick={onSwitchToHistory}
          style={{
            ...PANEL_BTN,
            width: "auto",
            padding: "0 8px",
            gap: 4,
            fontSize: 9,
            letterSpacing: "0.08em",
          }}
          title="切换到历史记录面板"
        >
          <HistoryIcon size={11} />
          历史记录
        </button>
      </div>

      {/* ── 内容区 ── */}
      <div style={{ flex: 1, overflowY: "auto", padding: "0 12px 12px" }}>
        {!frame ? (
          <div
            style={{
              fontSize: 11,
              color: "rgba(255,255,255,0.3)",
              textAlign: "center",
              padding: "24px 0",
              lineHeight: 1.6,
            }}
          >
            未选中对象
            <br />
            <span style={{ fontSize: 9, color: "rgba(255,255,255,0.2)" }}>
              选中画框或图片后可调整数值
            </span>
          </div>
        ) : (
          <>
            {/* ── Position（位置）── */}
            <SectionTitle>Position</SectionTitle>
            <div style={{ display: "flex", gap: 6 }}>
              <NumField
                label="X"
                value={objX}
                onCommit={commitPosition("x")}
                onLive={livePosition("x")}
              />
              <NumField
                label="Y"
                value={objY}
                onCommit={commitPosition("y")}
                onLive={livePosition("y")}
              />
            </div>

            {/* ── Alignment（图片 / 多选组可对齐到画框）── */}
            {(image || isGroup) && (
              <>
                <SectionTitle>Alignment</SectionTitle>
                <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                  {alignBtns.map((b) => (
                    <button
                      key={b.mode}
                      onClick={() => alignTo(b.mode)}
                      title={b.title}
                      style={PANEL_BTN}
                    >
                      {b.icon}
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* ── Dimensions（尺寸 + 宽高比锁定）── */}
            <SectionTitle
              action={
                <button
                  onClick={() => setLockRatio((v) => !v)}
                  title={lockRatio ? "已锁定宽高比（改 W 自动带出 H）" : "未锁定宽高比"}
                  style={{ ...PANEL_BTN, width: 22, height: 22 }}
                >
                  {lockRatio ? <Link2 size={11} /> : <Link2Off size={11} />}
                </button>
              }
            >
              Dimensions
            </SectionTitle>
            <div style={{ display: "flex", gap: 6 }}>
              <NumField
                label="W"
                value={objW}
                onCommit={commitSize("width")}
                onLive={liveSize("width")}
              />
              <NumField
                label="H"
                value={objH}
                onCommit={commitSize("height")}
                onLive={liveSize("height")}
              />
            </div>
            <div
              style={{
                marginTop: 6,
                fontSize: 9,
                color: lockRatio ? "rgba(255,255,255,0.4)" : "rgba(255,255,255,0.2)",
                letterSpacing: "0.06em",
              }}
            >
              {lockRatio ? "🔗 宽高比已锁定" : "宽高比未锁定"}
            </div>

            <div
              style={{
                marginTop: 12,
                fontSize: 9,
                color: "rgba(255,255,255,0.25)",
                letterSpacing: "0.06em",
              }}
            >
              {isGroup
                ? `已选择 ${multiImages.length} 张图片（组合调整）`
                : image
                  ? `图层：${image.name}`
                  : `画框：${frame.name}`}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
