// ─── 画布总览页 / 画布页面：Figma 风格完整画布编辑器 ──────────────────────────

import React, { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useCanvas } from "./CanvasContext";
import CanvasViewer from "./CanvasViewer";
import CanvasFrame from "./CanvasFrame";
import CanvasSidebar from "./CanvasSidebar";
import HistoryPanel from "./HistoryPanel";
import PropertiesPanel from "./PropertiesPanel";
import CanvasToasts from "./CanvasToasts";
import PanelToggleButton from "./PanelToggleButton";
import DropOverlay from "./DropOverlay";
import { useCanvasImport } from "./useCanvasImport";
import { computeViewportForFrame, computeFitAllFrames, computeViewportForBox, FrameData } from "./canvasTypes";
import {
  Pencil,
  Eye,
  ChevronLeft,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Home,
  Layers,
  PanelRight,
  Save,
  Loader2,
} from "lucide-react";

// ─── 画布入口卡片（总览页用）─────────────────────────────────────────────────

interface CanvasEntryCardProps {
  pageId: string;
  label: string;
  labelEn: string;
  index: number;
  frameCount: number;
  onClick: () => void;
}

function CanvasEntryCard({ label, labelEn, index, frameCount, onClick }: CanvasEntryCardProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "relative",
        background: "#111111",
        border: `1px solid ${hovered ? "rgba(255,255,255,0.25)" : "rgba(255,255,255,0.08)"}`,
        borderRadius: 6,
        padding: "24px 20px",
        cursor: "pointer",
        textAlign: "left",
        width: "100%",
        transition: "border-color 0.2s, transform 0.2s",
        transform: hovered ? "translateY(-3px)" : "translateY(0)",
        overflow: "hidden",
      }}
    >
      {/* 背景装饰序号 */}
      <div
        style={{
          position: "absolute",
          top: -10,
          right: 12,
          fontSize: 100,
          fontWeight: 700,
          color: "rgba(255,255,255,0.04)",
          fontFamily: "var(--fontSans)",
          lineHeight: 1,
          pointerEvents: "none",
          letterSpacing: "-0.04em",
          userSelect: "none",
        }}
      >
        {String(index + 1).padStart(2, "0")}
      </div>

      <div style={{ position: "relative", zIndex: 1 }}>
        <div
          style={{
            fontSize: 9,
            color: "rgba(255,255,255,0.3)",
            letterSpacing: "0.3em",
            textTransform: "uppercase",
            marginBottom: 8,
          }}
        >
          Canvas {String(index + 1).padStart(2, "0")}
        </div>
        <div
          style={{
            fontSize: 16,
            color: "rgba(255,255,255,0.9)",
            fontWeight: 600,
            marginBottom: 4,
            letterSpacing: "-0.01em",
          }}
        >
          {label}
        </div>
        <div
          style={{
            fontSize: 11,
            color: "rgba(255,255,255,0.35)",
            marginBottom: 16,
          }}
        >
          {labelEn}
        </div>

        {/* Frame 预览条 */}
        <div
          style={{
            display: "flex",
            gap: 4,
            marginBottom: 12,
          }}
        >
          {Array.from({ length: Math.min(frameCount, 6) }).map((_, i) => (
            <div
              key={i}
              style={{
                flex: 1,
                height: 3,
                background: "rgba(255,255,255,0.1)",
                borderRadius: 2,
              }}
            />
          ))}
        </div>

        <div
          style={{
            fontSize: 10,
            color: "rgba(255,255,255,0.25)",
            letterSpacing: "0.1em",
          }}
        >
          {frameCount} Frames · 点击进入画布
        </div>
      </div>
    </button>
  );
}

// ─── 缩放控制按钮组 ───────────────────────────────────────────────────────────

interface ZoomControlsProps {
  viewport: { x: number; y: number; scale: number };
  onFitAll: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
}

function ZoomControls({ viewport, onFitAll, onZoomIn, onZoomOut, onReset }: ZoomControlsProps) {
  return (
    <div
      style={{
        position: "absolute",
        bottom: 16,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 20,
        display: "flex",
        alignItems: "center",
        gap: 4,
        background: "rgba(20,20,20,0.9)",
        backdropFilter: "blur(12px)",
        border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: 8,
        padding: "6px 8px",
      }}
    >
      <ControlBtn onClick={onZoomOut} title="缩小 (滚轮下)">
        <ZoomOut size={14} />
      </ControlBtn>
      <button
        onClick={onReset}
        style={{
          background: "none",
          border: "none",
          color: "rgba(255,255,255,0.5)",
          fontSize: 11,
          fontFamily: "var(--fontSans)",
          cursor: "pointer",
          padding: "0 8px",
          minWidth: 48,
          textAlign: "center",
          letterSpacing: "0.05em",
        }}
        title="重置缩放 (100%)"
      >
        {Math.round(viewport.scale * 100)}%
      </button>
      <ControlBtn onClick={onZoomIn} title="放大 (滚轮上)">
        <ZoomIn size={14} />
      </ControlBtn>
      <div
        style={{
          width: 1,
          height: 16,
          background: "rgba(255,255,255,0.1)",
          margin: "0 2px",
        }}
      />
      <ControlBtn onClick={onFitAll} title="适应全部 Frame">
        <Maximize2 size={14} />
      </ControlBtn>
    </div>
  );
}

function ControlBtn({
  children,
  onClick,
  title,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title: string;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      style={{
        background: "none",
        border: "none",
        color: "rgba(255,255,255,0.5)",
        cursor: "pointer",
        padding: "4px 6px",
        display: "flex",
        alignItems: "center",
        borderRadius: 4,
        transition: "color 0.15s, background 0.15s",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.9)";
        (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.08)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.5)";
        (e.currentTarget as HTMLButtonElement).style.background = "none";
      }}
    >
      {children}
    </button>
  );
}

