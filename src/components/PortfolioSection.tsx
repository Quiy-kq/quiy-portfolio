import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ArrowUpRight, ChevronUp, ChevronDown } from "lucide-react";

// ─── 数据定义 ─────────────────────────────────────────────────────────────────

interface WorkItem {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  size: "tall" | "wide" | "square"; // 用于错位布局
}

export interface Category {
  id: string;
  index: string;   // "01" / "02" 等
  label: string;
  labelEn: string;
  desc: string;
  items: WorkItem[];
}

export const CATEGORIES: Category[] = [
  {
    id: "BW2026",
    index: "01",
    label: "BW2026",
    labelEn: "BW2026 Exhibition Visual Design",
    desc: "游戏运营视觉活动 · 展会主视觉",
    items: [
      { id: "ao1", title: "活动主视觉", subtitle: "BW2026 展会主视觉", tag: "Exhibition Visual", size: "tall" },
      { id: "ao2", title: "活动通知", subtitle: "活动通知 / 海报设计", tag: "Notification Poster", size: "square" },
      { id: "ao3", title: "展会视觉", subtitle: "展位布置 / 舞台视觉系统", tag: "Exhibition", size: "square" },
      { id: "ao4", title: "宣传物料", subtitle: "周边 / 印刷品 / 宣传物料套装", tag: "Print", size: "wide" },
      { id: "ao5", title: "海报长图", subtitle: "社媒推广 / 宣传长图设计", tag: "Poster", size: "tall" },
    ],
  },
  {
    id: "Aomi",
    index: "02",
    label: "奥秘计划",
    labelEn: "Aomi Project Visual Design",
    desc: "百奥企业文化活动 · 应届生活动视觉设计",
    items: [
      { id: "bw1", title: "活动主视觉", subtitle: "应届生活动主视觉设计", tag: "Event Visual", size: "tall" },
      { id: "bw2", title: "展会视觉", subtitle: "展位 / 舞台视觉系统", tag: "Exhibition", size: "wide" },
      { id: "bw3", title: "宣传物料", subtitle: "周边 / 印刷品 / 展板", tag: "Print", size: "square" },
      { id: "bw4", title: "数字媒体", subtitle: "社媒推广 / H5长图", tag: "Digital", size: "square" },
    ],
  },
  {
    id: "MaojuVis",
    index: "03",
    label: "VIS手册",
    labelEn: "MAOJU VISUAL IDENTITY SYSTEM",
    desc: "猫居品牌视觉识别系统 · 品牌应用",
    items: [
      { id: "mv1", title: "视觉系统", subtitle: "品牌标志 / 标准字 / 标准色", tag: "Visual System", size: "tall" },
      { id: "mv2", title: "品牌文化", subtitle: "品牌理念 / 设计内涵", tag: "Brand Culture", size: "square" },
      { id: "mv3", title: "应用系统", subtitle: "名片 / 办公物料 / 周边应用", tag: "Application System", size: "square" },
      { id: "mv4", title: "品牌空间", subtitle: "门店 / 展厅 / 空间视觉", tag: "Brand Space", size: "wide" },
    ],
  },
  {
    id: "poster",
    index: "04",
    label: "平面版式",
    labelEn: "Poster / Materials",
    desc: "字体 · 公告 · 网页 · 短漫 · H5长图",
    items: [
      { id: "p1", title: "字体设计", subtitle: "活动主题字体设计", tag: "Event", size: "tall" },
      { id: "p2", title: "版式公告", subtitle: "活动公告版式设计", tag: "Announcement", size: "square" },
      { id: "p3", title: "活动网页", subtitle: "问卷调查 / 活动报名网页", tag: "Website", size: "wide" },
      { id: "p4", title: "主题短漫", subtitle: "主题短漫创作", tag: "Short Comic", size: "tall" },
      { id: "p5", title: "H5长图", subtitle: "H5长图设计 / 活动总结长图", tag: "H5", size: "square" },
    ],
  },
  {
    id: "illustration",
    index: "05",
    label: "插画设计",
    labelEn: "Illustration",
    desc: "厚涂 · 扁平 · Q版 · 商业插画定制",
    items: [
      { id: "ill1", title: "厚涂插画", subtitle: "写实油画风格人物创作", tag: "Impasto", size: "tall" },
      { id: "ill2", title: "扁平插图", subtitle: "商业扁平风格插画", tag: "Flat Illustration", size: "wide" },
      { id: "ill4", title: "日常练习", subtitle: "厚涂速涂 / 油画风小猫", tag: "Daily Practice", size: "square" },
    ],
  },
  {
    id: "AIGC",
    index: "06",
    label: "AIGC",
    labelEn: "AIGC Design",
    desc: "AIGC辅助设计 · 美术创作 · 写实风景",
    items: [
      { id: "ip1", title: "游戏美术", subtitle: "场景概念原画", tag: "Game Art", size: "tall" },
      { id: "ip2", title: "创意插画", subtitle: "3D渲染 / 氛围场景", tag: "Illustration", size: "wide" },
    ],
  },
];

