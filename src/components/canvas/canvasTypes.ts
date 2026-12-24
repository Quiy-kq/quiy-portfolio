// ─── 画布数据类型定义 ─────────────────────────────────────────────────────────

import type { Category } from "../PortfolioSection";
import { resolveAsset } from "../../lib/utils";

/** Frame 底部标题栏高度（编辑模式可见） */
export const FRAME_TITLE_BAR_H = 28;

/** 画布内图片允许的最小尺寸 */
export const MIN_IMAGE_SIZE = 24;

/** 单个画框允许的最大尺寸（防止超大图撑爆画布） */
export const MAX_FRAME_WIDTH = 1400;
export const MAX_FRAME_HEIGHT = 1000;

/**
 * 卡片代表图选区：相对该帧首图原始像素的归一化矩形（0~1）。
 * 用于作品集卡片从首图中裁出哪一块作为代表图；未设置时整张首图 cover 展示。
 */
export interface CoverCrop {
  sx: number; // 选区左上角 X（相对首图宽，0~1）
  sy: number; // 选区左上角 Y（相对首图高，0~1）
  sw: number; // 选区宽（相对首图宽，0~1）
  sh: number; // 选区高（相对首图高，0~1）
}

/** Frame 数据结构：一个固定画框容器，内部可放多张图片 */
export interface FrameData {
  id: string;
  name: string; // Frame 名称（与标签小标题一致）
  x: number;
  y: number;
  width: number;
  height: number;
  /** Frame 内的所有作品图片（坐标相对 Frame 左上角） */
  images: FrameImage[];
  /** 作品集卡片代表图选区（基于 coverImage / 首图，归一化）；未设置则用整图 */
  coverCrop?: CoverCrop;
  /** 整帧拼合的静态图 URL（卡片底图优先使用）；未设置则回退首图 / 手工 hero */
  coverImage?: string;
  isEditing?: boolean;
}

/** Frame 内的一张图片：可自由移动 / 缩放 / 叠放 */
export interface FrameImage {
  id: string;
  url: string;
  /** 画布显示用缩略图（大幅提升渲染性能）；无此字段时回退用 url 原图 */
  thumbnailUrl?: string;
  name: string;
  uploadedAt: number;
  /** 在 Frame 内部的相对坐标（相对 Frame 左上角，单位：画布坐标） */
  x: number;
  y: number;
  width: number;
  height: number;
  /** 图片原始像素尺寸 */
  naturalWidth: number;
  naturalHeight: number;
}

// 画布页面数据结构
export interface CanvasPage {
  id: string;       // "canvas-0" ~ "canvas-4"
  index: number;    // 0-4，对应小页序号
  label: string;    // 分类标题
  labelEn: string;
  categoryId: string;
  frames: FrameData[];
}

// ─── 文件持久化 ────────────────────────────────────────────────────────────────
/**
 * 旧 localStorage 常量 — 保留键名但不再使用，代码已迁移到文件 API。
 * （已切换为 /api/save-canvas → public/canvas-data.json）
 */
export const CANVAS_STORAGE_KEY = "canvas-data-v1";

/** 落盘的数据信封：带版本号与保存时间，方便多标签页比较新旧 */
export interface CanvasSnapshot {
  version: number;
  savedAt: number;
  pages: CanvasPage[];
}

export const CANVAS_SNAPSHOT_VERSION = 1;

// ─── 文件系统持久化（开发环境 → public/ 目录）──────────────────────────────────

/**
 * 从 public/canvas-data.json 读取画布数据。
 * 读取成功返回 CanvasSnapshot；文件不存在或解析失败返回 null。
 * 用于：网站打开时加载画布。
 */
export async function fetchCanvasFromFile(): Promise<CanvasSnapshot | null> {
  try {
    const resp = await fetch(resolveAsset("/canvas-data.json"), { cache: "no-cache" });
    if (!resp.ok) return null;
    const text = await resp.text();
    const snap = deserializeSnapshot(text);
    return snap;
  } catch {
    return null;
  }
}

