// ─── 画布查看器：拖拽平移 + 滚轮缩放 + 网格背景 ────────────────────────────────

import React, { useRef, useState, useEffect, useCallback } from "react";

export interface Viewport {
  x: number;
  y: number;
  scale: number;
}

interface CanvasViewerProps {
  children?: React.ReactNode;
  /** 受控视口：由父组件决定（例如聚焦某个 Frame 时） */
  viewport?: Viewport;
  /** 视口变化回调（拖拽/缩放时触发），父组件可回写实现受控 */
  onViewportChange?: (vp: Viewport) => void;
  className?: string;
  style?: React.CSSProperties;
  minScale?: number;
  maxScale?: number;
  enablePan?: boolean;
  enableZoom?: boolean;
}

const MIN_SCALE = 0.1;
const MAX_SCALE = 3;
const ZOOM_SENSITIVITY = 0.003;

export default function CanvasViewer({
  children,
  viewport: controlledViewport,
  onViewportChange,
  className = "",
  style = {},
  minScale = MIN_SCALE,
  maxScale = MAX_SCALE,
  enablePan = true,
  enableZoom = true,
}: CanvasViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // 非受控模式下的内部视口
  const [internalViewport, setInternalViewport] = useState<Viewport>({ x: 0, y: 0, scale: 1 });
  const isControlled = controlledViewport !== undefined;

  // 当前生效的视口：受控时优先使用外部值
  const viewport: Viewport = isControlled ? controlledViewport : internalViewport;

  // 实时视口引用：高频事件（触摸/惯性/滚轮）一律从 ref 读最新值，
  // 避免闭包旧视口导致缩放/平移基准错乱、画面一卡一卡
  const viewportRef = useRef<Viewport>(viewport);
  viewportRef.current = viewport;

  const isDragging = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });

  // ─── 触屏：单指拖动画布 / 双指捏合缩放 ────────────────────────────────────
  const touchPanRef = useRef<{ x: number; y: number } | null>(null);
  const pinchRef = useRef<{
    dist: number;
    scale: number;
    cx: number;
    cy: number;
  } | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const touchActiveRef = useRef(false); // 是否已进入"拖动画布"模式（超过滑动阈值）

  // ─── 惯性滑动：触屏松手后平滑减速滑行（类似原生 App 手感）───────────────
  const velocityRef = useRef({ vx: 0, vy: 0 });
  const inertiaFrameRef = useRef<number | null>(null);

  const stopInertia = () => {
    if (inertiaFrameRef.current !== null) {
      cancelAnimationFrame(inertiaFrameRef.current);
      inertiaFrameRef.current = null;
    }
  };

  const startInertia = (vx: number, vy: number) => {
    stopInertia();
    let vvx = vx;
    let vvy = vy;
    const DECAY = 0.94; // 每帧衰减 6%，约 0.4 秒滑完
    const tick = () => {
      vvx *= DECAY;
      vvy *= DECAY;
      if (Math.abs(vvx) < 0.12 && Math.abs(vvy) < 0.12) {
        inertiaFrameRef.current = null;
        return;
      }
      setViewport((v) => ({ ...v, x: v.x + vvx, y: v.y + vvy }));
      inertiaFrameRef.current = requestAnimationFrame(tick);
    };
    inertiaFrameRef.current = requestAnimationFrame(tick);
  };

  const handleTouchStart = (e: TouchEvent) => {
    const container = containerRef.current;
    if (!container) return;
    const t = e.touches;
    if (t.length === 1) {
      // 手指按下：停止惯性滑行
      stopInertia();
      // 记录起点：用于区分"轻触"（不拦截，交给内容层 tap）与"拖动平移"
      touchStartRef.current = { x: t[0].clientX, y: t[0].clientY, t: Date.now() };
      touchActiveRef.current = false;
      pinchRef.current = null;
    } else if (t.length >= 2) {
      e.preventDefault();
      stopInertia();
      touchStartRef.current = null;
      touchActiveRef.current = true;
      const rect = container.getBoundingClientRect();
      pinchRef.current = {
        dist: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY),
        scale: viewportRef.current.scale,
        cx: (t[0].clientX + t[1].clientX) / 2 - rect.left,
        cy: (t[0].clientY + t[1].clientY) / 2 - rect.top,
      };
    }
  };

  const handleTouchMove = (e: TouchEvent) => {
    const container = containerRef.current;
    if (!container) return;
    const t = e.touches;

    // 双指：捏合缩放（以两指中心为缩放中心），同时支持双指平移
    if (t.length >= 2 && pinchRef.current) {
      e.preventDefault();
      const p = pinchRef.current;
      const cur = viewportRef.current;
      const dx = t[0].clientX - t[1].clientX;
      const dy = t[0].clientY - t[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (p.dist > 0) {
        let newScale = Math.min(maxScale, Math.max(minScale, p.scale * (dist / p.dist)));
        const scaleFactor = newScale / p.scale;
        const newX = p.cx - (p.cx - cur.x) * scaleFactor;
        const newY = p.cy - (p.cy - cur.y) * scaleFactor;
        commitViewportNow({ x: newX, y: newY, scale: newScale });
      }
      // 更新基准，支持双指整体移动；scale 基准用实时值，保证每帧比例连续不跳变
      const rect = container.getBoundingClientRect();
      pinchRef.current = {
        dist,
        scale: viewportRef.current.scale,
        cx: (t[0].clientX + t[1].clientX) / 2 - rect.left,
        cy: (t[0].clientY + t[1].clientY) / 2 - rect.top,
      };
      return;
    }

    // 单指：超过滑动阈值才进入拖动画布模式
    if (t.length === 1 && touchStartRef.current) {
      const dx = t[0].clientX - touchStartRef.current.x;
      const dy = t[0].clientY - touchStartRef.current.y;
      const moved = Math.abs(dx) + Math.abs(dy);
      if (!touchActiveRef.current && moved < 12) return; // 轻微移动：视为 tap，不拦截
      if (!touchActiveRef.current) {
        // 首次超过阈值：进入平移模式并锁定起点，避免跳动
        touchActiveRef.current = true;
        e.preventDefault();
        touchPanRef.current = { x: t[0].clientX, y: t[0].clientY };
        return;
      }
      e.preventDefault();
      if (touchPanRef.current) {
        const ddx = t[0].clientX - touchPanRef.current.x;
        const ddy = t[0].clientY - touchPanRef.current.y;
        touchPanRef.current = { x: t[0].clientX, y: t[0].clientY };
        const cur = viewportRef.current;
        commitViewportNow({ ...cur, x: cur.x + ddx, y: cur.y + ddy });
        // 采样滑动速度（每帧位移，供松手后惯性滑行）
        velocityRef.current = { vx: ddx, vy: ddy };
      }
    }
  };

  const handleTouchEnd = (e: TouchEvent) => {
    if (e.touches.length === 0) {
      // 松手：若刚才是拖动（非轻触）且滑动速度够快，启动惯性滑行
      if (touchActiveRef.current && touchPanRef.current) {
        const { vx, vy } = velocityRef.current;
        const speed = Math.hypot(vx, vy);
        if (speed > 2.5) {
          startInertia(vx * 0.9, vy * 0.9);
        }
      }
      touchPanRef.current = null;
      pinchRef.current = null;
      touchStartRef.current = null;
      touchActiveRef.current = false;
      velocityRef.current = { vx: 0, vy: 0 };
    } else if (e.touches.length === 1) {
      // 双指捏合结束剩一指：切换为单指平移
      pinchRef.current = null;
      touchPanRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      touchStartRef.current = null;
      touchActiveRef.current = true;
      velocityRef.current = { vx: 0, vy: 0 };
    }
  };

  // 写入视口：受控模式通知父组件，非受控模式更新内部状态
  // 函数式更新以 viewportRef 为 prev：rAF/触摸高频更新时基准始终是实时值，不跳动
  const setViewport = useCallback(
    (next: Viewport | ((prev: Viewport) => Viewport)) => {
      const prev = viewportRef.current;
      const resolved = typeof next === "function" ? next(prev) : next;
      viewportRef.current = resolved;
      if (isControlled) {
        onViewportChange?.(resolved);
      } else {
        setInternalViewport(resolved);
        onViewportChange?.(resolved);
      }
    },
    [isControlled, onViewportChange]
  );

  // ─── 视口提交节流：触摸高频事件合并到每帧一次 React 提交 ────────────────
  // 60fps 触摸事件远多于屏幕刷新，若每事件都 setViewport 会让整棵画布树每事件重渲染 → 掉帧。
  // 这里立即写 viewportRef（后续事件以实时值为基准），React 状态更新合并到下一帧只提交一次。
  const pendingViewportRef = useRef<Viewport | null>(null);
  const rafViewportRef = useRef<number | null>(null);

  const commitViewportNow = useCallback(
    (next: Viewport) => {
      viewportRef.current = next;
      pendingViewportRef.current = next;
      if (rafViewportRef.current === null) {
        rafViewportRef.current = requestAnimationFrame(() => {
          rafViewportRef.current = null;
          const pending = pendingViewportRef.current;
          pendingViewportRef.current = null;
          if (pending) setViewport(pending);
        });
      }
    },
    [setViewport]
  );

  // 非受控模式下，父组件通过 onViewportChange 回写的值同步进来
  useEffect(() => {
    if (!isControlled && onViewportChange) {
      // 受控降级时无需处理，保留占位以满足依赖检查
    }
  }, [isControlled, onViewportChange]);

  // ─── 滚轮缩放（以鼠标位置为中心）────────────────────────────────────────────

  const handleWheel = useCallback(
    (e: WheelEvent) => {
      if (!enableZoom) return;
      e.preventDefault();

      const container = containerRef.current;
      if (!container) return;

      // 单次缩放变化限制在 ±3%～±5% 之间（个位数百分比），滚轮更细腻流畅
      const rawDelta = -e.deltaY * ZOOM_SENSITIVITY;
      const step = Math.min(0.05, Math.max(0.03, Math.abs(rawDelta)));
      const delta = rawDelta >= 0 ? step : -step;
      const cur = viewportRef.current;
      const newScale = Math.min(maxScale, Math.max(minScale, cur.scale * (1 + delta)));

      const rect = container.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      // 保持鼠标指向的画布坐标点不动
      const scaleFactor = newScale / cur.scale;
      const newX = mouseX - (mouseX - cur.x) * scaleFactor;
      const newY = mouseY - (mouseY - cur.y) * scaleFactor;

      setViewport({ x: newX, y: newY, scale: newScale });
    },
    [enableZoom, minScale, maxScale, setViewport]
  );

  // ─── 鼠标拖拽平移 ────────────────────────────────────────────────────────────

  // ─── 鼠标拖拽平移（左键拖空白 + 中键拖任意位置，参考 Figma）────────────────
  //  · 左键（button 0）：仅从空白画布开始拖动才平移；点在图片/画框上时由内容层处理
  //  · 中键（button 1）：不管按在图片、画框还是空白画布，一律平移画布、不抓取任何东西

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!enablePan) return;
    const isMiddleButton = e.button === 1;
    if (
      !isMiddleButton &&
      (e.target as HTMLElement).closest("[data-canvas-interactive]")
    ) {
      return;
    }

    isDragging.current = true;
    lastPos.current = { x: e.clientX, y: e.clientY };
    e.preventDefault(); // 阻止中键默认的自动滚动行为
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current) return;
    const dx = e.clientX - lastPos.current.x;
    const dy = e.clientY - lastPos.current.y;
    lastPos.current = { x: e.clientX, y: e.clientY };
    setViewport((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  // 注册/注销滚轮事件（passive: false 以便 preventDefault）
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.addEventListener("wheel", handleWheel, { passive: false });
    container.addEventListener("touchstart", handleTouchStart, { passive: false });
    container.addEventListener("touchmove", handleTouchMove, { passive: false });
    container.addEventListener("touchend", handleTouchEnd, { passive: false });
    container.addEventListener("touchcancel", handleTouchEnd, { passive: false });
    return () => {
      container.removeEventListener("wheel", handleWheel);
      container.removeEventListener("touchstart", handleTouchStart);
      container.removeEventListener("touchmove", handleTouchMove);
      container.removeEventListener("touchend", handleTouchEnd);
      container.removeEventListener("touchcancel", handleTouchEnd);
    };
  }, [handleWheel, handleTouchStart, handleTouchMove, handleTouchEnd]);

  // ─── 网格样式：随视口同步移动与缩放 ──────────────────────────────────────────

  const gridSize = 40;
  const gridColor = "rgba(255,255,255,0.045)";
  const majorGridColor = "rgba(255,255,255,0.09)";
  const scaledGridSize = Math.max(6, gridSize * viewport.scale);
  const offsetX = ((viewport.x % scaledGridSize) + scaledGridSize) % scaledGridSize;
  const offsetY = ((viewport.y % scaledGridSize) + scaledGridSize) % scaledGridSize;
  // 缩放过小时隐藏大网格，避免线条过密
  const showMajorGrid = viewport.scale > 0.45;

  return (
    <div
      ref={containerRef}
      className={`canvas-viewer ${className}`}
      style={{
        position: "relative",
        overflow: "hidden",
        width: "100%",
        height: "100%",
        touchAction: "none", // 触屏手势由画布接管（单指平移 / 双指缩放）
        ...style,
      }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* 深色画布底（透明，底色由外层根容器提供） */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "transparent",
          zIndex: 0,
        }}
      />

      {/* 灰色细网格 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `
            linear-gradient(${gridColor} 1px, transparent 1px),
            linear-gradient(90deg, ${gridColor} 1px, transparent 1px)
          `,
          backgroundSize: `${scaledGridSize}px ${scaledGridSize}px`,
          backgroundPosition: `${offsetX}px ${offsetY}px`,
          zIndex: 1,
          pointerEvents: "none",
        }}
      />

      {/* 大网格（每 5 格） */}
      {showMajorGrid && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `
              linear-gradient(${majorGridColor} 1px, transparent 1px),
              linear-gradient(90deg, ${majorGridColor} 1px, transparent 1px)
            `,
            backgroundSize: `${scaledGridSize * 5}px ${scaledGridSize * 5}px`,
            backgroundPosition: `${offsetX}px ${offsetY}px`,
            zIndex: 1,
            pointerEvents: "none",
          }}
        />
      )}

      {/* 画布内容变换层 */}
      <div
        data-canvas-interactive="true"
        data-canvas-content="true"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.scale})`,
          transformOrigin: "0 0",
          zIndex: 2,
        }}
      >
        {children}
      </div>

      {/* 缩放指示 */}
      <div
        style={{
          position: "absolute",
          bottom: 16,
          right: 16,
          zIndex: 10,
          fontSize: 11,
          color: "rgba(255,255,255,0.35)",
          letterSpacing: "0.1em",
          pointerEvents: "none",
          background: "rgba(0,0,0,0.5)",
          padding: "4px 10px",
          borderRadius: 4,
        }}
      >
        {Math.round(viewport.scale * 100)}%
      </div>
    </div>
  );
}

export { MIN_SCALE, MAX_SCALE };