// ─── 编辑模式切换 + 保存（同一行，窄屏自动收缩）─────────────────────────────
//  两个按钮合成一个工具条：避免各自 absolute 定位在手机端互相挤出去
function CanvasToolbar({
  editMode,
  onToggleEditMode,
  isSaving,
  hasSavedData,
  lastSavedAt,
  onSave,
}: {
  editMode: boolean;
  onToggleEditMode: () => void;
  isSaving: boolean;
  hasSavedData: boolean;
  lastSavedAt: number;
  onSave: () => void;
}) {
  // 窄屏（手机）：隐藏保存时间等次要文字，只留图标 + 主文案
  const [isNarrow, setIsNarrow] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 640
  );
  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // 保存按钮与浏览模式按钮同尺寸（移除内部状态文字后宽度一致）
  const toolBtn: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: 6,
    height: 33,
    padding: isNarrow ? "0 10px" : "0 13px",
    borderRadius: 6,
    cursor: "pointer",
    fontFamily: "var(--fontSans)",
    fontSize: 11,
    letterSpacing: "0.08em",
    whiteSpace: "nowrap",
    transition: "background 0.2s, color 0.2s",
  };

  return (
    <div
      data-canvas-toolbar="true"
      style={{
        position: "absolute",
        top: 16,
        right: 8,
        zIndex: 30,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
        // 与历史记录面板同宽同边界：按钮两端对齐历史记录面板边框
        width: isNarrow ? 150 : 220,
        maxWidth: "calc(100vw - 32px)",
      }}
    >
      {/* ── 保存（仅编辑模式可用）── */}
      {editMode && (
        <button
          data-canvas-save="true"
          onClick={onSave}
          disabled={isSaving}
          style={{
            ...toolBtn,
            flex: 1,
            justifyContent: "center",
            background: hasSavedData ? "rgba(8,8,8,0.6)" : "rgba(255,255,255,0.92)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            border: `1px solid ${hasSavedData ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.95)"}`,
            color: hasSavedData ? "rgba(255,255,255,0.85)" : "#0d0d0d",
            cursor: isSaving ? "wait" : "pointer",
            opacity: isSaving ? 0.7 : 1,
          }}
          onMouseEnter={(e) => {
            const el = e.currentTarget as HTMLButtonElement;
            if (isSaving) return;
            el.style.background = "rgba(255,255,255,0.18)";
            el.style.color = "#ffffff";
          }}
          onMouseLeave={(e) => {
            const el = e.currentTarget as HTMLButtonElement;
            if (isSaving) return;
            el.style.background = hasSavedData ? "rgba(8,8,8,0.6)" : "rgba(255,255,255,0.92)";
            el.style.color = hasSavedData ? "rgba(255,255,255,0.85)" : "#0d0d0d";
          }}
          title="保存画布 (Ctrl+S)"
        >
          {isSaving ? (
            <Loader2 size={13} style={{ animation: "canvas-save-spin 0.8s linear infinite" }} />
          ) : (
            <Save size={13} />
          )}
          <span>{isSaving ? "保存中…" : "保存项目"}</span>
        </button>
      )}

      {/* ── 编辑模式切换 ── */}
      <button
        data-canvas-edit-toggle="true"
        onClick={onToggleEditMode}
        style={{
          ...toolBtn,
          flex: 1,
          justifyContent: "center",
          background: editMode ? "rgba(255,255,255,0.15)" : "rgba(8,8,8,0.6)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          border: `1px solid ${editMode ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.1)"}`,
          color: "rgba(255,255,255,0.8)",
        }}
        onMouseEnter={(e) => {
          const el = e.currentTarget as HTMLButtonElement;
          el.style.background = editMode ? "rgba(255,255,255,0.22)" : "rgba(30,30,30,0.9)";
          el.style.color = "rgba(255,255,255,0.95)";
        }}
        onMouseLeave={(e) => {
          const el = e.currentTarget as HTMLButtonElement;
          el.style.background = editMode ? "rgba(255,255,255,0.15)" : "rgba(8,8,8,0.6)";
          el.style.color = "rgba(255,255,255,0.8)";
        }}
        title={editMode ? "退出编辑模式" : "进入编辑模式"}
      >
        {editMode ? <Eye size={13} /> : <Pencil size={13} />}
        <span>{editMode ? "浏览模式" : "编辑模式"}</span>
      </button>
    </div>
  );
}

// ─── 手机端浮动编辑/保存按钮（替代右上角工具栏，界面更干净）──────────────────

function MobileEditFab({
  editMode,
  isSaving,
  hasSavedData,
  onToggleEditMode,
  onSave,
}: {
  editMode: boolean;
  isSaving: boolean;
  hasSavedData: boolean;
  onToggleEditMode: () => void;
  onSave: () => void;
}) {
  const fabBase: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: 6,
    height: 36,
    padding: "0 14px",
    borderRadius: 18,
    cursor: "pointer",
    fontFamily: "var(--fontSans)",
    fontSize: 12,
    letterSpacing: "0.05em",
    whiteSpace: "nowrap",
    border: "1px solid rgba(255,255,255,0.22)",
    backdropFilter: "blur(10px)",
  };

  return (
    <div
      data-canvas-mobile-fab="true"
      style={{
        position: "fixed",
        right: 12,
        bottom: 14,
        zIndex: 45,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        gap: 8,
      }}
    >
      {/* 编辑模式下：退出编辑（完成） */}
      {editMode && (
        <button
          onClick={onToggleEditMode}
          style={{
            ...fabBase,
            background: "rgba(26,26,26,0.9)",
            color: "rgba(255,255,255,0.85)",
          }}
        >
          <Eye size={15} />
          完成
        </button>
      )}

      {/* 主按钮：浏览=编辑模式 / 编辑=保存项目（保存不退出编辑） */}
      <button
        onClick={editMode ? onSave : onToggleEditMode}
        disabled={editMode && isSaving}
        style={{
          ...fabBase,
          background: editMode && hasSavedData ? "rgba(26,26,26,0.9)" : "rgba(255,255,255,0.94)",
          color: editMode && hasSavedData ? "rgba(255,255,255,0.9)" : "#0d0d0d",
          opacity: editMode && isSaving ? 0.7 : 1,
          boxShadow: "0 4px 16px rgba(0,0,0,0.45)",
        }}
      >
        {editMode ? (
          isSaving ? (
            <Loader2 size={15} style={{ animation: "canvas-save-spin 0.8s linear infinite" }} />
          ) : (
            <Save size={15} />
          )
        ) : (
          <Pencil size={15} />
        )}
        {editMode ? (isSaving ? "保存中…" : "保存项目") : "编辑模式"}
      </button>
    </div>
  );
}

