// ─── 画布状态管理 Context ───────────────────────────────────────────────────────

import React, {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useState,
  useCallback,
 useRef,
} from "react";
import {
  CanvasPage,
  FrameData,
  FrameImage,
  generateCanvasPages,
  fetchCanvasFromFile,
  saveCanvasToFile,
} from "./canvasTypes";
import { CATEGORIES } from "../PortfolioSection";

// ─── 类型 ──────────────────────────────────────────────────────────────────────

/**
 * 历史条目：保存「该操作完成之后」的画布完整快照。
 * 与 Photoshop 的 History 思路一致：栈顶 = 当前状态，
 * 因此 state.pages 恒等于 history[historyIndex].pages。
 */
export interface HistoryEntry {
 id: string;
  label: string;
  pages: CanvasPage[];
  ts: number;
}

export interface CanvasToast {
  id: string;
  text: string;
}

type FrameUpdates = Partial<Omit<FrameData, "id" | "images">>;

interface CanvasContextValue {
  pages: CanvasPage[];
  activePageId: string | null;
  editMode: boolean;

  /** 是否有已保存的文件数据（false = public/canvas-data.json 不存在，首次打开为空画布） */
  hasSavedData: boolean;
  /** 最近一次保存时间（0 = 从未保存） */
  lastSavedAt: number;
  /** 保存进行中：true 时画布交互被锁住 */
  isSaving: boolean;
  /** 显式保存（Ctrl+S / 保存按钮），仅编辑模式可用 */
  saveCanvas: () => void;

  /** 侧栏「最近查看」的 Frame：粘贴时没有目标画框就用它当参照 */
  focusedFrameId: string | null;

  // 画布选中（Frame 级 / 图片级，图片支持多选）
  selectedFrameId: string | null;
  /** 主选中图片（= 多选集合中最后一张），保持单图兼容语义 */
  selectedImageId: string | null;
  /** 多选图片 id 集合（仅同一画框内） */
  selectedImageIds: string[];
  /** 双击进入「正在编辑」状态的 Frame：后续粘贴都进这个画框 */
  editingFrameId: string | null;
  /** 最近一次查看过的 Frame（用于在旁侧新建图片时定位） */
  lastViewedFrameId: string | null;

 // 历史记录（仅编辑模式下生效）
  history: HistoryEntry[];
  historyIndex: number;
  canUndo: boolean;
  canRedo: boolean;

  // toast
  toasts: CanvasToast[];

  // 导航
  setActivePage: (pageId: string | null) => void;
 toggleEditMode: () => void;
  setFocusedFrame: (frameId: string | null) => void;

  // 选中状态
  setSelectedFrame: (frameId: string | null) => void;
  setSelectedImage: (frameId: string | null, imageId: string | null) => void;
  /** Shift+点击切换某张图片是否在多选集合中（主选中切到该图） */
  toggleSelectImage: (frameId: string | null, imageId: string) => void;
  clearSelection: () => void;
  setEditingFrame: (frameId: string | null) => void;
  setLastViewedFrame: (frameId: string | null) => void;

  // Frame 操作（高阶版本会自动写入一条历史）
  updateFrame: (
    pageId: string,
    frameId: string,
    updates: FrameUpdates,
    commitLabel?: string
  ) => void;
  /** 拖拽/缩放过程中的高频更新：只改状态，不写历史 */
  updateFrameSilent: (pageId: string, frameId: string, updates: FrameUpdates) => void;
  addFrameImage: (pageId: string, frameId: string, image: FrameImage, commitLabel?: string) => void;
  /** 批量放入多张图，只写一条历史（粘贴 / 拖拽多图用） */
  addFrameImages: (pageId: string, frameId: string, images: FrameImage[], commitLabel?: string) => void;
  updateFrameImage: (
    pageId: string,
    frameId: string,
    imageId: string,
    updates: Partial<Omit<FrameImage, "id" | "url">>,
    commitLabel?: string
  ) => void;
  updateFrameImageSilent: (
    pageId: string,
    frameId: string,
    imageId: string,
    updates: Partial<Omit<FrameImage, "id" | "url">>
  ) => void;
  deleteFrameImage: (pageId: string, frameId: string, imageId: string, commitLabel?: string) => void;
  renameFrame: (pageId: string, frameId: string, newName: string, commitLabel?: string) => void;
  deleteFrame: (pageId: string, frameId: string, commitLabel?: string) => void;
  reorderFrameImages: (pageId: string, frameId: string, orderedIds: string[], commitLabel?: string) => void;

