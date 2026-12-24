// ─── 画布 Frame 组件：固定画框容器 + 框内多图自由排布 ─────────────────────────
//  · Frame 透明底白边框，可整体拖拽 / 缩放
//  · Frame 内多张图片：可单独选中、移动、缩放、叠放，受白色边框范围约束
//  · 编辑模式下点击图 → 白色描边 + 四角控制点；点击边框 → 选中整个 Frame

import React, { useState, useRef, useCallback, useEffect } from "react";
import {
  FrameData,
  FrameImage,
  MIN_IMAGE_SIZE,
  FRAME_TITLE_BAR_H,
  clampImagePosition,
  fitBoxInFrame,
} from "./canvasTypes";
import { cascadePlacement } from "./canvasTypes";
import { fileToFrameImage, isAcceptedImage } from "./canvasImport";
import { useCanvas } from "./CanvasContext";
import { Trash2, Upload, Edit3, Check, X, GripHorizontal, Crop, Eraser } from "lucide-react";
import { resolveAsset } from "../../lib/utils";

interface CanvasFrameProps {
  frame: FrameData;
  pageId: string;
  isSelected?: boolean;
  isEditingFrame?: boolean;
  /** 多选图片 id 集合（同一画框内，Shift 多选） */
  selectedImageIds?: string[];
  /** 选中画框（仅高亮，不改变视口） */
  onSelect?: () => void;
  /** 选中画框 + 视口放大铺满 */
  onFocus?: () => void;
  /** 双击画框主体：放大该画框；已放大时缩小露出全部内容 */
  onDoubleClickFrame?: () => void;
  onSelectImage?: (imageId: string) => void;
  /** Shift+点击：切换多选 */
  onToggleSelectImage?: (imageId: string) => void;
  onEditFrame?: () => void;
}

type ResizeHandle = "nw" | "n" | "ne" | "w" | "e" | "sw" | "s" | "se";

const HANDLE_SIZE = 10;
const MIN_WIDTH = 200;
const MIN_HEIGHT = 150;
/** 拖拽 Frame 时，底部标题栏占用的空间不参与图片区域计算 */
const TITLE_BAR = FRAME_TITLE_BAR_H;

// ─── 吸附工具：与画框中心线 / 图片间对齐 / 等间距（编辑模式拖动时生效）─────

// Figma 对齐吸附标准：7px 阈值（画布坐标），每轴取最近候选
const SNAP_THRESHOLD = 7;
/** 吸附后脱钩阈值：超过该距离才解除吸附（避免"粘死"，拉到一定程度就带走） */
const DETACH_THRESHOLD = 5;

/** 参考线状态（画框局部坐标） */
interface SnapGuides {
  /** 竖向参考线 x 坐标 */
  gx?: number;
  /** 横向参考线 y 坐标 */
  gy?: number;
}

/** 吸附候选：目标位置 + 当前差值 + 参考线位置 */
interface SnapCandidate {
  value: number;
  diff: number;
  guide: number;
}

/** 取差值最小的候选 */
function pickClosest(candidates: SnapCandidate[]): number | undefined {
  if (candidates.length === 0) return undefined;
  candidates.sort((a, b) => a.diff - b.diff);
  return candidates[0].value;
}

/**
 * 图片移动吸附：
 *  · 与画框中心线（横向/竖向）对齐
 *  · 与其他图片的中心 / 左右上下边缘 / 交叉贴靠对齐
 *  · 与左右（上下）相邻对象（图片或画框边缘）等间距
 * lockX / lockY：Shift 锁轴时对应轴不吸附。
 */
function snapImageMove(
  img: { x: number; y: number; width: number; height: number },
  others: { x: number; y: number; width: number; height: number }[],
  frameW: number,
  frameH: number,
  lockX: boolean,
  lockY: boolean
): { x?: number; y?: number; gx?: number; gy?: number } {
  const out: { x?: number; y?: number; gx?: number; gy?: number } = {};

  const imgCx = img.x + img.width / 2;
  const imgCy = img.y + img.height / 2;
  const imgRight = img.x + img.width;
  const imgBottom = img.y + img.height;

  const xCands: SnapCandidate[] = [];
  const yCands: SnapCandidate[] = [];

  if (!lockX) {
    // 画框竖向中心线
    xCands.push({ value: frameW / 2 - img.width / 2, diff: Math.abs(imgCx - frameW / 2), guide: frameW / 2 });
    for (const o of others) {
      const oRight = o.x + o.width;
      const oCx = o.x + o.width / 2;
      xCands.push({ value: oCx - img.width / 2, diff: Math.abs(imgCx - oCx), guide: oCx }); // 中心对齐
      xCands.push({ value: o.x, diff: Math.abs(img.x - o.x), guide: o.x }); // 左边缘
      xCands.push({ value: oRight - img.width, diff: Math.abs(imgRight - oRight), guide: oRight }); // 右边缘
      xCands.push({ value: o.x - img.width, diff: Math.abs(imgRight - o.x), guide: o.x }); // 我的右边=它左边
      xCands.push({ value: oRight, diff: Math.abs(img.x - oRight), guide: oRight }); // 我的左边=它右边
    }
    // 等间距（X）：与「最近的非重叠邻居」（含画框左右边缘）之间的间隙相等
    let leftN: { right: number } | null = null;
    let rightN: { left: number } | null = null;
    for (const o of others) {
      const oRight = o.x + o.width;
      if (oRight <= img.x + 0.5 && (!leftN || oRight > leftN.right)) {
        leftN = { right: oRight };
      }
      if (o.x >= imgRight - 0.5 && (!rightN || o.x < rightN.left)) {
        rightN = { left: o.x };
      }
    }
    const leftEdge = leftN ?? { right: 0 };
    const rightEdge = rightN ?? { left: frameW };
    const gapL = img.x - leftEdge.right;
    const gapR = rightEdge.left - imgRight;
    if (gapL > 0 && gapR > 0 && Math.abs(gapL - gapR) <= SNAP_THRESHOLD) {
      const mid = (leftEdge.right + rightEdge.left) / 2;
      xCands.push({ value: mid - img.width / 2, diff: Math.abs(gapL - gapR), guide: mid });
    }
  }

  if (!lockY) {
    // 画框横向中心线
    yCands.push({ value: frameH / 2 - img.height / 2, diff: Math.abs(imgCy - frameH / 2), guide: frameH / 2 });
    for (const o of others) {
      const oBottom = o.y + o.height;
      const oCy = o.y + o.height / 2;
      yCands.push({ value: oCy - img.height / 2, diff: Math.abs(imgCy - oCy), guide: oCy }); // 中心对齐
      yCands.push({ value: o.y, diff: Math.abs(img.y - o.y), guide: o.y }); // 上边缘
      yCands.push({ value: oBottom - img.height, diff: Math.abs(imgBottom - oBottom), guide: oBottom }); // 下边缘
      yCands.push({ value: o.y - img.height, diff: Math.abs(imgBottom - o.y), guide: o.y }); // 我的下边=它上边
      yCands.push({ value: oBottom, diff: Math.abs(img.y - oBottom), guide: oBottom }); // 我的上边=它下边
    }
    // 等间距（Y）：与「最近的非重叠邻居」（含画框上下边缘）之间的间隙相等
    let topN: { bottom: number } | null = null;
    let bottomN: { top: number } | null = null;
    for (const o of others) {
      const oBottom = o.y + o.height;
      if (oBottom <= img.y + 0.5 && (!topN || oBottom > topN.bottom)) {
        topN = { bottom: oBottom };
      }
      if (o.y >= imgBottom - 0.5 && (!bottomN || o.y < bottomN.top)) {
        bottomN = { top: o.y };
      }
    }
    const topEdge = topN ?? { bottom: 0 };
    const bottomEdge = bottomN ?? { top: frameH };
    const gapT = img.y - topEdge.bottom;
    const gapB = bottomEdge.top - imgBottom;
    if (gapT > 0 && gapB > 0 && Math.abs(gapT - gapB) <= SNAP_THRESHOLD) {
      const mid = (topEdge.bottom + bottomEdge.top) / 2;
      yCands.push({ value: mid - img.height / 2, diff: Math.abs(gapT - gapB), guide: mid });
    }
  }

  const sx = pickClosest(xCands);
  const sy = pickClosest(yCands);
  if (sx !== undefined) {
    out.x = Math.round(sx);
    out.gx = sx + img.width / 2;
  }
  if (sy !== undefined) {
    out.y = Math.round(sy);
    out.gy = sy + img.height / 2;
  }
  return out;
}

