import { Download, Phone, Mail } from "lucide-react";
import { resolveAsset } from "../lib/utils";
import { useMagnet } from "../hooks/useMagnet";

export default function ContactSection() {
  const { ref: magnetRef, onMouseMove, onMouseLeave, transition } = useMagnet();

  const handleDownloadResume = () => {
    console.log(`[ContactSection] Download resume clicked`);
    const link = document.createElement("a");
    link.href = resolveAsset("/resume.pdf");
    link.download = `陈淇-视觉设计-13682936626.pdf`;
    link.click();
  };

  return (
    <section
      data-cmp="ContactSection"
      id="contact"
      className="relative min-h-screen flex flex-col justify-between bg-background overflow-hidden"
    >
      {/* 顶部大标题 */}
      <div className="pt-20 px-16">
        <h1
          className="font-display text-primary leading-none tracking-[-0.03em] uppercase select-none"
          style={{ fontSize: "clamp(56px, 7vw, 108px)", letterSpacing: "-0.03em" }}
        >
          THANKS FOR WATCHING
        </h1>
      </div>

      {/* 中间区域：感谢 + 陈字艺术字 + 观看（整块区域为磁吸监听区） */}
      <div
        className="flex-1 flex items-center justify-center relative px-16"
        style={{ minHeight: "400px" }}
        onMouseMove={onMouseMove}
        onMouseLeave={onMouseLeave}
      >
        {/* 左侧 "感谢" */}
        <div className="flex items-center gap-6 absolute left-16 top-1/2 -translate-y-1/2">
          <span className="text-lg text-primary tracking-widest">感谢</span>
          <div className="divider-gradient" style={{ width: "180px", height: "1px" }} />
        </div>

        {/* 中央 Logo：内层 wrapper 承载磁吸位移 */}
        <div
          className="animate-float flex items-center justify-center"
        >
          <div
            ref={magnetRef}
            className="flex items-center justify-center"
            style={{ transition, willChange: "transform" }}
          >
            <img
              src={resolveAsset("/center-logo.png")}
              alt="陈淇 Quiy Logo"
              className="w-full h-auto max-h-[min(40vh,380px)] object-contain select-none pointer-events-none"
              draggable={false}
            />
          </div>
        </div>

        {/* 右侧 "观看" */}
        <div className="flex items-center gap-6 absolute right-16 top-1/2 -translate-y-1/2">
          <div className="divider-gradient" style={{ width: "180px", height: "1px" }} />
          <span className="text-lg text-primary tracking-widest">观看</span>
        </div>
      </div>

      {/* 底部联系信息区 */}
      <div className="px-16 pb-20">
        {/* 分隔线 */}
        <div className="divider-gradient w-full mb-12" />

        {/* 联系信息行 */}
        <div className="flex items-end justify-between">
          {/* 左侧联系方式 */}
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <Phone size={20} className="text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground tracking-widest uppercase mb-1">电话 / 微信 · Phone / WeChat</p>
                <p className="font-display text-3xl font-bold text-primary tracking-wider">13682936626</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Mail size={20} className="text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground tracking-widest uppercase mb-1">邮箱 · Email</p>
                <p className="font-display text-3xl font-bold text-primary tracking-wider">quiy_kq@163.com</p>
              </div>
            </div>
          </div>

          {/* 右侧：下载简历 + 版权 */}
          <div className="flex flex-col items-end gap-6">
            {/* 下载简历按钮 */}
            <button
              onClick={handleDownloadResume}
              className="btn-fill-white flex items-center gap-3 px-8 py-4 rounded-sm text-sm font-bold tracking-widest uppercase group"
            >
              <Download size={16} className="group-hover:-translate-y-0.5 transition-transform" />
              点击下载简历 PDF
            </button>

            {/* 版权信息 */}
            <div className="text-right">
              <p className="text-base text-primary font-bold mb-1">© 2026 陈淇 Quiy</p>
              <p className="text-xs text-muted-foreground tracking-widest mb-1">
                游戏视觉 · GUI · IP · 插画 · 品牌设计
              </p>
              <p className="text-xs text-muted-foreground opacity-50">
                Built with ❤︎ and Vibe Coding
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 顶部角落标签 */}
      <div className="absolute top-8 right-16 text-xs text-muted-foreground tracking-widest uppercase opacity-30">
        Contact · 联系我
      </div>

      {/* 背景噪点装饰 */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.025]"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, var(--foreground) 1px, transparent 0)`,
          backgroundSize: "48px 48px",
        }}
      />
    </section>
  );
}
