// Palette + Brush SVG — white silhouette with transparent cutouts
// The palette body is filled with --primary (white), all holes/cutouts are transparent.

interface PaletteBrushSVGProps {
  className?: string;
}

export default function PaletteBrushSVG({ className = "w-full h-full" }: PaletteBrushSVGProps) {
  return (
    <svg
      viewBox="0 0 540 500"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        {/* Clip mask: everything inside the palette silhouette */}
        <clipPath id="paletteMask">
          <path
            d={`
              M 270 52
              C 240 36, 196 34, 158 50
              C 118 68, 88 102, 76 142
              C 64 180, 70 222, 88 256
              C 70 272, 56 296, 60 324
              C 64 354, 86 380, 116 392
              C 104 414, 104 440, 122 456
              C 140 472, 168 474, 194 464
              C 214 456, 230 440, 236 422
              C 258 440, 288 450, 320 448
              C 354 446, 386 432, 406 408
              C 428 430, 460 442, 492 432
              C 520 422, 536 394, 530 364
              C 524 334, 502 312, 474 306
              C 490 284, 494 256, 482 230
              C 470 204, 446 186, 418 182
              C 434 158, 432 128, 416 106
              C 398 82, 368 72, 340 78
              C 322 52, 296 40, 270 52 Z
            `}
          />
        </clipPath>
      </defs>

      {/* ══════════════════════════════════════════════════
          BRUSH — tilted ~40°, placed diagonally upper-left
      ══════════════════════════════════════════════════ */}
      <g transform="translate(56, 14) rotate(40, 44, 200)">
        {/* Cap */}
        <ellipse cx="44" cy="13" rx="21" ry="13" fill="var(--primary)" />
        {/* Tapered handle */}
        <path d="M 23 13 L 65 13 L 59 196 L 29 196 Z" fill="var(--primary)" />
        {/* Ferrule band A */}
        <rect x="27" y="192" width="34" height="15" rx="4" fill="var(--primary)" />
        {/* Ferrule band B */}
        <rect x="23" y="204" width="42" height="18" rx="5" fill="var(--primary)" />
        {/* Separator slot */}
        <rect x="25" y="219" width="38" height="4" rx="2" fill="var(--background)" opacity="0.45" />
        {/* Bristle body */}
        <path d="M 23 223 L 65 223 L 54 325 L 34 325 Z" fill="var(--primary)" />
        {/* Bristle tip */}
        <path d="M 34 321 L 44 368 L 54 321 Z" fill="var(--primary)" />
        {/* Handle highlight */}
        <path d="M 41 21 L 47 21 L 53 190 L 35 190 Z" fill="var(--background)" opacity="0.1" />
      </g>

      {/* ══════════════════════════════════════════════════
          PALETTE — white fill with transparent cutouts via SVG mask
      ══════════════════════════════════════════════════ */}

      {/*
        We use a single <mask> approach:
        - White rectangle = show everything inside mask
        - Black shapes = punch out holes (thumb hole, inner area, wells)
        Result: palette body shows as white, holes are transparent.
      */}
      <mask id="paletteHoles">
        {/* Fill entire viewbox white = fully visible */}
        <rect x="0" y="0" width="540" height="500" fill="white" />

        {/* Punch out thumb hole */}
        <ellipse cx="358" cy="90" rx="30" ry="36" fill="black" />

        {/* Punch out inner mixing area */}
        <path
          d={`
            M 182 190
            C 156 190, 136 210, 138 238
            C 140 266, 162 284, 188 284
            C 168 302, 158 330, 170 356
            C 182 382, 212 396, 242 392
            C 268 388, 288 370, 294 346
            C 318 368, 352 376, 384 362
            C 416 348, 432 316, 422 284
            C 446 268, 458 238, 448 210
            C 438 184, 410 168, 382 170
            C 366 148, 340 138, 314 144
            C 292 122, 260 116, 234 124
            C 204 134, 186 160, 182 190 Z
          `}
          fill="black"
        />

        {/* Punch out paint wells */}
        <circle cx="128" cy="88"  r="28" fill="black" />
        <circle cx="200" cy="56"  r="26" fill="black" />
        <circle cx="272" cy="50"  r="25" fill="black" />
        <circle cx="460" cy="196" r="24" fill="black" />
        <circle cx="496" cy="330" r="24" fill="black" />
        <circle cx="430" cy="418" r="24" fill="black" />
        <circle cx="324" cy="446" r="24" fill="black" />
        <circle cx="228" cy="438" r="24" fill="black" />
        <circle cx="130" cy="396" r="23" fill="black" />
        <circle cx="68"  cy="308" r="24" fill="black" />
        <circle cx="76"  cy="214" r="24" fill="black" />
      </mask>

      {/* Palette silhouette — white fill, holes punched by mask */}
      <path
        d={`
          M 270 52
          C 240 36, 196 34, 158 50
          C 118 68, 88 102, 76 142
          C 64 180, 70 222, 88 256
          C 70 272, 56 296, 60 324
          C 64 354, 86 380, 116 392
          C 104 414, 104 440, 122 456
          C 140 472, 168 474, 194 464
          C 214 456, 230 440, 236 422
          C 258 440, 288 450, 320 448
          C 354 446, 386 432, 406 408
          C 428 430, 460 442, 492 432
          C 520 422, 536 394, 530 364
          C 524 334, 502 312, 474 306
          C 490 284, 494 256, 482 230
          C 470 204, 446 186, 418 182
          C 434 158, 432 128, 416 106
          C 398 82, 368 72, 340 78
          C 322 52, 296 40, 270 52 Z
        `}
        fill="var(--primary)"
        mask="url(#paletteHoles)"
      />

      {/* Subtle inner arc highlight for depth — clipped to palette body */}
      <path
        d="M 162 256 C 190 300, 258 326, 334 310 C 388 298, 428 264, 430 222"
        stroke="var(--background)"
        strokeWidth="7"
        strokeLinecap="round"
        fill="none"
        opacity="0.25"
        clipPath="url(#paletteMask)"
      />
    </svg>
  );
}
