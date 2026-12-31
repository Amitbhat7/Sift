import { motion, useReducedMotion } from 'motion/react';

export function JapaneseLandscape() {
  const reduced = useReducedMotion();

  return (
    <svg
      viewBox="0 0 720 480"
      fill="none"
      className="ca-landscape-svg"
      aria-hidden="true"
    >
      <defs>
        {/* Subtle woodblock pigment / washi wash filter */}
        <filter id="sift-woodblock-wash" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.65"
            numOctaves="2"
            seed="11"
            result="grain"
          />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.08  0 0 0 0 0.17  0 0 0 0 0.30  0 0 0 0.035 0"
            in="grain"
            result="tintedGrain"
          />
          <feBlend in="SourceGraphic" in2="tintedGrain" mode="multiply" />
        </filter>

        {/* Natural radial edge dissolve so artwork floats directly on canvas without a box */}
        <radialGradient id="sift-horizon-glow" cx="62%" cy="34%" r="52%">
          <stop offset="0%" stopColor="var(--ca-crimson)" stopOpacity="0.10" />
          <stop offset="55%" stopColor="var(--ca-ao)" stopOpacity="0.04" />
          <stop offset="100%" stopColor="var(--ca-crimson)" stopOpacity="0" />
        </radialGradient>

        <linearGradient id="sift-mountain-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--ca-ao)" stopOpacity="0.22" />
          <stop offset="100%" stopColor="var(--ca-ao)" stopOpacity="0.04" />
        </linearGradient>

        <linearGradient id="sift-fuji-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--ca-kon)" stopOpacity="0.86" />
          <stop offset="65%" stopColor="var(--ca-ao)" stopOpacity="0.34" />
          <stop offset="100%" stopColor="var(--ca-ao)" stopOpacity="0.05" />
        </linearGradient>

        <linearGradient id="sift-ridge-mid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--ca-kon)" stopOpacity="0.54" />
          <stop offset="100%" stopColor="var(--ca-kon)" stopOpacity="0.08" />
        </linearGradient>

        <linearGradient id="sift-ridge-near" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--ca-kon)" stopOpacity="0.90" />
          <stop offset="100%" stopColor="var(--ca-kon)" stopOpacity="0.24" />
        </linearGradient>

        {/* Subtle fine engraving contour hatch */}
        <pattern
          id="sift-engraving-hatch"
          width="8"
          height="6"
          patternUnits="userSpaceOnUse"
        >
          <line
            x1="0"
            y1="3"
            x2="8"
            y2="3"
            stroke="var(--ca-kon)"
            strokeOpacity="0.13"
            strokeWidth="0.65"
          />
        </pattern>
      </defs>

      <g filter="url(#sift-woodblock-wash)">
        {/* Atmospheric aura around rising sun */}
        <circle cx="468" cy="146" r="148" fill="url(#sift-horizon-glow)" />

        {/* Faint concentric signal-filtration rings around sun */}
        <circle
          cx="468"
          cy="146"
          r="66"
          stroke="var(--ca-crimson)"
          strokeOpacity="0.18"
          strokeWidth="0.75"
          strokeDasharray="3 5"
        />
        <circle
          cx="468"
          cy="146"
          r="94"
          stroke="var(--ca-kon)"
          strokeOpacity="0.10"
          strokeWidth="0.75"
        />

        {/* Kurenai Crimson Rising Sun (connects continuously from BrandIntro sun) */}
        <motion.circle
          cx="468"
          cy="146"
          r="42"
          fill="var(--ca-crimson)"
          initial={reduced ? false : { scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 0.96 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* Distant layered Edo-indigo foothills */}
        <path
          d="M36 308 Q145 256 248 282 T452 264 T694 294 L694 378 L36 378 Z"
          fill="url(#sift-mountain-far)"
        />

        {/* Mount Fuji — snow-capped geometric cone with woodblock shoulder slope */}
        <motion.g
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        >
          <path
            d="M172 346 C268 320 326 242 362 178 C374 172 396 172 408 178 C444 242 504 318 618 346 Z"
            fill="url(#sift-fuji-fill)"
          />
          <path
            d="M172 346 C268 320 326 242 362 178 C374 172 396 172 408 178 C444 242 504 318 618 346"
            stroke="var(--ca-kon)"
            strokeOpacity="0.62"
            strokeWidth="1.25"
            fill="none"
          />
          {/* Engraved vertical shadow ridges */}
          <path
            d="M362 178 L330 278 M374 180 L362 292 M396 180 L414 296 M408 178 L458 286"
            stroke="var(--ca-porcelain)"
            strokeOpacity="0.18"
            strokeWidth="0.9"
          />
          {/* Crisp Porcelain snow cap with fingered ukiyo-e tongues */}
          <path
            d="M362 178 C374 172 396 172 408 178 L428 214 L411 206 L399 224 L386 208 L372 226 L360 205 L344 216 Z"
            fill="var(--ui-bg)"
            stroke="var(--ca-kon)"
            strokeOpacity="0.45"
            strokeWidth="0.9"
          />
        </motion.g>

        {/* Horizontal cloud bands (kasumi) — subtle drift */}
        <motion.g
          animate={reduced ? undefined : { x: [0, 10, 0] }}
          transition={
            reduced ? undefined : { duration: 18, repeat: Infinity, ease: 'easeInOut' }
          }
        >
          <path
            d="M140 218 H292 C304 218 304 228 290 228 H178 C164 228 164 236 182 236 H254"
            stroke="var(--ca-nezumi)"
            strokeOpacity="0.42"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <path
            d="M474 236 H612 M506 244 H638"
            stroke="var(--ca-nezumi)"
            strokeOpacity="0.34"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <path
            d="M276 286 H448"
            stroke="var(--ui-bg)"
            strokeOpacity="0.65"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </motion.g>

        {/* Small birds near rising sun shoulder */}
        <g stroke="var(--ca-kon)" strokeOpacity="0.72" strokeWidth="1.2" strokeLinecap="round">
          <path d="M294 148 Q299 143 304 147 Q309 143 314 148" />
          <path d="M322 134 Q326 130 330 133 Q334 130 338 134" />
          <path d="M278 164 Q281.5 160.5 285 163 Q288.5 160.5 292 164" />
        </g>

        {/* Midground ridge + fine contour engraving fill */}
        <path
          d="M18 358 Q112 292 224 334 T436 330 T688 352 L688 398 L18 398 Z"
          fill="url(#sift-ridge-mid)"
        />
        <path
          d="M18 358 Q112 292 224 334 T436 330 T688 352 L688 398 L18 398 Z"
          fill="url(#sift-engraving-hatch)"
        />

        {/* Foreground ridge + distant minimalist pine trees (matsu) */}
        <path
          d="M12 378 Q92 332 184 366 Q246 388 320 388 H692 V412 H12 Z"
          fill="url(#sift-ridge-near)"
        />
        {/* Pine tree 1 */}
        <g fill="var(--ca-kon)" fillOpacity="0.88">
          <path d="M98 340 L84 352 H112 Z" />
          <path d="M98 330 L87 341 H109 Z" />
          <path d="M98 322 L90 331 H106 Z" />
          <rect x="96.5" y="352" width="3" height="8" />
          {/* Pine tree 2 */}
          <path d="M122 346 L111 356 H133 Z" />
          <path d="M122 338 L113 347 H131 Z" />
          <rect x="120.8" y="356" width="2.4" height="6" />
          {/* Pine tree 3 */}
          <path d="M74 351 L65 360 H83 Z" />
          <path d="M74 344 L67 352 H81 Z" />
          <rect x="73" y="360" width="2" height="5" />
        </g>

        {/* Restrained Seigaiha arcs + data-filtration horizontal rule strata */}
        <g stroke="var(--ca-kon)" strokeOpacity="0.34" strokeWidth="0.9">
          {/* Horizon strata lines resembling filtered message streams */}
          <line x1="24" y1="398" x2="696" y2="398" />
          <line x1="68" y1="412" x2="652" y2="412" strokeOpacity="0.26" />
          <line x1="128" y1="426" x2="610" y2="426" strokeOpacity="0.2" />
          <line x1="210" y1="440" x2="560" y2="440" strokeOpacity="0.14" />

          {/* Two crisp Seigaiha wave crest groups bottom-right */}
          <path d="M454 412 A18 18 0 0 1 490 412" fill="none" />
          <path d="M460 412 A12 12 0 0 1 484 412" fill="none" />
          <path d="M466 412 A6 6 0 0 1 478 412" fill="none" />

          <path d="M490 412 A18 18 0 0 1 526 412" fill="none" />
          <path d="M496 412 A12 12 0 0 1 520 412" fill="none" />
          <path d="M502 412 A6 6 0 0 1 514 412" fill="none" />

          <path d="M472 426 A18 18 0 0 1 508 426" fill="none" strokeOpacity="0.24" />
          <path d="M478 426 A12 12 0 0 1 502 426" fill="none" strokeOpacity="0.24" />

          <path d="M526 412 A18 18 0 0 1 562 412" fill="none" />
          <path d="M532 412 A12 12 0 0 1 556 412" fill="none" />
          <path d="M538 412 A6 6 0 0 1 550 412" fill="none" />
        </g>

        {/* Fine red artisan seal mark tucked gently at bottom-right horizon */}
        <g opacity="0.72">
          <rect
            x="634"
            y="381"
            width="16"
            height="16"
            rx="1.5"
            stroke="var(--ca-crimson)"
            strokeWidth="1.2"
            fill="none"
          />
          <line
            x1="638"
            y1="386"
            x2="646"
            y2="386"
            stroke="var(--ca-crimson)"
            strokeWidth="1.1"
          />
          <line
            x1="642"
            y1="386"
            x2="642"
            y2="393"
            stroke="var(--ca-crimson)"
            strokeWidth="1.1"
          />
        </g>
      </g>
    </svg>
  );
}