// ─── 噪点纹理 SVG ─────────────────────────────────────────────────────────────

function NoiseTexture() {
  return (
    <svg
      className="absolute inset-0 w-full h-full opacity-[0.03] pointer-events-none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <filter id="noise-filter">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="4" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#noise-filter)" />
    </svg>
  );
}

// ─── 作品卡片 ─────────────────────────────────────────────────────────────────

interface WorkCardProps {
  item: WorkItem;
  index: number;
  catIndex: number;
  categoryId: string;
  frameIndex: number;
  navigate: ReturnType<typeof useNavigate>;
}

function WorkCard({ item, index, catIndex, categoryId, frameIndex, navigate }: WorkCardProps) {
  const [hovered, setHovered] = useState(false);

  // Frame ID 格式与 canvasTypes.ts 中 generateCanvasPages 保持一致
  const frameId = `${categoryId}-frame-${frameIndex}`;

  const handleClick = () => {
    navigate(`/canvas?page=canvas-${catIndex}&frame=${frameId}`);
  };

  // 不同尺寸对应不同高度
  const heightMap: Record<WorkItem["size"], number> = {
    tall: 320,
    wide: 180,
    square: 240,
  };
  const h = heightMap[item.size];

  // 奇偶交替微偏移，制造错位感
  const nudge = index % 2 === 0 ? 0 : 16;

  return (
    <div
      data-cmp="WorkCard"
      className="relative cursor-pointer overflow-hidden bg-card border border-border"
      onClick={handleClick}
      style={{
        height: `${h}px`,
        marginTop: `${nudge}px`,
        borderRadius: "2px",
        transition: "border-color 0.3s ease, transform 0.35s cubic-bezier(0.34,1.36,0.64,1)",
        transform: hovered ? "translateY(-6px)" : "translateY(0)",
        animationDelay: `${index * 70}ms`,
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* 微格纹背景 */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(var(--border) 1px, transparent 1px),
            linear-gradient(90deg, var(--border) 1px, transparent 1px)
          `,
          backgroundSize: "32px 32px",
          opacity: 0.6,
        }}
      />

      {/* hover 时亮线扫过 */}
      {hovered && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `linear-gradient(135deg, transparent 30%, var(--accent) 50%, transparent 70%)`,
            opacity: 0.25,
          }}
        />
      )}

      {/* 序号 */}
      <div
        className="absolute top-3 right-4 font-display text-muted-foreground opacity-20"
        style={{ fontSize: "11px", letterSpacing: "0.15em" }}
      >
        {catIndex + 1}.{String(index + 1).padStart(2, "0")}
      </div>

      {/* 标签角标 */}
      <div className="absolute top-3 left-3">
        <span
          className="text-muted-foreground border border-border uppercase"
          style={{ fontSize: "9px", letterSpacing: "0.2em", padding: "2px 7px" }}
        >
          {item.tag}
        </span>
      </div>

      {/* 中央大字占位圆 */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div
          style={{
            width: `${Math.min(h * 0.45, 100)}px`,
            height: `${Math.min(h * 0.45, 100)}px`,
            borderRadius: "50%",
            border: "1px solid var(--border)",
            opacity: hovered ? 0.25 : 0.12,
            transition: "opacity 0.3s ease, transform 0.3s ease",
            transform: hovered ? "scale(1.1)" : "scale(1)",
          }}
        />
      </div>

      {/* 底部信息条 */}
      <div
        className="absolute bottom-0 left-0 right-0 border-t border-border px-4 py-3"
        style={{
          background: hovered ? `var(--accent)` : `var(--card)`,
          transition: "background 0.3s ease",
        }}
      >
        <p style={{ fontSize: "10px", color: "var(--muted-foreground)", marginBottom: "2px", letterSpacing: "0.05em" }}>
          {item.subtitle}
        </p>
        <p
          className="font-display text-primary leading-tight"
          style={{ fontSize: "13px", fontWeight: 600 }}
        >
          {item.title}
        </p>
      </div>

      {/* hover 右上角箭头 */}
      {hovered && (
        <div className="absolute bottom-3 right-3 text-primary opacity-60">
          <ArrowUpRight size={14} />
        </div>
      )}
    </div>
  );
}

// ─── 横线装饰 ─────────────────────────────────────────────────────────────────

function RuleLine({ vertical = false, length = 80, opacity = 0.2 }: { vertical?: boolean; length?: number; opacity?: number }) {
  return (
    <div
      style={{
        width: vertical ? "1px" : `${length}px`,
        height: vertical ? `${length}px` : "1px",
        background: `var(--foreground)`,
        opacity,
        flexShrink: 0,
      }}
    />
  );
}

// ─── 主组件 ───────────────────────────────────────────────────────────────────

export default function PortfolioSection() {
  const navigate = useNavigate();
  const [activeIndex, setActiveIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState(0);
  const [animDir, setAnimDir] = useState<"up" | "down">("down");
  const [animKey, setAnimKey] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const autoRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const total = CATEGORIES.length;
  const active = CATEGORIES[activeIndex];

  // 自动轮播
  const resetAuto = () => {
    if (autoRef.current) clearTimeout(autoRef.current);
    autoRef.current = setTimeout(() => {
      goTo((activeIndex + 1) % total, "down");
    }, 5000);
  };

  useEffect(() => {
    resetAuto();
    return () => { if (autoRef.current) clearTimeout(autoRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex]);

  const goTo = (idx: number, dir: "up" | "down") => {
    if (idx === activeIndex || isTransitioning) return;
    setAnimDir(dir);
    setPrevIndex(activeIndex);
    setIsTransitioning(true);
    setActiveIndex(idx);
    setAnimKey((k) => k + 1);
    setTimeout(() => setIsTransitioning(false), 500);
    console.log(`[Portfolio] switched to: ${CATEGORIES[idx].label}`);
    resetAuto();
  };

  const handleNavClick = (idx: number) => {
    goTo(idx, idx > activeIndex ? "down" : "up");
  };

  // 计算卡片分布：将 items 分配到两列
  const col1Items = active.items.filter((_, i) => i % 2 === 0);
  const col2Items = active.items.filter((_, i) => i % 2 === 1);

  return (
    <section
      data-cmp="PortfolioSection"
      className="relative bg-background overflow-hidden"
      style={{ minHeight: "100vh" }}
    >
      <NoiseTexture />

      {/* ── 顶部标题带 ─────────────────────────────── */}
      <div
        className="relative z-10 flex items-center gap-6 px-12"
        style={{ paddingTop: "72px", paddingBottom: "0" }}
      >
        <RuleLine length={48} opacity={0.18} />
        <div className="flex items-baseline gap-4">
          <span
            className="font-display text-muted-foreground uppercase"
            style={{ fontSize: "10px", letterSpacing: "0.5em" }}
          >
            Works
          </span>
          <h2 className="font-display text-primary" style={{ fontSize: "42px", fontWeight: 700, lineHeight: 1.05, letterSpacing: "-0.02em" }}>
            作品集
          </h2>
          <span className="font-display text-muted-foreground" style={{ fontSize: "13px", letterSpacing: "0.1em" }}>
            · PORTFOLIO ·
          </span>
        </div>
        <RuleLine length={9999} opacity={0.1} />
        <span className="text-muted-foreground flex-shrink-0" style={{ fontSize: "11px", letterSpacing: "0.2em" }}>
          {active.index} / {String(total).padStart(2, "0")}
        </span>
      </div>

      {/* ── 主体 ───────────────────────────────────── */}
      <div
        className="relative z-10 flex"
        style={{ minHeight: "calc(100vh - 130px)", paddingTop: "32px" }}
      >

        {/* ── 左侧：巨型序号 + 分类标题 ────────────── */}
        <div
          className="flex flex-col justify-between"
          style={{ width: "380px", flexShrink: 0, paddingLeft: "48px", paddingBottom: "60px" }}
        >
          {/* 巨型序号 */}
          <div>
            <div
              className="font-display text-foreground leading-none select-none"
              style={{
                fontSize: "200px",
                fontWeight: 700,
                opacity: 0.04,
                lineHeight: 0.85,
                letterSpacing: "-0.04em",
                pointerEvents: "none",
                userSelect: "none",
              }}
            >
              {active.index}
            </div>

            {/* 向左覆盖在序号上的标题 */}
            <div
              className="relative"
              style={{ marginTop: "-80px" }}
              key={`title-${animKey}`}
            >
              <div
                style={{
                  animation: `slideInLeft 0.5s cubic-bezier(0.22,1,0.36,1) both`,
                }}
              >
                <p
                  className="text-muted-foreground uppercase"
                  style={{ fontSize: "10px", letterSpacing: "0.5em", marginBottom: "10px" }}
                >
                  {active.labelEn}
                </p>
                <h3
                  className="font-display text-primary leading-tight"
                  style={{ fontSize: "clamp(28px, 3vw, 42px)", fontWeight: 700, letterSpacing: "-0.02em" }}
                >
                  {active.label}
                </h3>
                <p className="text-muted-foreground mt-3" style={{ fontSize: "12px", lineHeight: 1.7, maxWidth: "240px" }}>
                  {active.desc}
                </p>
              </div>
            </div>

            {/* 分隔线 */}
            <div className="flex items-center gap-3 mt-8">
              <RuleLine length={24} opacity={0.3} />
              <span className="text-muted-foreground" style={{ fontSize: "10px", letterSpacing: "0.3em" }}>
                SELECTED WORKS
              </span>
            </div>

            {/* 作品数量 */}
            <div className="mt-4">
              <span
                className="font-display text-muted-foreground"
                style={{ fontSize: "52px", fontWeight: 700, opacity: 0.15, lineHeight: 1 }}
              >
                {String(active.items.length).padStart(2, "0")}
              </span>
              <span className="text-muted-foreground ml-2" style={{ fontSize: "11px", letterSpacing: "0.2em" }}>
                works
              </span>
            </div>
          </div>

          {/* 查看全部按钮 */}
          <div>
            <button
              className="btn-outline-white flex items-center gap-3 px-5 py-3 text-primary"
              style={{ fontSize: "12px", letterSpacing: "0.12em", borderRadius: "2px" }}
              onClick={() => navigate("/canvas")}
            >
              <span>VIEW ALL WORKS</span>
              <ArrowRight size={13} />
            </button>

            {/* 底部版权装饰 */}
            <p className="text-muted-foreground mt-6" style={{ fontSize: "10px", letterSpacing: "0.3em", opacity: 0.4 }}>
              © 2025 QIUY.CHEN
            </p>
          </div>
        </div>

        {/* ── 中间：作品卡片区域 ───────────────────── */}
        <div
          className="flex-1 relative overflow-hidden"
          style={{ paddingLeft: "40px", paddingRight: "32px", paddingBottom: "60px" }}
        >
          {/* 上方横线 */}
          <div className="divider-gradient mb-6" />

          {/* 卡片两列 Flex */}
          <div
            className="flex gap-5"
            key={animKey}
            style={{
              animation: `cardsSlideIn 0.5s cubic-bezier(0.22,1,0.36,1) both`,
            }}
          >
            {/* 列1 */}
            <div className="flex flex-col gap-5" style={{ flex: "1 1 0" }}>
              {col1Items.map((item) => {
                const frameIndex = active.items.indexOf(item);
                return (
                  <WorkCard
                    key={item.id}
                    item={item}
                    index={frameIndex}
                    catIndex={activeIndex}
                    categoryId={active.id}
                    frameIndex={frameIndex}
                    navigate={navigate}
                  />
                );
              })}
            </div>
            {/* 列2 */}
            <div className="flex flex-col gap-5" style={{ flex: "1 1 0", paddingTop: "40px" }}>
              {col2Items.map((item) => {
                const frameIndex = active.items.indexOf(item);
                return (
                  <WorkCard
                    key={item.id}
                    item={item}
                    index={frameIndex}
                    catIndex={activeIndex}
                    categoryId={active.id}
                    frameIndex={frameIndex}
                    navigate={navigate}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* ── 右侧：垂直导航条 ─────────────────────── */}
        <div
          className="flex flex-col items-center justify-center"
          style={{ width: "100px", flexShrink: 0, paddingRight: "24px", gap: "0" }}
        >
          {/* 上方装饰线 */}
          <RuleLine vertical length={40} opacity={0.15} />

          {/* 向上切换箭头（呼吸特效，循环切到上一小页） */}
          <button
            onClick={() => handleNavClick((activeIndex - 1 + total) % total)}
            aria-label="上一页"
            className="breathe-arrow"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: "10px 0 2px",
              color: "#ffffff",
            }}
          >
            <ChevronUp size={24} strokeWidth={1.5} />
          </button>

          {/* 分类导航 */}
          <div className="flex flex-col items-center" style={{ gap: "0" }}>
            {CATEGORIES.map((cat, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={cat.id}
                  onClick={() => handleNavClick(idx)}
                  className="relative flex flex-col items-center transition-all"
                  style={{
                    padding: "16px 8px",
                    cursor: "pointer",
                    background: "none",
                    border: "none",
                  }}
                  aria-label={cat.label}
                >
                  {/* 序号 */}
                  <span
                    className="font-display"
                    style={{
                      fontSize: isActive ? "19px" : "13px",
                      fontWeight: isActive ? 700 : 400,
                      color: isActive ? "var(--foreground)" : "var(--muted-foreground)",
                      opacity: isActive ? 1 : 0.45,
                      transition: "all 0.3s ease",
                      letterSpacing: "0.1em",
                    }}
                  >
                    {cat.index}
                  </span>

                  {/* 激活指示线 */}
                  {isActive && (
                    <div
                      style={{
                        width: "26px",
                        height: "1px",
                        background: "var(--foreground)",
                        marginTop: "6px",
                        borderRadius: "1px",
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* 向下切换箭头（呼吸特效，循环切到下一小页） */}
          <button
            onClick={() => handleNavClick((activeIndex + 1) % total)}
            aria-label="下一页"
            className="breathe-arrow"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: "2px 0 10px",
              color: "#ffffff",
            }}
          >
            <ChevronDown size={24} strokeWidth={1.5} />
          </button>

          {/* 下方装饰线 */}
          <RuleLine vertical length={40} opacity={0.15} />

          {/* 竖排文字 */}
          <div
            className="text-muted-foreground"
            style={{
              fontSize: "9px",
              letterSpacing: "0.4em",
              writingMode: "vertical-rl",
              textOrientation: "mixed",
              marginTop: "16px",
              opacity: 0.3,
            }}
          >
            SCROLL TO EXPLORE
          </div>
        </div>
      </div>

      {/* ── 底部装饰 ──────────────────────────────── */}
      <div className="absolute bottom-0 left-0 right-0 z-10">
        <div className="divider-gradient" style={{ opacity: 0.4 }} />
      </div>

      {/* ── 背景大字水印 ──────────────────────────── */}
      <div
        className="absolute pointer-events-none select-none"
        style={{
          bottom: "-20px",
          right: "80px",
          fontSize: "220px",
          fontWeight: 700,
          fontFamily: `-apple-system, "PingFang SC", "Microsoft YaHei", "Segoe UI", Roboto, sans-serif`,
          color: "var(--foreground)",
          opacity: 0.025,
          letterSpacing: "-0.05em",
          lineHeight: 1,
          userSelect: "none",
          zIndex: 1,
        }}
      >
        WORKS
      </div>

      {/* ── 自定义动画 keyframes ─────────────────────
           在 index.css 定义更合适，但这里用 style 标签注入作为后备 */}
      <style>{`
        @keyframes slideInLeft {
          from { opacity: 0; transform: translateX(-28px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes cardsSlideIn {
          from { opacity: 0; transform: translateY(24px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </section>
  );
}