/** 图片缩放吸附：宽度 / 高度与其他图片对齐（±6px），等比模式跳过 */
function snapImageSize(
  width: number,
  height: number,
  others: { width: number; height: number }[]
): { width: number; height: number } {
  let w = width;
  let h = height;
  for (const o of others) {
    if (Math.abs(width - o.width) <= SNAP_THRESHOLD) w = o.width;
    if (Math.abs(height - o.height) <= SNAP_THRESHOLD) h = o.height;
  }
  return { width: w, height: h };
}

export default function CanvasFrame({
  frame,
  pageId,
  isSelected = false,
  isEditingFrame = false,
  selectedImageIds = [],
  onSelect,
  onFocus,
  onSelectImage,
  onDoubleClickFrame,
  onToggleSelectImage,
  onEditFrame,
}: CanvasFrameProps) {
  const {
    editMode,
    deleteFrameImage,
    addFrameImages,
    renameFrame,
    updateFrameSilent,
    updateFrame,
    updateFrameImageSilent,
    updateFrameImage,
    deleteFrame,
    commit,
    pushToast,
  } = useCanvas();

  // ── Frame 拖拽 ─────────────────────────────────────────────────────────────
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({
    mouseX: 0,
    mouseY: 0,
    frameX: 0,
    frameY: 0,
    moved: false,
    shiftLock: null as "x" | "y" | null,
    aspectLock: false,
  });

  // ── Frame 缩放 ─────────────────────────────────────────────────────────────
  const [isResizing, setIsResizing] = useState(false);
  const resizeHandleRef = useRef<ResizeHandle | null>(null);
  const resizeStart = useRef({
    mouseX: 0,
    mouseY: 0,
    width: 0,
    height: 0,
    x: 0,
    y: 0,
    aspect: 1,
    moved: false,
  });

  // ── 图片拖拽 / 缩放 ────────────────────────────────────────────────────────
  const [draggingImageId, setDraggingImageId] = useState<string | null>(null);
  const [resizingImageId, setResizingImageId] = useState<string | null>(null);
  const imageDragStart = useRef({
    mouseX: 0,
    mouseY: 0,
    imgX: 0,
    imgY: 0,
    moved: false,
    shiftLock: null as "x" | "y" | null,
    /** 多选组拖动：记录组内每张图的原始位置（整体移动用） */
    group: null as { origins: Record<string, { x: number; y: number }> } | null,
  });
  const imageResizeStart = useRef({
    mouseX: 0,
    mouseY: 0,
    width: 0,
    height: 0,
    aspect: 1,
    handle: "se" as ResizeHandle,
    moved: false,
    /** 多选组缩放：记录组包围盒与组内每张图的原始几何 */
    group: null as {
      minX: number;
      minY: number;
      maxX: number;
      maxY: number;
      items: { id: string; x: number; y: number; width: number; height: number }[];
    } | null,
  });

  // ── 吸附参考线（拖动图片时显示对齐线）──────────────────────────────────────
  const [snapGuides, setSnapGuides] = useState<{ gx?: number; gy?: number }>({});
  /** 吸附保持状态：记录当前被吸附住的轴与位置，用于"拉到一定程度才带走" */
  const snapHoldRef = useRef<{ x?: number; y?: number; gx?: number; gy?: number }>({});

  // ── 重命名 / 上传 ──────────────────────────────────────────────────────────
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(frame.name);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── 图片重命名（编辑模式下双击图片）───────────────────────────────────────
  const [renamingImageId, setRenamingImageId] = useState<string | null>(null);
  const [imageRenameValue, setImageRenameValue] = useState("");
  const imageRenameInputRef = useRef<HTMLInputElement>(null);

  const startRenameImage = (image: FrameImage) => {
    setRenamingImageId(image.id);
    setImageRenameValue(image.name);
    setTimeout(() => imageRenameInputRef.current?.select(), 50);
  };

  const commitRenameImage = (image: FrameImage) => {
    const trimmed = imageRenameValue.trim();
    if (trimmed && trimmed !== image.name) {
      updateFrameImage(pageId, frame.id, image.id, { name: trimmed }, "重命名图片");
      pushToast("已重命名图片");
    }
    setRenamingImageId(null);
  };

  const cancelRenameImage = () => setRenamingImageId(null);

  // Shift 状态跟踪
  const shiftHeldRef = useRef(false);
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === "Shift") shiftHeldRef.current = true; };
    const onKeyUp = (e: KeyboardEvent) => { if (e.key === "Shift") shiftHeldRef.current = false; };
    const onBlur = () => { shiftHeldRef.current = false; };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  /** 读取画布缩放比例，把屏幕位移换算成画布坐标 */
  const readScale = useCallback((): number => {
    const el = document.querySelector<HTMLElement>("[data-canvas-content]");
    if (!el) return 1;
    const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
    const s = m.a;
    return s > 0.05 ? s : 1;
  }, []);

  // ── 卡片代表图选区框选（基于首图）─────────────────────────────────────────
  const [cropMode, setCropMode] = useState(false);
  /** 选区矩形（相对帧内容层，画布坐标）；null = 未设置选区（整图展示） */
  const [cropRect, setCropRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const cropRectRef = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
  const cropDragRef = useRef({ startX: 0, startY: 0, drawing: false });
  const contentLayerRef = useRef<HTMLDivElement>(null);
  const coverImage = frame.images[0];

  const setRect = useCallback((r: { x: number; y: number; w: number; h: number } | null) => {
    cropRectRef.current = r;
    setCropRect(r);
  }, []);

  // 鼠标事件 → 帧内容层内的画布坐标
  const pointToLayer = useCallback(
    (e: { clientX: number; clientY: number }) => {
      const layer = contentLayerRef.current;
      if (!layer) return { x: 0, y: 0 };
      const rect = layer.getBoundingClientRect();
      const scale = readScale();
      return { x: (e.clientX - rect.left) / scale, y: (e.clientY - rect.top) / scale };
    },
    [readScale]
  );

  // 归一化选区 → 首图盒上的帧坐标矩形
  const cropToRect = useCallback((): { x: number; y: number; w: number; h: number } | null => {
    if (!coverImage || !frame.coverCrop) return null;
    const c = frame.coverCrop;
    return {
      x: coverImage.x + c.sx * coverImage.width,
      y: coverImage.y + c.sy * coverImage.height,
      w: Math.max(20, c.sw * coverImage.width),
      h: Math.max(20, c.sh * coverImage.height),
    };
  }, [coverImage, frame.coverCrop]);

  // 帧坐标矩形 → 首图归一化选区；矩形过小或未覆盖首图时返回 null
  const rectToCrop = useCallback(
    (rect: { x: number; y: number; w: number; h: number }) => {
      if (!coverImage) return null;
      const rw = Math.max(0, rect.w);
      const rh = Math.max(0, rect.h);
      if (rw < 16 || rh < 16) return null;
      const sx = Math.min(1, Math.max(0, (rect.x - coverImage.x) / coverImage.width));
      const sy = Math.min(1, Math.max(0, (rect.y - coverImage.y) / coverImage.height));
      const sw = Math.min(1 - sx, rw / coverImage.width);
      const sh = Math.min(1 - sy, rh / coverImage.height);
      if (sw <= 0.02 || sh <= 0.02) return null;
      return { sx, sy, sw, sh };
    },
    [coverImage]
  );

  // 进入/退出框选模式：进入时把已有选区还原到帧坐标矩形
  const toggleCropMode = useCallback(() => {
    setCropMode((prev) => {
      const next = !prev;
      setRect(next ? cropToRect() : null);
      return next;
    });
  }, [cropToRect, setRect]);

  // 框选拖拽：在内容层按下开始画矩形
  const handleCropMouseDown = (e: React.MouseEvent) => {
    if (!editMode || !coverImage) return;
    if (e.button === 1) return;
    e.stopPropagation();
    e.preventDefault();
    const p = pointToLayer(e);
    cropDragRef.current = { startX: p.x, startY: p.y, drawing: true };
    setRect({ x: p.x, y: p.y, w: 0, h: 0 });
  };

  // 清除代表图选区（回到整图展示）
  const clearCrop = useCallback(() => {
    updateFrame(pageId, frame.id, { coverCrop: undefined }, "清除代表图选区");
    setRect(null);
  }, [updateFrame, pageId, frame.id, setRect]);

  // 框选拖拽的高频移动 / 结束
  useEffect(() => {
    if (!cropMode) return;
    const onMove = (e: MouseEvent) => {
      if (!cropDragRef.current.drawing) return;
      const p = pointToLayer(e);
      const s = cropDragRef.current;
      setRect({
        x: Math.min(s.startX, p.x),
        y: Math.min(s.startY, p.y),
        w: Math.abs(p.x - s.startX),
        h: Math.abs(p.y - s.startY),
      });
    };
    const onUp = () => {
      if (!cropDragRef.current.drawing) return;
      cropDragRef.current.drawing = false;
      const rect = cropRectRef.current;
      if (!rect) return;
      const crop = rectToCrop(rect);
      if (crop) {
        updateFrame(pageId, frame.id, { coverCrop: crop }, "设置代表图选区");
      } else {
        // 选区过小 → 还原原选区（若无原选区则清空）
        setRect(cropToRect());
      }
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [cropMode, pointToLayer, rectToCrop, cropToRect, setRect, updateFrame, pageId, frame.id]);

  /**
   * Frame 整体拖拽开始。
   * 点击画框内空白 → 选中画框（onSelect）。
   * 点击框内图片 → 只选中图片，不选中画框（由 handleImageMouseDown 处理）。
   */
  const handleFrameMouseDown = (e: React.MouseEvent) => {
    if (!editMode) return;
    // 中键按下：不抓取画框，放行冒泡给查看器做画布平移
    if (e.button === 1) return;
    // 点在控制手柄 / 操作按钮 / 图片上时不触发 Frame 拖拽
    if ((e.target as HTMLElement).closest("[data-frame-handle]")) return;
    if ((e.target as HTMLElement).closest("[data-frame-action]")) return;
    if ((e.target as HTMLElement).closest("[data-frame-image]")) return;
    e.stopPropagation();
    onSelect?.();

    setIsDragging(true);
    dragStart.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      frameX: frame.x,
      frameY: frame.y,
      moved: false,
      shiftLock: null,
      aspectLock: false,
    };
  };

  // ─── Frame 主体双击：放大该画框；已放大时缩小露出全部内容 ─────────────────
  // （浏览/编辑模式都可用；图片、操作按钮、标题栏不触发）
  const handleFrameDoubleClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("[data-frame-image]")) return;
    if ((e.target as HTMLElement).closest("[data-frame-action]")) return;
    if ((e.target as HTMLElement).closest("[data-frame-titlebar]")) return;
    e.stopPropagation();
    onDoubleClickFrame?.();
  };

  // ─── 统一的高频移动处理 ─────────────────────────────────────────────────────
  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      const scale = readScale();

      // 1) Frame 整体拖拽
      if (isDragging) {
        const rawDx = (e.clientX - dragStart.current.mouseX) / scale;
        const rawDy = (e.clientY - dragStart.current.mouseY) / scale;

        let dx = rawDx;
        let dy = rawDy;
        if (shiftHeldRef.current) {
          if (dragStart.current.shiftLock === null) {
            dragStart.current.shiftLock =
              Math.abs(rawDx) >= Math.abs(rawDy) ? "x" : "y";
          }
          if (dragStart.current.shiftLock === "x") dy = 0;
          else if (dragStart.current.shiftLock === "y") dx = 0;
        } else if (dragStart.current.shiftLock !== null) {
          dragStart.current.shiftLock = null;
        }

        if (Math.abs(rawDx) > 0.5 || Math.abs(rawDy) > 0.5) dragStart.current.moved = true;

        updateFrameSilent(pageId, frame.id, {
          x: Math.round(dragStart.current.frameX + dx),
          y: Math.round(dragStart.current.frameY + dy),
        });
        return;
      }

      // 2) Frame 缩放
      if (isResizing && resizeHandleRef.current) {
        const dx = (e.clientX - resizeStart.current.mouseX) / scale;
        const dy = (e.clientY - resizeStart.current.mouseY) / scale;
        const h = resizeHandleRef.current;
        const s = resizeStart.current;
        const minW = MIN_WIDTH;
        const minH = MIN_HEIGHT;

        let newWidth = s.width;
        let newHeight = s.height;
        let newX = s.x;
        let newY = s.y;

        if (h.includes("e")) newWidth = Math.max(minW, s.width + dx);
        if (h.includes("s")) newHeight = Math.max(minH, s.height + dy);
        if (h.includes("w")) {
          const deltaW = Math.min(dx, s.width - minW);
          newWidth = s.width - deltaW;
          newX = s.x + deltaW;
        }
        if (h.includes("n")) {
          const deltaH = Math.min(dy, s.height - minH);
          newHeight = s.height - deltaH;
          newY = s.y + deltaH;
        }

        // Shift + 角点等比缩放
        const isCorner = h === "nw" || h === "ne" || h === "sw" || h === "se";
        if (shiftHeldRef.current && isCorner) {
          const aspect = s.aspect;
          const wDriven = Math.abs(dx) >= Math.abs(dy);
          let w = s.width;
          let hgt = s.height;
          if (wDriven) {
            w = Math.max(minW, s.width + dx);
            hgt = w / aspect;
            if (hgt < minH) { hgt = minH; w = hgt * aspect; }
          } else {
            hgt = Math.max(minH, s.height + dy);
            w = hgt * aspect;
            if (w < minW) { w = minW; hgt = w / aspect; }
          }
          newWidth = w;
          newHeight = hgt;
          newX = h.includes("w") ? s.x + (s.width - w) : s.x;
          newY = h.includes("n") ? s.y + (s.height - hgt) : s.y;
        }

        if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) resizeStart.current.moved = true;

        updateFrameSilent(pageId, frame.id, {
          x: Math.round(newX),
          y: Math.round(newY),
          width: Math.round(newWidth),
          height: Math.round(newHeight),
        });
        return;
      }

      // 3) Frame 内图片移动（单图 / 多选组整体移动）
      if (draggingImageId) {
        const rawDx = (e.clientX - imageDragStart.current.mouseX) / scale;
        const rawDy = (e.clientY - imageDragStart.current.mouseY) / scale;

        let dx = rawDx;
        let dy = rawDy;
        if (shiftHeldRef.current) {
          if (imageDragStart.current.shiftLock === null) {
            imageDragStart.current.shiftLock =
              Math.abs(rawDx) >= Math.abs(rawDy) ? "x" : "y";
          }
          if (imageDragStart.current.shiftLock === "x") dy = 0;
          else if (imageDragStart.current.shiftLock === "y") dx = 0;
        } else if (imageDragStart.current.shiftLock !== null) {
          imageDragStart.current.shiftLock = null;
        }

        if (Math.abs(rawDx) > 0.5 || Math.abs(rawDy) > 0.5) imageDragStart.current.moved = true;

        // 多选组整体移动：每张图按原始位置 + 增量同步移动（不做吸附，保证跟手）
        const group = imageDragStart.current.group;
        if (group) {
          for (const [gid, origin] of Object.entries(group.origins)) {
            const gim = frame.images.find((m) => m.id === gid);
            if (!gim) continue;
            const gnext = clampImagePosition(
              origin.x + dx,
              origin.y + dy,
              gim.width,
              gim.height,
              frame
            );
            updateFrameImageSilent(pageId, frame.id, gid, gnext);
          }
          setSnapGuides({});
          return;
        }

        const img = frame.images.find((im) => im.id === draggingImageId);
        if (img) {
          let next = clampImagePosition(
            imageDragStart.current.imgX + dx,
            imageDragStart.current.imgY + dy,
            img.width,
            img.height,
            frame
          );
          const held = snapHoldRef.current;
          // 记录本帧是否有轴刚脱钩：脱钩当帧不再重新吸附，避免"刚挣脱又被吸回"
          let detachX = false;
          let detachY = false;

          // 已吸附的轴：偏移未超过脱钩阈值就继续钉住，超过则解除吸附（跟手带走）
          if (held.x !== undefined) {
            if (Math.abs(next.x - held.x) <= DETACH_THRESHOLD) {
              next = { ...next, x: held.x };
            } else {
              held.x = undefined;
              held.gx = undefined;
              detachX = true;
            }
          }
          if (held.y !== undefined) {
            if (Math.abs(next.y - held.y) <= DETACH_THRESHOLD) {
              next = { ...next, y: held.y };
            } else {
              held.y = undefined;
              held.gy = undefined;
              detachY = true;
            }
          }

          // 未吸附的轴：靠近画框中心线 / 其他图片对齐 / 等间距时重新吸附
          const lockX = shiftHeldRef.current && imageDragStart.current.shiftLock === "y";
          const lockY = shiftHeldRef.current && imageDragStart.current.shiftLock === "x";
          const others = frame.images.filter((im) => im.id !== draggingImageId);
          const snap = snapImageMove(
            { x: next.x, y: next.y, width: img.width, height: img.height },
            others,
            frame.width,
            contentHeight,
            lockX,
            lockY
          );
          if (!detachX && held.x === undefined && snap.x !== undefined) {
            next = { ...next, x: snap.x };
            held.x = snap.x;
            held.gx = snap.gx;
          }
          if (!detachY && held.y === undefined && snap.y !== undefined) {
            next = { ...next, y: snap.y };
            held.y = snap.y;
            held.gy = snap.gy;
          }
          setSnapGuides({ gx: held.gx, gy: held.gy });
          updateFrameImageSilent(pageId, frame.id, draggingImageId, next);
        }
        return;
      }

      // 4) Frame 内图片缩放（单图 / 多选组整体等比缩放）
      if (resizingImageId) {
        const s = imageResizeStart.current;
        const dx = (e.clientX - s.mouseX) / scale;
        const dy = (e.clientY - s.mouseY) / scale;

        // 多选组缩放：保持组宽高比，组内每张图按相对包围盒比例映射
        if (s.group) {
          const g = s.group;
          const bw = Math.max(1, g.maxX - g.minX);
          const bh = Math.max(1, g.maxY - g.minY);
          const aspect = bw / bh;
          const wDriven = Math.abs(dx) >= Math.abs(dy);
          let w = bw;
          let h = bh;
          if (wDriven) {
            w = Math.max(MIN_IMAGE_SIZE, bw + dx);
            h = w / aspect;
            if (h < MIN_IMAGE_SIZE) { h = MIN_IMAGE_SIZE; w = h * aspect; }
          } else {
            h = Math.max(MIN_IMAGE_SIZE, bh + dy);
            w = h * aspect;
            if (w < MIN_IMAGE_SIZE) { w = MIN_IMAGE_SIZE; h = w / aspect; }
          }
          // 新包围盒左上角：按拖拽角决定（e/s/w/n 边对应）
          let newMinX = g.minX;
          let newMinY = g.minY;
          if (s.handle.includes("w")) newMinX = g.minX + (bw - w);
          if (s.handle.includes("n")) newMinY = g.minY + (bh - h);
          const scaleX = w / bw;
          const scaleY = h / bh;
          for (const item of g.items) {
            const nx = newMinX + (item.x - g.minX) * scaleX;
            const ny = newMinY + (item.y - g.minY) * scaleY;
            const nw = Math.max(MIN_IMAGE_SIZE, item.width * scaleX);
            const nh = Math.max(MIN_IMAGE_SIZE, item.height * scaleY);
            updateFrameImageSilent(
              pageId,
              frame.id,
              item.id,
              fitBoxInFrame({ x: nx, y: ny, width: nw, height: nh }, frame, MIN_IMAGE_SIZE, true)
            );
          }
          s.moved = true;
          setSnapGuides({});
          return;
        }

        const img = frame.images.find((im) => im.id === resizingImageId);
        if (!img) return;
        const h = s.handle;

        // 图片始终等比缩放（用原始比例），边框始终贴合图片内容
        const aspect = s.aspect;
        const wDriven = Math.abs(dx) >= Math.abs(dy);
        let w = s.width;
        let hgt = s.height;
        let width = s.width;
        let height = s.height;
        let x = img.x;
        let y = img.y;
        if (wDriven) {
          w = Math.max(MIN_IMAGE_SIZE, s.width + dx);
          hgt = w / aspect;
          if (hgt < MIN_IMAGE_SIZE) { hgt = MIN_IMAGE_SIZE; w = hgt * aspect; }
        } else {
          hgt = Math.max(MIN_IMAGE_SIZE, s.height + dy);
          w = hgt * aspect;
          if (w < MIN_IMAGE_SIZE) { w = MIN_IMAGE_SIZE; hgt = w / aspect; }
        }
        width = w;
        height = hgt;
        x = h.includes("w") ? img.x + (s.width - w) : img.x;
        y = h.includes("n") ? img.y + (s.height - hgt) : img.y;

        if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) s.moved = true;

        // 大小吸附：宽度 / 高度与其他图片对齐（等比缩放，吸附时同步调整另一维保持比例）
        const othersSize = frame.images.filter((im) => im.id !== resizingImageId);
        const sz = snapImageSize(width, height, othersSize);
        if (sz.width !== width) {
          width = sz.width;
          height = width / aspect;
          if (height < MIN_IMAGE_SIZE) { height = MIN_IMAGE_SIZE; width = height * aspect; }
          if (h.includes("w")) x = img.x + (s.width - width); // 右边保持不动
        }
        if (sz.height !== height) {
          height = sz.height;
          width = height * aspect;
          if (width < MIN_IMAGE_SIZE) { width = MIN_IMAGE_SIZE; height = width / aspect; }
          if (h.includes("n")) y = img.y + (s.height - height); // 下边保持不动
        }

        // 约束在 Frame 内（等比模式：触界时同步收紧，不破坏宽高比）
        updateFrameImageSilent(
          pageId,
          frame.id,
          resizingImageId,
          fitBoxInFrame({ x, y, width, height }, frame, MIN_IMAGE_SIZE, true)
        );
      }
    },
    [
      isDragging,
      isResizing,
      draggingImageId,
      resizingImageId,
      pageId,
      frame,
      updateFrameSilent,
      updateFrameImageSilent,
      readScale,
    ]
  );

  // ─── 统一的高频结束处理：提交一条历史 ───────────────────────────────────────
  const handleMouseUp = useCallback(() => {
    setSnapGuides({});
    snapHoldRef.current = {};
    if (isDragging) {
      if (dragStart.current.moved && editMode) {
        commit("移动 Frame");
        pushToast("已移动 Frame");
      }
      setIsDragging(false);
    }
    if (isResizing) {
      if (resizeStart.current.moved && editMode) {
        commit("调整 Frame 大小");
        pushToast("已调整 Frame 大小");
      }
      setIsResizing(false);
      resizeHandleRef.current = null;
    }
    if (draggingImageId) {
      if (imageDragStart.current.moved && editMode) {
        commit("移动作品");
        pushToast("已移动作品");
      }
      setDraggingImageId(null);
    }
    if (resizingImageId) {
      if (imageResizeStart.current.moved && editMode) {
        commit("调整作品大小");
        pushToast("已调整作品大小");
      }
      setResizingImageId(null);
    }
  }, [isDragging, isResizing, draggingImageId, resizingImageId, editMode, commit, pushToast]);

  useEffect(() => {
    const active =
      isDragging || isResizing || draggingImageId || resizingImageId;
    if (active) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
      return () => {
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
      };
    }
  }, [isDragging, isResizing, draggingImageId, resizingImageId, handleMouseMove, handleMouseUp]);

  // ─── Frame 缩放手柄开始 ─────────────────────────────────────────────────────
  const handleResizeMouseDown = (e: React.MouseEvent, handle: ResizeHandle) => {
    if (!editMode) return;
    // 中键按下：不缩放画框，放行冒泡给查看器做画布平移
    if (e.button === 1) return;
    e.stopPropagation();
    e.preventDefault();
    setIsResizing(true);
    resizeHandleRef.current = handle;
    resizeStart.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      width: frame.width,
      height: frame.height,
      x: frame.x,
      y: frame.y,
      aspect: frame.width / frame.height,
      moved: false,
    };
  };

  // ─── 图片拖拽开始 ───────────────────────────────────────────────────────────
  const handleImageMouseDown = (e: React.MouseEvent, image: FrameImage) => {
    if (!editMode) return;
    // 中键按下：不抓取图片，放行冒泡给查看器做画布平移
    if (e.button === 1) return;

    // Shift+点击：切换该图是否在多选集合中（不启动拖动）
    if (e.shiftKey) {
      e.stopPropagation();
      onToggleSelectImage?.(image.id);
      return;
    }

    e.stopPropagation();
    onSelectImage?.(image.id);

    // 多选组：该图已在多选集合中且集合 >1 → 记录组内所有图原始位置，拖动时整体移动
    const multi = selectedImageIds.length > 1 && selectedImageIds.includes(image.id);
    if (multi) {
      const origins: Record<string, { x: number; y: number }> = {};
      for (const id of selectedImageIds) {
        const im = frame.images.find((m) => m.id === id);
        if (im) origins[id] = { x: im.x, y: im.y };
      }
      imageDragStart.current.group = { origins };
    } else {
      imageDragStart.current.group = null;
    }

    setDraggingImageId(image.id);
    imageDragStart.current = {
      ...imageDragStart.current,
      mouseX: e.clientX,
      mouseY: e.clientY,
      imgX: image.x,
      imgY: image.y,
      moved: false,
      shiftLock: null,
    };
  };

  // ─── 图片缩放手柄开始 ───────────────────────────────────────────────────────
  const handleImageResizeMouseDown = (e: React.MouseEvent, image: FrameImage, handle: ResizeHandle) => {
    if (!editMode) return;
    // 中键按下：不缩放图片，放行冒泡给查看器做画布平移
    if (e.button === 1) return;
    e.stopPropagation();
    e.preventDefault();
    setResizingImageId(image.id);

    // 多选组：记录组包围盒与组内每张图的原始几何，拖动角点时整组等比缩放
    const multi = selectedImageIds.length > 1 && selectedImageIds.includes(image.id);
    if (multi) {
      const items: { id: string; x: number; y: number; width: number; height: number }[] = [];
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const id of selectedImageIds) {
        const im = frame.images.find((m) => m.id === id);
        if (!im) continue;
        items.push({ id: im.id, x: im.x, y: im.y, width: im.width, height: im.height });
        minX = Math.min(minX, im.x);
        minY = Math.min(minY, im.y);
        maxX = Math.max(maxX, im.x + im.width);
        maxY = Math.max(maxY, im.y + im.height);
      }
      const bw = Math.max(1, maxX - minX);
      const bh = Math.max(1, maxY - minY);
      imageResizeStart.current = {
        mouseX: e.clientX,
        mouseY: e.clientY,
        width: bw,
        height: bh,
        aspect: bw / bh,
        handle,
        moved: false,
        group: { minX, minY, maxX, maxY, items },
      };
      return;
    }

    imageResizeStart.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      width: image.width,
      height: image.height,
      // 用图片原始比例作为等比基准，保证缩放后边框与图片内容完全贴合
      aspect:
        image.naturalWidth && image.naturalHeight
          ? image.naturalWidth / image.naturalHeight
          : image.width / image.height,
      handle,
      moved: false,
      group: null,
    };
  };

  // ─── 重命名 ─────────────────────────────────────────────────────────────────
  const startRename = () => {
    setIsRenaming(true);
    setRenameValue(frame.name);
    setTimeout(() => renameInputRef.current?.select(), 50);
  };

  const commitRename = () => {
    const trimmed = renameValue.trim();
    if (trimmed && trimmed !== frame.name) {
      renameFrame(pageId, frame.id, trimmed, "重命名 Frame");
      pushToast("已重命名 Frame");
    }
    setIsRenaming(false);
  };

  const cancelRename = () => {
    setRenameValue(frame.name);
    setIsRenaming(false);
  };

  // ─── 上传作品图片（多张依次错开排布）────────────────────────────────────────
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    e.target.value = "";
    if (!files || files.length === 0) return;

    const valid = Array.from(files).filter(isAcceptedImage);
    const skipped = files.length - valid.length;
    if (valid.length === 0) {
      pushToast(skipped > 0 ? "仅支持导入图片文件（PNG / JPG / WebP / GIF）" : "未选择图片文件");
      return;
    }

    const built: FrameImage[] = [];
    for (const file of valid) {
      try {
        const img = await fileToFrameImage(file);
        built.push(cascadePlacement(frame, img, built.length));
      } catch (err) {
        // 单张失败不阻断其余图片，并明确提示原因，避免静默导入失败
        const why = err instanceof Error ? err.message : String(err);
        pushToast(`图片「${file.name}」导入失败：${why}`);
      }
    }
    if (built.length > 0) {
      addFrameImages(pageId, frame.id, built, "上传作品");
      pushToast(built.length === 1 ? "已上传作品" : `已上传 ${built.length} 张作品`);
    }
    if (skipped > 0) pushToast(`已跳过 ${skipped} 个非图片文件`);
  };

  // ─── 删除图片 ───────────────────────────────────────────────────────────────
  const handleDeleteImage = (imageId: string) => {
    if (!editMode) return;
    deleteFrameImage(pageId, frame.id, imageId, "删除作品");
    pushToast("已删除作品");
  };

  // ─── 删除整个 Frame ─────────────────────────────────────────────────────────
  const handleDeleteFrame = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!editMode) return;
    deleteFrame(pageId, frame.id, "删除 Frame");
    pushToast("已删除画框");
    onSelect?.();
  };

  // ─── Frame 缩放手柄（选中 Frame 且未选中单图时显示）───────────────────────
  const frameHandles: ResizeHandle[] = ["nw", "ne", "sw", "se"];
  const frameHandlePositions: Record<ResizeHandle, React.CSSProperties> = {
    nw: { top: -HANDLE_SIZE / 2, left: -HANDLE_SIZE / 2, cursor: "nwse-resize" },
    n: { top: -HANDLE_SIZE / 2, left: "50%", transform: "translateX(-50%)", cursor: "ns-resize" },
    ne: { top: -HANDLE_SIZE / 2, right: -HANDLE_SIZE / 2, cursor: "nesw-resize" },
    w: { top: "50%", left: -HANDLE_SIZE / 2, transform: "translateY(-50%)", cursor: "ew-resize" },
    e: { top: "50%", right: -HANDLE_SIZE / 2, transform: "translateY(-50%)", cursor: "ew-resize" },
    sw: { bottom: -HANDLE_SIZE / 2, left: -HANDLE_SIZE / 2, cursor: "nesw-resize" },
    s: { bottom: -HANDLE_SIZE / 2, left: "50%", transform: "translateX(-50%)", cursor: "ns-resize" },
    se: { bottom: -HANDLE_SIZE / 2, right: -HANDLE_SIZE / 2, cursor: "nwse-resize" },
  };
  const showFrameHandles = editMode && isSelected && selectedImageIds.length === 0;

  // ─── 选中图片的四角缩放控制点 ────────────────────────────────────────────
  const imageHandlePositions: Record<ResizeHandle, React.CSSProperties> = {
    nw: { top: -5, left: -5, cursor: "nwse-resize" },
    n: { top: -5, left: "50%", transform: "translateX(-50%)", cursor: "ns-resize" },
    ne: { top: -5, right: -5, cursor: "nesw-resize" },
    w: { top: "50%", left: -5, transform: "translateY(-50%)", cursor: "ew-resize" },
    e: { top: "50%", right: -5, transform: "translateY(-50%)", cursor: "ew-resize" },
    sw: { bottom: -5, left: -5, cursor: "nesw-resize" },
    s: { bottom: -5, left: "50%", transform: "translateX(-50%)", cursor: "ns-resize" },
    se: { bottom: -5, right: -5, cursor: "nwse-resize" },
  };
  const imageCorners: ResizeHandle[] = ["nw", "ne", "sw", "se"];

  // 图片可拖动的竖直范围 = Frame 高度 - 标题栏（保持底部标题栏可用）
  const contentHeight = Math.max(0, frame.height - (editMode ? TITLE_BAR : 0));

  return (
    <div
      data-frame-id={frame.id}
      data-canvas-interactive="true"
      onClick={(e) => {
        // 点击框内图片时，图片自己处理选中（不触发画框选中）
        if ((e.target as HTMLElement).closest("[data-frame-image]")) return;
        e.stopPropagation();
        onSelect?.();
      }}
      onDoubleClick={handleFrameDoubleClick}
      onMouseDown={handleFrameMouseDown}
      style={{
        position: "absolute",
        left: frame.x,
        top: frame.y,
        width: frame.width,
        height: frame.height,
        cursor: editMode ? (isDragging ? "grabbing" : "grab") : "default",
        zIndex: isSelected || isEditingFrame ? 10 : 5,
      }}
    >
      {/* ── Frame 边框（选中加粗高亮）──────────────── */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          border: `${isSelected ? "2px" : "1px"} solid ${
            isSelected ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.25)"
          }`,
          borderRadius: 4,
          background: "transparent",
          transition: "border-color 0.2s",
          pointerEvents: "none",
        }}
      />
      {/* 正在编辑提示光晕 */}
      {isEditingFrame && (
        <div
          style={{
            position: "absolute",
            inset: -3,
            border: "1px dashed rgba(255,255,255,0.6)",
            borderRadius: 6,
            pointerEvents: "none",
            zIndex: 1,
          }}
        />
      )}

      {/* ── Frame 图片层（自由叠放）────────────────── */}
      <div
        ref={contentLayerRef}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          right: 0,
          height: contentHeight,
          overflow: "hidden",
          borderTopLeftRadius: 4,
          borderTopRightRadius: 4,
        }}
      >
        <FrameImageLayer
          frame={frame}
          editMode={editMode}
          selectedImageIds={selectedImageIds}
          draggingImageId={draggingImageId}
          resizingImageId={resizingImageId}
          imageCorners={imageCorners}
          imageHandlePositions={imageHandlePositions}
          snapGuides={snapGuides}
          onImageMouseDown={handleImageMouseDown}
          onImageResizeMouseDown={handleImageResizeMouseDown}
          onDeleteImage={handleDeleteImage}
          onImageDoubleClick={editMode ? startRenameImage : undefined}
          renamingImageId={renamingImageId}
          imageRenameValue={imageRenameValue}
          imageRenameInputRef={imageRenameInputRef}
          onImageRenameChange={setImageRenameValue}
          onRenameImageCommit={commitRenameImage}
          onRenameImageCancel={cancelRenameImage}
        />

        {/* ── 代表图选区：框选模式下的捕获层 + 选框 ── */}
        {cropMode && (
          <>
            {/* 捕获层：拦截鼠标拖拽，避免触发图片 / 帧拖拽 */}
            <div
              data-crop-capture="true"
              onMouseDown={handleCropMouseDown}
              style={{
                position: "absolute",
                inset: 0,
                zIndex: 20,
                cursor: "crosshair",
                background: "rgba(0,0,0,0.12)",
              }}
            />
            {/* 选区矩形：框内透出图片，框外压暗，四角控制点 */}
            {cropRect && cropRect.w > 0 && cropRect.h > 0 && (
              <div
                style={{
                  position: "absolute",
                  left: cropRect.x,
                  top: cropRect.y,
                  width: cropRect.w,
                  height: cropRect.h,
                  border: "1.5px solid rgba(255,210,80,0.95)",
                  boxShadow: "0 0 0 1000px rgba(0,0,0,0.35)",
                  zIndex: 21,
                  pointerEvents: "none",
                }}
              >
                {(["nw", "ne", "sw", "se"] as const).map((h) => (
                  <div
                    key={h}
                    style={{
                      position: "absolute",
                      width: 9,
                      height: 9,
                      background: "#ffd250",
                      border: "1px solid rgba(0,0,0,0.4)",
                      borderRadius: 2,
                      ...(h === "nw" && { top: -5, left: -5 }),
                      ...(h === "ne" && { top: -5, right: -5 }),
                      ...(h === "sw" && { bottom: -5, left: -5 }),
                      ...(h === "se" && { bottom: -5, right: -5 }),
                    }}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Frame 标题栏（底部）───────────────────── */}
      <div
        data-frame-titlebar="true"
        onDoubleClick={(e) => {
          if (!editMode) return;
          // 双击标题栏空白：进入「正在编辑」（粘贴自动进此画框）
          if ((e.target as HTMLElement).closest("[data-frame-action]")) return;
          e.stopPropagation();
          onEditFrame?.();
        }}
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: editMode ? TITLE_BAR : 24,
          background: "rgba(0,0,0,0.6)",
          backdropFilter: "blur(8px)",
          borderTop: "1px solid rgba(255,255,255,0.1)",
          borderBottomLeftRadius: 4,
          borderBottomRightRadius: 4,
          display: "flex",
          alignItems: "center",
          padding: "0 8px",
          gap: 6,
          pointerEvents: "auto",
        }}
      >
        {editMode && (
          <GripHorizontal size={12} style={{ color: "rgba(255,255,255,0.3)", flexShrink: 0 }} />
        )}

        {isRenaming ? (
          <div style={{ display: "flex", alignItems: "center", gap: 4, flex: 1 }}>
            <input
              ref={renameInputRef}
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitRename();
                if (e.key === "Escape") cancelRename();
              }}
              onBlur={commitRename}
              autoFocus
              style={{
                background: "rgba(255,255,255,0.1)",
                border: "1px solid rgba(255,255,255,0.3)",
                borderRadius: 3,
                color: "#fff",
                fontSize: 11,
                padding: "2px 6px",
                outline: "none",
                width: 120,
                fontFamily: "var(--fontSans)",
              }}
            />
            <button onClick={commitRename} style={iconBtnStyle} title="确认">
              <Check size={11} />
            </button>
            <button onClick={cancelRename} style={iconBtnStyle} title="取消">
              <X size={11} />
            </button>
          </div>
        ) : (
          <div
            onDoubleClick={(e) => {
              if (!editMode) return;
              e.stopPropagation(); // 防冒泡触发放大/进编辑
              startRename();
            }}
            style={{
              flex: 1,
              fontSize: 11,
              color: "rgba(255,255,255,0.8)",
              fontFamily: "var(--fontSans)",
              letterSpacing: "0.05em",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              cursor: editMode ? "text" : "default",
            }}
            title={frame.name}
          >
            {frame.name}
          </div>
        )}

        {/* 编辑模式操作按钮 */}
        {editMode && !isRenaming && (
          <div style={{ display: "flex", gap: 4 }}>
            <button
              data-frame-action="rename"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); startRename(); }}
              style={iconBtnStyle}
              title="重命名"
            >
              <Edit3 size={11} />
            </button>
            <button
              data-frame-action="upload"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
              style={iconBtnStyle}
              title="上传作品"
            >
              <Upload size={11} />
            </button>
            <button
              data-frame-action="crop"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); toggleCropMode(); }}
              style={{
                ...iconBtnStyle,
                color: cropMode ? "#ffd250" : iconBtnStyle.color,
                background: cropMode ? "rgba(255,210,80,0.15)" : "none",
              }}
              title={cropMode ? "退出框选代表图" : "框选卡片代表图区域"}
            >
              <Crop size={11} />
            </button>
            {frame.coverCrop && (
              <button
                data-frame-action="crop-clear"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => { e.stopPropagation(); clearCrop(); }}
                style={{ ...iconBtnStyle, color: "rgba(160,200,255,0.7)" }}
                title="清除选区，卡片改用整图"
              >
                <Eraser size={11} />
              </button>
            )}
            <button
              data-frame-action="delete-frame"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={handleDeleteFrame}
              style={{ ...iconBtnStyle, color: "rgba(255,90,90,0.7)" }}
              title="删除整个画框"
            >
              <Trash2 size={11} />
            </button>
          </div>
        )}
      </div>

      {/* ── Frame 缩放手柄 ──────────────────────── */}
      <FrameResizeHandles
        handles={frameHandles}
        positions={frameHandlePositions}
        visible={showFrameHandles}
        onResizeMouseDown={handleResizeMouseDown}
      />

      {/* ── 隐藏的文件输入 ─────────────────────── */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: "none" }}
        onChange={handleFileChange}
      />
    </div>
  );
}

