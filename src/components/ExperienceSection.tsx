import { Briefcase, Users, ChevronRight, Building2 } from "lucide-react";

type ExperienceItem = {
  period: string;
  company: string;
  role: string;
  type: "internship" | "campus";
  highlights: string[];
};

const experiences: ExperienceItem[] = [
  {
    period: `2025.09 — 2026.08`,
    company: `腾讯北极光旗下 SGRA Studio`,
    role: `平面创意设计师`,
    type: "internship",
    highlights: [
      `游戏视觉体系：参与版本活动、节日运营、品牌联名主视觉设计`,
      `多端物料落地：活动KV、海报、官网素材，保障视觉风格统一与传播效果`,
      `流程与创新：对接供应商，同时用AI辅助设计，探索提效工作流`,
    ],
  },
  {
    period: `2025.04 — 2025.08`,
    company: `百奥家庭互动（广州百田）`,
    role: `视觉设计师`,
    type: "internship",
    highlights: [
      `品牌视觉设计：负责企业内部文化宣传、活动物料平面设计，提升活动氛围`,
      `线上/线下物料：LOGO、VI系统、产品包装、宣传画册、活动KV等全案`,
      `团队协作：与市场/产品/开发紧密配合，完成「需求-提案-交付」全流程`,
    ],
  },
  {
    period: `2022.09 — 2026.06`,
    company: `广州航海学院`,
    role: `校园项目组 组长`,
    type: "campus",
    highlights: [
      `工作室项目组长，统筹展览策划与视觉定调，累计参观人数破万人`,
      `负责主视觉承接、设计分工、方向把控，主导校园宣传物料设计`,
      `运营自媒体账号，单条内容播放量1.6w+、点赞3k+，转化率达19.1%`,
    ],
  },
];

export default function ExperienceSection() {
  return (
    <section
      data-cmp="ExperienceSection"
      id="experience"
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
        Section / Experience
      </div>
      <div className="absolute bottom-12 right-10 text-xs text-muted-foreground tracking-widest uppercase opacity-20 text-right">
        EXPERIENCE · 02
      </div>

      {/* 主内容 */}
      <div className="relative z-10 w-full px-10" style={{ maxWidth: "var(--page-width)" }}>

        {/* 区块标题 */}
        <div className="mb-16 animate-fade-in-up">
          <p className="text-xs tracking-[0.4em] text-muted-foreground uppercase mb-3">
            Experience · 经历
          </p>
          <h2 className="font-display text-[clamp(40px,5vw,72px)] font-bold text-primary leading-none tracking-tight mb-4">
            EXPERIENCE
          </h2>
          <div className="divider-gradient w-48" />
        </div>

        {/* 副标题行 */}
        <div className="flex items-center gap-4 mb-12 animate-fade-in-up-delay-1">
          <span className="text-sm text-muted-foreground tracking-widest uppercase">
            实习 &amp; 经历
          </span>
          <div className="flex-1 divider-gradient" />
          <span className="text-xs text-muted-foreground tracking-widest uppercase">
            Internship &amp; Campus
          </span>
        </div>

        {/* 时间线 */}
        <div className="relative animate-fade-in-up-delay-2">

          {/* 左侧竖线 */}
          <div
            className="absolute top-0 bottom-0 border-l border-border"
            style={{ left: "11px" }}
          />

          <div className="flex flex-col gap-10">
            {experiences.map((exp, idx) => (
              <div key={idx} className="flex gap-10 group">

                {/* 时间轴圆点 */}
                <div className="flex flex-col items-center flex-shrink-0" style={{ width: "22px" }}>
                  <div
                    className="w-5 h-5 rounded-full border-2 border-border bg-background flex items-center justify-center flex-shrink-0 mt-1 group-hover:border-primary transition-colors duration-300"
                    style={{ zIndex: 1, position: "relative" }}
                  >
                    <div className="w-2 h-2 rounded-full bg-primary opacity-60 group-hover:opacity-100 transition-opacity duration-300" />
                  </div>
                </div>

                {/* 卡片主体 */}
                <div className="flex-1 border border-border rounded-sm p-8 card-hover relative overflow-hidden mb-2">
                  {/* 左侧竖线装饰 */}
                  <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-primary opacity-0 group-hover:opacity-80 transition-opacity duration-300" />

                  {/* 顶部：公司信息行 */}
                  <div className="flex items-start justify-between gap-6 mb-5">
                    <div className="flex items-start gap-4">
                      {/* 图标 */}
                      <div className="w-10 h-10 border border-border rounded-sm flex items-center justify-center flex-shrink-0 mt-0.5">
                        {exp.type === "campus" ? (
                          <Users size={17} className="text-muted-foreground" />
                        ) : (
                          <Building2 size={17} className="text-muted-foreground" />
                        )}
                      </div>

                      {/* 公司 + 职位 */}
                      <div>
                        <div className="flex items-center gap-3 mb-1">
                          <h3 className="text-base font-bold text-primary tracking-wide">
                            {exp.company}
                          </h3>
                          <span className="text-xs px-3 py-0.5 border border-border text-muted-foreground rounded-sm tracking-widest uppercase">
                            {exp.type === "campus" ? `Campus` : `Internship`}
                          </span>
                        </div>
                        <p className="text-sm text-secondary-foreground">
                          <Briefcase size={12} className="inline-block mr-1.5 text-muted-foreground" />
                          {exp.role}
                        </p>
                      </div>
                    </div>

                    {/* 时间区间 */}
                    <div className="flex-shrink-0 text-right">
                      <p className="text-xs tracking-widest text-muted-foreground font-mono">
                        {exp.period}
                      </p>
                    </div>
                  </div>

                  {/* 分隔线 */}
                  <div className="divider-gradient w-full mb-5" />

                  {/* 亮点列表 */}
                  <div className="flex flex-col gap-3">
                    {exp.highlights.map((point, i) => (
                      <div key={i} className="flex items-start gap-3 group/item">
                        <ChevronRight
                          size={14}
                          className="text-muted-foreground mt-0.5 flex-shrink-0 group-hover/item:text-primary transition-colors duration-200"
                        />
                        <p className="text-sm text-secondary-foreground leading-relaxed">
                          {point}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 底部统计行 */}
        <div className="mt-16 animate-fade-in-up-delay-3">
          <div className="divider-gradient w-full mb-10" />
          <div className="flex items-stretch gap-8 justify-center">
            {[
              { num: `2`, label: `实习经历`, sublabel: `Internships` },
              { num: `1+`, label: `年实习经验`, sublabel: `Campus Years` },
              { num: `10%+`, label: `内容转化率`, sublabel: `Conversion Rate` },
              { num: `1w+`, label: `播放量单条峰值`, sublabel: `Peak Views` },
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
