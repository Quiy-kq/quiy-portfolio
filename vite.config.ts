import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import tailwindcss from "@tailwindcss/vite";
import fs from "fs";
import AutoImport from "unplugin-auto-import/vite";
import checker from "vite-plugin-checker";
import * as lucideIcons from "lucide-react";

// ─── Vite 开发服务器自定义 API 接口 ──────────────────────────────────────────

/** Vite 开发服务器仅在本地开发时可用 */
function canvasDevServer() {
  return {
    name: "canvas-api",
    configureServer(server: { middlewares: { use: (m: unknown) => void }; root: string }) {
      server.middlewares.use(async (req: { url?: string; method?: string; on?: (e: string, cb: (buf: Buffer) => void) => void; removeListener?: Function; body?: unknown }, res: { setHeader?: (k: string, v: string) => void; end?: (d: string) => void; statusCode?: number }, next: () => void) => {
        const url = req.url ?? "";

        // ── POST /api/save-canvas ──────────────────────────────────────────────
        if (req.method === "POST" && url === "/api/save-canvas") {
          let body = "";
          await new Promise<void>((resolve) => {
            req.on("data", (chunk: Buffer) => { body += chunk.toString(); });
            req.on("end", resolve);
          });

          const outPath = path.join(process.cwd(), "public", "canvas-data.json");
          try {
            // 原子写入：先写临时文件再改名替换，避免中途失败/中断损坏画布数据
            const tmpPath = `${outPath}.tmp-${Date.now()}`;
            fs.writeFileSync(tmpPath, body, "utf-8");
            fs.renameSync(tmpPath, outPath);
            res.setHeader!("Content-Type", "application/json");
            res.end(JSON.stringify({ ok: true, path: "/canvas-data.json" }));
          } catch (e) {
            res.statusCode = 500;
            res.setHeader!("Content-Type", "application/json");
            res.end(JSON.stringify({ ok: false, error: String(e) }));
          }
          return;
        }

        // ── POST /api/save-image ───────────────────────────────────────────────
        if (req.method === "POST" && url === "/api/save-image") {
          // 用数组收集分块，最后一次性拼接：避免 Buffer.concat 每次重新拷贝导致大图 O(n²) 卡顿
          const chunks: Buffer[] = [];
          await new Promise<void>((resolve) => {
            req.on("data", (chunk: Buffer) => { chunks.push(chunk); });
            req.on("end", resolve);
          });
          const body = Buffer.concat(chunks);

          try {
            const worksDir = path.join(process.cwd(), "public", "works");
            if (!fs.existsSync(worksDir)) fs.mkdirSync(worksDir, { recursive: true });

            // body: JSON { base64, name, subdir? }  — subdir 用于缩略图等归类存放
            let name = "work";
            let base64 = "";
            let subdir = "";
            try {
              const parsed = JSON.parse(body.toString());
              base64 = parsed.base64 ?? "";
              name = parsed.name ?? name;
              subdir = typeof parsed.subdir === "string" ? parsed.subdir.replace(/[^a-zA-Z0-9_\-]/g, "") : "";
            } catch {
              // 可能是纯 base64 字符串
              base64 = body.toString().trim();
            }

            const targetDir = subdir ? path.join(worksDir, subdir) : worksDir;
            if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });

            // base64 格式: data:image/png;base64,xxxxx
            const commaIdx = base64.indexOf(",");
            let mimeType = "image/png";
            let data = base64;
            if (commaIdx !== -1) {
              const meta = base64.slice(0, commaIdx); // "data:image/png;base64"
              data = base64.slice(commaIdx + 1);
              const mimeMatch = /data:([^;]+)/.exec(meta);
              if (mimeMatch) mimeType = mimeMatch[1];
            }

            // 生成文件名
            const ext = mimeType.split("/")[1]?.replace("jpeg", "jpg") ?? "png";
            const existing = fs.readdirSync(targetDir)
              .filter((f) => f.startsWith("work-") && f.endsWith(`.${ext}`))
              .map((f) => {
                const m = f.match(/^work-(\d+)/);
                return m ? parseInt(m[1], 10) : 0;
              });
            const nextNum = existing.length > 0 ? Math.max(...existing) + 1 : 1;
            const safeName = (name || "work").replace(/[^a-zA-Z0-9_\-]/g, "_").slice(0, 32);
            const filename = `work-${String(nextNum).padStart(3, "0")}-${safeName}.${ext}`;
            const filePath = path.join(targetDir, filename);

            const binary = Buffer.from(data, "base64");
            fs.writeFileSync(filePath, binary);

            res.setHeader!("Content-Type", "application/json");
            res.end(JSON.stringify({ ok: true, path: `/works/${subdir ? subdir + "/" : ""}${filename}` }));
          } catch (e) {
            res.statusCode = 500;
            res.setHeader!("Content-Type", "application/json");
            res.end(JSON.stringify({ ok: false, error: String(e) }));
          }
          return;
        }

        next();
      });
    },
  };
}

// 获取所有 lucide-react 导出的符号名
const allLucideExports = Object.keys(lucideIcons).filter(
  (key) => key !== "default",
);

// 扫描 src 目录，找出实际使用的 lucide 图标
function getUsedLucideIcons() {
  const usedIcons = new Set<string>();
  const srcPath = path.resolve(__dirname, "./src");

  function scanDirectory(dir: string) {
    if (!fs.existsSync(dir)) return;

    const files = fs.readdirSync(dir);
    for (const file of files) {
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);

      if (stat.isDirectory()) {
        scanDirectory(filePath);
      } else if (/\.(tsx?|jsx?)$/.test(file)) {
        const content = fs.readFileSync(filePath, "utf-8");

        // 匹配 JSX 标签和标识符使用
        for (const icon of allLucideExports) {
          // 匹配: <IconName、{IconName、= IconName、: IconName 等
          const patterns = [
            new RegExp(`<${icon}[\\s/>]`, "g"),
            new RegExp(`[{\\s,=:]${icon}[\\s,})]`, "g"),
          ];

          if (patterns.some((pattern) => pattern.test(content))) {
            usedIcons.add(icon);
          }
        }
      }
    }
  }

  scanDirectory(srcPath);
  return Array.from(usedIcons);
}

const usedLucideIcons = getUsedLucideIcons();

// https://vite.dev/config/
export default defineConfig({
  base: "/quiy-portfolio/",
  plugins: [
    react(),
    tailwindcss(),
    canvasDevServer(),
    AutoImport({
      dts: "auto-imports.d.ts",
      include: [/\.[tj]sx?$/],
      imports: [
        "react",
        {
          "lucide-react": usedLucideIcons.filter((name) => name !== "Activity"),
        },
        // Activity 同时存在于 react 和 lucide-react，设置高优先级让 lucide-react 胜出且不产生警告
        {
          from: "lucide-react",
          imports: ["Activity"],
          priority: 2,
        },
      ],
      eslintrc: {
        enabled: false,
      },
    }),
    checker({
      typescript: {
        tsconfigPath: "tsconfig.app.json",
      },
      enableBuild: true,
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: true, // 监听局域网，手机/iPad 可通过 http://<电脑IP>:5173 访问
    port: 5173,
  },
});
