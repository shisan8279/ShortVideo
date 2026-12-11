import { useId } from "react";
import type { Motif } from "../types";

export function ShotStill({ palette, className = "" }: { palette: number; className?: string }) {
  const raw = useId().replace(/:/g, "");
  const variant = ((palette % 8) + 8) % 8;
  return (
    <svg className={`still-svg ${className}`} viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${raw}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={bgTop[variant]} />
          <stop offset="55%" stopColor={bgMid[variant]} />
          <stop offset="100%" stopColor="#07060c" />
        </linearGradient>
        <linearGradient id={`${raw}-floor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2a1844" />
          <stop offset="100%" stopColor="#07060d" />
        </linearGradient>
        <radialGradient id={`${raw}-planet`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffd0f2" />
          <stop offset="28%" stopColor="#ff4fa3" />
          <stop offset="62%" stopColor="#6a3cff" />
          <stop offset="100%" stopColor="#1a0b33" />
        </radialGradient>
        <filter id={`${raw}-glow`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id={`${raw}-vignette`} cx="50%" cy="45%" r="70%">
          <stop offset="50%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.72" />
        </radialGradient>
      </defs>
      <rect width="1600" height="900" fill={`url(#${raw}-bg)`} />
      {variant === 0 && <Corridor prefix={raw} />}
      {variant === 1 && <Viewport prefix={raw} />}
      {variant === 2 && <Battle />}
      {variant === 3 && <Bridge prefix={raw} />}
      {variant === 4 && <Robot prefix={raw} />}
      {variant === 5 && <Key prefix={raw} />}
      {variant === 6 && <Gate prefix={raw} />}
      {variant === 7 && <Dawn />}
      <rect width="1600" height="900" fill={`url(#${raw}-vignette)`} />
    </svg>
  );
}

const bgTop = ["#2a0d4a", "#1a1448", "#2a0a28", "#10182e", "#12151c", "#241028", "#140a28", "#3a2058"];
const bgMid = ["#4a1570", "#5a2068", "#6a1848", "#243056", "#1c2834", "#4a1848", "#3a1868", "#d07aa8"];

function Corridor({ prefix }: { prefix: string }) {
  return (
    <g>
      <polygon points="160,880 1440,880 980,430 620,430" fill={`url(#${prefix}-floor)`} />
      <polygon points="180,40 1420,40 1000,390 600,390" fill="#120818" />
      <polygon points="0,80 560,400 500,860 0,900" fill="#14091f" />
      <polygon points="1600,80 1040,400 1100,860 1600,900" fill="#14091f" />
      {[0, 1, 2, 3, 4, 5].map((index) => {
        const inset = 70 + index * 78;
        const y = 860 - index * 72;
        return (
          <polygon
            key={index}
            points={`${180 + inset},${y} ${1420 - inset},${y} ${1380 - inset},${y - 28} ${220 + inset},${y - 28}`}
            fill="none"
            stroke={index % 2 ? "#ff4fa3" : "#8d6bff"}
            strokeWidth="3"
            opacity={0.75 - index * 0.08}
            filter={`url(#${prefix}-glow)`}
          />
        );
      })}
      <polygon points="250,760 1350,760 1280,700 320,700" fill="#ff4fa3" opacity="0.16" />
      <polygon points="430,620 1170,620 1120,580 480,580" fill="#7c5cff" opacity="0.18" />
      <polygon points="700,470 900,470 940,560 660,560" fill="#1a0a28" stroke="#ff7ad1" strokeWidth="4" filter={`url(#${prefix}-glow)`} />
      <circle cx="800" cy="500" r="54" fill={`url(#${prefix}-planet)`} />
      <ellipse cx="800" cy="500" rx="70" ry="16" fill="none" stroke="#ffe1f6" strokeWidth="3" opacity="0.7" />
      {[180, 320, 460].map((y) => (
        <g key={y}>
          <rect x="70" y={y} width="18" height="46" rx="4" fill="#ff4fa3" opacity="0.85" />
          <rect x="1512" y={y + 20} width="18" height="46" rx="4" fill="#7c5cff" opacity="0.85" />
        </g>
      ))}
    </g>
  );
}

function Viewport({ prefix }: { prefix: string }) {
  return (
    <g>
      <rect x="180" y="80" width="1240" height="740" rx="180" fill="#07060e" stroke="#ff4fa3" strokeWidth="18" />
      <rect x="210" y="110" width="1180" height="680" rx="150" fill="#120818" />
      <circle cx="1040" cy="390" r="180" fill={`url(#${prefix}-planet)`} />
      <path d="M860 430 C980 300 1220 300 1280 470" fill="none" stroke="#ffe6f7" strokeWidth="8" opacity="0.45" />
      <g fill="#ffb15a">
        <circle cx="760" cy="300" r="8" />
        <circle cx="820" cy="250" r="5" />
        <circle cx="690" cy="360" r="6" />
        <circle cx="900" cy="340" r="4" />
      </g>
      <path d="M430 760 C470 560 520 520 560 500 C520 560 500 680 520 820 L360 860 Z" fill="#1a1024" />
      <path d="M470 500 C500 430 540 410 560 430 C530 450 520 490 530 540" fill="none" stroke="#c84bff" strokeWidth="8" />
      <rect x="250" y="150" width="220" height="10" fill="#7c5cff" opacity="0.5" />
    </g>
  );
}

function Battle() {
  return (
    <g>
      <polygon points="180,640 520,420 620,470 300,720" fill="#2a1038" stroke="#ff4fa3" strokeWidth="4" />
      <polygon points="1080,560 1460,380 1520,450 1160,680" fill="#24102e" stroke="#9b7bff" strokeWidth="4" />
      <path d="M640 300 L760 520" stroke="#ffe1f4" strokeWidth="6" opacity="0.7" />
      <path d="M980 260 L860 500" stroke="#ffd2f0" strokeWidth="4" opacity="0.55" />
      <circle cx="700" cy="340" r="70" fill="#ff4f8a" opacity="0.85" />
      <circle cx="700" cy="340" r="120" fill="#ff4fa3" opacity="0.18" />
      <circle cx="1040" cy="430" r="46" fill="#fff" opacity="0.8" />
      <circle cx="1120" cy="390" r="24" fill="#ffb15a" />
      <polygon points="760,250 800,330 720,330" fill="#fff" opacity="0.8" />
      <rect x="0" y="760" width="1600" height="140" fill="#140812" />
    </g>
  );
}

function Bridge({ prefix }: { prefix: string }) {
  return (
    <g>
      <polygon points="360,820 1240,820 1100,520 500,520" fill="#10182c" stroke="#6d8bff" strokeWidth="3" />
      <polygon points="560,620 1040,620 1000,540 600,540" fill="#7c5cff" opacity="0.35" filter={`url(#${prefix}-glow)`} />
      <path d="M620 590 H980" stroke="#b9f4ff" strokeWidth="3" opacity="0.7" />
      <path d="M700 560 H920" stroke="#ff4fa3" strokeWidth="3" opacity="0.8" />
      <circle cx="800" cy="580" r="8" fill="#fff" />
      <path d="M470 820 C500 640 560 560 600 540 C560 620 540 720 560 860 Z" fill="#161222" />
      <path d="M1080 820 C1040 650 990 570 960 540 C1010 620 1040 730 1020 870 Z" fill="#1a1428" />
      <path d="M560 500 C590 430 620 410 640 450" fill="none" stroke="#c84bff" strokeWidth="8" />
      <rect x="180" y="180" width="1240" height="16" fill="#243056" />
      <rect x="220" y="220" width="80" height="220" fill="#6d8bff" opacity="0.25" />
      <rect x="1300" y="220" width="80" height="220" fill="#ff4fa3" opacity="0.25" />
    </g>
  );
}

function Robot({ prefix }: { prefix: string }) {
  return (
    <g>
      <rect x="430" y="620" width="740" height="220" rx="40" fill="#d9e2ea" />
      <rect x="560" y="180" width="480" height="460" rx="180" fill="#f4f7fb" />
      <rect x="620" y="340" width="360" height="70" rx="30" fill="#10141c" />
      <rect x="650" y="358" width="220" height="34" rx="17" fill="#7ee7ff" filter={`url(#${prefix}-glow)`} />
      <circle cx="800" cy="760" r="28" fill="#16343a" stroke="#7ee7ff" strokeWidth="6" />
      <path d="M500 250 H620" stroke="#c5d0da" strokeWidth="14" />
      <path d="M980 250 H1100" stroke="#c5d0da" strokeWidth="14" />
      <rect x="470" y="700" width="90" height="18" rx="6" fill="#9aa7b4" />
    </g>
  );
}

function Key({ prefix }: { prefix: string }) {
  return (
    <g>
      <path d="M520 860 C620 620 700 560 820 540 C760 680 760 760 820 900 Z" fill="#3a241f" />
      <path d="M900 860 C820 640 900 560 1040 600 C980 700 1000 780 1080 900 Z" fill="#4a2c28" />
      <polygon points="760,430 860,470 820,620 700,580" fill="#d5d8e4" stroke="#ffd0f2" strokeWidth="6" filter={`url(#${prefix}-glow)`} />
      <polygon points="790,470 830,490 810,560 760,540" fill="#7c5cff" opacity="0.7" />
      <rect x="180" y="120" width="1240" height="660" fill="#ff4fa3" opacity="0.08" />
    </g>
  );
}

function Gate({ prefix }: { prefix: string }) {
  return (
    <g>
      <ellipse cx="800" cy="470" rx="250" ry="340" fill="none" stroke="#fff" strokeWidth="18" filter={`url(#${prefix}-glow)`} />
      <ellipse cx="800" cy="470" rx="210" ry="290" fill="none" stroke="#ff4fa3" strokeWidth="10" />
      <ellipse cx="800" cy="470" rx="150" ry="210" fill="#f7e9ff" opacity="0.85" />
      <polygon points="180,760 460,620 520,700 240,860" fill="#1a1030" />
      <rect x="120" y="700" width="280" height="36" fill="#7c5cff" opacity="0.7" />
    </g>
  );
}

function Dawn() {
  return (
    <g>
      <rect width="1600" height="900" fill="#f2c2d8" opacity="0.35" />
      <circle cx="1120" cy="300" r="160" fill="#fff6ea" />
      <path d="M640 900 C690 560 760 460 820 430 C760 540 760 700 800 920 Z" fill="#2a1830" />
      <path d="M760 470 C800 390 850 370 870 420" fill="none" stroke="#ffd0ea" strokeWidth="10" />
      <rect y="760" width="1600" height="140" fill="#f7d7e6" opacity="0.35" />
    </g>
  );
}

export function Portrait({ motif, accent, name }: { motif: Motif; accent: string; name: string }) {
  const raw = useId().replace(/:/g, "");
  return (
    <svg className="portrait" viewBox="0 0 80 96" aria-hidden="true">
      <defs>
        <linearGradient id={`${raw}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#22182e" />
          <stop offset="100%" stopColor={accent} />
        </linearGradient>
      </defs>
      <rect width="80" height="96" fill={`url(#${raw}-bg)`} />
      {motif === "robot" ? <RobotBust /> : motif === "voice" ? <VoiceBust /> : <HumanBust motif={motif} name={name} />}
    </svg>
  );
}

function HumanBust({ motif, name }: { motif: Motif; name: string }) {
  const hair = motif === "kael" ? "#1c140e" : motif === "custom" ? "#241833" : "#140c18";
  const skin = motif === "kael" ? "#d7aa86" : "#e7c2a4";
  return (
    <g>
      <path d="M14 96 C16 70 22 64 40 64 C58 64 64 70 66 96 Z" fill="#1a1a24" />
      {motif === "zara" && <path d="M46 70 H62 V96 H52 Z" fill="#ff4fa3" />}
      <circle cx="40" cy="40" r="16" fill={skin} />
      <path d={motif === "kael" ? "M24 38 C26 22 54 22 56 40 C50 28 30 28 24 38 Z" : "M22 46 C20 24 28 16 40 16 C58 16 62 30 60 48 C52 30 30 28 22 46 Z"} fill={hair} />
      <path d="M32 42 H36 M44 42 H48" stroke="#2a1b16" strokeWidth="1.4" strokeLinecap="round" />
      {motif === "zara" && <path d="M30 36 L36 38" stroke="#6b3a3a" strokeWidth="1.2" />}
      {motif === "kael" && <circle cx="54" cy="44" r="1.4" fill="#d9dde8" />}
      {motif === "custom" && (
        <text x="40" y="46" textAnchor="middle" fontSize="14" fill="#fff" fontFamily="Outfit, sans-serif">
          {name.slice(0, 1).toUpperCase()}
        </text>
      )}
    </g>
  );
}

function RobotBust() {
  return (
    <g>
      <rect x="18" y="62" width="44" height="34" rx="6" fill="#e7eef4" />
      <rect x="24" y="18" width="32" height="40" rx="14" fill="#f7fbff" />
      <rect x="28" y="34" width="24" height="8" rx="4" fill="#10141c" />
      <rect x="30" y="36" width="14" height="4" rx="2" fill="#7ee7ff" />
      <circle cx="40" cy="78" r="4" fill="#14343c" stroke="#7ee7ff" strokeWidth="1.5" />
    </g>
  );
}

function VoiceBust() {
  return (
    <g>
      <circle cx="40" cy="48" r="10" fill="none" stroke="#fff" strokeWidth="2" opacity="0.85" />
      <circle cx="40" cy="48" r="18" fill="none" stroke="#ff8aa8" strokeWidth="2" opacity="0.7" />
      <circle cx="40" cy="48" r="26" fill="none" stroke="#fff" strokeWidth="1.5" opacity="0.35" />
      <circle cx="52" cy="40" r="3" fill="#ff5d73" />
    </g>
  );
}
