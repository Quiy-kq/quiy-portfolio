/**
 * HeroGeometrySVG
 * 首页中央几何装饰图：
 * - 嵌套圆环 + 对角十字构图线
 * - 黄金螺旋弧线
 * - 网格定位点
 * - 设计师工作台感：精准、极简、充满张力
 */

interface HeroGeometrySVGProps {
  className?: string;
}

export default function HeroGeometrySVG({ className = "w-full h-full" }: HeroGeometrySVGProps) {
  return (
    <svg
      viewBox="0 0 480 480"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* ── 最外层大圆 ── */}
      <circle cx="240" cy="240" r="210" stroke="var(--border)" strokeWidth="1" opacity="0.5" />

      {/* ── 次外圆 ── */}
      <circle cx="240" cy="240" r="168" stroke="var(--border)" strokeWidth="0.8" opacity="0.35" />

      {/* ── 黄金螺旋参考圆弧组（从外往里收） ── */}
      {/* 弧段1 */}
      <path
        d="M 240 32 A 208 208 0 0 1 448 240"
        stroke="var(--muted-foreground)" strokeWidth="1.2" strokeLinecap="round"
        opacity="0.5"
      />
      {/* 弧段2 */}
      <path
        d="M 448 240 A 128 128 0 0 1 240 368"
        stroke="var(--muted-foreground)" strokeWidth="1.2" strokeLinecap="round"
        opacity="0.4"
      />
      {/* 弧段3 */}
      <path
        d="M 240 368 A 79 79 0 0 1 161 240"
        stroke="var(--muted-foreground)" strokeWidth="1.1" strokeLinecap="round"
        opacity="0.3"
      />
      {/* 弧段4 */}
      <path
        d="M 161 240 A 49 49 0 0 1 240 191"
        stroke="var(--muted-foreground)" strokeWidth="1" strokeLinecap="round"
        opacity="0.25"
      />

      {/* ── 构图辅助线：对角十字 ── */}
      <line x1="30" y1="30"   x2="450" y2="450" stroke="var(--border)" strokeWidth="0.7" opacity="0.3" />
      <line x1="450" y1="30" x2="30"  y2="450" stroke="var(--border)" strokeWidth="0.7" opacity="0.3" />
      <line x1="240" y1="14" x2="240" y2="466" stroke="var(--border)" strokeWidth="0.7" opacity="0.25" />
      <line x1="14"  y1="240" x2="466" y2="240" stroke="var(--border)" strokeWidth="0.7" opacity="0.25" />

      {/* ── 中心实心圆 ── */}
      <circle cx="240" cy="240" r="6" fill="var(--primary)" opacity="0.9" />
      <circle cx="240" cy="240" r="18" stroke="var(--primary)" strokeWidth="1.5" opacity="0.7" />
      <circle cx="240" cy="240" r="40" stroke="var(--muted-foreground)" strokeWidth="1" opacity="0.4" strokeDasharray="4 6" />

      {/* ── 定位交叉点（8个，均分在圆周上） ── */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        const cx = 240 + 168 * Math.cos(rad);
        const cy = 240 + 168 * Math.sin(rad);
        return (
          <g key={i} transform={`translate(${cx}, ${cy})`}>
            <line x1="-7" y1="0" x2="7" y2="0" stroke="var(--primary)" strokeWidth="1.2" opacity="0.6" />
            <line x1="0" y1="-7" x2="0" y2="7" stroke="var(--primary)" strokeWidth="1.2" opacity="0.6" />
          </g>
        );
      })}

      {/* ── 外圈点阵（每隔15°一个小点） ── */}
      {Array.from({ length: 24 }, (_, i) => {
        const deg = i * 15;
        const rad = (deg * Math.PI) / 180;
        const cx = 240 + 210 * Math.cos(rad);
        const cy = 240 + 210 * Math.sin(rad);
        const isMajor = i % 6 === 0;
        return (
          <circle
            key={`dot-${i}`}
            cx={cx} cy={cy}
            r={isMajor ? 3 : 1.5}
            fill="var(--primary)"
            opacity={isMajor ? 0.8 : 0.35}
          />
        );
      })}

      {/* ── 精准三角（左上 + 右下，呼应构图线） ── */}
      <polygon
        points="68,68  116,68  68,116"
        fill="none"
        stroke="var(--primary)" strokeWidth="1.2"
        opacity="0.45"
      />
      <polygon
        points="412,412  364,412  412,364"
        fill="none"
        stroke="var(--primary)" strokeWidth="1.2"
        opacity="0.45"
      />

      {/* ── 右上角小矩形框（构图感） ── */}
      <rect x="370" y="58" width="50" height="34" rx="2"
        fill="none" stroke="var(--muted-foreground)" strokeWidth="1" opacity="0.4"
      />
      <line x1="370" y1="75" x2="420" y2="75" stroke="var(--muted-foreground)" strokeWidth="0.7" opacity="0.3" />

      {/* ── 左下角小矩形框 ── */}
      <rect x="60" y="388" width="50" height="34" rx="2"
        fill="none" stroke="var(--muted-foreground)" strokeWidth="1" opacity="0.4"
      />
      <line x1="60" y1="405" x2="110" y2="405" stroke="var(--muted-foreground)" strokeWidth="0.7" opacity="0.3" />

      {/* ── 内嵌六边形 ── */}
      <polygon
        points="240,148  316,194  316,286  240,332  164,286  164,194"
        fill="none"
        stroke="var(--border)" strokeWidth="1" opacity="0.5"
      />

      {/* ── 六边形顶点小圆 ── */}
      {[
        [240, 148], [316, 194], [316, 286],
        [240, 332], [164, 286], [164, 194],
      ].map(([cx, cy], i) => (
        <circle key={`hex-${i}`} cx={cx} cy={cy} r="3.5"
          fill="none" stroke="var(--primary)" strokeWidth="1.2" opacity="0.55"
        />
      ))}

      {/* ── 内部装饰细节：旋转45°的小方块 ── */}
      <rect x="228" y="228" width="24" height="24" rx="1"
        fill="none" stroke="var(--primary)" strokeWidth="1.5" opacity="0.6"
        transform="rotate(45 240 240)"
      />
    </svg>
  );
}