 // 历史控制
  commit: (label: string, nextPages?: CanvasPage[]) => void;
  undo: () => void;
  redo: () => void;
  jumpHistory: (targetIdx: number) => void;
  clearHistory: () => void;

  // Toast
  pushToast: (text: string) => void;
  dismissToast: (id: string) => void;
}

const CanvasContext = createContext<CanvasContextValue | null>(null);

// ─── Reducer（只管画布数据本身）────────────────────────────────────────────────

type Action =
  | { type: "SET_PAGES"; pages: CanvasPage[] }
  | { type: "SET_ACTIVE_PAGE"; pageId: string | null }
  | { type: "TOGGLE_EDIT_MODE" }
  | { type: "UPDATE_FRAME"; pageId: string; frameId: string; updates: FrameUpdates }
  | { type: "UPDATE_IMAGE"; pageId: string; frameId: string; imageId: string; updates: Partial<FrameImage> }
  | { type: "DELETE_FRAME_IMAGE"; pageId: string; frameId: string; imageId: string }
  | { type: "DELETE_FRAME"; pageId: string; frameId: string }
  | { type: "ADD_FRAME_IMAGE"; pageId: string; frameId: string; image: FrameImage }
 | { type: "ADD_FRAME_IMAGES"; pageId: string; frameId: string; images: FrameImage[] }
   | { type: "RENAME_FRAME"; pageId: string; frameId: string; name: string }
  | { type: "REORDER_IMAGES"; pageId: string; frameId: string; orderedIds: string[] };

interface CanvasState {
  pages: CanvasPage[];
  activePageId: string | null;
  editMode: boolean;
}

function mapImages(
  page: CanvasPage,
  frameId: string,
  fn: (img: FrameImage) => FrameImage
): CanvasPage {
  return {
    ...page,
    frames: page.frames.map((f) =>
      f.id === frameId ? { ...f, images: f.images.map(fn) } : f
    ),
  };
}

function reducer(state: CanvasState, action: Action): CanvasState {
  switch (action.type) {
    case "SET_PAGES":
      return { ...state, pages: action.pages };

    case "SET_ACTIVE_PAGE":
      return { ...state, activePageId: action.pageId };

    case "TOGGLE_EDIT_MODE":
      return { ...state, editMode: !state.editMode };

    case "UPDATE_FRAME":
      return {
        ...state,
        pages: state.pages.map((page) =>
          page.id === action.pageId
            ? {
                ...page,
                frames: page.frames.map((frame) =>
                  frame.id === action.frameId ? { ...frame, ...action.updates } : frame
                ),
              }
            : page
        ),
      };

    case "UPDATE_IMAGE":
      return {
        ...state,
        pages: state.pages.map((page) =>
          page.id === action.pageId
            ? mapImages(page, action.frameId, (img) =>
                img.id === action.imageId ? { ...img, ...action.updates } : img
              )
            : page
        ),
      };

    case "DELETE_FRAME_IMAGE":
      return {
        ...state,
        pages: state.pages.map((page) =>
          page.id === action.pageId
            ? {
                ...page,
                frames: page.frames.map((f) =>
                  f.id === action.frameId
                    ? { ...f, images: f.images.filter((img) => img.id !== action.imageId) }
                    : f
                ),
              }
            : page
        ),
      };

    case "DELETE_FRAME":
      return {
        ...state,
        pages: state.pages.map((page) =>
          page.id === action.pageId
            ? { ...page, frames: page.frames.filter((f) => f.id !== action.frameId) }
            : page
        ),
      };

    case "ADD_FRAME_IMAGE":
      return {
        ...state,
        pages: state.pages.map((page) =>
          page.id === action.pageId
            ? {
                ...page,
                frames: page.frames.map((frame) =>
                  frame.id === action.frameId
                    ? { ...frame, images: [...frame.images, action.image] }
                    : frame
                ),
              }
            : page
        ),
      };

    case "ADD_FRAME_IMAGES":
      return {
        ...state,
        pages: state.pages.map((page) =>
          page.id === action.pageId
            ? {
                ...page,
                frames: page.frames.map((frame) =>
                  frame.id === action.frameId
                    ? { ...frame, images: [...frame.images, ...action.images] }
                    : frame
                ),
              }
            : page
        ),
      };

    case "RENAME_FRAME":
      return {
        ...state,
        pages: state.pages.map((page) =>
          page.id === action.pageId
            ? {
                ...page,
                frames: page.frames.map((frame) =>
                  frame.id === action.frameId ? { ...frame, name: action.name } : frame
                ),
              }
            : page
        ),
      };

    case "REORDER_IMAGES":
      return {
        ...state,
        pages: state.pages.map((page) =>
          page.id === action.pageId
            ? {
                ...page,
                frames: page.frames.map((frame) => {
                  if (frame.id !== action.frameId) return frame;
                  const oldImages = frame.images;
                  const newImages = action.orderedIds
                    .map((id) => oldImages.find((img) => img.id === id))
                    .filter((img): img is FrameImage => img !== undefined);
                  return { ...frame, images: newImages };
                }),
              }
            : page
        ),
      };

    default:
      return state;
  }
}

