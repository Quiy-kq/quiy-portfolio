// 手指艺术字 SVG —— 与"陈"字同风格
// 参考图：上部是大圆润蘑菇形手掌外轮廓，中间有关节弧线，
// 下部延伸出两段圆角矩形，整体线描风格，fill=none stroke=var(--primary)

interface FingerSVGProps {
  className?: string;
}

export default function FingerSVG({ className = "w-full h-full" }: FingerSVGProps) {
  return (
    <svg
      viewBox="0 0 380 560"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/*
        ══════════════════════════════════════════════════════
        参考图描述（第二张图）：
        上部：像蘑菇帽一样的大圆润外轮廓（手掌 + 四根蜷缩手指合并成大blob）
        中部：两道水平弧形关节纹（类似横置的括号弧），划过手掌宽度
        下部：两段圆角矩形（手腕/前臂部分），中间略有缩进
        整体风格与"陈"字 SVG 完全一致：线描，无填充，笔触圆润
        ══════════════════════════════════════════════════════
      */}

      {/* ══ 上部：蘑菇形大手掌主体外轮廓 ══ */}
      <path
        d={`
          M 56 280
          C 44 256, 38 228, 44 200
          C 50 172, 68 152, 92 144
          C 88 120, 94 94, 112 76
          C 130 58, 158 54, 178 70
          C 186 46, 202 30, 222 28
          C 244 26, 262 42, 266 66
          C 278 44, 298 30, 318 34
          C 340 38, 354 60, 350 88
          C 360 68, 376 58, 390 66
          C 406 76, 410 102, 400 126
          C 390 150, 370 164, 348 166
          C 350 192, 346 220, 334 244
          C 322 270, 302 286, 278 294
          C 252 304, 218 304, 192 298
          C 166 292, 146 278, 132 258
          C 118 238, 110 212, 110 188
          C 94 196, 78 210, 68 228
          C 60 248, 58 268, 56 280 Z
        `}
        stroke="var(--primary)"
        strokeWidth="7"
        strokeLinejoin="round"
        fill="none"
      />

      {/* ══ 中部关节弧线1（较高位置） ══ */}
      <path
        d="M 88 180 C 120 166, 180 160, 240 166 C 290 172, 330 184, 350 196"
        stroke="var(--primary)"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />

      {/* ══ 中部关节弧线2（较低位置） ══ */}
      <path
        d="M 96 220 C 130 206, 192 200, 254 206 C 306 212, 342 226, 358 240"
        stroke="var(--primary)"
        strokeWidth="5.5"
        strokeLinecap="round"
        fill="none"
      />

      {/* ══ 下部：手腕段1（较宽的圆角矩形） ══ */}
      <path
        d={`
          M 108 300
          C 104 316, 102 338, 106 358
          C 110 376, 122 386, 138 388
          L 294 388
          C 310 388, 322 376, 324 358
          C 328 338, 326 316, 322 300
          C 294 312, 256 318, 216 318
          C 176 318, 136 312, 108 300 Z
        `}
        stroke="var(--primary)"
        strokeWidth="7"
        strokeLinejoin="round"
        fill="none"
      />
      {/* 手腕段1内部装饰横线 */}
      <path
        d="M 126 354 C 168 362, 264 362, 306 354"
        stroke="var(--primary)"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
      />

      {/* ══ 下部：手腕段2（略窄的圆角矩形） ══ */}
      <path
        d={`
          M 126 398
          C 122 412, 120 432, 124 452
          C 128 470, 140 482, 156 484
          L 276 484
          C 292 484, 304 472, 308 454
          C 312 434, 310 414, 306 400
          C 278 408, 244 412, 216 412
          C 184 412, 152 408, 126 398 Z
        `}
        stroke="var(--primary)"
        strokeWidth="7"
        strokeLinejoin="round"
        fill="none"
      />
      {/* 手腕段2内部装饰横线 */}
      <path
        d="M 142 454 C 178 462, 254 462, 290 454"
        stroke="var(--primary)"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
      />

      {/* ══ 手指指尖分隔细节弧（手指间隙暗示线）══ */}
      <path
        d="M 136 88 C 144 80, 158 78, 168 84"
        stroke="var(--primary)"
        strokeWidth="4.5"
        strokeLinecap="round"
        fill="none"
        opacity="0.7"
      />
      <path
        d="M 200 60 C 210 52, 224 52, 234 58"
        stroke="var(--primary)"
        strokeWidth="4.5"
        strokeLinecap="round"
        fill="none"
        opacity="0.7"
      />
      <path
        d="M 262 64 C 272 56, 286 56, 296 64"
        stroke="var(--primary)"
        strokeWidth="4.5"
        strokeLinecap="round"
        fill="none"
        opacity="0.7"
      />
      <path
        d="M 322 80 C 332 72, 348 72, 358 80"
        stroke="var(--primary)"
        strokeWidth="4.5"
        strokeLinecap="round"
        fill="none"
        opacity="0.7"
      />
    </svg>
  );
}
