import { useState, useRef, useEffect } from "react";
import { Layers, Pen, Zap, Sparkles } from "lucide-react";

type SkillItem = {
  name: string;
  level: number; // 0~100
};

type SkillCategory = {
  id: string;
  labelZh: string;
  labelEn: string;
  icon: React.ReactNode;
  skills: SkillItem[];
};

const categories: SkillCategory[] = [
  {
    id: "software",
    labelZh: "设计软件",
    labelEn: "Design Software",
    icon: <Layers size={18} />,
    skills: [
      { name: "Photoshop", level: 95 },
      { name: "Illustrator", level: 90 },
      { name: "Figma", level: 88 },
      { name: "Procreate", level: 75 },
    ],
  },
  {
    id: "drawing",
    labelZh: "绘画与创作",
    labelEn: "Drawing & Creation",
    icon: <Pen size={18} />,
    skills: [
      { name: "厚涂插画", level: 92 },
      { name: "Q版角色", level: 88 },
      { name: "扁平插画", level: 90 },
      { name: "CG插画", level: 85 },
    ],
  },
  {
    id: "motion",
    labelZh: "AI辅助工具",
    labelEn: "AI assistant tool",
    icon: <Zap size={18} />,
    skills: [
      { name: "Gemini", level: 92 },
      { name: "Midjourney", level: 75 },
      { name: "ChatGPT", level: 88 },
      { name: "Grok", level: 70 },
    ],
  },
  {
    id: "other",
    labelZh: "其他能力",
    labelEn: "Other Abilities",
    icon: <Sparkles size={18} />,
    skills: [
      { name: "动效与剪辑", level: 90 },
      { name: "游戏GUI系统", level: 88 },
      { name: "IP设计", level: 86 },
      { name: "品牌VI全案", level: 85 },
    ],
  },
];

// 将0~100的进度转为描述文字
function levelLabel(level: number): string {
  if (level >= 90) return `Expert`;
  if (level >= 80) return `Proficient`;
  if (level >= 70) return `Skilled`;
  return `Familiar`;
}

/**
 * 可拖拽技能进度条：拖动时填充、圆点、百分比实时跟随；松手后缓慢回弹到原始数值。
 */
function SkillBar({ skill, idx }: { skill: SkillItem; idx: number }) {
  const base = skill.level;
  const [display, setDisplay] = useState(base);
  const [dragging, setDragging] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const displayRef = useRef(base);
  const rafRef = useRef<number | null>(null);
  const bounceDuration = 2000; // 与“陈”字回位速度一致

  const updateDisplay = (v: number) => {
    const clamped = Math.max(0, Math.min(100, v));
    displayRef.current = clamped;
    setDisplay(clamped);
  };

  const updateFromPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    updateDisplay(pct);
  };

  const handleDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setDragging(true);
    trackRef.current?.setPointerCapture(e.pointerId);
    updateFromPointer(e);
  };

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging) updateFromPointer(e);
  };

  const handleUp = () => {
    setDragging(false);
    // 松手后缓慢回弹回原始数值，条、圆点、百分比、标签一起平滑过渡
    const startVal = displayRef.current;
    const startTime = performance.now();
    const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / bounceDuration);
      updateDisplay(startVal + (base - startVal) * easeOut(t));
      if (t < 1) rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <>
      {/* 技能名 + 等级 + 数值 */}
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-3">
          <span
            className="text-xs text-muted-foreground font-mono opacity-40"
            style={{ minWidth: "20px" }}
          >
            {String(idx + 1).padStart(2, "0")}
          </span>
          <span className="text-sm font-medium text-primary tracking-wide group-hover:text-accent-foreground transition-colors duration-200">
            {skill.name}
          </span>
          <span className="text-xs px-2 py-0.5 border border-border text-muted-foreground rounded-sm tracking-widest uppercase">
            {levelLabel(display)}
          </span>
        </div>
        <span className="text-xs font-mono text-muted-foreground group-hover:text-primary transition-colors duration-200">
          {Math.round(display)}%
        </span>
      </div>

      {/* 进度条轨道（可拖拽） */}
      <div
        ref={trackRef}
        className="relative h-px bg-border overflow-visible"
        style={{ cursor: dragging ? "grabbing" : "grab", touchAction: "none" }}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
      >
        {/* 发光进度条 */}
        <div
          className="absolute top-0 left-0 h-full"
          style={{
            width: `${display}%`,
            background: `linear-gradient(90deg, var(--muted-foreground), var(--primary))`,
            transition: "none",
          }}
        />
        {/* 端点圆点 */}
        <div
          className="absolute top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-primary border border-background"
          style={{
            left: `calc(${display}% - 4px)`,
            transition: "none",
          }}
        />
      </div>
    </>
  );
}

