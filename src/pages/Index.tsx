import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { ZoomIn } from "lucide-react";
import Navbar from "../components/Navbar";
import HeroSection from "../components/HeroSection";
import AboutSection from "../components/AboutSection";
import ExperienceSection from "../components/ExperienceSection";
import PlaceholderSection from "../components/PlaceholderSection";
import PortfolioSection from "../components/PortfolioSection";
import SkillsSection from "../components/SkillsSection";
import ContactSection from "../components/ContactSection";
import Footer from "../components/Footer";

type NavTab = "home" | "about" | "experience" | "portfolio" | "skills" | "contact";

// 与导航标签顺序一致，scroll spy 依赖此顺序遍历板块
const NAV_SECTIONS: NavTab[] = [
  "home",
  "about",
  "experience",
  "portfolio",
  "skills",
  "contact",
];

const sectionConfig: Record<
  Exclude<NavTab, "home">,
  { title: string; titleEn: string; description: string }
> = {
  about: {
    title: "关于我",
    titleEn: "About Me",
    description: "个人简介、设计理念与创作故事，正在精心撰写中",
  },
  experience: {
    title: "经历",
    titleEn: "Experience",
    description: "教育背景、工作经历与项目经验，内容即将呈现",
  },
  portfolio: {
    title: "作品集",
    titleEn: "Portfolio",
    description: "游戏视觉、GUI、IP、品牌VI、插画等精选作品，敬请期待",
  },
  skills: {
    title: "技能",
    titleEn: "Skills",
    description: "设计工具掌握程度、软技能与专业能力展示，即将上线",
  },
  contact: {
    title: "联系我",
    titleEn: "Contact",
    description: "合作洽谈、项目咨询，随时欢迎联系",
  },
};

export default function Index() {
  const [activeTab, setActiveTab] = useState<NavTab>("home");
  const location = useLocation();

  const handleTabChange = (tab: NavTab) => {
    setActiveTab(tab);
    console.log(`[Index] Tab changed to: ${tab}`);
    // 滚动到对应区域
    if (tab === "home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      const el = document.getElementById(tab);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  // 滚动监听（scroll spy）：根据当前滚动位置实时判断视口所在板块，驱动导航高亮
  useEffect(() => {
    let ticking = false;

    const resolveTabFromScroll = (): NavTab => {
      const doc = document.documentElement;

      // 到达页面底部：高亮最后一个板块（联系我）
      if (window.innerHeight + window.scrollY >= doc.scrollHeight - 2) {
        return NAV_SECTIONS[NAV_SECTIONS.length - 1];
      }

      // 探针线放在固定导航栏下方：板块顶部越过该线即视为进入该板块
      const navHeight =
        parseFloat(getComputedStyle(doc).getPropertyValue("--nav-height")) || 72;
      const probe = window.scrollY + navHeight + 8;

      let current: NavTab = NAV_SECTIONS[0];
      for (const id of NAV_SECTIONS) {
        const el = document.getElementById(id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top + window.scrollY;
        if (top <= probe) current = id;
        else break;
      }

      // 回到页面顶部：高亮首页
      if (window.scrollY <= 4) current = "home";

      return current;
    };

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        ticking = false;
        const next = resolveTabFromScroll();
        setActiveTab((prev) => (prev === next ? prev : next));
      });
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  // 从画布页带锚点返回时（如 /#portfolio），定位并高亮对应板块
  useEffect(() => {
    const hash = location.hash.replace("#", "");
    if (!hash) return;
    setActiveTab(hash as NavTab);
    // 等待各板块内容渲染完成后再滚动定位（避开顶部固定导航的遮挡）
    const timer = window.setTimeout(() => {
      const el = document.getElementById(hash);
      if (!el) return;
      const navHeight =
        parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue("--nav-height")
        ) || 0;
      const top = el.getBoundingClientRect().top + window.scrollY - navHeight;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [location.key, location.hash]);

  // 手机/iPad 竖屏进入网站时，弹「两指缩放页面」提示（磨砂呼吸 toast，约 3 秒，不挡操作）
  const [showZoomTip, setShowZoomTip] = useState(false);

  useEffect(() => {
    const isPortrait =
      window.matchMedia("(orientation: portrait)").matches ||
      window.innerHeight > window.innerWidth;
    if (!isPortrait) return;
    const t1 = window.setTimeout(() => setShowZoomTip(true), 700);
    const t2 = window.setTimeout(() => setShowZoomTip(false), 5700);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  return (
    <div data-cmp="Index" className="min-w-[1440px] bg-background">
      {/* 竖屏进入提示：两指缩放页面 */}
      {showZoomTip && (
        <div className="fixed left-0 right-0 top-[calc(var(--nav-height)+20px)] z-[100] pointer-events-none select-none flex justify-center">
          <div className="animate-fade-in-up">
            <div className="relative flex items-center gap-2.5 pl-5 pr-6 py-3 rounded-full text-sm text-white/90 whitespace-nowrap overflow-hidden">
              {/* 静态玻璃底（渐变+描边+模糊） */}
              <div aria-hidden className="toast-glass absolute inset-0 rounded-full" />
              {/* 闪烁光晕层：只闪这层透明度，文字完全不动 */}
              <div aria-hidden className="toast-shine absolute inset-0 rounded-full" />
              <ZoomIn size={16} className="text-white/70 flex-shrink-0 relative" />
              <span className="relative">两指缩放</span>
            </div>
          </div>
        </div>
      )}

      {/* 固定导航栏 */}
      <Navbar activeTab={activeTab} onTabChange={handleTabChange} />

      {/* 首页 Hero */}
      <div id="home">
        <HeroSection onTabChange={handleTabChange} />
      </div>

      {/* 各 Tab 占位页面 */}
      <div id="about">
        <AboutSection />
      </div>

      <div id="experience">
        <ExperienceSection />
      </div>

      <div id="portfolio">
        <PortfolioSection />
      </div>

      <div id="skills">
        <SkillsSection />
      </div>

      <div id="contact">
        <ContactSection />
      </div>

      {/* 页脚 */}
      <Footer onScrollTop={() => handleTabChange("home")} />
    </div>
  );
}
