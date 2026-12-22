import { Clock } from "lucide-react";

interface PlaceholderSectionProps {
  id?: string;
  title?: string;
  titleEn?: string;
  description?: string;
}

export default function PlaceholderSection({
  id = "section",
  title = "即将上线",
  titleEn = "Coming Soon",
  description = "内容正在精心准备中，敬请期待",
}: PlaceholderSectionProps) {
  return (
    <section
      data-cmp="PlaceholderSection"
      id={id}
      className="relative min-h-screen flex items-center justify-center overflow-hidden bg-background"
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

      <div className="relative z-10 flex flex-col items-center text-center px-8" style={{ maxWidth: "600px" }}>
        {/* 图标 */}
        <div className="w-20 h-20 border border-border rounded-sm flex items-center justify-center mb-8 opacity-60">
          <Clock size={32} className="text-muted-foreground" />
        </div>

        {/* 标题 */}
        <p className="text-xs tracking-[0.4em] text-muted-foreground uppercase mb-4">{titleEn}</p>
        <h2 className="font-display text-5xl font-bold text-primary mb-4">{title}</h2>
        <div className="divider-gradient w-40 mb-6" />
        <p className="text-muted-foreground text-sm leading-relaxed">{description}</p>

        {/* 装饰点 */}
        <div className="flex items-center gap-3 mt-8">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-2 h-2 rounded-full bg-muted-foreground"
              style={{ opacity: 0.3 + i * 0.25 }}
            />
          ))}
        </div>
      </div>

      {/* 角落装饰 */}
      <div className="absolute top-12 left-10 text-xs text-muted-foreground tracking-widest uppercase opacity-20">
        Section / {titleEn}
      </div>
      <div className="absolute bottom-12 right-10 text-xs text-muted-foreground tracking-widest uppercase opacity-20 text-right">
        {id.toUpperCase()} · 01
      </div>
    </section>
  );
}
