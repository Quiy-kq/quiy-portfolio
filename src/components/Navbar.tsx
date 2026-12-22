import { useState, useEffect } from "react";
import { Menu, X, Download } from "lucide-react";
import { resolveAsset } from "../lib/utils";

type NavTab = "home" | "about" | "experience" | "portfolio" | "skills" | "contact";

interface NavbarProps {
  activeTab?: NavTab;
  onTabChange?: (tab: NavTab) => void;
}

const navItems: { key: NavTab; label: string; labelEn: string }[] = [
  { key: "home", label: "首页", labelEn: "Home" },
  { key: "about", label: "关于我", labelEn: "About" },
  { key: "experience", label: "经历", labelEn: "Experience" },
  { key: "portfolio", label: "作品集", labelEn: "Portfolio" },
  { key: "skills", label: "技能", labelEn: "Skills" },
  { key: "contact", label: "联系我", labelEn: "Contact" },
];

export default function Navbar({
  activeTab = "home",
  onTabChange = () => {},
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleDownloadResume = () => {
    const link = document.createElement("a");
    link.href = resolveAsset("/resume.pdf");
    link.download = `陈淇-视觉设计-13682936626.pdf`;
    link.click();
  };

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav
      data-cmp="Navbar"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? "nav-blur" : "bg-transparent"}`}
      style={{ height: "var(--nav-height)" }}
    >
      <div className="mx-auto flex items-center justify-between px-10 h-full" style={{ maxWidth: "var(--page-width)" }}>
        {/* Logo */}
        <div className="flex flex-col leading-tight cursor-pointer" onClick={() => onTabChange("home")}>
          <span className="text-primary font-display text-xl font-bold tracking-tight">陈淇</span>
          <span className="text-muted-foreground text-xs tracking-widest uppercase">Quiy</span>
        </div>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-8">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => onTabChange(item.key)}
              className={`relative text-sm tracking-wide transition-colors duration-200 pb-1 ${
                activeTab === item.key
                  ? "tab-active text-primary"
                  : "text-muted-foreground hover:text-primary"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* CTA */}
        <div className="hidden md:flex items-center gap-3">
          <button onClick={handleDownloadResume} className="btn-outline-white flex items-center gap-2 px-4 py-2 rounded-sm text-sm text-primary">
            <Download size={14} />
            <span>下载简历</span>
          </button>
        </div>

        {/* Mobile Menu Button */}
        <button
          className="md:hidden text-primary p-2"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden nav-blur border-t border-border">
          <div className="px-6 py-4 flex flex-col gap-4">
            {navItems.map((item) => (
              <button
                key={item.key}
                onClick={() => {
                  onTabChange(item.key);
                  setMobileOpen(false);
                }}
                className={`text-left text-sm py-2 transition-colors ${
                  activeTab === item.key ? "text-primary" : "text-muted-foreground"
                }`}
              >
                {item.label}
                <span className="ml-2 text-xs opacity-50">{item.labelEn}</span>
              </button>
            ))}
            <button onClick={handleDownloadResume} className="btn-outline-white flex items-center gap-2 px-4 py-2 rounded-sm text-sm text-primary w-fit">
              <Download size={14} />
              <span>下载简历 PDF</span>
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
