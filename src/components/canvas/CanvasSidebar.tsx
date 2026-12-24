// ─── Figma 风格左侧图层面板 ─────────────────────────────────────────────────────
//  · 顶部：画布列表（Pages），保持原有切换功能
//  · 下方：Layers 图层树 —— 每个画框（Frame）是一个可展开的图层组，
//          组内每张图片显示为独立图层项（缩略图 + 名称）
//  · 图层项顺序 = 画布上的叠放顺序（最上层排在最上面）
//  · 编辑模式下可拖动图层项调整上下层级顺序

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useCanvas } from "./CanvasContext";
import {
  ChevronRight,
  ChevronDown,
  Layers,
  Grid3x3,
  Square,
  Image as ImageIcon,
  Pencil,
  GripVertical,
} from "lucide-react";
import type { FrameData, FrameImage } from "./canvasTypes";
import { resolveAsset } from "../../lib/utils";

interface CanvasSidebarProps {
  currentPageId: string | null;
  onSelectPage: (pageId: string) => void;
  onSelectFrame?: (frameId: string) => void;
  selectedFrameId?: string | null;
  /** 点击图层项：定位视口到该图片所在画框并选中它 */
  onSelectImage?: (frameId: string, imageId: string) => void;
}

export default function CanvasSidebar({
  currentPageId,
  onSelectPage,
  onSelectFrame,
  selectedFrameId,
  onSelectImage,
}: CanvasSidebarProps) {
  const {
    pages,
    editMode,
    focusedFrameId,
    selectedImageId,
    reorderFrameImages,
    updateFrameImage,
    pushToast,
  } = useCanvas();

  /** 每个画框的展开状态（key = frameId） */
  const [expandedFrames, setExpandedFrames] = useState<Record<string, boolean>>({});
  /** 拖拽排序：正在被拖动的图层 id 与目标插入位置 */
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{ imageId: string; position: "above" | "below" } | null>(null);
  const dragImageIdRef = useRef<string | null>(null);

  /** 内联重命名：正在编辑的图层 id、输入值、输入框引用、是否已按 Esc 取消 */
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const renameInputRef = useRef<HTMLInputElement>(null);
  const renameCancelledRef = useRef(false);

  const currentPage = pages.find((p) => p.id === currentPageId) ?? null;

  const toggleFrame = useCallback((frameId: string) => {
    setExpandedFrames((prev) => ({ ...prev, [frameId]: !(prev[frameId] ?? true) }));
  }, []);

  /**
   * 画布上点选某张图片 → 自动展开它所在的画框，让图层项可见
   */
  useEffect(() => {
    if (!selectedImageId) return;
    setExpandedFrames((prev) => {
      const currentPage2 = pages.find((p) => p.id === currentPageId);
      const owner = currentPage2?.frames.find((f) => f.images.some((im) => im.id === selectedImageId));
      if (!owner) return prev;
      if (prev[owner.id]) return prev;
      return { ...prev, [owner.id]: true };
    });
  }, [selectedImageId, currentPageId, pages]);

  /** 当前画框默认全部展开（新进入画布时不至于空着） */
  useEffect(() => {
    if (!currentPage) return;
    setExpandedFrames((prev) => {
      const next = { ...prev };
      let changed = false;
      currentPage.frames.forEach((f) => {
        if (f.images.length > 0 && next[f.id] === undefined) {
          next[f.id] = true;
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [currentPage]);

  const handleImageClick = (frameId: string, imageId: string) => {
    if (!editMode) {
      onSelectFrame?.(frameId);
      return;
    }
    setExpandedFrames((prev) => ({ ...prev, [frameId]: true }));
    onSelectImage?.(frameId, imageId);
  };

  /** 双击图层名：进入内联重命名（仅编辑模式） */
  const startRename = (e: React.MouseEvent, img: FrameImage) => {
    if (!editMode) return;
    e.stopPropagation();
    renameCancelledRef.current = false;
    setRenamingId(img.id);
    setRenameValue(img.name || "");
  };

  const commitRename = (frame: FrameData, img: FrameImage) => {
    const next = renameValue.trim();
    if (next && next !== img.name) {
      updateFrameImage(currentPageId!, frame.id, img.id, { name: next }, "重命名作品");
    }
    setRenamingId(null);
  };

  const cancelRename = () => {
    renameCancelledRef.current = true;
    setRenamingId(null);
  };

  /** 进入重命名后自动聚焦并全选文字 */
  useEffect(() => {
    if (renamingId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [renamingId]);

  /** 拖拽排序：计算从 from → to 的新顺序（画布 z 轴顺序 = 数组顺序，越后越靠上） */
  const commitReorder = (frameId: string, frame: { images: FrameImage[] }, fromId: string, toId: string, position: "above" | "below") => {
    const ids = frame.images.map((im) => im.id);
    const fromIdx = ids.indexOf(fromId);
    let toIdx = ids.indexOf(toId);
    if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;

    ids.splice(fromIdx, 1);
    toIdx = ids.indexOf(toId);
    // 面板为 reverse 显示：视觉上方对应数组更靠后（高索引），视觉下方对应数组更靠前（低索引）
    const insertAt = position === "above" ? toIdx + 1 : toIdx;
    ids.splice(insertAt, 0, fromId);

    reorderFrameImages(currentPageId!, frameId, ids, "调整图层顺序");
    pushToast("已调整图层顺序");
  };

  const handleDrop = (frameId: string, frame: { images: FrameImage[] }, targetId: string, position: "above" | "below") => {
    const fromId = dragImageIdRef.current;
    if (fromId) commitReorder(frameId, frame, fromId, targetId, position);
    setDraggingId(null);
    setDropTarget(null);
    dragImageIdRef.current = null;
  };

  return (
    <div
      className="canvas-sidebar"
      style={{
        width: 236,
        flexShrink: 0,
        background: "rgba(8,8,8,0.45)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        borderRight: "1px solid rgba(255,255,255,0.06)",
        display: "flex",
        flexDirection: "column",
        height: "100%",
        overflow: "hidden",
        fontFamily: "var(--fontSans)",
      }}
    >
      {/* ── 标题区 ─────────────────────────────── */}
      <div
        style={{
          padding: "14px 14px 11px",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            marginBottom: 4,
          }}
        >
          <Layers size={13} style={{ color: "rgba(255,255,255,0.4)" }} />
          <span
            style={{
              fontSize: 10,
              color: "rgba(255,255,255,0.4)",
              letterSpacing: "0.2em",
              textTransform: "uppercase",
            }}
          >
            Canvas
          </span>
          {editMode && (
            <span
              style={{
                fontSize: 9,
                color: "#0d0d0d",
                background: "#ffffff",
                padding: "1px 5px",
                borderRadius: 3,
                letterSpacing: "0.1em",
              }}
            >
              EDIT
            </span>
          )}
        </div>
        <div
          style={{
            fontSize: 12,
            color: "rgba(255,255,255,0.8)",
            fontWeight: 600,
            letterSpacing: "0.02em",
          }}
        >
          作品画布
        </div>
      </div>

      {/* ── 画布列表 + 图层树 ──────────────────── */}
      <div style={{ flex: 1, overflow: "auto", padding: "8px 0 16px" }}>
        {/* Pages 画布列表（保持原有功能） */}
        <div
          style={{
            padding: "6px 14px 4px",
            fontSize: 9,
            color: "rgba(255,255,255,0.25)",
            letterSpacing: "0.25em",
            textTransform: "uppercase",
          }}
        >
          画布列表
        </div>

        {pages.map((page) => {
          const isActive = page.id === currentPageId;
          return (
            <button
              key={page.id}
              onClick={() => onSelectPage(page.id)}
              style={{
                width: "100%",
                padding: "8px 14px",
                background: isActive ? "rgba(255,255,255,0.08)" : "none",
                border: "none",
                cursor: "pointer",
                textAlign: "left",
                display: "flex",
                alignItems: "center",
                gap: 8,
                transition: "background 0.15s",
                borderLeft: isActive ? "2px solid rgba(255,255,255,0.6)" : "2px solid transparent",
              }}
              onMouseEnter={(e) => {
                if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.04)";
              }}
              onMouseLeave={(e) => {
                if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = "none";
              }}
            >
              <Grid3x3
                size={12}
                style={{
                  color: isActive ? "rgba(255,255,255,0.8)" : "rgba(255,255,255,0.3)",
                  flexShrink: 0,
                }}
              />
              <div style={{ flex: 1, overflow: "hidden" }}>
                <div
                  style={{
                    fontSize: 11,
                    color: isActive ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.55)",
                    fontWeight: isActive ? 600 : 400,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {page.label}
                </div>
                <div
                  style={{
                    fontSize: 9,
                    color: "rgba(255,255,255,0.3)",
                    letterSpacing: "0.1em",
                    marginTop: 1,
                  }}
                >
                  {page.labelEn}
                </div>
              </div>
              <span
                style={{
                  fontSize: 10,
                  color: "rgba(255,255,255,0.2)",
                  fontFamily: "monospace",
                }}
              >
                {String(page.index + 1).padStart(2, "0")}
              </span>
            </button>
          );
        })}

        {/* ── 当前画布：FRAMES 分组 + LAYERS 分组 ───── */}
        {currentPage && (
          <>
            {/* ── FRAMES：画框列表（点击 = 选中画框并放大铺满）── */}
            <div
              style={{
                margin: "14px 0 2px",
                padding: "6px 14px 4px",
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Square size={10} style={{ color: "rgba(255,255,255,0.25)" }} />
              <span
                style={{
                  fontSize: 9,
                  color: "rgba(255,255,255,0.25)",
                  letterSpacing: "0.25em",
                  textTransform: "uppercase",
                }}
              >
                Frames
              </span>
              <span
                style={{
                  fontSize: 9,
                  color: "rgba(255,255,255,0.18)",
                  marginLeft: "auto",
                  fontFamily: "monospace",
                }}
              >
                {currentPage.frames.length}
              </span>
            </div>

            {currentPage.frames.map((frame) => {
              // 选中图片时不高亮画框行（图片高亮在 LAYERS 分组里体现）
              const isFrameSelected =
                (frame.id === selectedFrameId || frame.id === focusedFrameId) && !selectedImageId;

              return (
                <button
                  key={frame.id}
                  data-canvas-interactive="true"
                  onClick={() => onSelectFrame?.(frame.id)}
                  style={{
                    width: "100%",
                    padding: "6px 10px 6px 8px",
                    background: isFrameSelected ? "rgba(255,255,255,0.08)" : "none",
                    border: "none",
                    borderLeft: isFrameSelected
                      ? "2px solid rgba(255,255,255,0.6)"
                      : "2px solid transparent",
                    cursor: "pointer",
                    textAlign: "left",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    transition: "background 0.15s",
                    fontFamily: "var(--fontSans)",
                  }}
                  onMouseEnter={(e) => {
                    if (!isFrameSelected)
                      (e.currentTarget as HTMLButtonElement).style.background =
                        "rgba(255,255,255,0.04)";
                  }}
                  onMouseLeave={(e) => {
                    if (!isFrameSelected)
                      (e.currentTarget as HTMLButtonElement).style.background = "none";
                  }}
                  title={`${frame.name}（选中并放大铺满）`}
                >
                  <Square
                    size={10}
                    style={{
                      color: isFrameSelected ? "rgba(255,255,255,0.8)" : "rgba(255,255,255,0.3)",
                      flexShrink: 0,
                    }}
                  />
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: isFrameSelected ? 600 : 400,
                      color: isFrameSelected ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.62)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      letterSpacing: "0.02em",
                    }}
                  >
                    {frame.name}
                  </span>
                  <span
                    style={{
                      marginLeft: "auto",
                      fontSize: 9,
                      color: "rgba(255,255,255,0.22)",
                      flexShrink: 0,
                      fontFamily: "monospace",
                    }}
                  >
                    {String(frame.images.length).padStart(2, "0")}
                  </span>
                </button>
              );
            })}

            {/* ── LAYERS：图片图层（点击 = 选中图片，不缩放视口）── */}
            <div
              style={{
                margin: "16px 0 2px",
                padding: "6px 14px 4px",
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Layers size={10} style={{ color: "rgba(255,255,255,0.25)" }} />
              <span
                style={{
                  fontSize: 9,
                  color: "rgba(255,255,255,0.25)",
                  letterSpacing: "0.25em",
                  textTransform: "uppercase",
                }}
              >
                Layers
              </span>
              <span
                style={{
                  fontSize: 9,
                  color: "rgba(255,255,255,0.18)",
                  marginLeft: "auto",
                  fontFamily: "monospace",
                }}
              >
                {currentPage.frames.reduce((acc, f) => acc + f.images.length, 0)}
              </span>
            </div>

            {currentPage.frames.map((frame) => {
              const isFrameSelected = frame.id === selectedFrameId || frame.id === focusedFrameId;
              const isExpanded = expandedFrames[frame.id] ?? frame.images.length > 0;

              return (
                <div key={frame.id}>
                  {/* ── Layer 组标题（可展开/收起）──────────── */}
                  <div
                    data-canvas-interactive="true"
                    onClick={() => toggleFrame(frame.id)}
                    onDoubleClick={() => onSelectFrame?.(frame.id)}
                    style={{
                      width: "100%",
                      padding: "4px 10px 4px 8px",
                      background: "none",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 5,
                      transition: "background 0.15s",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = "rgba(255,255,255,0.025)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = "none";
                    }}
                    title={`${frame.name}（展开/收起图层）`}
                  >
                    {/* 展开箭头 */}
                    <span
                      style={{
                        display: "flex",
                        alignItems: "center",
                        color: "rgba(255,255,255,0.45)",
                        flexShrink: 0,
                      }}
                    >
                      {isExpanded ? (
                        <ChevronDown size={11} />
                      ) : (
                        <ChevronRight size={11} />
                      )}
                    </span>

                    <span
                      style={{
                        fontSize: 9.5,
                        color: isFrameSelected
                          ? "rgba(255,255,255,0.62)"
                          : "rgba(255,255,255,0.34)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        letterSpacing: "0.04em",
                      }}
                    >
                      {frame.name}
                    </span>

                    {frame.images.length > 0 && (
                      <span
                        style={{
                          marginLeft: "auto",
                          fontSize: 9,
                          color: "rgba(255,255,255,0.22)",
                          flexShrink: 0,
                          paddingRight: 2,
                          fontFamily: "monospace",
                        }}
                      >
                        {frame.images.length}
                      </span>
                    )}
                  </div>

                  {/* ── Frame 内的图片图层（可拖动排序）────── */}
                  {isExpanded && frame.images.length > 0 && (
                    <div>
                      {[...frame.images].reverse().map((img) => {
                        const isImageSelected = editMode && selectedImageId === img.id;
                        const isDragging = draggingId === img.id;
                        const dropLine =
                          dropTarget?.imageId === img.id ? dropTarget.position : null;

                        return (
                          <div
                            key={img.id}
                            data-canvas-interactive="true"
                            draggable={editMode}
                            onDragStart={(e) => {
                              if (!editMode) return;
                              dragImageIdRef.current = img.id;
                              setDraggingId(img.id);
                              e.dataTransfer.effectAllowed = "move";
                              e.dataTransfer.setData("text/plain", img.id);
                            }}
                            onDragEnd={() => {
                              setDraggingId(null);
                              setDropTarget(null);
                              dragImageIdRef.current = null;
                            }}
                            onDragOver={(e) => {
                              if (!editMode || !dragImageIdRef.current) return;
                              e.preventDefault();
                              e.dataTransfer.dropEffect = "move";
                              const rect = e.currentTarget.getBoundingClientRect();
                              const position =
                                e.clientY < rect.top + rect.height / 2 ? "above" : "below";
                              setDropTarget({ imageId: img.id, position });
                            }}
                            onDragLeave={() => {
                              setDropTarget((prev) => (prev?.imageId === img.id ? null : prev));
                            }}
                            onDrop={(e) => {
                              if (!editMode) return;
                              e.preventDefault();
                              e.stopPropagation();
                              const position = dropTarget?.imageId === img.id
                                ? dropTarget.position
                                : "above";
                              handleDrop(frame.id, frame, img.id, position);
                            }}
                            onClick={() => handleImageClick(frame.id, img.id)}
                            onDoubleClick={() => onSelectFrame?.(frame.id)}
                            style={{
                              position: "relative",
                              width: "100%",
                              padding: "4px 10px 4px 26px",
                              background: isImageSelected
                                ? "rgba(255,255,255,0.11)"
                                : isDragging
                                  ? "rgba(255,255,255,0.04)"
                                  : "none",
                              cursor: editMode ? "pointer" : "default",
                              display: "flex",
                              alignItems: "center",
                              gap: 7,
                              opacity: isDragging ? 0.5 : 1,
                              transition: "background 0.12s, opacity 0.12s",
                              borderLeft: isImageSelected
                                ? "2px solid rgba(255,255,255,0.75)"
                                : "2px solid transparent",
                            }}
                            onMouseEnter={(e) => {
                              if (!isImageSelected) {
                                (e.currentTarget as HTMLElement).style.background =
                                  "rgba(255,255,255,0.04)";
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (!isImageSelected) {
                                (e.currentTarget as HTMLElement).style.background =
                                  isDragging ? "rgba(255,255,255,0.04)" : "none";
                              }
                            }}
                            title={`${img.name}（拖动可调整层级）`}
                          >
                            {/* 拖拽插入位置指示线 */}
                            {dropLine === "above" && (
                              <div
                                style={{
                                  position: "absolute",
                                  top: -1,
                                  left: 26,
                                  right: 8,
                                  height: 2,
                                  background: "rgba(255,255,255,0.85)",
                                  borderRadius: 1,
                                  pointerEvents: "none",
                                }}
                              />
                            )}

                            {/* 缩略图 */}
                            <div
                              style={{
                                width: 22,
                                height: 22,
                                flexShrink: 0,
                                borderRadius: 3,
                                overflow: "hidden",
                                border: `1px solid ${
                                  isImageSelected ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.15)"
                                }`,
                                background: "#111111",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              {img.url ? (
                                <img
                                  src={resolveAsset(img.thumbnailUrl || img.url)}
                                  alt=""
                                  draggable={false}
                                  decoding="async"
                                  style={{
                                    width: "100%",
                                    height: "100%",
                                    objectFit: "cover",
                                    display: "block",
                                    pointerEvents: "none",
                                  }}
                                />
                              ) : (
                                <ImageIcon size={10} style={{ color: "rgba(255,255,255,0.25)" }} />
                              )}
                            </div>

                            {/* 图层名称（双击内联重命名，仅编辑模式） */}
                            {renamingId === img.id ? (
                              <input
                                ref={renameInputRef}
                                value={renameValue}
                                draggable={false}
                                onChange={(e) => setRenameValue(e.target.value)}
                                onBlur={() => {
                                  if (!renameCancelledRef.current) commitRename(frame, img);
                                }}
                                onKeyDown={(e) => {
                                  e.stopPropagation();
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    commitRename(frame, img);
                                  } else if (e.key === "Escape") {
                                    e.preventDefault();
                                    cancelRename();
                                  }
                                }}
                                onClick={(e) => e.stopPropagation()}
                                style={{
                                  flex: 1,
                                  minWidth: 0,
                                  background: "rgba(255,255,255,0.08)",
                                  border: "1px solid rgba(255,255,255,0.25)",
                                  borderRadius: 3,
                                  padding: "1px 5px",
                                  fontSize: 10.5,
                                  color: "#ffffff",
                                  outline: "none",
                                  fontFamily: "inherit",
                                  letterSpacing: "0.02em",
                                }}
                              />
                            ) : (
                              <span
                                onDoubleClick={(e) => startRename(e, img)}
                                title={editMode ? "双击重命名" : img.name}
                                style={{
                                  flex: 1,
                                  fontSize: 10.5,
                                  color: isImageSelected ? "#ffffff" : "rgba(255,255,255,0.6)",
                                  fontWeight: isImageSelected ? 600 : 400,
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                  letterSpacing: "0.02em",
                                  cursor: editMode ? "text" : "default",
                                }}
                              >
                                {img.name || `图片 ${img.uploadedAt % 1000}`}
                              </span>
                            )}

                            {/* 拖拽手柄提示 */}
                            {editMode && (
                              <GripVertical
                                size={10}
                                style={{
                                  color: "rgba(255,255,255,0.18)",
                                  flexShrink: 0,
                                  cursor: "grab",
                                }}
                              />
                            )}

                            {/* 拖拽插入位置指示线（下） */}
                            {dropLine === "below" && (
                              <div
                                style={{
                                  position: "absolute",
                                  bottom: -1,
                                  left: 26,
                                  right: 8,
                                  height: 2,
                                  background: "rgba(255,255,255,0.85)",
                                  borderRadius: 1,
                                  pointerEvents: "none",
                                }}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* 展开但无图时给个提示 */}
                  {isExpanded && frame.images.length === 0 && (
                    <div
                      style={{
                        padding: "3px 10px 5px 32px",
                        fontSize: 9.5,
                        color: "rgba(255,255,255,0.2)",
                        letterSpacing: "0.04em",
                      }}
                    >
                      {editMode ? "Ctrl+V 粘贴或拖入图片" : "暂无作品"}
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}
      </div>

      {/* ── 底部信息 ─────────────────────────────── */}
      <div
        style={{
          padding: "10px 14px",
          borderTop: "1px solid rgba(255,255,255,0.06)",
          display: "flex",
          alignItems: "center",
          gap: 6,
        }}
      >
        <Pencil size={10} style={{ color: "rgba(255,255,255,0.2)" }} />
        <span
          style={{
            fontSize: 9,
            color: "rgba(255,255,255,0.2)",
            letterSpacing: "0.1em",
          }}
        >
          {editMode ? "编辑模式 · 可拖动排序" : "浏览模式"}
        </span>
      </div>
    </div>
  );
}