/**
 * 通过 Vite 开发服务器中间件将画布数据写入 public/canvas-data.json。
 * 返回写入是否成功；失败时返回错误信息字符串。
 * 仅在编辑模式下调用（Ctrl+S 触发）。
 */
export async function saveCanvasToFile(
  pages: CanvasPage[]
): Promise<{ ok: boolean; error?: string }> {
  const snapshot = serializePages(pages);
  try {
    const resp = await fetch("/api/save-canvas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(snapshot),
    });
    const result = await resp.json();
    return result;
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

// ─── 通用工具 ─────────────────────────────────────────────────────────────────

export function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max);
}

export function isNum(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

/** 等比缩放到 maxW × maxH 的容纳框内（不放大原图） */
export function fitInside(
  naturalW: number,
  naturalH: number,
  maxW: number,
  maxH: number
): { width: number; height: number } {
  const w = Math.max(1, naturalW);
  const h = Math.max(1, naturalH);
  const scale = Math.min(1, maxW / w, maxH / h);
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
  };
}

/**
 * 把一个矩形盒子约束在 Frame 内部：
 * 图片永远不会跑出白色边框范围，同时保留一个可见的边距。
 */
export function fitBoxInFrame(
  box: { x: number; y: number; width: number; height: number },
  frame: { width: number; height: number },
  minSize: number = MIN_IMAGE_SIZE,
  keepAspect = false
): { x: number; y: number; width: number; height: number } {
  let { x, y, width, height } = box;

  const fw = Math.max(minSize, frame.width);
  const fh = Math.max(minSize, frame.height);

  if (x < 0) {
    width += x;
    x = 0;
  }
  if (y < 0) {
    height += y;
    y = 0;
  }
  if (x + width > fw) width = fw - x;
  if (y + height > fh) height = fh - y;

  // 位置不能挤到角落外面去
  x = clamp(x, 0, Math.max(0, fw - minSize));
  y = clamp(y, 0, Math.max(0, fh - minSize));

  if (keepAspect) {
    // 等比约束：宽高按原比例联动 clamp，触界时同步收紧，避免破坏宽高比
    const ratio = width / height;
    let w = width;
    let h = height;
    if (w > fw - x) { w = fw - x; h = w / ratio; }
    if (h > fh - y) { h = fh - y; w = h * ratio; }
    if (w < minSize) { w = minSize; h = w / ratio; }
    if (h < minSize) { h = minSize; w = h * ratio; }
    if (w > fw - x) { w = fw - x; h = w / ratio; }
    if (h > fh - y) { h = fh - y; w = h * ratio; }
    width = w;
    height = h;
  } else {
    width = clamp(width, minSize, Math.max(minSize, fw - x));
    height = clamp(height, minSize, Math.max(minSize, fh - y));
  }

  return { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) };
}

/** 只修正位置（移动图片时用），尺寸保持不变 */
export function clampImagePosition(
  x: number,
  y: number,
  width: number,
  height: number,
  frame: { width: number; height: number }
) {
  return fitBoxInFrame({ x, y, width, height }, frame);
}

// ─── 图片排布策略 ─────────────────────────────────────────────────────────────

/**
 * 批量粘贴 / 导入时的排布：以 Frame 中心为起点，按序号斜向错开，
 * 避免多张图互相完全重叠盖住。
 */
export function cascadePlacement(
  frame: FrameData,
  image: FrameImage,
  index: number,
  step = 30
): FrameImage {
  const { width, height } = fitInside(
    image.naturalWidth,
    image.naturalHeight,
    frame.width * 0.72,
    frame.height * 0.72
  );
  const baseX = (frame.width - width) / 2;
  const baseY = (frame.height - height) / 2;
  return { ...image, ...fitBoxInFrame({ x: baseX + index * step, y: baseY + index * step, width, height }, frame) };
}

