'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

const INTERVAL = 6000;

/**
 * 첫 화면 사진 슬라이드: 아트월(첫 장) + 원장님이 고른 시설 사진.
 * - 6초마다 천천히 겹쳐 바뀌어요. 마우스를 올리거나 키보드로 들어오면 멈춰요
 * - 일시정지 버튼 (스스로 움직이는 화면은 멈출 수 있어야 해요, WCAG 2.2.2)
 * - 휴대폰 '동작 줄이기' 설정이면 저절로 넘기지 않아요 (점을 눌러 넘기기만)
 * - 창이 안 보이면(다른 탭) 멈춰요
 * slides 는 서버에서 그린 사진들 (첫 장만 먼저 불러와요)
 */
export default function HeroSlides({ slides, labels, maskClassName = '' }: { slides: ReactNode[]; labels: string[]; maskClassName?: string }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hold, setHold] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [hidden, setHidden] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const many = slides.length > 1;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(mq.matches);
    const vis = () => setHidden(document.visibilityState === 'hidden');
    sync();
    mq.addEventListener('change', sync);
    document.addEventListener('visibilitychange', vis);
    return () => {
      mq.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', vis);
    };
  }, []);

  const playing = many && !paused && !hold && !reduced && !hidden;
  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => setIndex((i) => (i + 1) % slides.length), INTERVAL);
    return () => window.clearTimeout(t);
  }, [playing, index, slides.length]);

  return (
    <div
      ref={rootRef}
      className="absolute inset-0"
      role={many ? 'region' : undefined}
      aria-roledescription={many ? '슬라이드' : undefined}
      aria-label={many ? '원내 사진' : undefined}
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node | null)) setHold(false);
      }}
    >
      <div className={`absolute inset-0 ${maskClassName}`}>
        {slides.map((s, i) => (
          <div
            key={i}
            aria-hidden={i !== index}
            className={`absolute inset-0 transition-opacity duration-1000 ease-out motion-reduce:transition-none ${i === index ? 'opacity-100' : 'opacity-0'}`}
          >
            {s}
          </div>
        ))}
      </div>

      {many && (
        // 폰: 사진 오른쪽 위 (아래쪽은 글 패널이 덮어요) / PC: 사진 아래 가운데
        <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 rounded-full bg-black/25 px-2 py-1.5 backdrop-blur-sm lg:top-auto lg:right-auto lg:bottom-32 lg:left-[58%] lg:-translate-x-1/2">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`${i + 1}번 사진 보기: ${labels[i] ?? ''}`}
              aria-current={i === index}
              onClick={() => setIndex(i)}
              className="group flex size-7 items-center justify-center"
            >
              <span
                aria-hidden="true"
                className={`block size-2.5 rounded-full border-[1.5px] border-white transition-colors ${i === index ? 'bg-white' : 'bg-transparent group-hover:bg-white/50'}`}
              />
            </button>
          ))}
          {!reduced && (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? '사진 자동 넘김 켜기' : '사진 자동 넘김 멈추기'}
            aria-pressed={paused}
            className="ml-0.5 flex size-7 items-center justify-center text-white"
          >
            {paused ? (
              <svg aria-hidden="true" viewBox="0 0 16 16" width="12" height="12" fill="currentColor">
                <path d="M4 2.5v11l9-5.5z" />
              </svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 16 16" width="12" height="12" fill="currentColor">
                <path d="M4 2.5h3v11H4zM9 2.5h3v11H9z" />
              </svg>
            )}
          </button>
          )}
        </div>
      )}
      <p className="sr-only" aria-live={playing ? 'off' : 'polite'}>
        {many ? `${slides.length}장 중 ${index + 1}번째: ${labels[index] ?? ''}` : ''}
      </p>
    </div>
  );
}
