import { ArrowRight, ChevronDown } from "lucide-react";
import { resolveAsset } from "../lib/utils";
import { useMagnet } from "../hooks/useMagnet";

type NavTab = "home" | "about" | "experience" | "portfolio" | "skills" | "contact";

interface HeroSectionProps {
  onTabChange?: (tab: NavTab) => void;
}

// 跑马灯文字条
function MarqueeBanner() {
  const items = [
    `数字媒体艺术`,
    `·`,
    `游戏视觉设计`,
    `·`,
    `GUI Design`,
    `·`,
    `IP Design`,
    `·`,
    `品牌VI`,
    `·`,
    `插画创作`,
    `·`,
    `Brand Design`,
    `·`,
    `Illustration`,
    `·`,
  ];

  return (
    <div className="w-full overflow-hidden border-t border-b border-border py-3 my-0">
      <div className="flex animate-marquee whitespace-nowrap" style={{ width: "max-content" }}>
        {[...items, ...items].map((item, i) => (
          <span
            key={i}
            className="text-xs tracking-widest mx-4 uppercase text-muted-foreground"
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function HeroSection({ onTabChange = () => {} }: HeroSectionProps) {
  // 中央陈字 Logo 的鼠标磁吸：位移作用在内层 wrapper，避免覆盖父级漂浮动效
  const { ref: magnetRef, onMouseMove, onMouseLeave, transition } = useMagnet();

  return (
    <section data-cmp="HeroSection" className="relative min-h-screen flex flex-col overflow-hidden bg-background">
      {/* 背景装饰 - 角落的方括号 */}
      <div className="absolute top-6 right-8 text-border text-4xl font-thin opacity-40 pointer-events-none select-none">┐</div>
      <div className="absolute bottom-24 left-8 text-border text-4xl font-thin opacity-40 pointer-events-none select-none">└</div>

      {/* 主内容区（整块区域为磁吸监听区，上下辐射到标题下方与 Scroll 之间） */}
      <div
        className="mx-auto w-full flex-1 flex flex-col px-10"
        style={{ maxWidth: "var(--page-width)", paddingTop: "calc(var(--nav-height) + 60px)" }}
        onMouseMove={onMouseMove}
        onMouseLeave={onMouseLeave}
      >
        {/* 顶部大标题 */}
        <div className="mb-4 animate-fade-in-up">
          <p className="text-xs tracking-[0.3em] text-muted-foreground uppercase mb-3">
            Personal Portfolio · Collection Of Annual Design Works for 2025
          </p>
          <h1 className="font-display text-[clamp(52px,7vw,96px)] font-bold text-primary leading-none tracking-tight">
            PERSONAL
          </h1>
          <h1 className="font-display text-[clamp(52px,7vw,96px)] font-bold text-primary leading-none tracking-tight">
            PORTFOLIO
            <span className="text-muted-foreground opacity-30">↗︎</span>
          </h1>
        </div>

        {/* 中间区域：左侧文案 + 中间陈字艺术字 + 右侧标语 */}
        <div className="flex items-center justify-between gap-8 flex-1">
          {/* 左侧 */}
          <div className="flex flex-col gap-6 w-72 shrink-0 animate-fade-in-up-delay-1">
            <div>
              <h2 className="text-2xl font-bold text-primary leading-tight mb-1">
                个人作品集
              </h2>
              <p className="text-sm text-muted-foreground">Illustrator / Visual Designer</p>
            </div>
            <div className="divider-gradient w-32" />
            <div className="flex flex-col gap-2">
              {[`主视觉  Key Visual`, `物料  Derivatives`, `插画  Illustration`].map((tag, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-1 h-1 rounded-full bg-muted-foreground opacity-60" />
                  <span className="text-xs text-muted-foreground tracking-wide">{tag}</span>
                </div>
              ))}
            </div>

            {/* CTA 按钮组 */}
            <div className="flex flex-col gap-3 mt-4">
              <button
                onClick={() => onTabChange("portfolio")}
                className="btn-fill-white flex items-center justify-center gap-2 px-6 py-3 rounded-sm text-sm font-medium"
              >
                <span>查看作品集</span>
                <ArrowRight size={15} />
              </button>
              <button
                onClick={() => onTabChange("about")}
                className="btn-outline-white flex items-center justify-center gap-2 px-6 py-3 rounded-sm text-sm text-primary"
              >
                <span>关于我</span>
              </button>
              <button onClick={() => { const link = document.createElement("a"); link.href = resolveAsset("/resume.pdf"); link.download = `陈淇-视觉设计-13682936626.pdf`; link.click(); }} className="btn-outline-white flex items-center justify-center gap-2 px-6 py-3 rounded-sm text-sm text-primary">
                <span>下载简历 PDF</span>
              </button>
            </div>
          </div>

          {/* 中央 Logo：内层 wrapper 承载磁吸位移 */}
          <div
            className="flex-1 min-w-0 flex items-center justify-center animate-float px-2"
          >
            <div
              ref={magnetRef}
              className="flex items-center justify-center"
              style={{
                transition,
                willChange: "transform",
              }}
            >
              <img
                src={resolveAsset("/center-logo.png")}
                alt="陈淇 Quiy Logo"
                className="w-full h-auto max-w-[min(100%,420px)] max-h-[min(42vh,380px)] object-contain select-none pointer-events-none"
                draggable={false}
              />
            </div>
          </div>

          {/* 右侧标语 */}
          <div className="flex flex-col items-end gap-4 w-72 shrink-0 animate-fade-in-up-delay-2">
            <div className="text-right">
              <p className="text-[clamp(20px,2.5vw,32px)] font-bold text-primary leading-tight mb-2">
                用画面把想法变真实
              </p>
              <p className="text-sm text-muted-foreground italic">
                Turn ideas into real visuals with images
              </p>
            </div>
            <div className="divider-gradient w-32" />
            {/* 署名 */}
            <div className="text-right mt-4">
              <p className="text-3xl font-bold text-primary">陈淇</p>
              <p className="text-xs tracking-[0.2em] text-muted-foreground uppercase mt-1">Quiy</p>
            </div>
            {/* 专业标签 */}
            <div className="flex flex-wrap gap-2 justify-end mt-4">
              {[`数字媒体艺术`, `游戏视觉`, `GUI`, `IP`, `品牌VI`, `插画`].map((tag) => (
                <span
                  key={tag}
                  className="text-xs px-3 py-1 border border-border text-muted-foreground rounded-sm"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* 向下滚动提示 */}
        <div className="flex justify-center pb-8 animate-fade-in-up-delay-3">
          <div className="flex flex-col items-center gap-2 text-muted-foreground opacity-50">
            <span className="text-xs tracking-widest uppercase">Scroll</span>
            <ChevronDown size={16} className="animate-bounce" />
          </div>
        </div>
      </div>

      {/* 跑马灯 */}
      <MarqueeBanner />
    </section>
  );
}
