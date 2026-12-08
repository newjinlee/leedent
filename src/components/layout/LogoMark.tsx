import { useId } from 'react';

/**
 * 로고 심볼: 로비 사인월의 은빛 사과를 그대로 옮겼어요 (원장님 확인).
 * 베어 문 자국 두 개 + 느낌표 모양 구멍 + 잎 두 장 꼭지.
 * 원본 좌표·생성 스크립트: 사진을 따라 그린 벡터 (public/brand/ 에 SVG·PNG 원본).
 * 색은 테마의 metal 토큰을 따라가요.
 */
const APPLE = 'M 150 152 C 178 145, 222 145, 246 150 C 256 194, 300 233, 356 228 L 347 252 C 346 302, 368 346, 402 362 C 396 442, 330 506, 235 508 C 128 509, 44 440, 45 330 C 46 232, 94 160, 150 152 Z M 100.0 329.9 A 44 16 60.0 1 0 144.0 406.1 A 44 16 60.0 1 0 100.0 329.9 Z M 153 427 A 8 8 0 1 0 169 427 A 8 8 0 1 0 153 427 Z';
const STEM = [
  'M 184 134 C 154 114, 150 72, 210 56 C 199 76, 193 102, 184 134 Z',
  'M 158 141 C 132 117, 96 117, 70 131 C 98 147, 132 152, 158 141 Z',
];
const SIDE = [
  'M 908 152 C 868 124, 861 70, 885 25 C 916 56, 926 106, 908 152 Z',
  'M 910 150 C 946 117, 990 111, 1031 125 C 1000 151, 955 166, 910 150 Z',
];

function Metal({ id }: { id: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="var(--c-metal-1)" />
      <stop offset="0.38" stopColor="var(--c-metal-2)" />
      <stop offset="0.6" stopColor="var(--c-metal-3)" />
      <stop offset="0.8" stopColor="var(--c-metal-4)" />
      <stop offset="1" stopColor="var(--c-metal-2)" />
    </linearGradient>
  );
}

const stroke = { stroke: 'var(--c-metal-3)', strokeWidth: 6, strokeLinejoin: 'round' as const };

/** 사과 + 꼭지 잎 (정사각에 가까운 비율) */
export default function LogoMark({ size = 28, className = '' }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      width={size * 0.800}
      height={size}
      viewBox="40 52 368 460"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <Metal id={`${id}-m`} />
      </defs>
      <path d={APPLE} fill={`url(#${id}-m)`} fillRule="evenodd" {...stroke} />
      {STEM.map((d) => (
        <path key={d} d={d} fill={`url(#${id}-m)`} {...stroke} />
      ))}
    </svg>
  );
}

/** '치과' 오른쪽 위 잎 두 장 */
export function LogoLeaves({ size = 14, className = '' }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      width={size * 1.205}
      height={size}
      viewBox="858 22 176 146"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <Metal id={`${id}-l`} />
      </defs>
      {SIDE.map((d) => (
        <path key={d} d={d} fill={`url(#${id}-l)`} {...stroke} strokeWidth={4} />
      ))}
    </svg>
  );
}