/** 拖拽落到 Frame 上：以落点为中心摆放，多图依次错开 */
export function dropPlacement(
  frame: FrameData,
  image: FrameImage,
  pointX: number,
  pointY: number,
  index: number,
  step = 28
): FrameImage {
  const { width, height } = fitInside(
    image.naturalWidth,
    image.naturalHeight,
    frame.width * 0.94,
    frame.height * 0.94
  );
  return {
    ...image,
    ...fitBoxInFrame(
      { x: pointX - width / 2 + index * step, y: pointY - height / 2 + index * step, width, height },
      frame
    ),
  };
}

/** 命中的 Frame（后渲染的在上层，因此从后往前找） */
export function frameAtPoint(frames: FrameData[], x: number, y: number): FrameData | null {
  for (let i = frames.length - 1; i >= 0; i--) {
    const f = frames[i];
    if (x >= f.x && x <= f.x + f.width && y >= f.y && y <= f.y + f.height) {
      return f;
    }
  }
  return null;
}

/** 在参照画框旁找一个不重叠的新建位置 */
export function nextFramePosition(
  frames: FrameData[],
  ref: FrameData | null,
  canvasWidth = 3200
): { x: number; y: number } {
  if (!ref) {
    const maxBottom = frames.reduce((acc, f) => Math.max(acc, f.y + f.height), 0);
    return { x: 100, y: maxBottom + 140 };
  }
  let x = ref.x + ref.width + 140;
  let y = ref.y;
  if (x + 400 > canvasWidth) {
    x = Math.max(0, ref.x);
    y = ref.y + ref.height + 140;
  }
  return { x: Math.round(x), y: Math.round(y) };
}

// ─── 从首页 CATEGORIES 自动生成画布页面 ────────────────────────────────────────

export function generateCanvasPages(categories: Category[]): CanvasPage[] {
  return categories.map((cat, pageIndex) => ({
    id: `canvas-${pageIndex}`,
    index: pageIndex,
    label: cat.label,
    labelEn: cat.labelEn,
    categoryId: cat.id,
    frames: cat.items.map((item, frameIndex) => ({
      id: `${cat.id}-frame-${frameIndex}`,
      name: item.tag, // 用标签小标题命名 Frame
      x: 100 + (frameIndex % 3) * 900,
      y: 100 + Math.floor(frameIndex / 3) * 700,
      width: 800,
      height: 600,
      images: [],
    })),
  }));
}

// ─── 数据规范化 / 版本迁移 ────────────────────────────────────────────────────

/** 旧版本图片没有坐标 / 尺寸字段，这里补成网格排布 */
function normalizeImage(
  raw: Record<string, unknown>,
  frame: FrameData,
  index: number,
  total: number
): FrameImage {
  const hasLayout =
    isNum(raw.x) && isNum(raw.y) && isNum(raw.width) && isNum(raw.height) &&
    isNum(raw.naturalWidth) && isNum(raw.naturalHeight);

  if (hasLayout) {
    return {
      id: String(raw.id ?? `img-legacy-${index}`),
      url: String(raw.url ?? ""),
      thumbnailUrl: typeof raw.thumbnailUrl === "string" ? (raw.thumbnailUrl as string) : undefined,
      name: String(raw.name ?? "作品"),
      uploadedAt: isNum(raw.uploadedAt) ? raw.uploadedAt : Date.now(),
      x: raw.x as number,
      y: raw.y as number,
      width: raw.width as number,
      height: raw.height as number,
      naturalWidth: raw.naturalWidth as number,
      naturalHeight: raw.naturalHeight as number,
    };
  }

  // 旧网格布局 → 自由坐标
  const cols = Math.max(1, Math.ceil(Math.sqrt(total)));
  const rows = Math.max(1, Math.ceil(total / cols));
  const col = index % cols;
  const row = Math.floor(index / cols);
  const cellW = frame.width / cols;
  const cellH = Math.max(40, (frame.height - FRAME_TITLE_BAR_H) / rows);

  return {
    id: String(raw.id ?? `img-legacy-${index}`),
    url: String(raw.url ?? ""),
    thumbnailUrl: typeof raw.thumbnailUrl === "string" ? (raw.thumbnailUrl as string) : undefined,
    name: String(raw.name ?? "作品"),
    uploadedAt: isNum(raw.uploadedAt) ? raw.uploadedAt : Date.now(),
    x: Math.round(col * cellW + 4),
    y: Math.round(row * cellH + 4),
    width: Math.max(40, Math.round(cellW - 8)),
    height: Math.max(40, Math.round(cellH - 8)),
    naturalWidth: 800,
    naturalHeight: 600,
  };
}