export default function SkillsSection() {
  const [activeCategory, setActiveCategory] = useState<string>("software");
  const [hoveredSkill, setHoveredSkill] = useState<string | null>(null);

  const current = categories.find((c) => c.id === activeCategory) ?? categories[0];

  console.log(`[SkillsSection] activeCategory: ${activeCategory}, hoveredSkill: ${hoveredSkill}`);

  return (
    <section
      data-cmp="SkillsSection"
      id="skills"
      className="relative min-h-screen flex items-center justify-center overflow-hidden bg-background py-28"
    >
      {/* 背景网格装饰 */}
      <div
        className="absolute inset-0 opacity-5 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(var(--foreground) 1px, transparent 1px),
            linear-gradient(90deg, var(--foreground) 1px, transparent 1px)
          `,
          backgroundSize: "80px 80px",
        }}
      />

      {/* 角落标记 */}
      <div className="absolute top-12 left-10 text-xs text-muted-foreground tracking-widest uppercase opacity-20">
        Section / Skills
      </div>
      <div className="absolute bottom-12 right-10 text-xs text-muted-foreground tracking-widest uppercase opacity-20 text-right">
        SKILLS · 04
      </div>

      {/* 主内容 */}
      <div className="relative z-10 w-full px-10" style={{ maxWidth: "var(--page-width)" }}>

        {/* 区块标题 */}
        <div className="mb-16 animate-fade-in-up">
          <p className="text-xs tracking-[0.4em] text-muted-foreground uppercase mb-3">
            Skills · 技能
          </p>
          <h2 className="font-display text-[clamp(40px,5vw,72px)] font-bold text-primary leading-none tracking-tight mb-4">
            SKILLS
          </h2>
          <div className="divider-gradient w-48" />
        </div>

        {/* 分类 Tab 切换 */}
        <div className="flex items-center gap-3 mb-14 animate-fade-in-up-delay-1 flex-wrap">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                setActiveCategory(cat.id);
                console.log(`[SkillsSection] category clicked: ${cat.id}`);
              }}
              className={`flex items-center gap-2 px-5 py-2.5 border rounded-sm text-sm tracking-wider uppercase transition-all duration-300 ${
                activeCategory === cat.id
                  ? `border-primary text-primary bg-accent`
                  : `border-border text-muted-foreground hover:border-accent-foreground hover:text-accent-foreground`
              }`}
            >
              <span className={activeCategory === cat.id ? `text-primary` : `text-muted-foreground`}>
                {cat.icon}
              </span>
              <span>{cat.labelZh}</span>
            </button>
          ))}
          <div className="flex-1 divider-gradient" />
          <span className="text-xs text-muted-foreground tracking-widest uppercase">
            {current.labelEn}
          </span>
        </div>

        {/* 双栏布局：左侧技能条 + 右侧详情 */}
        <div className="flex gap-10 animate-fade-in-up-delay-2">

          {/* 左栏：技能进度条列表 */}
          <div className="flex flex-col gap-6" style={{ flex: "0 0 55%" }}>
            {current.skills.map((skill, idx) => (
              <div
                key={`${activeCategory}-${skill.name}`}
                className="group cursor-default"
                onMouseEnter={() => setHoveredSkill(skill.name)}
                onMouseLeave={() => setHoveredSkill(null)}
              >
                <SkillBar skill={skill} idx={idx} />
              </div>
            ))}
          </div>

          {/* 右栏：当前分类详情卡片 */}
          <div className="flex-1 flex flex-col gap-6">
            {/* 分类大标题卡 */}
            <div className="border border-border rounded-sm p-8 card-hover relative overflow-hidden">
              <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-primary opacity-60" />
              <div className="flex items-center gap-4 mb-4">
                <div className="w-10 h-10 border border-border rounded-sm flex items-center justify-center text-muted-foreground">
                  {current.icon}
                </div>
                <div>
                  <p className="text-xs tracking-[0.35em] text-muted-foreground uppercase mb-0.5">
                    {current.labelEn}
                  </p>
                  <h3 className="text-xl font-bold text-primary tracking-wide">
                    {current.labelZh}
                  </h3>
                </div>
              </div>
              <div className="divider-gradient w-full mb-4" />
              {/* 技能 Tag 流 */}
              <div className="flex flex-wrap gap-2">
                {current.skills.map((skill) => (
                  <span
                    key={skill.name}
                    className={`text-xs px-4 py-1.5 border rounded-sm tracking-wider transition-all duration-200 ${
                      hoveredSkill === skill.name
                        ? `border-primary text-primary bg-accent`
                        : `border-border text-muted-foreground`
                    }`}
                  >
                    {skill.name}
                  </span>
                ))}
              </div>
            </div>

            {/* 概览数据小卡片行 */}
            <div className="flex gap-4">
              <div className="flex-1 border border-border rounded-sm p-5 card-hover text-center relative overflow-hidden">
                <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-primary opacity-30" />
                <p className="font-display text-3xl font-bold text-primary mb-1 tracking-tight">
                  {current.skills.length}
                </p>
                <p className="text-xs text-secondary-foreground mb-0.5">技能项</p>
                <p className="text-xs text-muted-foreground tracking-widest uppercase">Tools</p>
              </div>
              <div className="flex-1 border border-border rounded-sm p-5 card-hover text-center relative overflow-hidden">
                <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-primary opacity-30" />
                <p className="font-display text-3xl font-bold text-primary mb-1 tracking-tight">
                  {Math.round(
                    current.skills.reduce((acc, s) => acc + s.level, 0) / current.skills.length
                  )}%
                </p>
                <p className="text-xs text-secondary-foreground mb-0.5">平均熟练度</p>
                <p className="text-xs text-muted-foreground tracking-widest uppercase">Avg Level</p>
              </div>
              <div className="flex-1 border border-border rounded-sm p-5 card-hover text-center relative overflow-hidden">
                <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-primary opacity-30" />
                <p className="font-display text-3xl font-bold text-primary mb-1 tracking-tight">
                  {current.skills.filter((s) => s.level >= 90).length}
                </p>
                <p className="text-xs text-secondary-foreground mb-0.5">Expert 级</p>
                <p className="text-xs text-muted-foreground tracking-widest uppercase">Expert</p>
              </div>
            </div>
          </div>
        </div>

        {/* 底部全局统计 */}
        <div className="mt-16 animate-fade-in-up-delay-3">
          <div className="divider-gradient w-full mb-10" />
          <div className="flex items-stretch gap-8 justify-center">
            {[
              {
                num: `${categories.reduce((acc, c) => acc + c.skills.length, 0)}+`,
                label: `掌握技能总数`,
                sublabel: `Total Skills`,
              },
              {
                num: `4`,
                label: `能力维度`,
                sublabel: `Dimensions`,
              },
              {
                num: `${Math.round(
                  categories
                    .flatMap((c) => c.skills)
                    .reduce((acc, s) => acc + s.level, 0) /
                    categories.flatMap((c) => c.skills).length
                )}%`,
                label: `综合平均熟练度`,
                sublabel: `Overall Avg`,
              },
              {
                num: `3+`,
                label: `年实战经验`,
                sublabel: `Years Exp`,
              },
            ].map((stat, i) => (
              <div
                key={i}
                className="flex-1 border border-border rounded-sm p-6 card-hover text-center relative overflow-hidden"
              >
                <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-primary opacity-30" />
                <p className="font-display text-3xl font-bold text-primary mb-1 tracking-tight">
                  {stat.num}
                </p>
                <p className="text-xs text-secondary-foreground mb-0.5">{stat.label}</p>
                <p className="text-xs text-muted-foreground tracking-widest uppercase">
                  {stat.sublabel}
                </p>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
