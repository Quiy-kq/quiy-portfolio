import { ArrowUp } from "lucide-react";

interface FooterProps {
  onScrollTop?: () => void;
}

export default function Footer({ onScrollTop = () => {} }: FooterProps) {
  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    onScrollTop();
  };

  return (
    <footer data-cmp="Footer" className="bg-background border-t border-border">
      <div
        className="mx-auto px-10 py-12 flex items-center justify-between"
        style={{ maxWidth: "var(--page-width)" }}
      >
        {/* 左侧 */}
        <div>
          <p className="font-display text-2xl font-bold text-primary mb-1">陈淇 · Quiy</p>
          <p className="text-xs text-muted-foreground tracking-widest">
            数字媒体艺术 · 视觉设计师 · Illustrator / Visual Designer
          </p>
        </div>

        {/* 中间 */}
        <div className="hidden md:flex flex-col items-center gap-2">
          <div className="divider-gradient w-48" />
          <p className="text-xs text-muted-foreground tracking-widest uppercase">
            © 2026 Quiy · All Rights Reserved
          </p>
          <div className="divider-gradient w-48" />
        </div>

        {/* 右侧 - 回到顶部 */}
        <button
          onClick={handleScrollTop}
          className="btn-outline-white w-12 h-12 rounded-sm flex items-center justify-center text-primary"
          title="回到顶部"
        >
          <ArrowUp size={18} />
        </button>
      </div>
    </footer>
  );
}
