"""为画板中缺缩略图的图片补生成 WebP 缩略图，并回写 canvas-data.json。

规则沿用项目旧脚本 gen_thumbs_illus.py：
- 长边上限 MAX_SIDE = 1280，WebP quality = 80，LANCZOS 重采样；
- RGBA / P / LA 模式先转 RGB；
- 缩略图命名 <原图文件名>.webp，存放 public/works/thumbs/；
- 已有缩略图的图保持原样，不重新压缩覆盖；原图保留，供查看大图 / 导出。

运行：python scripts/gen_thumbs.py
"""
import json, os
from PIL import Image

ROOT = r"E:\react111\public"
CANVAS = os.path.join(ROOT, "canvas-data.json")
WORKS = os.path.join(ROOT, "works")
THUMB = os.path.join(WORKS, "thumbs")
MAX_SIDE = 1280
QUALITY = 80

os.makedirs(THUMB, exist_ok=True)

with open(CANVAS, "r", encoding="utf-8") as f:
    data = json.load(f)

done = []
missing = []
before_bytes = 0
after_bytes = 0


def make_thumb(src_path, thumb_path):
    im = Image.open(src_path)
    if im.mode in ("RGBA", "P", "LA"):
        im = im.convert("RGB")
    w, h = im.size
    scale = MAX_SIDE / max(w, h)
    if scale < 1:
        im = im.resize((int(w * scale), int(h * scale)), Image.LANCZOS)
    im.save(thumb_path, "WEBP", quality=QUALITY)
    return im.size


for page in data["pages"]:
    for frame in page["frames"]:
        for img in frame["images"]:
            url = img["url"]
            fname = os.path.basename(url)
            src = os.path.join(WORKS, fname)
            if not os.path.exists(src):
                missing.append(fname)
                continue

            thumb_name = fname + ".webp"
            thumb_path = os.path.join(THUMB, thumb_name)

            # 已有缩略图：保持原样，不重新压缩
            if img.get("thumbnailUrl") and os.path.exists(thumb_path):
                continue

            size = make_thumb(src, thumb_path)
            img["thumbnailUrl"] = "/works/thumbs/" + thumb_name
            done.append((fname, size))
            before_bytes += os.path.getsize(src)
            after_bytes += os.path.getsize(thumb_path)
            print(f"thumb: {fname} -> {size[0]}x{size[1]} {os.path.getsize(thumb_path)//1024}KB")

with open(CANVAS, "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=2)

print(f"\n完成: 处理 {len(done)} 张缩略图")
if missing:
    print("缺失原图:", missing)
if done:
    print(f"原图合计 {before_bytes/1024/1024:.2f}MB -> 缩略图合计 {after_bytes/1024/1024:.2f}MB")