const iconBtnStyle: React.CSSProperties = {
  background: "none",
  border: "none",
  color: "rgba(255,255,255,0.5)",
  cursor: "pointer",
  padding: "3px",
  display: "flex",
  alignItems: "center",
  borderRadius: 3,
  transition: "color 0.2s, background 0.2s",
};

// ─── Frame 的八向缩放手柄 ─────────────────────────────────────────────────────
//  独立组件：只负责渲染控制点，具体缩放逻辑由父组件通过回调注入
interface FrameResizeHandlesProps {
  handles: ResizeHandle[];
  positions: Record<ResizeHandle, React.CSSProperties>;
  visible: boolean;
  onResizeMouseDown: (e: React.MouseEvent, handle: ResizeHandle) => void;
}

function FrameResizeHandles({
  handles,
  positions,
  visible,
  onResizeMouseDown,
}: FrameResizeHandlesProps) {
  if (!visible) return null;

  return (
    <>
      {handles.map((h) => (
        <div
          key={h}
          data-frame-handle={h}
          onMouseDown={(e) => onResizeMouseDown(e, h)}
          style={{
            position: "absolute",
            width: HANDLE_SIZE,
            height: HANDLE_SIZE,
            background: "#ffffff",
            border: "1px solid rgba(0,0,0,0.35)",
            borderRadius: 2,
            zIndex: 30,
            ...positions[h],
          }}
        />
      ))}
    </>
  );
}