// ─── 保存中的全屏遮罩：保存完成前锁定画布操作 ─────────────────────────────────

function SavingOverlay({ visible }: { visible: boolean }) {
  if (!visible) return null;

  return (
    <div
      data-canvas-saving="true"
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 40,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(13,13,13,0.55)",
        backdropFilter: "blur(2px)",
        cursor: "progress",
        pointerEvents: "all",
        animation: "canvas-fade-in 0.15s ease-out both",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "12px 18px",
          background: "rgba(0,0,0,0.88)",
          border: "1px solid rgba(255,255,255,0.14)",
          borderRadius: 8,
          color: "rgba(255,255,255,0.9)",
          fontSize: 12,
          letterSpacing: "0.08em",
          fontFamily: "var(--fontSans)",
          boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
        }}
      >
        <Loader2 size={14} style={{ animation: "canvas-save-spin 0.8s linear infinite" }} />
        正在保存画布…
      </div>
    </div>
  );
}

// ─── 空画布提示（首次打开 / 尚未保存任何数据）────────────────────────────────

function EmptyCanvasHint() {
  return (
    <div
      data-canvas-empty-hint="true"
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 22,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
        pointerEvents: "none",
        fontFamily: "var(--fontSans)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "10px 16px",
          background: "rgba(0,0,0,0.82)",
          border: "1px solid rgba(255,255,255,0.14)",
          borderRadius: 8,
          color: "rgba(255,255,255,0.9)",
          fontSize: 13,
          letterSpacing: "0.06em",
          boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
        }}
      >
        <kbd
          style={{
            fontSize: 10,
            padding: "2px 6px",
            background: "rgba(255,255,255,0.1)",
            border: "1px solid rgba(255,255,255,0.16)",
            borderRadius: 3,
            fontFamily: "monospace",
            color: "rgba(255,255,255,0.8)",
          }}
        >
          Ctrl+V
        </kbd>
        粘贴图片开始创作
      </div>
      <span
        style={{
          fontSize: 10,
          color: "rgba(255,255,255,0.35)",
          letterSpacing: "0.16em",
          textTransform: "uppercase",
        }}
      >
        Paste images to start · 完成后按 Ctrl+S 保存
      </span>
    </div>
  );
}

// ─── 拖拽时的目标画框高亮 ─────────────────────────────────────────────────────
//  位置每帧对齐真实 transform，避免与拖拽中的视口产生视觉错位
function FrameHoverHighlight({ frame }: { frame: FrameData }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const el = document.querySelector<HTMLElement>("[data-canvas-content]");
      const box = ref.current;
      if (el && box) {
        const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
        box.style.left = `${frame.x * m.a + m.e}px`;
        box.style.top = `${frame.y * m.d + m.f}px`;
        box.style.width = `${frame.width * m.a}px`;
        box.style.height = `${frame.height * m.d}px`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [frame.x, frame.y, frame.width, frame.height]);

  return (
    <div
      ref={ref}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        border: "2px solid rgba(255,255,255,0.85)",
        borderRadius: 4,
        pointerEvents: "none",
        zIndex: 24,
        boxShadow: "0 0 0 9999px rgba(0,0,0,0)",
      }}
    />
  );
}

// ─── 主组件 ───────────────────────────────────────────────────────────────────

