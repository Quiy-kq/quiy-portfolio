/**
 * ContactSignatureSVG
 * 联系我页中央装饰图：
 * - 艺术签名笔画感：大弧线 + 连笔回旋
 * - 精准点阵 + 构图线，延续极简风格
 * - 中心「Q·C」印章感文字（Quiy 首字母）
 */

interface ContactSignatureSVGProps {
  className?: string;
}

export default function ContactSignatureSVG({ className = "w-full h-full" }: ContactSignatureSVGProps) {
  return (
    <svg
      viewBox="0 0 560 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* ── 背景对角构图辅助线 ── */}
      <line x1="40"  y1="40"  x2="520" y2="360" stroke="var(--border)" strokeWidth="0.6" opacity="0.25" />
      <line x1="520" y1="40" x2="40"  y2="360"  stroke="var(--border)" strokeWidth="0.6" opacity="0.25" />
      <line x1="280" y1="10" x2="280" y2="390"  stroke="var(--border)" strokeWidth="0.6" opacity="0.2" />
      <line x1="10"  y1="200" x2="550" y2="200" stroke="var(--border)" strokeWidth="0.6" opacity="0.2" />

      {/* ── 外围大椭圆（签名盛放空间感） ── */}
      <ellipse cx="280" cy="200" rx="240" ry="170"
        stroke="var(--border)" strokeWidth="0.8" opacity="0.3"
      />

      {/* ── 签名主笔画1：大撇划（从左上往右下弧） ── */}
      <path
        d="M 60 80 C 90 60, 160 70, 220 120 C 280 170, 310 230, 360 250 C 400 264, 450 248, 490 210"
        stroke="var(--primary)" strokeWidth="2.8" strokeLinecap="round" fill="none"
        opacity="0.85"
      />

      {/* ── 签名主笔画2：回旋捺划 ── */}
      <path
        d="M 490 210 C 520 190, 530 160, 500 140 C 470 118, 430 128, 400 150 C 365 175, 340 215, 310 230"
        stroke="var(--primary)" strokeWidth="2.2" strokeLinecap="round" fill="none"
        opacity="0.75"
      />

      {/* ── 签名主笔画3：下行尾笔 ── */}
      <path
        d="M 310 230 C 280 248, 248 280, 210 310 C 178 334, 130 348, 90 330"
        stroke="var(--primary)" strokeWidth="1.8" strokeLinecap="round" fill="none"
        opacity="0.65"
      />

      {/* ── 签名辅笔：上方细弧（连笔感） ── */}
      <path
        d="M 100 140 C 130 110, 180 108, 230 130"
        stroke="var(--muted-foreground)" strokeWidth="1.2" strokeLinecap="round" fill="none"
        opacity="0.5"
      />

      {/* ── 签名辅笔：下方短收笔 ── */}
      <path
        d="M 90 330 C 70 320, 60 300, 72 282"
        stroke="var(--muted-foreground)" strokeWidth="1.4" strokeLinecap="round" fill="none"
        opacity="0.5"
      />

      {/* ── 装饰性虚线弧（框住签名） ── */}
      <path
        d="M 280 36 A 244 164 0 0 1 524 200"
        stroke="var(--border)" strokeWidth="0.9" strokeDasharray="3 8"
        strokeLinecap="round" opacity="0.35"
      />
      <path
        d="M 36 200 A 244 164 0 0 1 280 364"
        stroke="var(--border)" strokeWidth="0.9" strokeDasharray="3 8"
        strokeLinecap="round" opacity="0.35"
      />

      {/* ── 中心印章圆（Q·C） ── */}
      <circle cx="280" cy="200" r="44"
        fill="none" stroke="var(--primary)" strokeWidth="1.6" opacity="0.7"
      />
      <circle cx="280" cy="200" r="50"
        fill="none" stroke="var(--border)" strokeWidth="0.8" opacity="0.4"
        strokeDasharray="2 5"
      />

      {/* 印章文字 Q·C */}
      <text
        x="280" y="208"
        textAnchor="middle"
        dominantBaseline="middle"
        fontFamily="var(--fontSans)"
        fontSize="22"
        fontWeight="700"
        fill="var(--primary)"
        letterSpacing="4"
        opacity="0.9"
      >
        Q·C
      </text>

      {/* ── 四个角定位十字 ── */}
      {[
        [52, 52], [508, 52], [52, 348], [508, 348],
      ].map(([cx, cy], i) => (
        <g key={`cross-${i}`} transform={`translate(${cx}, ${cy})`}>
          <line x1="-9" y1="0" x2="9" y2="0" stroke="var(--muted-foreground)" strokeWidth="1.2" opacity="0.45" />
          <line x1="0" y1="-9" x2="0" y2="9" stroke="var(--muted-foreground)" strokeWidth="1.2" opacity="0.45" />
          <circle cx="0" cy="0" r="2.5" fill="none" stroke="var(--muted-foreground)" strokeWidth="1" opacity="0.4" />
        </g>
      ))}

      {/* ── 顶部点阵装饰线 ── */}
      {Array.from({ length: 11 }, (_, i) => (
        <circle
          key={`top-dot-${i}`}
          cx={130 + i * 30} cy={22}
          r="1.5"
          fill="var(--border)"
          opacity={0.3 + (i % 3) * 0.1}
        />
      ))}

      {/* ── 底部点阵装饰线 ── */}
      {Array.from({ length: 11 }, (_, i) => (
        <circle
          key={`bot-dot-${i}`}
          cx={130 + i * 30} cy={378}
          r="1.5"
          fill="var(--border)"
          opacity={0.3 + (i % 3) * 0.1}
        />
      ))}

      {/* ── 右侧竖排小文字标注（极简设计感） ── */}
      <text
        x="540" y="200"
        textAnchor="middle"
        fontFamily="var(--fontSans)"
        fontSize="9"
        fill="var(--muted-foreground)"
        letterSpacing="3"
        opacity="0.3"
        transform="rotate(90 540 200)"
      >
        SIGNATURE · 签名
      </text>

      {/* ── 左侧竖排文字 ── */}
      <text
        x="20" y="200"
        textAnchor="middle"
        fontFamily="var(--fontSans)"
        fontSize="9"
        fill="var(--muted-foreground)"
        letterSpacing="3"
        opacity="0.3"
        transform="rotate(-90 20 200)"
      >
        QIUY.CHEN · 2026
      </text>
    </svg>
  );
}
