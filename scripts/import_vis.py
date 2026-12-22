"""批量导入 VIS手册 图片到对应画板，按编号排序纵向排布。

布局规则（用户指定）：
- 每张图 x=40，宽 w=720，高按原图宽高比固定比例；
- 第一张 y=40，后续图与前图相贴（间距 0），y 累加前一张高度；
- 画板宽保持 800，高按内容自适应（最后一张底部 + 40 下边距）。

文件：
- 原图复制到 public/works/，编号从 START_NUM 起；
- Pillow 生成 webp 缩略图（长边 1280, q80）到 public/works/thumbs/；
- 仅改写 canvas-data.json 的 VIS手册 页 4 个画板，其他页面不动。

用法：
  python scripts/import_vis.py          # dry-run，只打印布局预览
  python scripts/import_vis.py --apply # 落盘复制文件并写 JSON
"""
import json, os, re, shutil, sys, time
from PIL import Image

SRC = r"C:\Users\ASUSQQ\Downloads\VIS手册"
ROOT = r"E:\react111\public"
WORKS = os.path.join(ROOT, "works")
THUMB = os.path.join(WORKS, "thumbs")
CANVAS = os.path.join(ROOT, "canvas-data.json")
START_NUM = 290
IMG_W = 720
X = 40
Y0 = 40
PAD_BOTTOM = 40
FRAME_W = 800
MAX_SIDE = 1280
QUALITY = 80

# 中文目录 -> (frame name, frame id)
DIR_FRAME = {
    "视觉系统": ("Visual System", "MaojuVis-frame-0"),
    "品牌文化": ("Brand Culture", "MaojuVis-frame-1"),
    "应用系统": ("Application System", "MaojuVis-frame-2"),
    "品牌空间": ("Brand Space", "MaojuVis-frame-3"),
}

APPLY = "--apply" in sys.argv


def sort_key(fn):
    base = os.path.splitext(fn)[0]
    if re.fullmatch(r"[A-Z]", base):
        return (0, 0)
    m = re.match(r"([A-Z])-(\d+)(?:\.(\d+))?", base)
    if m:
        return (1, (int(m.group(2)), int(m.group(3) or 0)))
    m2 = re.fullmatch(r"(\d+)", base)
    if m2:
        return (2, int(m2.group(1)))
    return (3, base)


def safe_name(fn):
    base = os.path.splitext(fn)[0]
    return re.sub(r"[^a-zA-Z0-9_\-]", "_", base)[:32]


def build_plan():
    """返回 {frame_id: [img dict,...]}，含布局与目标文件名。"""
    plan = {}
    num = START_NUM
    for zh, (fname, fid) in DIR_FRAME.items():
        d = os.path.join(SRC, zh)
        fns = sorted(os.listdir(d), key=sort_key)
        imgs = []
        y = Y0
        for fn in fns:
            src = os.path.join(d, fn)
            if not os.path.isfile(src):
                continue
            with Image.open(src) as im:
                nw, nh = im.size
            dh = round(IMG_W * nh / nw)
            ext = os.path.splitext(fn)[1].lower().lstrip(".")
            ext = "jpg" if ext in ("jpeg", "jpg") else ext
            work_num = num
            num += 1
            work_name = f"work-{work_num:03d}-{safe_name(fn)}.{ext}"
            thumb_name = work_name + ".webp"
            imgs.append({
                "src": src,
                "work_name": work_name,
                "thumb_name": thumb_name,
                "name": fn,
                "naturalWidth": nw,
                "naturalHeight": nh,
                "width": IMG_W,
                "height": dh,
                "x": X,
                "y": y,
            })
            y += dh
        frame_h = y + PAD_BOTTOM
        plan[fid] = {"frame_name": fname, "images": imgs, "frame_h": frame_h, "frame_w": FRAME_W}
    return plan


def main():
    plan = build_plan()
    total = 0
    for fid, info in plan.items():
        imgs = info["images"]
        total += len(imgs)
        print(f"\n=== {info['frame_name']} ({fid})  {len(imgs)} 张  画板 h={info['frame_h']}")
        for im in imgs:
            print(f"  y={im['y']:5d} h={im['height']:5d}  {im['naturalWidth']}x{im['naturalHeight']}  {im['name']:18s} -> {im['work_name']}")
    print(f"\n合计 {total} 张")

    if not APPLY:
        print("\n[dry-run] 未写盘。加 --apply 执行复制与写入。")
        return

    os.makedirs(WORKS, exist_ok=True)
    os.makedirs(THUMB, exist_ok=True)

    # 1) 复制原图 + 生成缩略图
    for fid, info in plan.items():
        for im in info["images"]:
            dst = os.path.join(WORKS, im["work_name"])
            shutil.copyfile(im["src"], dst)
            thumb_path = os.path.join(THUMB, im["thumb_name"])
            with Image.open(im["src"]) as pim:
                if pim.mode in ("RGBA", "P", "LA"):
                    pim = pim.convert("RGB")
                w, h = pim.size
                scale = MAX_SIDE / max(w, h)
                if scale < 1:
                    pim = pim.resize((round(w * scale), round(h * scale)), Image.LANCZOS)
                pim.save(thumb_path, "WEBP", quality=QUALITY)

    # 2) 写 JSON，仅改 VIS手册 页
    data = json.load(open(CANVAS, encoding="utf-8"))
    now = int(time.time() * 1000)
    seq = 0
    for page in data["pages"]:
        if page["label"] != "VIS手册":
            continue
        for frame in page["frames"]:
            fid = frame["id"]
            if fid not in plan:
                continue
            info = plan[fid]
            frame["width"] = info["frame_w"]
            frame["height"] = info["frame_h"]
            new_images = []
            for im in info["images"]:
                seq += 1
                img_id = f"img-vis{now}-{seq:03d}-{os.urandom(2).hex()}"
                new_images.append({
                    "id": img_id,
                    "url": f"/works/{im['work_name']}",
                    "thumbnailUrl": f"/works/thumbs/{im['thumb_name']}",
                    "name": im["name"],
                    "uploadedAt": now,
                    "x": im["x"],
                    "y": im["y"],
                    "width": im["width"],
                    "height": im["height"],
                    "naturalWidth": im["naturalWidth"],
                    "naturalHeight": im["naturalHeight"],
                })
            frame["images"] = new_images

    json.dump(data, open(CANVAS, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(f"\n[apply] 已写入 {total} 张到 canvas-data.json")


if __name__ == "__main__":
    main()