// ─── Frame 内的图片层 ─────────────────────────────────────────────────────────
//  多张图片自由叠放：每张图可单独选中 / 移动 / 缩放，
//  选中后显示白色描边 + 四角缩放控制点（PS / Figma 交互）
interface FrameImageLayerProps {
  frame: FrameData;
  editMode: boolean;
  selectedImageIds: string[];
  draggingImageId: string | null;
  resizingImageId: string | null;
  imageCorners: ResizeHandle[];
  imageHandlePositions: Record<ResizeHandle, React.CSSProperties>;
  snapGuides: { gx?: number; gy?: number };
  onImageMouseDown: (e: React.MouseEvent, image: FrameImage) => void;
  onImageResizeMouseDown: (e: React.MouseEvent, image: FrameImage, handle: ResizeHandle) => void;
  onDeleteImage: (imageId: string) => void;
  onImageDoubleClick?: (image: FrameImage) => void;
  renamingImageId: string | null;
  imageRenameValue: string;
  imageRenameInputRef: React.RefObject<HTMLInputElement | null>;
  onImageRenameChange: (v: string) => void;
  onRenameImageCommit: (image: FrameImage) => void;
  onRenameImageCancel: () => void;
}

function FrameImageLayer({
  frame,
  editMode,
  selectedImageIds,
  draggingImageId,
  resizingImageId,
  imageCorners,
  imageHandlePositions,
  snapGuides,
  onImageMouseDown,
  onImageResizeMouseDown,
  onDeleteImage,
  onImageDoubleClick,
  renamingImageId,
  imageRenameValue,
  imageRenameInputRef,
  onImageRenameChange,
  onRenameImageCommit,
  onRenameImageCancel,
}: FrameImageLayerProps) {
  // 缩略图加载失败的图片 id：回退到原图 url 重新加载，避免缩略图裂图导致整图空白
  const [brokenThumbIds, setBrokenThumbIds] = useState<Set<string>>(new Set());

  // 空画框：给出导入指引
  if (frame.images.length === 0) {
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
        }}
      >
        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.3)", textAlign: "center", lineHeight: 1.6 }}>
          {editMode ? (
            <>
              <div style={{ marginBottom: 8 }}>
                <Upload size={20} style={{ opacity: 0.3 }} />
              </div>
              按 Ctrl+V 粘贴图片<br />或将图片拖入此画框
            </>
          ) : (
            <>暂无作品内容</>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      {frame.images.map((img) => {
        const isImgSelected = editMode && selectedImageIds.includes(img.id);
        const useFallback = brokenThumbIds.has(img.id);
        const imgSrc = resolveAsset(useFallback ? img.url : img.thumbnailUrl || img.url);
        return (
          <div
            key={img.id}
            data-frame-image={img.id}
            onMouseDown={(e) => onImageMouseDown(e, img)}
            onDoubleClick={onImageDoubleClick ? () => onImageDoubleClick(img) : undefined}
            style={{
              position: "absolute",
              left: img.x,
              top: img.y,
              width: img.width,
              height: img.height,
              cursor: editMode ? (draggingImageId === img.id ? "grabbing" : "move") : "default",
              zIndex: isImgSelected ? 11 : 5,
              touchAction: "none",
            }}
          >
            {/* 图片本体：object-fit contain 保留透明底 PNG 的原有透明区域 */}
            {/* 优先用 thumbnailUrl 缩略图渲染，大幅降低解码与合成开销；点击查看大图/导出仍走原图 url */}
            <img
              src={imgSrc}
              alt={img.name}
              draggable={false}
              decoding="async"
              onError={() => {
                // 缩略图加载失败时回退到原图 url 重载；原图也失败则不再切换
                if (img.thumbnailUrl && !brokenThumbIds.has(img.id)) {
                  setBrokenThumbIds((prev) => new Set(prev).add(img.id));
                }
              }}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
                display: "block",
                pointerEvents: "none",
                userSelect: "none",
              }}
            />

            {/* 选中描边 */}
            {isImgSelected && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  border: "1px solid #ffffff",
                  boxShadow: "0 0 0 1px rgba(0,0,0,0.4)",
                  pointerEvents: "none",
                }}
              />
            )}

            {/* 四角缩放控制点 */}
            {isImgSelected &&
              imageCorners.map((h) => (
                <div
                  key={h}
                  data-image-handle={h}
                  onMouseDown={(e) => onImageResizeMouseDown(e, img, h)}
                  style={{
                    position: "absolute",
                    width: 10,
                    height: 10,
                    background: "#ffffff",
                    border: "1px solid rgba(0,0,0,0.35)",
                    borderRadius: 2,
                    zIndex: 12,
                    ...imageHandlePositions[h],
                  }}
                />
              ))}

            {/* 图片重命名输入框（编辑模式双击图片后出现） */}
            {editMode && renamingImageId === img.id && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "rgba(20,20,30,0.75)",
                  zIndex: 30,
                  cursor: "text",
                }}
                onMouseDown={(e) => e.stopPropagation()}
              >
                <input
                  ref={imageRenameInputRef}
                  value={imageRenameValue}
                  onChange={(e) => onImageRenameChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") onRenameImageCommit(img);
                    if (e.key === "Escape") onRenameImageCancel();
                  }}
                  onBlur={() => onRenameImageCommit(img)}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    width: "86%",
                    padding: "6px 8px",
                    fontSize: 12,
                    color: "#111",
                    background: "#fff",
                    border: "1px solid #666",
                    borderRadius: 4,
                    outline: "none",
                  }}
                />
              </div>
            )}
          </div>
        );
      })}

      {/* ── 吸附参考线（对齐瞬间显示，松开鼠标消失）── */}
      {(snapGuides.gx !== undefined || snapGuides.gy !== undefined) && (
        <>
          {snapGuides.gx !== undefined && (
            <div
              style={{
                position: "absolute",
                left: snapGuides.gx - 0.5,
                top: 0,
                bottom: 0,
                width: 1,
                background: "rgba(150,120,255,0.75)",
                boxShadow: "0 0 4px rgba(150,120,255,0.4)",
                zIndex: 40,
                pointerEvents: "none",
              }}
            />
          )}
          {snapGuides.gy !== undefined && (
            <div
              style={{
                position: "absolute",
                top: snapGuides.gy - 0.5,
                left: 0,
                right: 0,
                height: 1,
                background: "rgba(150,120,255,0.75)",
                boxShadow: "0 0 4px rgba(150,120,255,0.4)",
                zIndex: 40,
                pointerEvents: "none",
              }}
            />
          )}
        </>
      )}
    </>
  );
}
