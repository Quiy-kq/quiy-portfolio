// ─── 素材导入 Hook：剪贴板粘贴 + 外部文件拖拽 ──────────────────────────────────
//  目标画框的判定优先级：
//   1. 双击进入「正在编辑」的 Frame
//   2. 鼠标悬停所在的 Frame
//   3. 当前选中的 Frame
//   4. 最近查看过的 Frame
//  都不满足 → 在最近查看的 Frame 旁新建画框，并提示「请选中要放入的画框」

import { useCallback, useEffect, useRef, useState } from "react";
import { CanvasPage, FrameData, FrameImage } from "./canvasTypes";
import { cascadePlacement, dropPlacement, frameAtPoint, nextFramePosition } from "./canvasTypes";
import {
  ClipboardImageFile,
  extractImagesFromDrop,
  fileToFrameImage,
  listenClipboardImages,
  dropHasFiles,
} from "./canvasImport";
import { useCanvas } from "./CanvasContext";

export interface UseCanvasImportResult {
  /** 拖拽悬停中 */
  isDragOver: boolean;
  /** 拖拽悬停时命中的目标画框 id（用于高亮） */
  hoverFrameId: string | null;
  /** 拖拽遮罩上的提示文案 */
  dropHint: string;
  /** 绑定到画布容器 */
  containerProps: {
    onDragOver: (e: React.DragEvent) => void;
    onDragLeave: (e: React.DragEvent) => void;
    onDrop: (e: React.DragEvent) => void;
  };
}