/** 解析代表图选区：数值需在 0~1 且宽高为正，否则视为未设置（整图） */
function parseCoverCrop(raw: unknown): CoverCrop | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  const sx = isNum(r.sx) ? (r.sx as number) : NaN;
  const sy = isNum(r.sy) ? (r.sy as number) : NaN;
  const sw = isNum(r.sw) ? (r.sw as number) : NaN;
  const sh = isNum(r.sh) ? (r.sh as number) : NaN;
  if (Number.isNaN(sx) || Number.isNaN(sy) || Number.isNaN(sw) || Number.isNaN(sh)) return undefined;
  if (sw <= 0 || sh <= 0 || sx < 0 || sy < 0 || sx + sw > 1.001 || sy + sh > 1.001) return undefined;
  return {
    sx: Math.min(1, Math.max(0, sx)),
    sy: Math.min(1, Math.max(0, sy)),
    sw: Math.min(1 - sx, sw),
    sh: Math.min(1 - sy, sh),
  };
}

/** 把任意来源的数据整理成当前版本的 CanvasPage[]（含旧数据迁移） */
export function normalizePages(raw: unknown): CanvasPage[] {
  if (!Array.isArray(raw)) return [];

  return raw.map((pageRaw: unknown, pageIdx: number) => {
    const page = (pageRaw ?? {}) as Record<string, unknown>;
    const rawFrames = Array.isArray(page.frames) ? (page.frames as unknown[]) : [];

    const frames: FrameData[] = rawFrames.map((frameRaw: unknown, frameIdx: number) => {
      const f = (frameRaw ?? {}) as Record<string, unknown>;
      const frame: FrameData = {
        id: typeof f.id === "string" ? f.id : `frame-${pageIdx}-${frameIdx}`,
        name: typeof f.name === "string" ? f.name : `Frame ${frameIdx + 1}`,
        x: isNum(f.x) ? f.x : 100 + (frameIdx % 3) * 900,
        y: isNum(f.y) ? f.y : 100 + Math.floor(frameIdx / 3) * 700,
        width: isNum(f.width) ? f.width : 800,
        height: isNum(f.height) ? f.height : 600,
        images: [],
        coverCrop: parseCoverCrop(f.coverCrop),
        coverImage: typeof f.coverImage === "string" && f.coverImage.trim() ? f.coverImage : undefined,
      };
      const rawImages = Array.isArray(f.images) ? (f.images as Record<string, unknown>[]) : [];
      frame.images = rawImages.map((img, i) => normalizeImage(img ?? {}, frame, i, rawImages.length));
      return frame;
    });

    return {
      id: typeof page.id === "string" ? page.id : `canvas-${pageIdx}`,
      index: isNum(page.index) ? page.index : pageIdx,
      label: typeof page.label === "string" ? page.label : "",
      labelEn: typeof page.labelEn === "string" ? page.labelEn : "",
      categoryId: typeof page.categoryId === "string" ? page.categoryId : "",
      frames,
    };
  });
}

// ─── 序列化 / 反序列化 ─────────────────────────────────────────────────────────

