import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * 把以 "/" 开头的站内静态资源路径拼上 Vite base 前缀。
 * 部署到子路径（如 GitHub Pages /<repo>/）时，绝对路径 "/works/a.png" 会丢掉仓库前缀，
 * 需要变成 "/<repo>/works/a.png"；本地 dev 下 BASE_URL 为 "/"，结果保持原样。
 * http(s)、data:、协议相对("//") 等外部/内联地址原样返回。
 */
export function resolveAsset(path: string | undefined | null): string {
  if (!path) return ""
  if (/^https?:\/\//.test(path) || path.startsWith("data:") || path.startsWith("//")) return path
  const base = import.meta.env.BASE_URL || "/"
  const clean = path.replace(/^\/+/, "")
  return base.endsWith("/") ? base + clean : base + "/" + clean
}

