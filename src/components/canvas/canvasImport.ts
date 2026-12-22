// ─── 素材导入工具：剪贴板粘贴 / 文件拖拽 / 图片尺寸探测 ──────────────────────

import { FrameImage, MAX_FRAME_HEIGHT, MAX_FRAME_WIDTH, fitInside } from "./canvasTypes";

/** 支持的图片 MIME 类型（PNG / JPG / WebP / GIF 等浏览器可解码的格式） */
export const ACCEPTED_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/bmp",
  "image/svg+xml",
];

export const ACCEPTED_IMAGE_EXT = /\.(png|jpe?g|webp|gif|avif|bmp|svg)$/i;

export function isAcceptedImage(file: File): boolean {
  if (!file) return false;
  if (file.type && file.type.startsWith("image/")) {
    return ACCEPTED_IMAGE_TYPES.includes(file.type.toLowerCase());
  }
  // 有些系统拖拽出来的文件没有 MIME，用扩展名兜底
  return ACCEPTED_IMAGE_EXT.test(file.name);
}

/**
 * 通过 /api/save-image 将图片保存到 public/works/ 目录。
 * 返回该图片在项目中的访问路径（如 "/works/work-001.png"）。
 * 带超时与自动重试：网络错误 / 超时 / 5xx 时自动重试（最多 3 次），
 * 避免"一张图要手动导入十几次"。
 * subdir 传入 "thumbs" 时保存到 public/works/thumbs/（缩略图归类存放）。
 * 失败时抛出异常，由调用方通过 try/catch 处理。
 */
export async function saveImageToFile(
  file: File,
  opts?: { subdir?: string }
): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("读取图片文件失败"));
    reader.readAsDataURL(file);
  });

  const MAX_ATTEMPTS = 3;
  const TIMEOUT_MS = 120000; // 大图 base64 上传可能很慢，120 秒足够

  let lastError: Error | null = null;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
      let resp: Response;
      try {
        resp = await fetch("/api/save-image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ base64: dataUrl, name: file.name || "work", subdir: opts?.subdir ?? "" }),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timer);
      }

      let result: { ok?: boolean; path?: string; error?: string };
      try {
        result = await resp.json();
      } catch {
        if (!resp.ok) {
          throw new Error(`上传接口不可用（HTTP ${resp.status}），请确认使用的是 localhost:5173 开发服务器`);
        }
        throw new Error("上传接口返回了异常数据");
      }
      if (result.ok && result.path) {
        return result.path;
      }
      throw new Error(result.error ?? "保存图片失败");
    } catch (e) {
      const err = e instanceof Error ? e : new Error("网络连接失败，请确认开发服务器正在运行");
      // 超时（AbortError）/ 网络错误 / 服务器临时异常 → 重试；
      // 接口明确不可用（404 等，错误信息含"接口不可用"）→ 重试无意义，直接失败
      const retryable = err.name === "AbortError" || !/接口不可用/.test(err.message);
      if (attempt >= MAX_ATTEMPTS || !retryable) {
        lastError = err;
        break;
      }
      lastError = err;
      await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
  throw lastError ?? new Error("保存图片失败");
}

/** 探测图片真实像素尺寸，并按最大画框尺寸预缩放 */
export function probeImage(
  url: string
): Promise<{ width: number; height: number; displayWidth: number; displayHeight: number; failed?: boolean }> {
  return new Promise((resolve) => {
    // 用 window.Image 而非裸 Image：AutoImport 会把 lucide 的 Image 图标注入到本文件，
    // 覆盖浏览器原生 Image 构造函数，导致 "Image is not a constructor"
    const img = new window.Image();
    img.onload = () => {
      const w = img.naturalWidth || img.width || MAX_FRAME_WIDTH;
      const h = img.naturalHeight || img.height || MAX_FRAME_HEIGHT;
      const fitted = fitInside(w, h, MAX_FRAME_WIDTH, MAX_FRAME_HEIGHT);
      resolve({ width: w, height: h, displayWidth: fitted.width, displayHeight: fitted.height });
    };
    img.onerror = () => {
      resolve({ width: 0, height: 0, displayWidth: 800, displayHeight: 600, failed: true });
    };
    img.src = url;
  });
}

let imageSeq = 0;