export default function CanvasOverview() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
const {
    pages,
    editMode,
    toggleEditMode,
    focusedFrameId,
    setFocusedFrame,
    activePageId,
    setActivePage,
    undo,
    redo,
    selectedFrameId,
    selectedImageId,
    selectedImageIds,
    editingFrameId,
    setSelectedFrame,
    setSelectedImage,
    toggleSelectImage,
    clearSelection,
    setEditingFrame,
    deleteFrameImage,
    deleteFrame,
    commit,
    pushToast,
    hasSavedData,
    lastSavedAt,
    isSaving,
    saveCanvas,
  } = useCanvas();

  const initialPageId = searchParams.get("page");
  const initialFrameId = searchParams.get("frame");

  // 无 page 参数时停留在总览页
  const [currentPageId, setCurrentPageId] = useState<string | null>(initialPageId);
  const [selectedFrameLocal, setSelectedFrameLocal] = useState<string | null>(initialFrameId);
  const [viewport, setViewport] = useState({ x: 0, y: 0, scale: 1 });
  const viewerContainerRef = useRef<HTMLDivElement>(null);

  /**
   * 侧栏点击选中的 Frame 与画布内选中的 Frame 统一走 Context，
   * 这样 Delete 键 / 粘贴目标判定 / 选中高亮都读同一份状态。
   */
  const effectiveSelectedFrameId = editMode ? selectedFrameId : selectedFrameLocal;
  const selectFrame = useCallback(
    (frameId: string | null) => {
      if (editMode) setSelectedFrame(frameId);
      else setSelectedFrameLocal(frameId);
    },
    [editMode, setSelectedFrame]
  );

  /** 面板隐藏状态：左侧 Pages + 右侧历史记录一起隐藏（两种模式都可用） */
  const [panelsHidden, setPanelsHidden] = useState(false);
  /** 右侧面板互斥切换：历史记录 / 属性 */
  const [rightPanel, setRightPanel] = useState<"history" | "properties">("history");

  // ─── 触屏适配：手机/平板自动收起左右面板，点屏幕边缘浮动按钮滑出 ──────────
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches
  );
  const [mobileLeftOpen, setMobileLeftOpen] = useState(false);
  const [mobileRightOpen, setMobileRightOpen] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // 手机端切换页面/画框时自动收起左侧抽屉，避免遮挡
  const closeMobileDrawers = useCallback(() => {
    setMobileLeftOpen(false);
    setMobileRightOpen(false);
  }, []);

  const currentPage = pages.find((p) => p.id === currentPageId) ?? null;

  /** 当前画布里没有任何图片（用于空画布提示） */
  const isCanvasEmpty =
    !hasSavedData && (currentPage?.frames.length ?? 0) > 0 &&
    currentPage!.frames.every((f) => f.images.length === 0);

  // ─── 素材导入：剪贴板粘贴 + 外部拖拽（仅编辑模式生效）─────────────────────
  const {
    isDragOver,
    hoverFrameId,
    dropHint,
    containerProps: importContainerProps,
  } = useCanvasImport(currentPageId, pages);

  // ─── 键盘快捷键（仅编辑模式）─────────────────────────────────────────────────
  useEffect(() => {
    if (!currentPageId) return;
    if (!editMode) return;

    const onKeyDown = (e: KeyboardEvent) => {
      // 在可输入控件里不拦截，让重命名输入框正常使用
      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable) {
          return;
        }
      }

      const ctrlOrMeta = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      // Delete / Backspace：删除选中的多张图片，或整个 Frame
      if (key === "delete" || key === "backspace") {
        if (!currentPage) return;
        e.preventDefault();

        // 多选图片：批量删除
        if (selectedImageIds.length > 0 && selectedFrameId) {
          const frameId = selectedFrameId;
          for (const imageId of selectedImageIds) {
            deleteFrameImage(currentPage.id, frameId, imageId, "删除作品");
          }
          pushToast(
            selectedImageIds.length === 1
              ? "已删除作品 · 可在历史记录恢复"
              : `已删除 ${selectedImageIds.length} 张作品 · 可在历史记录恢复`
          );
          setSelectedImage(null, null);
          return;
        }

        if (selectedImageId) {
          const frameId = selectedFrameId;
          deleteFrameImage(currentPage.id, frameId!, selectedImageId, "删除作品");
          pushToast("已删除作品 · 可在历史记录恢复");
          setSelectedImage(null, null);
          return;
        }

        if (selectedFrameId) {
          deleteFrame(currentPage.id, selectedFrameId, "删除 Frame");
          pushToast("已删除画框 · 可在历史记录恢复");
          setSelectedFrame(null);
          return;
        }
        return;
      }

      if (!ctrlOrMeta) return;

      if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((key === "z" && e.shiftKey) || key === "y") {
        e.preventDefault();
        redo();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    editMode,
    currentPageId,
    currentPage,
    selectedFrameId,
    selectedImageId,
    selectedImageIds,
    setSelectedFrame,
    setSelectedImage,
    deleteFrameImage,
    deleteFrame,
    undo,
    redo,
    pushToast,
  ]);

  // ─── 点击画布空白：取消所有选中 / 退出"正在编辑" ───────────────────────────
  const handleCanvasBlankClick = useCallback(
    (e: React.MouseEvent) => {
      // 点在 Frame / 图片 / 面板上时不处理
      const target = e.target as HTMLElement;
      if (target.closest("[data-canvas-interactive]")) return;
      if (target.closest("[data-canvas-history-panel]")) return;
      if (target.closest("[data-canvas-panel-toggle]")) return;
      if (target.closest("[data-canvas-toasts]")) return;
      if (target.closest(".canvas-viewer")) {
        clearSelection();
      }
    },
    [clearSelection]
  );

  // ─── 待处理的聚焦目标（来自首页标签点击 / URL 参数）────────────────────────
  const [pendingFocus, setPendingFocus] = useState<string | null>(initialFrameId);

  // ─── 画框选中 / 聚焦（视口放大铺满）────────────────────────────────────────
  //  · 选中画框 → 高亮 + 视口放大铺满
  //  · 选中画框内的图片 → 只高亮图片，视口完全不动
  //  · 取消选中（点画布空白）→ 清空高亮，视口保持不变

  /** 只选中画框（不调整视口） */
  const selectFrameOnly = useCallback(
    (frameId: string) => {
      if (editMode) {
        setSelectedFrame(frameId);
      } else {
        setSelectedFrameLocal(frameId);
      }
    },
    [editMode, setSelectedFrame]
  );

  /** 选中画框内的图片：只高亮，不动视口（缩放比例与画面位置保持不变） */
  const selectImageOnly = useCallback(
    (frameId: string, imageId: string) => {
      if (!editMode) return;
      setSelectedImage(frameId, imageId);
      // 保持当前视口不变：仅记录聚焦目标，防止自动定位逻辑重置视口
      positionedRef.current = { page: currentPageId, focus: frameId };
      setPendingFocus(null);
    },
    [editMode, setSelectedImage, currentPageId]
  );

  /** 视口缩放到指定画框铺满画面（画框内图片随画框一起放大） */
  const applyViewportForFrame = useCallback(
    (frameId: string) => {
      const container = viewerContainerRef.current;
      if (!container || !currentPage) return;
      const frame = currentPage.frames.find((f) => f.id === frameId);
      if (!frame) return;
      setViewport(
        computeViewportForFrame(frame, container.clientWidth, container.clientHeight)
      );
    },
    [currentPage]
  );

  /** 选中画框 + 视口放大铺满（画框内图片随之放大，不单独缩放） */
  const focusFrameInViewport = useCallback(
    (frameId: string) => {
      selectFrameOnly(frameId);
      applyViewportForFrame(frameId);
      // 记录聚焦目标，避免自动定位逻辑覆盖刚设置好的视口
      positionedRef.current = { page: currentPageId, focus: frameId };
      setPendingFocus(null);
    },
    [selectFrameOnly, applyViewportForFrame, currentPageId]
  );

  const applyFitAll = useCallback(() => {
    const container = viewerContainerRef.current;
    if (!container || !currentPage || currentPage.frames.length === 0) return;
    setViewport(
      computeFitAllFrames(currentPage.frames, container.clientWidth, container.clientHeight)
    );
  }, [currentPage]);

  // ─── 双击画框：放大该画框；再双击同一画框 → 缩小露出全部内容 ─────────────
  const dblZoomFrameRef = useRef<string | null>(null);
  const handleFrameDoubleClickFocus = useCallback(
    (frameId: string) => {
      if (dblZoomFrameRef.current === frameId) {
        // 已放大该画框：缩小露出全部内容
        dblZoomFrameRef.current = null;
        applyFitAll();
        return;
      }
      dblZoomFrameRef.current = frameId;
      applyViewportForFrame(frameId);
      selectFrame(frameId);
    },
    [applyFitAll, applyViewportForFrame, selectFrame]
  );

  // ─── 进入画布时自动定位视口 ────────────────────────────────────────────────
  //  · 存在聚焦目标（首页标签点击）→ 放大并居中该 Frame
  //  · 无聚焦目标（总览进入）→ zoom out，缩小展示全部 Frame
  //  · 一旦定位完成，用户手动平移/缩放不再被自动重置
  const positionedRef = useRef<{ page: string; focus: string | null } | null>(null);
  // URL 指定画框只在数据就绪后定位一次，避免异步加载期间反复 invalidate 取消 raf
  const initialFocusRef = useRef(false);

  // ── 初始进入：按 URL 的 frame 参数定位到对应画框（仅一次，同步执行，不包 raf）──
  useEffect(() => {
    if (initialFocusRef.current) return;
    if (!hasSavedData || !currentPageId || !initialFrameId) return;
    const frame = currentPage?.frames.find((f) => f.id === initialFrameId);
    if (!frame) return;
    initialFocusRef.current = true;
    const container = viewerContainerRef.current;
    const vw = container?.clientWidth ?? 1280;
    const vh = container?.clientHeight ?? 960;
    setViewport(computeViewportForFrame(frame, vw, vh));
    selectFrame(initialFrameId);
  }, [hasSavedData, currentPageId, currentPage, initialFrameId, setViewport, selectFrame]);

  useEffect(() => {
    if (!currentPageId) return;
    // 等待画布数据（canvas-data.json）就绪后再做初始定位，
    // 避免在空帧上定位并被 positionedRef 锁定，导致进入时停在错误画框
    if (!hasSavedData) return;

    // 首次渲染时容器可能尚未完成布局，下一帧再定位
    const raf = requestAnimationFrame(() => {
      const container = viewerContainerRef.current;
      if (!container) return;

      const focusTarget = pendingFocus ?? focusedFrameId ?? null;
      const vw = container.clientWidth;
      const vh = container.clientHeight;
      const applied = positionedRef.current;

      const focusFrame = (frameId: string) => {
        const frame = currentPage?.frames.find((f) => f.id === frameId);
        if (!frame) return false;
        setViewport(computeViewportForFrame(frame, vw, vh));
        selectFrame(frameId);
        return true;
      };

      if (applied && applied.page === currentPageId) {
        // 该画布已定位过：仅当出现新的聚焦目标时重新定位
        if (focusTarget && focusTarget !== applied.focus) {
          if (focusFrame(focusTarget)) {
            positionedRef.current = { page: currentPageId, focus: focusTarget };
            setPendingFocus(null);
            setFocusedFrame(null);
          }
        }
        return;
      }

      // 首次进入该画布
      if (focusTarget && focusFrame(focusTarget)) {
        positionedRef.current = { page: currentPageId, focus: focusTarget };
        setPendingFocus(null);
        setFocusedFrame(null);
        return;
      }

      if (currentPage && currentPage.frames.length > 0) {
        setViewport(computeFitAllFrames(currentPage.frames, vw, vh));
        positionedRef.current = { page: currentPageId, focus: null };
      }
    });

    return () => cancelAnimationFrame(raf);
  }, [
    currentPageId,
    pendingFocus,
    focusedFrameId,
    currentPage,
    hasSavedData,
    setFocusedFrame,
    selectFrame,
  ]);

  // ─── 缩放控制 ───────────────────────────────────────────────────────────────

  const handleViewportChange = useCallback((vp: { x: number; y: number; scale: number }) => {
    setViewport(vp);
  }, []);

  const zoomBy = (factor: number) => {
    const container = viewerContainerRef.current;
    if (!container) return;
    setViewport((v) => {
      const newScale = Math.min(3, Math.max(0.1, v.scale * factor));
      const cx = container.clientWidth / 2;
      const cy = container.clientHeight / 2;
      const ratio = newScale / v.scale;
      return {
        scale: newScale,
        x: cx - (cx - v.x) * ratio,
        y: cy - (cy - v.y) * ratio,
      };
    });
  };

  const zoomIn = () => zoomBy(1.06);
  const zoomOut = () => zoomBy(1 / 1.06);
  const resetZoom = () => applyFitAll();
  const fitAllFrames = () => applyFitAll();

  // ─── 选择画布 ───────────────────────────────────────────────────────────────

  const handleSelectPage = (pageId: string) => {
    positionedRef.current = null;
    setCurrentPageId(pageId);
    setActivePage(pageId);
    selectFrame(null);
    setPendingFocus(null);
    setFocusedFrame(null);
    navigate(`/canvas?page=${pageId}`, { replace: true });
  };

  const handleSelectFrame = (frameId: string) => {
    selectFrame(frameId);
    if (editMode) {
      // 编辑模式：只选中画框（高亮），视口保持不变，不放大铺满
      positionedRef.current = { page: currentPageId, focus: null };
      setPendingFocus(null);
    } else {
      // 浏览模式：选中画框并放大铺满
      positionedRef.current = null;
      setPendingFocus(frameId);
      applyViewportForFrame(frameId);
    }
    navigate(`/canvas?page=${currentPageId}&frame=${frameId}`, { replace: true });
  };

  /**
   * 左侧图层面板点击某张图片 → 画布定位到它所在的画框并选中该图。
   * 先确保该图片在画框视口内可见（视口按图片包围盒 + 画框约束计算）。
   */
  const handleSelectImageFromLayers = (frameId: string, imageId: string) => {
    const container = viewerContainerRef.current;
    if (!container || !currentPage) return;

    const frame = currentPage.frames.find((f) => f.id === frameId);
    const img = frame?.images.find((im) => im.id === imageId);
    if (!frame || !img) return;

    selectFrame(frameId);
    setSelectedImage(frameId, imageId);
    // 记录聚焦目标，避免自动定位逻辑覆盖刚设置好的视口
    positionedRef.current = { page: currentPageId, focus: frameId };
    setPendingFocus(null);
    navigate(`/canvas?page=${currentPageId}&frame=${frameId}`, { replace: true });

    if (editMode) return; // 编辑模式：只选中图片，视口完全不动

    // 浏览模式：视口对准「图片所在区域」（图片完全在画框内，按图片包围盒聚焦即可）
    setViewport(
      computeViewportForBox(
        {
          x: frame.x + img.x,
          y: frame.y + img.y,
          width: img.width,
          height: img.height,
        },
        container.clientWidth,
        container.clientHeight
      )
    );
  };

  // ─── 从总览选择画布（首次进入） ───────────────────────────────────────────

  const handleSelectCanvasFromOverview = (pageId: string) => {
    handleSelectPage(pageId);
  };

  // ─── 返回总览 ───────────────────────────────────────────────────────────────

  const goToOverview = () => {
    positionedRef.current = null;
    setCurrentPageId(null);
    selectFrame(null);
    setPendingFocus(null);
    setFocusedFrame(null);
    setActivePage(null);
    navigate("/canvas", { replace: true });
  };

  // ─── 返回首页作品集板块 ─────────────────────────────────────────────────────

  const goToHome = () => {
    // 返回首页并定位到作品集板块（Portfolio 区域）
    navigate("/#portfolio");
  };

  // ─── 渲染总览页（未选择画布时）────────────────────────────────────────────

  if (!currentPageId || !currentPage) {
    return (
      <div
        style={{
          width: "100vw",
          height: "100vh",
          background: "#0a0a0a",
          overflow: "auto",
          fontFamily: "var(--fontSans)",
        }}
      >
        {/* Header */}
        <div
          style={{
            position: "sticky",
            top: 0,
            zIndex: 20,
            background: "rgba(8,8,8,0.45)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            borderBottom: "1px solid rgba(255,255,255,0.06)",
            padding: "14px 32px",
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <button
            onClick={goToHome}
            style={{
              background: "none",
              border: "none",
              color: "rgba(255,255,255,0.4)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: 12,
              fontFamily: "var(--fontSans)",
              padding: "6px 10px",
              borderRadius: 6,
              transition: "color 0.15s, background 0.15s",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.8)";
              (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.06)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.4)";
              (e.currentTarget as HTMLButtonElement).style.background = "none";
            }}
          >
            <ChevronLeft size={14} />
            返回
          </button>

          <div
            style={{
              width: 1,
              height: 16,
              background: "rgba(255,255,255,0.1)",
            }}
          />

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Layers size={14} style={{ color: "rgba(255,255,255,0.3)" }} />
            <span
              style={{
                fontSize: 13,
                color: "rgba(255,255,255,0.8)",
                fontWeight: 600,
                letterSpacing: "0.02em",
              }}
            >
              作品画布总览
            </span>
          </div>

          <div style={{ flex: 1 }} />

          <span
            style={{
              fontSize: 10,
              color: "rgba(255,255,255,0.2)",
              letterSpacing: "0.2em",
            }}
          >
            {pages.length} CANVASES · {pages.reduce((acc, p) => acc + p.frames.length, 0)} FRAMES
          </span>
        </div>

        {/* 画布卡片网格 */}
        <div
          style={{
            maxWidth: 1000,
            margin: "0 auto",
            padding: "48px 32px",
          }}
        >
          <div style={{ marginBottom: 32 }}>
            <h1
              style={{
                fontSize: 28,
                color: "rgba(255,255,255,0.85)",
                fontWeight: 700,
                marginBottom: 8,
                letterSpacing: "-0.02em",
              }}
            >
              选择一个画布开始探索
            </h1>
            <p
              style={{
                fontSize: 13,
                color: "rgba(255,255,255,0.3)",
              }}
            >
              共 {pages.length} 个画布，{pages.reduce((acc, p) => acc + p.frames.length, 0)} 个作品分类
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
              gap: 16,
            }}
          >
            {pages.map((page) => (
              <CanvasEntryCard
                key={page.id}
                pageId={page.id}
                label={page.label}
                labelEn={page.labelEn}
                index={page.index}
                frameCount={page.frames.length}
                onClick={() => handleSelectCanvasFromOverview(page.id)}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ─── 渲染画布页 ─────────────────────────────────────────────────────────────

  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",
        background: "#0d0d0d",
        backgroundImage:
          "linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)",
        backgroundSize: "40px 40px",
        display: "flex",
        overflow: "hidden",
        fontFamily: "var(--fontSans)",
      }}
    >
      {/* ── 左侧面板（可隐藏 / 手机端抽屉化）────────── */}
      {isMobile ? (
        <>
          {/* 左缘浮动按钮：呼出/收起图层面板 */}
          <button
            onClick={() => {
              setMobileLeftOpen((o) => !o);
              setMobileRightOpen(false);
            }}
            aria-label="图层面板"
            style={{
              position: "fixed",
              left: 0,
              top: "50%",
              transform: "translateY(-50%)",
              zIndex: 45,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 4,
              background: mobileLeftOpen ? "rgba(255,255,255,0.14)" : "rgba(26,26,26,0.9)",
              border: "1px solid rgba(255,255,255,0.15)",
              borderLeft: "none",
              borderRadius: "0 8px 8px 0",
              color: "rgba(255,255,255,0.85)",
              padding: "10px 6px",
              cursor: "pointer",
              fontFamily: "var(--fontSans)",
              fontSize: 10,
              backdropFilter: "blur(8px)",
            }}
          >
            <Layers size={17} />
            <span style={{ writingMode: "vertical-rl", letterSpacing: "0.2em" }}>图层</span>
          </button>

          {/* 左面板抽屉（收起时 display:none，不渲染图层缩略图 → 首屏不卡） */}
          <div
            style={{
              position: "fixed",
              left: 0,
              top: 0,
              bottom: 0,
              zIndex: 40,
              display: mobileLeftOpen ? "block" : "none",
              transform: mobileLeftOpen ? "translateX(0)" : "translateX(-102%)",
              transition: "transform 0.25s ease",
              boxShadow: mobileLeftOpen ? "0 0 32px rgba(0,0,0,0.6)" : "none",
            }}
          >
            {mobileLeftOpen && (
              <CanvasSidebar
                currentPageId={currentPageId}
                onSelectPage={(id) => {
                  handleSelectPage(id);
                  closeMobileDrawers();
                }}
                onSelectFrame={(id) => {
                  handleSelectFrame(id);
                  closeMobileDrawers();
                }}
                selectedFrameId={effectiveSelectedFrameId}
                onSelectImage={(frameId, imageId) => {
                  handleSelectImageFromLayers(frameId, imageId);
                  closeMobileDrawers();
                }}
              />
            )}
          </div>

          {/* 抽屉遮罩：点击空白关闭 */}
          {mobileLeftOpen && (
            <div
              style={{
                position: "fixed",
                inset: 0,
                background: "rgba(0,0,0,0.35)",
                zIndex: 35,
              }}
              onClick={() => setMobileLeftOpen(false)}
            />
          )}
        </>
      ) : (
        !panelsHidden && (
          <CanvasSidebar
            currentPageId={currentPageId}
            onSelectPage={handleSelectPage}
            onSelectFrame={handleSelectFrame}
            selectedFrameId={effectiveSelectedFrameId}
            onSelectImage={handleSelectImageFromLayers}
          />
        )
      )}

      {/* ── 主画布区域 ───────────────────────── */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", position: "relative" }}>
        {/* 顶部工具栏 */}
        <div
          style={{
            height: 44,
            flexShrink: 0,
            background: "rgba(8,8,8,0.45)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            borderBottom: "1px solid rgba(255,255,255,0.06)",
            display: "flex",
            alignItems: "center",
            padding: "0 16px",
            gap: 8,
            zIndex: 20,
          }}
        >
          <button
            onClick={goToOverview}
            style={{
              background: "none",
              border: "none",
              color: "rgba(255,255,255,0.4)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 4,
              fontSize: 11,
              fontFamily: "var(--fontSans)",
              padding: "5px 8px",
              borderRadius: 5,
              transition: "color 0.15s, background 0.15s",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.8)";
              (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.06)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.4)";
              (e.currentTarget as HTMLButtonElement).style.background = "none";
            }}
          >
            <ChevronLeft size={13} />
            总览
          </button>

          <div
            style={{
              width: 1,
              height: 14,
              background: "rgba(255,255,255,0.1)",
            }}
          />

          {/* 当前画布名称 */}
          <div
            style={{
              fontSize: 12,
              color: "rgba(255,255,255,0.7)",
              fontWeight: 600,
              letterSpacing: "0.02em",
            }}
          >
            {currentPage.label}
          </div>
          <div
            style={{
              fontSize: 10,
              color: "rgba(255,255,255,0.25)",
              letterSpacing: "0.1em",
            }}
          >
            {currentPage.labelEn}
          </div>

          {/* 面板隐藏 / 呼出按钮（浏览 + 编辑两种模式都可用，始终显示） */}
          <PanelToggleButton
            compact
            hidden={panelsHidden}
            onToggle={() => {
              setPanelsHidden((v) => !v);
              pushToast(panelsHidden ? "已显示面板" : "已隐藏面板 · 画布已全屏");
            }}
          />

          <div style={{ flex: 1 }} />

          {/* Frame 计数 */}
          <span
            style={{
              fontSize: 10,
              color: "rgba(255,255,255,0.2)",
              letterSpacing: "0.15em",
            }}
          >
            {currentPage.frames.length} FRAMES
          </span>
        </div>

        {/* 画布查看器 */}
        <div
          ref={viewerContainerRef}
          style={{ flex: 1, position: "relative" }}
          onClick={handleCanvasBlankClick}
          {...importContainerProps}
        >
          <CanvasViewer
            viewport={viewport}
            onViewportChange={handleViewportChange}
            enablePan={true}
            enableZoom={true}
          >
            {currentPage.frames.map((frame) => (
              <CanvasFrame
                key={frame.id}
                frame={frame}
                pageId={currentPageId}
                isSelected={frame.id === effectiveSelectedFrameId}
                isEditingFrame={editMode && frame.id === editingFrameId}
                selectedImageIds={editMode ? selectedImageIds : []}
                onSelect={() => handleSelectFrame(frame.id)}
                onDoubleClickFrame={() => handleFrameDoubleClickFocus(frame.id)}
                onSelectImage={(imageId) =>
                  editMode && setSelectedImage(frame.id, imageId)
                }
                onToggleSelectImage={(imageId) =>
                  editMode && toggleSelectImage(frame.id, imageId)
                }
                onEditFrame={() => {
                  if (!editMode) return;
                  // 双击进入「正在编辑」：之后的粘贴都自动进这个画框
                  if (editingFrameId === frame.id) return;
                  setEditingFrame(frame.id);
                  selectFrame(frame.id);
                  pushToast(`「${frame.name}」进入编辑状态 · 粘贴的图片将放入此画框`);
                }}
              />
            ))}
          </CanvasViewer>

          {/* 拖拽导入时高亮目标画框（跟随真实视口，不依赖 state 的滞后值） */}
          {editMode &&
            hoverFrameId &&
            currentPage.frames
              .filter((f) => f.id === hoverFrameId)
              .map((f) => (
                <FrameHoverHighlight key={`hover-${f.id}`} frame={f} />
              ))}

          {/* ── 拖拽导入遮罩（仅编辑模式）────── */}
          <DropOverlay
            visible={editMode && isDragOver}
            hint={dropHint}
            hoverFrameName={
              hoverFrameId
                ? (currentPage.frames.find((f) => f.id === hoverFrameId)?.name ?? null)
                : null
            }
          />

          {/* ── 缩放控制 ──────────────────────── */}
          <ZoomControls
            viewport={viewport}
            onFitAll={fitAllFrames}
            onZoomIn={zoomIn}
            onZoomOut={zoomOut}
            onReset={resetZoom}
          />

          {/* ── 编辑模式切换 + 保存（仅本地开发显示；上线 PROD 只读，访客无编辑入口）── */}
          {import.meta.env.PROD ? null : isMobile ? (
            <MobileEditFab
              editMode={editMode}
              isSaving={isSaving}
              hasSavedData={hasSavedData}
              onToggleEditMode={toggleEditMode}
              onSave={saveCanvas}
            />
          ) : (
            <CanvasToolbar
              editMode={editMode}
              onToggleEditMode={toggleEditMode}
              isSaving={isSaving}
              hasSavedData={hasSavedData}
              lastSavedAt={lastSavedAt}
              onSave={saveCanvas}
            />
          )}

          {/* ── 空画布提示已移除：不再显示居中的"粘贴图片"引导弹窗（如需恢复，取消下一行注释）── */}
          {/* {!hasSavedData && isCanvasEmpty && <EmptyCanvasHint />} */}

          {/* ── 右侧面板：历史记录 / 属性 互斥切换（仅编辑模式显示，可隐藏）── */}
          {isMobile ? (
            <>
              {/* 右缘浮动按钮（编辑模式才显示，呼出/收起右侧面板） */}
              {editMode && (
                <button
                  onClick={() => {
                    setMobileRightOpen((o) => !o);
                    setMobileLeftOpen(false);
                  }}
                  aria-label="右侧面板"
                  style={{
                    position: "fixed",
                    right: 0,
                    top: "50%",
                    transform: "translateY(-50%)",
                    zIndex: 45,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 4,
                    background: mobileRightOpen ? "rgba(255,255,255,0.14)" : "rgba(26,26,26,0.9)",
                    border: "1px solid rgba(255,255,255,0.15)",
                    borderRight: "none",
                    borderRadius: "8px 0 0 8px",
                    color: "rgba(255,255,255,0.85)",
                    padding: "10px 6px",
                    cursor: "pointer",
                    fontFamily: "var(--fontSans)",
                    fontSize: 10,
                    backdropFilter: "blur(8px)",
                  }}
                >
                  <PanelRight size={17} />
                  <span style={{ writingMode: "vertical-rl", letterSpacing: "0.2em" }}>属性</span>
                </button>
              )}

              {/* 右面板抽屉（收起时 display:none，不渲染内容） */}
              <div
                style={{
                  position: "fixed",
                  right: 0,
                  top: 0,
                  bottom: 0,
                  width: 230,
                  zIndex: 40,
                  display: mobileRightOpen ? "block" : "none",
                  transform: mobileRightOpen ? "translateX(0)" : "translateX(102%)",
                  transition: "transform 0.25s ease",
                  boxShadow: mobileRightOpen ? "0 0 32px rgba(0,0,0,0.6)" : "none",
                }}
              >
                {mobileRightOpen &&
                  (rightPanel === "properties" ? (
                    <PropertiesPanel
                      active={mobileRightOpen}
                      onSwitchToHistory={() => setRightPanel("history")}
                      currentPage={currentPage}
                    />
                  ) : (
                    <HistoryPanel
                      forceHidden={!mobileRightOpen}
                      onSwitchToProperties={() => setRightPanel("properties")}
                    />
                  ))}
              </div>

              {/* 抽屉遮罩 */}
              {mobileRightOpen && (
                <div
                  style={{
                    position: "fixed",
                    inset: 0,
                    background: "rgba(0,0,0,0.35)",
                    zIndex: 35,
                  }}
                  onClick={() => setMobileRightOpen(false)}
                />
              )}
            </>
          ) : rightPanel === "properties" ? (
            <PropertiesPanel
              active={!panelsHidden}
              onSwitchToHistory={() => setRightPanel("history")}
              currentPage={currentPage}
            />
          ) : (
            <HistoryPanel
              forceHidden={panelsHidden}
              onSwitchToProperties={() => setRightPanel("properties")}
            />
          )}

          {/* ── 保存中的画布锁定遮罩 ──────────────── */}
          <SavingOverlay visible={editMode && isSaving} />

          {/* ── 操作成功提示（画布右下角）───── */}
          <CanvasToasts />
        </div>
      </div>
    </div>
  );
}
