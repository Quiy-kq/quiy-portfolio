// 共享的"陈"字艺术字 SVG 组件
// 风格忠实还原参考图：左侧大C形耳旁 + 右侧云团状"东"部 + 下方两圆
// 全部使用描边轮廓风格（线描），fill=none，stroke=var(--primary)

interface ChenCharSVGProps {
  className?: string;
}

export default function ChenCharSVG({ className = "w-full h-full" }: ChenCharSVGProps) {
  return (
    <svg
      viewBox="0 0 580 500"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/*
        ══════════════════════════════════════════════════════
        参考图描述：
        左侧：大C形耳旁 —— 一个向右开口的大椭圆弧形，内有一条竖线装饰
        右侧：
          上部 —— 云团状大块（"一横"+"口"合并成圆润blob）
          中部 —— 中横穿越
          下部 —— 中竖底端圆形blob + 右侧独立小圆
        整体：黑底白描，线宽约6-8px
        ══════════════════════════════════════════════════════
      */}

      {/* ══ 左侧耳旁：大C形弧（向右开口的大椭圆轮廓） ══ */}
      <path
        d={`
          M 48 80
          C 34 60, 30 96, 30 150
          C 30 216, 38 290, 54 344
          C 66 384, 90 408, 116 400
          C 136 394, 148 372, 146 340
          C 144 310, 130 276, 118 240
          C 108 208, 102 172, 104 140
          C 106 112, 116 92, 120 80
          C 104 68, 62 92, 48 80 Z
        `}
        stroke="var(--primary)"
        strokeWidth="7"
        strokeLinejoin="round"
        fill="none"
      />
      {/* 耳旁内部装饰短竖线 */}
      <path
        d="M 88 160 C 86 210, 92 270, 102 318"
        stroke="var(--primary)"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />

      {/* ══ 右侧"东"上部：云团状大blob（合并了上横+口字框的感觉）══ */}
      {/* 上部大云团主体 */}
      <path
        d={`
          M 176 56
          C 168 34, 190 20, 220 26
          C 244 30, 264 42, 310 38
          C 356 34, 410 26, 448 32
          C 490 38, 508 58, 504 82
          C 500 104, 480 118, 450 122
          C 488 130, 510 150, 508 178
          C 506 206, 484 226, 450 234
          C 472 244, 490 264, 488 292
          C 486 316, 466 332, 438 334
          C 414 336, 392 322, 384 302
          C 370 314, 350 324, 326 326
          C 296 328, 268 314, 258 292
          C 250 270, 256 244, 274 232
          C 244 226, 220 210, 216 188
          C 212 168, 224 148, 246 138
          C 224 128, 210 114, 210 96
          C 210 78, 224 64, 244 58
          C 220 50, 184 72, 176 56 Z
        `}
        stroke="var(--primary)"
        strokeWidth="7"
        strokeLinejoin="round"
        fill="none"
      />
      {/* 云团内部装饰线1（上部关节线） */}
      <path
        d="M 316 100 C 330 92, 370 92, 394 100"
        stroke="var(--primary)"
        strokeWidth="5.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* 云团内部装饰线2（中部关节线） */}
      <path
        d="M 270 196 C 290 188, 330 186, 360 192"
        stroke="var(--primary)"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
      />

      {/* ══ 右侧"东"下部：中竖底端大圆blob（参考图左下那个较小圆） ══ */}
      <path
        d={`
          M 258 368
          C 240 352, 232 330, 242 310
          C 250 292, 272 284, 300 288
          C 328 292, 346 310, 344 334
          C 342 358, 322 378, 294 382
          C 270 386, 252 380, 258 368 Z
        `}
        stroke="var(--primary)"
        strokeWidth="7"
        strokeLinejoin="round"
        fill="none"
      />
      {/* 左下圆内部装饰弧 */}
      <path
        d="M 260 340 C 268 350, 292 358, 316 352"
        stroke="var(--primary)"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
      />

      {/* ══ 右侧"东"右下：独立正圆（参考图右下那个大圆） ══ */}
      <path
        d={`
          M 390 300
          C 390 270, 412 248, 442 248
          C 472 248, 496 270, 496 300
          C 496 330, 472 354, 442 354
          C 412 354, 390 330, 390 300 Z
        `}
        stroke="var(--primary)"
        strokeWidth="7"
        strokeLinejoin="round"
        fill="none"
      />
      {/* 右下圆内部装饰弧 */}
      <path
        d="M 406 310 C 416 322, 440 328, 464 320"
        stroke="var(--primary)"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