/** 把 JSON 文本解析为 CanvasSnapshot（兼容旧数据，自动迁移到当前版本结构） */
function deserializeSnapshot(text: string): CanvasSnapshot {
  const raw = JSON.parse(text) as { version?: number; savedAt?: number; pages?: unknown };
  return {
    version: raw.version ?? CANVAS_SNAPSHOT_VERSION,
    savedAt: typeof raw.savedAt === "number" ? raw.savedAt : Date.now(),
    pages: normalizePages(raw.pages),
  };
}

/** 把 CanvasPage[] 打包成 CanvasSnapshot 信封（带版本号与保存时间） */
function serializePages(pages: CanvasPage[]): CanvasSnapshot {
  return {
    version: CANVAS_SNAPSHOT_VERSION,
    savedAt: Date.now(),
    pages,
  };
}

// ─── 视口计算 ─────────────────────────────────────────────────────────────────

// 计算让 Frame 铺满画布可视区域所需的缩放和偏移
// · 采用「完整可见 + 尽量放大」策略：画框完整落在可视区内，并撑满其中一边
// · 允许适度放大（上限 maxScale），小画框也能被放大查看
// · 画框整体放大，框内图片随画框一起缩放，不做单独缩放
export function computeViewportForFrame(
  frame: FrameData,
  viewportWidth: number,
  viewportHeight: number,
  padding = 48,
  maxScale = 1.5
): { x: number; y: number; scale: number } {
  const availableW = Math.max(80, viewportWidth - padding * 2);
  const availableH = Math.max(80, viewportHeight - padding * 2);
  const scaleX = availableW / frame.width;
  const scaleY = availableH / frame.height;
  // 取两者的较小值 → 画框完整可见；再限制在 [0.1, maxScale]
  const scale = Math.min(Math.max(Math.min(scaleX, scaleY), 0.1), maxScale);

  const centerX = frame.x + frame.width / 2;
  const centerY = frame.y + frame.height / 2;

  return {
    scale,
    x: viewportWidth / 2 - centerX * scale,
    y: viewportHeight / 2 - centerY * scale,
  };
}

// 计算让指定区域（通常是某张图片）居中且尽可能填满视野所需的缩放与偏移
export function computeViewportForBox(
  box: { x: number; y: number; width: number; height: number },
  viewportWidth: number,
  viewportHeight: number,
  padding = 120
): { x: number; y: number; scale: number } {
  const safeW = Math.max(1, box.width);
  const safeH = Math.max(1, box.height);
  const availableW = Math.max(120, viewportWidth - padding * 2);
  const availableH = Math.max(120, viewportHeight - padding * 2);
  // 上限 2：避免小图被过度放大导致周围大片空白
  const scale = Math.min(availableW / safeW, availableH / safeH, 2);

  const centerX = box.x + safeW / 2;
  const centerY = box.y + safeH / 2;

  return {
    scale,
    x: viewportWidth / 2 - centerX * scale,
    y: viewportHeight / 2 - centerY * scale,
  };
}

// 计算让所有 Frame 都在视野内的缩放和偏移
export function computeFitAllFrames(
  frames: FrameData[],
  viewportWidth: number,
  viewportHeight: number,
  padding = 60
): { x: number; y: number; scale: number } {
  if (frames.length === 0) {
    return { x: 0, y: 0, scale: 1 };
  }

  const minX = Math.min(...frames.map((f) => f.x));
  const minY = Math.min(...frames.map((f) => f.y));
  const maxX = Math.max(...frames.map((f) => f.x + f.width));
  const maxY = Math.max(...frames.map((f) => f.y + f.height));

  const contentW = maxX - minX;
  const contentH = maxY - minY;

  const availableW = viewportWidth - padding * 2;
  const availableH = viewportHeight - padding * 2;
  const scale = Math.min(availableW / contentW, availableH / contentH, 1);

  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  return {
    scale,
    x: viewportWidth / 2 - centerX * scale,
    y: viewportHeight / 2 - centerY * scale,
  };
}