// ─── 纯函数：在 pages 上执行一次变更（便于先算结果，再写历史）────────────────────

function mapFrames(
  pages: CanvasPage[],
  pageId: string,
  frameId: string,
  fn: (frame: FrameData) => FrameData
): CanvasPage[] {
  return pages.map((page) =>
    page.id === pageId
      ? { ...page, frames: page.frames.map((f) => (f.id === frameId ? fn(f) : f)) }
      : page
  );
}

// ─── Provider ─────────────────────────────────────────────────────────────────

const HISTORY_MAX = 60;

function genId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function CanvasProvider({ children }: { children: React.ReactNode }) {
  // 初始加载：从 public/canvas-data.json 读取画布数据
  // savedSnapshot 永远是 null（异步加载由下面的 useEffect 处理）
  const initialPages = generateCanvasPages(CATEGORIES);

  const [state, dispatch] = useReducer(reducer, {
    pages: initialPages,
    activePageId: null,
    // 编辑模式持久化：页面刷新/重载后自动恢复上次模式，避免保存后刷新退回浏览模式
    // 上线（PROD）强制只读：访客永远处于浏览模式，无法进入编辑
    editMode: (() => {
      if (import.meta.env.PROD) return false;
      if (typeof window === "undefined") return false;
      try {
        return window.localStorage.getItem("canvas.editMode") === "1";
      } catch {
        return false;
      }
    })(),
  });

  /** 始终指向最新的 pages */
  const pagesRef = useRef(state.pages);
  useEffect(() => {
    pagesRef.current = state.pages;
  }, [state.pages]);

  const editModeRef = useRef(state.editMode);
  useEffect(() => {
    editModeRef.current = state.editMode;
  }, [state.editMode]);

  // ── 选中状态（不进历史）─────────────────────────────────────────────────────
  const [selectedFrameId, setSelectedFrameIdState] = useState<string | null>(null);
  const [selectedImageRef, setSelectedImageRef] = useState<{
    frameId: string | null;
    imageIds: string[];
  }>({ frameId: null, imageIds: [] });
  const [editingFrameId, setEditingFrameId] = useState<string | null>(null);
  const [lastViewedFrameId, setLastViewedFrameId] = useState<string | null>(null);

  const setSelectedFrame = useCallback((frameId: string | null) => {
    setSelectedFrameIdState(frameId);
    if (frameId) setSelectedImageRef({ frameId: null, imageIds: [] });
  }, []);

  /** 单选一张图片（或清空） */
  const setSelectedImage = useCallback((frameId: string | null, imageId: string | null) => {
    setSelectedFrameIdState(frameId);
    setSelectedImageRef({ frameId, imageIds: imageId ? [imageId] : [] });
  }, []);

  /** Shift+点击：切换该图是否在多选集合中，主选中切到该图 */
  const toggleSelectImage = useCallback((frameId: string | null, imageId: string) => {
    setSelectedFrameIdState(frameId);
    setSelectedImageRef((prev) => {
      // 只在同一画框内多选
      if (prev.frameId !== frameId) {
        return { frameId, imageIds: [imageId] };
      }
      if (prev.imageIds.includes(imageId)) {
        // 已在集合中 → 移除（保留 frame 选中）
        const rest = prev.imageIds.filter((id) => id !== imageId);
        return { frameId, imageIds: rest };
      }
      return { frameId, imageIds: [...prev.imageIds, imageId] };
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedFrameIdState(null);
    setSelectedImageRef({ frameId: null, imageIds: [] });
    setEditingFrameId(null);
  }, []);

  const previousEditModeRef = useRef(state.editMode);

  const toggleEditModeSafe = useCallback(() => {
    // 上线（PROD）只读：禁止进入编辑模式
    if (import.meta.env.PROD) return;
    const willEnter = !editModeRef.current;
    previousEditModeRef.current = willEnter;
    dispatch({ type: "TOGGLE_EDIT_MODE" });
    try {
      window.localStorage.setItem("canvas.editMode", willEnter ? "1" : "0");
    } catch {
      /* 忽略存储异常 */
    }
    if (willEnter) {
      setSelectedFrameIdState(null);
    } else {
      setSelectedImageRef({ frameId: null, imageIds: [] });
      setEditingFrameId(null);
    }
  }, []);

  const setActivePageSafe = useCallback((pageId: string | null) => {
    dispatch({ type: "SET_ACTIVE_PAGE", pageId });
    setSelectedFrameIdState(null);
    setSelectedImageRef({ frameId: null, imageIds: [] });
    setEditingFrameId(null);
  }, []);

  // ── 历史栈 ────────────────────────────────────────────────────────────────
  const [hist, setHist] = useState<{ entries: HistoryEntry[]; index: number }>(() => ({
    entries: [
      { id: genId(), label: "打开画布", pages: initialPages, ts: Date.now() },
    ],
    index: 0,
  }));

  const [toasts, setToasts] = useState<CanvasToast[]>([]);
  const pushToastRef = useRef<(text: string) => void>(() => {});
  const historyRef = useRef(hist);
  useEffect(() => {
    historyRef.current = hist;
  }, [hist]);

  // ── 文件加载状态（替代 localStorage 的 hasSavedData / lastSavedAt）─────────
  const [hasSavedData, setHasSavedData] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<number>(0);
  const savedAtRef = useRef<number>(0);
  useEffect(() => {
    savedAtRef.current = lastSavedAt;
  }, [lastSavedAt]);

  // ── 启动时从 public/canvas-data.json 加载 ─────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const snap = await fetchCanvasFromFile();
      if (cancelled) return;
      if (snap) {
        pagesRef.current = snap.pages;
        dispatch({ type: "SET_PAGES", pages: snap.pages });
        setLastSavedAt(snap.savedAt);
        savedAtRef.current = snap.savedAt;
        setHasSavedData(true);
        setHist({
          entries: [{ id: genId(), label: "从文件加载", pages: snap.pages, ts: Date.now() }],
          index: 0,
        });
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // ── 保存状态 ─────────────────────────────────────────────────────────────
  const [isSaving, setIsSaving] = useState(false);

  // ── 应用快照（不写历史）───────────────────────────────────────────────────
  const applySnapshot = useCallback((pages: CanvasPage[]) => {
    pagesRef.current = pages;
    dispatch({ type: "SET_PAGES", pages });
  }, []);

  // ── 写入一条历史 ───────────────────────────────────────────────────────────
  const commit = useCallback(
    (label: string, nextPages?: CanvasPage[]) => {
      const target = nextPages ?? pagesRef.current;
      if (!editModeRef.current) {
        applySnapshot(target);
        return;
      }
      setHist((prev) => {
        const current = prev.entries[prev.index];
        if (current && current.pages === target) return prev;

        const base = prev.entries.slice(0, prev.index + 1);
        base.push({ id: genId(), label, pages: target, ts: Date.now() });
        const entries =
          base.length > HISTORY_MAX ? base.slice(base.length - HISTORY_MAX) : base;
        return { entries, index: entries.length - 1 };
      });
      applySnapshot(target);
    },
    [applySnapshot]
  );

  // ── 撤销 / 重做 ───────────────────────────────────────────────────────────
  const gotoIndex = useCallback(
    (targetIdx: number, silentToast?: string) => {
      const { entries, index } = historyRef.current;
      if (targetIdx < 0 || targetIdx >= entries.length || targetIdx === index) return;
      applySnapshot(entries[targetIdx].pages);
      setHist((prev) => ({ ...prev, index: targetIdx }));
      if (silentToast) pushToastRef.current(silentToast);
    },
    [applySnapshot]
  );

  const undo = useCallback(() => {
    if (!editModeRef.current) return;
    const { entries, index } = historyRef.current;
    if (index <= 0) return;
    gotoIndex(index - 1, `已撤销 · ${entries[index - 1].label}`);
  }, [gotoIndex]);

  const redo = useCallback(() => {
    if (!editModeRef.current) return;
    const { entries, index } = historyRef.current;
    if (index >= entries.length - 1) return;
    gotoIndex(index + 1, `已重做 · ${entries[index + 1].label}`);
  }, [gotoIndex]);

  const jumpHistory = useCallback(
    (targetIdx: number) => {
      if (!editModeRef.current) return;
      gotoIndex(targetIdx);
    },
    [gotoIndex]
  );

  const clearHistory = useCallback(() => {
    setHist({ entries: [{ id: genId(), label: "清空历史", pages: pagesRef.current, ts: Date.now() }], index: 0 });
  }, []);

  // ── Frame 操作 ────────────────────────────────────────────────────────────
  const updateFrame = useCallback(
    (pageId: string, frameId: string, updates: FrameUpdates, commitLabel = "修改 Frame") => {
      commit(commitLabel, mapFrames(pagesRef.current, pageId, frameId, (f) => ({ ...f, ...updates })));
    },
    [commit]
  );

  const updateFrameSilent = useCallback(
    (pageId: string, frameId: string, updates: FrameUpdates) => {
      const next = mapFrames(pagesRef.current, pageId, frameId, (f) => ({ ...f, ...updates }));
      pagesRef.current = next;
      dispatch({ type: "UPDATE_FRAME", pageId, frameId, updates });
    },
    []
  );

  const addFrameImage = useCallback(
    (pageId: string, frameId: string, image: FrameImage, commitLabel = "上传作品") => {
      commit(
        commitLabel,
        mapFrames(pagesRef.current, pageId, frameId, (f) => ({
          ...f,
          images: [...f.images, image],
        }))
      );
    },
    [commit]
  );

  const addFrameImages = useCallback(
    (pageId: string, frameId: string, images: FrameImage[], commitLabel = "导入作品") => {
      if (images.length === 0) return;
      commit(
        commitLabel,
        mapFrames(pagesRef.current, pageId, frameId, (f) => ({
          ...f,
          images: [...f.images, ...images],
        }))
      );
    },
    [commit]
  );

  const updateFrameImage = useCallback(
    (
      pageId: string,
      frameId: string,
      imageId: string,
      updates: Partial<Omit<FrameImage, "id" | "url">>,
      commitLabel = "调整作品"
    ) => {
      commit(
        commitLabel,
        mapFrames(pagesRef.current, pageId, frameId, (f) => ({
          ...f,
          images: f.images.map((img) => (img.id === imageId ? { ...img, ...updates } : img)),
        }))
      );
    },
    [commit]
  );

  const updateFrameImageSilent = useCallback(
    (
      pageId: string,
      frameId: string,
      imageId: string,
      updates: Partial<Omit<FrameImage, "id" | "url">>
    ) => {
      const next = mapFrames(pagesRef.current, pageId, frameId, (f) => ({
        ...f,
        images: f.images.map((img) => (img.id === imageId ? { ...img, ...updates } : img)),
      }));
      pagesRef.current = next;
      dispatch({ type: "UPDATE_IMAGE", pageId, frameId, imageId, updates });
    },
    []
  );

  const deleteFrameImage = useCallback(
    (pageId: string, frameId: string, imageId: string, commitLabel = "删除作品") => {
      commit(
        commitLabel,
        mapFrames(pagesRef.current, pageId, frameId, (f) => ({
          ...f,
          images: f.images.filter((img) => img.id !== imageId),
        }))
      );
    },
    [commit]
  );

  const renameFrame = useCallback(
    (pageId: string, frameId: string, name: string, commitLabel = "重命名 Frame") => {
      commit(commitLabel, mapFrames(pagesRef.current, pageId, frameId, (f) => ({ ...f, name })));
    },
    [commit]
  );

  const deleteFrame = useCallback(
    (pageId: string, frameId: string, commitLabel = "删除 Frame") => {
      commit(
        commitLabel,
        pagesRef.current.map((page) =>
          page.id === pageId ? { ...page, frames: page.frames.filter((f) => f.id !== frameId) } : page
        )
      );
    },
    [commit]
  );

  const reorderFrameImages = useCallback(
    (pageId: string, frameId: string, orderedIds: string[], commitLabel = "调整图层顺序") => {
      commit(
        commitLabel,
        mapFrames(pagesRef.current, pageId, frameId, (f) => {
          const oldImages = f.images;
          const newImages = orderedIds
            .map((id) => oldImages.find((img) => img.id === id))
            .filter((img): img is FrameImage => img !== undefined);
          return { ...f, images: newImages };
        })
      );
    },
    [commit]
  );

  // ── Toast ────────────────────────────────────────────────────────────────
  const pushToast = useCallback((text: string) => {
    const id = genId();
    setToasts((t) => [...t, { id, text }]);
    window.setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
    }, 1500);
  }, []);
  useEffect(() => {
    pushToastRef.current = pushToast;
  }, [pushToast]);

  const dismissToast = useCallback((id: string) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  // ── 显式保存：Ctrl+S / 保存按钮（仅编辑模式）──────────────────────────────
  //  通过 /api/save-canvas 写入 public/canvas-data.json
  const isSavingRef = useRef(false);

  const saveCanvas = useCallback(async () => {
    if (!editModeRef.current) return;
    if (isSavingRef.current) return;

    isSavingRef.current = true;
    setIsSaving(true);

    try {
      const result = await saveCanvasToFile(pagesRef.current);
      if (result.ok) {
        const now = Date.now();
        savedAtRef.current = now;
        setLastSavedAt(now);
        setHasSavedData(true);
        pushToast("已保存到项目文件 ✓");
      } else {
        pushToast(`保存失败 · ${result.error ?? "未知错误"}`);
      }
    } catch (e) {
      pushToast(`保存失败 · ${String(e)}`);
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  }, [pushToast]);

  // Ctrl+S / Cmd+S 全局快捷键（仅编辑模式）
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key.toLowerCase() !== "s") return;

      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable) return;
      }

      e.preventDefault();
      saveCanvas();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [saveCanvas]);

  // 上下文不再需要 storage 相关属性（已切换为文件 API）
  const value: CanvasContextValue = {
    pages: state.pages,
    activePageId: state.activePageId,
    editMode: state.editMode,

    hasSavedData,
    lastSavedAt,
    isSaving,
    saveCanvas,

    focusedFrameId: lastViewedFrameId,

    selectedFrameId,
    selectedImageId:
      selectedImageRef.imageIds.length > 0
        ? selectedImageRef.imageIds[selectedImageRef.imageIds.length - 1]
        : null,
    selectedImageIds: selectedImageRef.imageIds,
    editingFrameId,
    lastViewedFrameId,

    history: hist.entries,
    historyIndex: hist.index,
    canUndo: hist.index > 0,
    canRedo: hist.index < hist.entries.length - 1,

    toasts,

    setActivePage: setActivePageSafe,
    toggleEditMode: toggleEditModeSafe,
    setFocusedFrame: (frameId) => {
      setLastViewedFrameId(frameId);
      if (frameId) setSelectedFrameIdState(frameId);
    },

    setSelectedFrame,
    setSelectedImage,
    toggleSelectImage,
    clearSelection,
    setEditingFrame: setEditingFrameId,
    setLastViewedFrame: setLastViewedFrameId,

    updateFrame,
    updateFrameSilent,
    addFrameImage,
    addFrameImages,
    updateFrameImage,
    updateFrameImageSilent,
    deleteFrameImage,
    renameFrame,
    deleteFrame,
    reorderFrameImages,

    commit,
    undo,
    redo,
    jumpHistory,
    clearHistory,

    pushToast,
    dismissToast,
  };

  return <CanvasContext.Provider value={value}>{children}</CanvasContext.Provider>;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useCanvas() {
  const ctx = useContext(CanvasContext);
  if (!ctx) throw new Error("useCanvas must be used within CanvasProvider");
  return ctx;
}
