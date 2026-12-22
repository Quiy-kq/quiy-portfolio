import { GraduationCap, Wrench, Sparkles, Phone, Mail, ChevronRight } from "lucide-react";

const coreSkills = [
  `游戏GUI设计 / 界面系统 / 动态交互框架`,
  `主视觉KV / 海报 / 品牌VI全案`,
  `IP形象设计 / 厚涂·扁平·Q版插画`,
  `需求→提案→设计→落地 全流程交付`,
];

const tools = ["PS", "AI", "Procreate", "Figma", "PureRef", "AE", "AIGC"];

const traits = ["二次元深耕", "创新力强", "跨团队协作", "抗压高效"];

export default function AboutSection() {
  return (
    <section
      data-cmp="AboutSection"
      id="about"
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
        Section / About Me
      </div>
      <div className="absolute bottom-12 right-10 text-xs text-muted-foreground tracking-widest uppercase opacity-20 text-right">
        ABOUT · 01
      </div>

      {/* 主内容 */}
      <div className="relative z-10 w-full px-10" style={{ maxWidth: "var(--page-width)" }}>

        {/* 区块标题 */}
        <div className="mb-16 animate-fade-in-up">
          <p className="text-xs tracking-[0.4em] text-muted-foreground uppercase mb-3">About Me · 关于我</p>
          <h2 className="font-display text-[clamp(40px,5vw,72px)] font-bold text-primary leading-none tracking-tight mb-4">
            ABOUT ME
          </h2>
          <div className="divider-gradient w-48" />
        </div>

        {/* 两列布局 */}
        <div className="flex gap-16 items-start animate-fade-in-up-delay-1">

          {/* 左列：学历 + 核心能力 */}
          <div className="flex flex-col gap-10" style={{ flex: "0 0 48%" }}>

            {/* 学历卡片 */}
            <div className="border border-border rounded-sm p-8 card-hover relative overflow-hidden">
              {/* 左侧竖线装饰 */}
              <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-primary opacity-80" />
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 border border-border rounded-sm flex items-center justify-center flex-shrink-0 mt-0.5">
                  <GraduationCap size={18} className="text-muted-foreground" />
                </div>
                <div>
                  <p className="text-xs tracking-[0.3em] text-muted-foreground uppercase mb-2">Education</p>
                  <h3 className="text-lg font-bold text-primary mb-1">广州航海学院</h3>
                  <p className="text-sm text-secondary-foreground mb-1">数字媒体艺术 · 本科</p>
                  <p className="text-xs text-muted-foreground tracking-wider">2022.09 — 2026.06</p>
                </div>
              </div>
            </div>

            {/* 核心能力卡片 */}
            <div className="border border-border rounded-sm p-8 card-hover relative overflow-hidden">
              <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-primary opacity-80" />
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 border border-border rounded-sm flex items-center justify-center flex-shrink-0">
                  <Sparkles size={18} className="text-muted-foreground" />
                </div>
                <div>
                  <p className="text-xs tracking-[0.3em] text-muted-foreground uppercase">Core Abilities</p>
                  <p className="text-sm font-semibold text-primary mt-0.5">核心能力</p>
                </div>
              </div>
              <div className="flex flex-col gap-3">
                {coreSkills.map((skill, i) => (
                  <div key={i} className="flex items-start gap-3 group">
                    <ChevronRight
                      size={14}
                      className="text-muted-foreground mt-0.5 flex-shrink-0 group-hover:text-primary transition-colors duration-200"
                    />
                    <p className="text-sm text-secondary-foreground leading-relaxed">{skill}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 右列：工具 + 特质 + 联系方式 */}
          <div className="flex flex-col gap-10 flex-1">

            {/* 工具栈卡片 */}
            <div className="border border-border rounded-sm p-8 card-hover relative overflow-hidden">
              <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-primary opacity-80" />
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 border border-border rounded-sm flex items-center justify-center flex-shrink-0">
                  <Wrench size={18} className="text-muted-foreground" />
                </div>
                <div>
                  <p className="text-xs tracking-[0.3em] text-muted-foreground uppercase">Tool Stack</p>
                  <p className="text-sm font-semibold text-primary mt-0.5">工具</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                {tools.map((tool) => (
                  <span
                    key={tool}
                    className="text-xs px-4 py-2 border border-border text-muted-foreground rounded-sm tracking-widest uppercase card-hover cursor-default"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>

            {/* 个人特质 */}
            <div className="border border-border rounded-sm p-8 card-hover relative overflow-hidden">
              <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-primary opacity-80" />
              <p className="text-xs tracking-[0.3em] text-muted-foreground uppercase mb-5">Traits · 个人特质</p>
              <div className="flex flex-wrap gap-3">
                {traits.map((trait, i) => (
                  <div key={i} className="flex items-center gap-2 px-4 py-2 border border-border rounded-sm">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary opacity-70" />
                    <span className="text-sm text-accent-foreground">{trait}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 联系方式 */}
            <div className="border border-border rounded-sm p-8 card-hover relative overflow-hidden">
              <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-primary opacity-80" />
              <p className="text-xs tracking-[0.3em] text-muted-foreground uppercase mb-6">Contact · 联系方式</p>
              <div className="flex flex-col gap-4">
                <a
                  href="tel:13682936626"
                  className="flex items-center gap-4 group cursor-pointer"
                >
                  <div className="w-9 h-9 border border-border rounded-sm flex items-center justify-center flex-shrink-0 group-hover:border-primary transition-colors duration-200">
                    <Phone size={15} className="text-muted-foreground group-hover:text-primary transition-colors duration-200" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground tracking-wider mb-0.5">Phone</p>
                    <p className="text-sm text-primary font-medium tracking-wider">136 8293 6626</p>
                  </div>
                </a>
                <div className="divider-gradient w-full" />
                <a
                  href="mailto:quiy_kq@163.com"
                  className="flex items-center gap-4 group cursor-pointer"
                >
                  <div className="w-9 h-9 border border-border rounded-sm flex items-center justify-center flex-shrink-0 group-hover:border-primary transition-colors duration-200">
                    <Mail size={15} className="text-muted-foreground group-hover:text-primary transition-colors duration-200" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground tracking-wider mb-0.5">Email</p>
                    <p className="text-sm text-primary font-medium">quiy_kq@163.com</p>
                  </div>
                </a>
              </div>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}
