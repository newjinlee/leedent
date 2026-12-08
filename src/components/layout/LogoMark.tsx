import { useId } from 'react';

/**
 * 임시 로고 심볼: 로비 사인월의 은빛 사과 + 잎 두 장을 단순화했어요.
 * 사인월의 사과는 한 입 베어 문 모양인데, 다른 회사 상표와 헷갈릴 수 있어 베어 문 자국은 뺐어요.
 * 원본 로고 파일을 받으면 이 컴포넌트를 교체해요.
 */
export default function LogoMark({ size = 28, className = '' }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <linearGradient id={`${id}-m`} x1="8" y1="10" x2="40" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--c-metal-1)" />
          <stop offset="0.4" stopColor="var(--c-metal-2)" />
          <stop offset="0.62" stopColor="var(--c-metal-3)" />
          <stop offset="0.82" stopColor="var(--c-metal-4)" />
          <stop offset="1" stopColor="var(--c-metal-2)" />
        </linearGradient>
      </defs>
      <path
        d="M24 16.5c-4-2.6-10.2-2.4-13.3 2.1-3.6 5.1-2.6 13.4 1.3 19.2 2.4 3.6 5.2 5.9 8 5.5 1.9-.3 2.7-1 4-1s2.1.7 4 1c2.8.4 5.6-1.9 8-5.5 3.9-5.8 4.9-14.1 1.3-19.2-3.1-4.5-9.3-4.7-13.3-2.1Z"
        fill={`url(#${id}-m)`}
        stroke="var(--c-metal-3)"
        strokeWidth="0.8"
      />
      <path d="M24 15.5c-.2-4.2 2.4-7.7 6.8-8.8.1 4.4-2.6 7.9-6.8 8.8Z" fill={`url(#${id}-m)`} stroke="var(--c-metal-3)" strokeWidth="0.8" />
      <path d="M35.5 9.5c2.2-2.6 5.7-3.3 8.5-2-1.6 2.7-5.2 3.7-8.5 2Z" fill={`url(#${id}-m)`} stroke="var(--c-metal-3)" strokeWidth="0.8" />
    </svg>
  );
}