export function useCanvasImport(
  pageId: string | null,
  pages: CanvasPage[]
): UseCanvasImportResult {
  const {
    editMode,
    isSaving,
    selectedFrameId,
    editingFrameId,
    lastViewedFrameId,
    setSelectedFrame,
    addFrameImages,
    commit,
    pushToast,
  } = useCanvas();

  const [isDragOver, setIsDragOver] = useState(false);
  const [hoverFrameId, setHoverFrameId] = useState<string | null>(null);
  const [dropHint, setDropHint] = useState("松开以导入图片");

  /** 鼠标悬停的画布坐标（记录最近一次，drop 时使用） */
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  /** 正在双击进入编辑态的 Frame */
  const editingFrameRef = useRef<string | null>(editingFrameId);
  useEffect(() => {
    editingFrameRef.current = editingFrameId;
  }, [editingFrameId]);

  const selectedRef = useRef<string | null>(selectedFrameId);
  useEffect(() => {
    selectedRef.current = selectedFrameId;
  }, [selectedFrameId]);

  const lastViewedRef = useRef<string | null>(lastViewedFrameId);
  useEffect(() => {
    lastViewedRef.current = lastViewedFrameId;
  }, [lastViewedFrameId]);

  const pageRef = useRef<CanvasPage | null>(null);
  useEffect(() => {
    pageRef.current = pages.find((p) => p.id === pageId) ?? null;
  }, [pages, pageId]);

  /**
   * 屏幕坐标 → 画布坐标
   * 优先用 live transform（能拿到当前真实的平移/缩放），
   * 退化到 getBoundingClientRect + 矩阵分解做换算。
   */
  const toCanvasPoint = useCallback(
    (clientX: number, clientY: number) => {
      const el = document.querySelector<HTMLElement>("[data-canvas-content]");
      if (!el) return null;

      // 直接从 CSS transform 里解析出平移与缩放，最准确
      const transform = getComputedStyle(el).transform;
      if (transform && transform !== "none") {
        try {
          const m = new DOMMatrixReadOnly(transform);
          if (m.a > 0.001 && m.d > 0.001) {
            return {
              x: (clientX - m.e) / m.a,
              y: (clientY - m.f) / m.d,
            };
          }
        } catch {
          // 解析失败时退回下面的 rect 方案
        }
      }

      const rect = el.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    },
    []
  );

  /** 按优先级解析目标画框 */
  const resolveTargetFrame = useCallback((): FrameData | null => {
    const page = pageRef.current;
    if (!page) return null;
    const byId = (id: string | null | undefined) =>
      id ? (page.frames.find((f) => f.id === id) ?? null) : null;

    // 1. 正在编辑的 Frame
    const editing = byId(editingFrameRef.current);
    if (editing) return editing;
    // 2. 鼠标所在 Frame
    if (pointerRef.current) {
      const hover = frameAtPoint(page.frames, pointerRef.current.x, pointerRef.current.y);
      if (hover) return hover;
    }
    // 3. 当前选中的 Frame
    const selected = byId(selectedRef.current);
    if (selected) return selected;
    // 4. 最近查看过的 Frame
    return byId(lastViewedRef.current);
  }, []);

  /**
   * 没有目标画框时：在最近查看的 Frame 旁创建一个新画框，把图片放进去，
   * 并提示用户「请选中要放入的画框」。
   */
  const createFrameForImages = useCallback(
    (images: FrameImage[]): FrameData | null => {
      const page = pageRef.current;
      if (!page || images.length === 0) return null;

      const ref = lastViewedRef.current
        ? (page.frames.find((f) => f.id === lastViewedRef.current) ?? null)
        : (page.frames[0] ?? null);

      const pos = nextFramePosition(page.frames, ref);

      // 以第一张图的原始尺寸建框（并限制在合理范围内）
      const first = images[0];
      const baseFrame: FrameData = {
        id: `frame-new-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        name: first.name.replace(/\.[^.]+$/, "") || "新建画框",
        x: pos.x,
        y: pos.y,
        width: first.width,
        height: first.height,
        images: [],
      };

      // 先建空框再排布图片：cascadePlacement 需要读取框的尺寸
      const frame: FrameData = {
        ...baseFrame,
        images: images.map((img, i) => cascadePlacement(baseFrame, img, i)),
      };

      commit("新建画框并导入", pages.map((p) => (p.id === page.id ? { ...p, frames: [...p.frames, frame] } : p)));
      pushToast("请选中要放入的画框");
      return frame;
    },
    [commit, pages, pushToast]
  );

  /** 把一批图片放入画布（粘贴 / 拖拽共用） */
  const placeImages = useCallback(
    async (files: File[], names: string[], viaDrop: { point: { x: number; y: number } } | null) => {
      const page = pageRef.current;
      if (!page) return;

      // 1) 决定目标画框
      const target = resolveTargetFrame();

      // 2) 读取所有图片（保留 PNG 透明通道）
      const built: FrameImage[] = [];
      for (let i = 0; i < files.length; i += 1) {
        try {
          const img = await fileToFrameImage(files[i]);
          if (names[i]) img.name = names[i];
          built.push(img);
        } catch (err) {
          // 单张失败跳过，不中断同批其余图片
          const why = err instanceof Error ? err.message : String(err);
          pushToast(`图片「${names[i] || files[i].name}」导入失败：${why}`);
        }
      }
      if (built.length === 0) return;

      // 拖拽到空白处 / 没有任何目标 → 新建画框并提示
      if (!target) {
        createFrameForImages(built);
        return;
      }

      // 3) 排布：拖拽以落点为中心；粘贴以画框中心错开
      let placed: FrameImage[];
      if (viaDrop) {
        const localX = viaDrop.point.x - target.x;
        const localY = viaDrop.point.y - target.y;
        const inFrame =
          localX >= 0 && localX <= target.width && localY >= 0 && localY <= target.height;
        if (inFrame) {
          placed = built.map((img, i) => dropPlacement(target!, img, localX, localY, i));
        } else {
          // 落在画框之外：仍归入目标画框，放在画框中心
          placed = built.map((img, i) => cascadePlacement(target!, img, i));
        }
      } else {
        placed = built.map((img, i) => cascadePlacement(target!, img, i));
      }

      addFrameImages(page.id, target.id, placed, viaDrop ? "拖入作品" : "粘贴作品");
      setSelectedFrame(target.id);
      pushToast(placed.length === 1 ? "已放入 1 张作品" : `已放入 ${placed.length} 张作品`);
    },
    [resolveTargetFrame, createFrameForImages, addFrameImages, setSelectedFrame, pushToast]
  );

  // ─── 剪贴板粘贴（编辑模式接收图片；浏览模式给提示）─────────────────────────
  useEffect(() => {
    if (!pageId) return;

    const cleanup = listenClipboardImages(
      (images: ClipboardImageFile[]) => {
        if (!editMode) {
          // 上线只读（PROD）不提示"进编辑模式"：线上本来就没有编辑功能
          pushToast(
            import.meta.env.PROD
              ? "当前为浏览模式，图片编辑仅本地可用"
              : "请先进入编辑模式，再粘贴图片"
          );
          return;
        }
        void placeImages(
          images.map((i) => i.file),
          images.map((i) => i.name),
          null
        );
      },
      // 保存中不接收，让剪贴板事件走浏览器默认行为
      () => isSaving
    );

    return cleanup;
  }, [editMode, pageId, isSaving, placeImages, pushToast]);

  // ─── 外部文件拖拽 ───────────────────────────────────────────────────────────
  const containerProps = {
    onDragOver: (e: React.DragEvent) => {
      if (isSaving) return;
      if (!dropHasFiles(e.nativeEvent)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";

      const pt = toCanvasPoint(e.clientX, e.clientY);
      pointerRef.current = pt;

      if (!editMode) {
        // 浏览模式：仍显示遮罩，但提示先进编辑模式
        setHoverFrameId(null);
        setDropHint(
          import.meta.env.PROD
            ? "当前为浏览模式，图片编辑仅本地可用"
            : "请先进入编辑模式再导入作品"
        );
        setIsDragOver(true);
        return;
      }

      const page = pageRef.current;
      const hover = pt && page ? frameAtPoint(page.frames, pt.x, pt.y) : null;
      setHoverFrameId(hover ? hover.id : null);
      setDropHint(hover ? `放入「${hover.name}」` : "松开将新建画框");
      setIsDragOver(true);
    },

    onDragLeave: (e: React.DragEvent) => {
      // 只有真正离开容器时才关闭（进入子元素会冒泡 dragleave）
      const related = e.relatedTarget as HTMLElement | null;
      if (related && (e.currentTarget as HTMLElement).contains(related)) return;
      setIsDragOver(false);
      setHoverFrameId(null);
    },

    onDrop: async (e: React.DragEvent) => {
      if (isSaving) return;
      e.preventDefault();
      e.stopPropagation();

      const files = extractImagesFromDrop(e.dataTransfer);
      setIsDragOver(false);
      setHoverFrameId(null);

      if (!editMode) {
        pushToast(
          import.meta.env.PROD
            ? "当前为浏览模式，图片编辑仅本地可用"
            : "请先进入编辑模式，再拖入图片"
        );
        return;
      }

      if (files.length === 0) {
        pushToast("仅支持导入图片文件（PNG / JPG / WebP / GIF）");
        return;
      }

      const pt = toCanvasPoint(e.clientX, e.clientY);
      pointerRef.current = pt;

      await placeImages(files, files.map((f) => f.name), pt ? { point: pt } : null);
    },
  };

  return { isDragOver, hoverFrameId, dropHint, containerProps };
}