export function createImageId(): string {
  imageSeq += 1;
  return `img-${Date.now().toString(36)}-${imageSeq.toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

/**
 * 用浏览器 canvas 生成画布显示用缩略图（webp），并保存到 works/thumbs/。
 * 规则：
 *  - 原图长边 <=1280 或短边 <640：不生成缩略图（原图直显最清晰且不卡）；
 *  - 缩略图短边目标 = max(640, 显示短边×1.5)，保证显示放大后仍锐利（高 DPI 屏）；
 *  - 宽高比极端图按短边目标缩放；常规图按"长边1280与短边目标"取更大缩放宽。
 * 任何一步失败都返回 undefined（渲染层回退原图），不影响导入主流程。
 */
export async function makeCanvasThumbnail(
  file: File,
  opts?: { dispWidth?: number; dispHeight?: number }
): Promise<string | undefined> {
  const MIN_EDGE = 640;
  const MAX_EDGE = 1280;
  const localUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new window.Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("缩略图解码失败"));
      i.src = localUrl;
    });
    const w = img.naturalWidth || 0;
    const h = img.naturalHeight || 0;
    if (w <= 0 || h <= 0) return undefined;
    // 原图已足够小 / 短边不足：直接回退原图直显
    if (Math.max(w, h) <= MAX_EDGE || Math.min(w, h) < MIN_EDGE) return undefined;
    // 按实际显示尺寸定目标短边（保证放大后仍锐利）
    const dispShort =
      opts?.dispWidth && opts?.dispHeight ? Math.min(opts.dispWidth, opts.dispHeight) : 0;
    const targetShort = Math.max(MIN_EDGE, Math.round(dispShort * 1.5));
    if (Math.min(w, h) <= targetShort) return undefined; // 原图短边已不足目标 → 直显原图
    const ratio = w / h;
    let scale: number;
    if (ratio < 0.5 || ratio > 2) {
      // 极端长图/宽图：短边目标与长边 1280 封顶取更小值，避免画布过高导致绘制失败
      scale = Math.min(MAX_EDGE / Math.max(w, h), targetShort / Math.min(w, h));
    } else {
      // 常规图：长边 1280 与短边目标取更大的缩放（只缩不放）
      scale = Math.max(MAX_EDGE / Math.max(w, h), targetShort / Math.min(w, h));
      scale = Math.min(scale, 1);
    }
    const nw = Math.max(1, Math.round(w * scale));
    const nh = Math.max(1, Math.round(h * scale));
    const canvas = document.createElement("canvas");
    canvas.width = nw;
    canvas.height = nh;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    // 画布背景黑（画布主题为深色），避免透明 PNG 缩略图出现黑边以外的问题
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, nw, nh);
    ctx.drawImage(img, 0, 0, nw, nh);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.82)
    );
    if (!blob) return undefined;
    const thumbFile = new File([blob], `${file.name || "work"}.webp`, { type: "image/webp" });
    return await saveImageToFile(thumbFile, { subdir: "thumbs" });
  } catch {
    return undefined;
  } finally {
    URL.revokeObjectURL(localUrl);
  }
}

/**
 * 从 File 生成一张 FrameImage。
 * 图片会通过 /api/save-image 保存到 public/works/ 目录，
 * FrameImage.url 存储访问路径（如 "/works/work-001.png"），而非 dataURL。
 * 同时自动生成画布显示用缩略图（FrameImage.thumbnailUrl），大幅降低画布渲染开销。
 */
export async function fileToFrameImage(file: File): Promise<FrameImage> {
  // 1) 先用本地 objectURL 探测真实尺寸（不依赖服务器加载，避免在 preview 等场景
  //    加载失败时把默认占位尺寸写成假的 naturalWidth/naturalHeight）
  const localUrl = URL.createObjectURL(file);
  let size;
  try {
    size = await probeImage(localUrl);
  } finally {
    URL.revokeObjectURL(localUrl);
  }
  // 探测失败：剪贴板/拖拽来源的图片数据浏览器无法解码（如 Office、部分截图工具的
  // EMF/WMF 等特殊格式），拒绝导入，避免把损坏图片写入画布显示花屏
  if (size.failed) {
    throw new Error(
      `图片「${file.name}」无法被浏览器解析（可能是 Office / 截图工具复制的特殊格式），请另存为 PNG / JPG 后再粘贴或拖入`
    );
  }
  // 2) 再保存到文件，获取访问路径
  const savedPath = await saveImageToFile(file);
  // 3) 生成画布显示用缩略图（失败不阻断导入，渲染层回退原图）
  let thumbnailUrl: string | undefined;
  try {
    thumbnailUrl = await makeCanvasThumbnail(file, {
      dispWidth: size.displayWidth,
      dispHeight: size.displayHeight,
    });
  } catch {
    thumbnailUrl = undefined;
  }
  return {
    id: createImageId(),
    url: savedPath,           // 项目文件路径，不是 dataURL
    thumbnailUrl,
    name: file.name || "粘贴的图片",
    uploadedAt: Date.now(),
    x: 0,
    y: 0,
    width: size.displayWidth,
    height: size.displayHeight,
    naturalWidth: size.width,
    naturalHeight: size.height,
  };
}

/** dataURL 转 File（剪贴板里拿到的通常只有 dataURL，没有原始 File） */
export function dataUrlToFile(dataUrl: string, name?: string): File | null {
  const match = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(dataUrl);
  if (!match) return null;
  const mime = match[1] || "image/png";
  const isBase64 = Boolean(match[2]);
  const payload = match[3];

  const ext = mime === "image/jpeg" ? "jpg" : mime.split("/")[1] || "png";
  const filename = name ?? `clipboard-${Date.now()}.${ext}`;

  try {
    if (isBase64) {
      const binary = atob(payload);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      return new File([bytes], filename, { type: mime });
    }
    return new File([decodeURIComponent(payload)], filename, { type: mime });
  } catch {
    return null;
  }
}

// ─── 剪贴板读取 ───────────────────────────────────────────────────────────────

export interface ClipboardImageFile {
  file: File;
  name: string;
}

/**
 * 从剪贴板事件里提取所有图片。
 * PS / Figma 复制出来的通常是 image/png；浏览器里复制图片也是 PNG。
 * 一次复制多张 → 按剪贴板条目顺序依次返回。
 */
export function extractImagesFromClipboard(dt: DataTransfer | null): ClipboardImageFile[] {
  if (!dt) return [];
  const out: ClipboardImageFile[] = [];

  const files = dt.files;
  if (files && files.length > 0) {
    for (const file of Array.from(files)) {
      if (isAcceptedImage(file)) {
        out.push({ file, name: file.name || `粘贴的图片 ${out.length + 1}` });
      }
    }
    if (out.length > 0) return out;
  }

  // files 为空时回退到 items（部分浏览器把图片放在 items 里）
  const items = dt.items;
  if (items && items.length > 0) {
    for (const item of Array.from(items)) {
      if (item.kind !== "file") continue;
      const type = item.type?.toLowerCase() ?? "";
      if (!type.startsWith("image/")) continue;
      if (type && !ACCEPTED_IMAGE_TYPES.includes(type)) continue;
      const file = item.getAsFile();
      if (file) out.push({ file, name: `粘贴的图片 ${out.length + 1}` });
    }
  }

  return out;
}

/** 监听窗口 paste，返回剪贴板中的图片 */
export function listenClipboardImages(
  handler: (images: ClipboardImageFile[]) => void,
  isBlocked: () => boolean
): () => void {
  const onPaste = (e: ClipboardEvent) => {
    if (isBlocked()) return;
    const target = e.target as HTMLElement | null;
    if (target) {
      const tag = target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable) return;
    }
    const images = extractImagesFromClipboard(e.clipboardData);
    if (images.length === 0) return;
    e.preventDefault();
    handler(images);
  };

  window.addEventListener("paste", onPaste);
  return () => window.removeEventListener("paste", onPaste);
}

// ─── 外部文件拖拽 ─────────────────────────────────────────────────────────────

export interface DragDropState {
  /** 拖拽悬停中 */
  isDraggingOver: boolean;
  /** 当前鼠标所在的画布坐标 */
  point: { x: number; y: number } | null;
  /** 命中的目标 Frame */
  hoverFrameId: string | null;
}

/** 从拖拽事件里取出所有图片文件 */
export function extractImagesFromDrop(dt: DataTransfer | null): File[] {
  if (!dt) return [];
  const files = dt.files;
  if (files && files.length > 0) {
    return Array.from(files).filter(isAcceptedImage);
  }
  const items = dt.items;
  if (!items) return [];
  const out: File[] = [];
  for (const item of Array.from(items)) {
    if (item.kind !== "file") continue;
    const file = item.getAsFile();
    if (file && isAcceptedImage(file)) out.push(file);
  }
  return out;
}

/** dataTransfer 里是否包含文件（用于阻止浏览器直接打开图片） */
export function dropHasFiles(e: DragEvent): boolean {
  const dt = e.dataTransfer;
  if (!dt) return false;
  if (dt.types && Array.from(dt.types).includes("Files")) return true;
  return Boolean(dt.files && dt.files.length > 0);
}