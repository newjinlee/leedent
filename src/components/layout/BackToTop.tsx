'use client';

import { useEffect, useState } from 'react';
import Icon from '@/components/common/Icon';
import { useHideOnScroll } from '@/lib/use-hide-on-scroll';

/**
 * 맨 위로 버튼: 페이지 끝 근처(마지막 한 화면)에 오면 나타나요.
 * 모바일은 하단 바 바로 위(--cta-h), 넓은 PC는 오른쪽 세로 버튼 묶음 위에 둬요.
 */
export default function BackToTop() {
  const [show, setShow] = useState(false);
  // 모바일 하단 바가 내려가 있으면 버튼도 화면 아래로 붙여요
  const barHidden = useHideOnScroll();
  useEffect(() => {
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setShow(y > window.innerHeight && y >= max - window.innerHeight);
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const toTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    // 키보드·스크린리더 사용자도 맨 위에서 다시 시작하도록
    document.querySelector<HTMLElement>('header a')?.focus({ preventScroll: true });
  };

  return (
    <button
      type="button"
      onClick={toTop}
      aria-label="맨 위로"
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      className={`fixed right-3 ${barHidden ? 'bottom-[calc(env(safe-area-inset-bottom)+0.75rem)]' : 'bottom-[calc(var(--cta-h,5.5rem)+0.75rem)]'} z-30 flex size-12 items-center justify-center rounded-full border border-line bg-surface text-ink shadow-[0_6px_20px_rgba(0,0,0,0.12)] transition-[opacity,translate,bottom] duration-200 motion-reduce:transition-none lg:right-6 lg:bottom-6 2xl:bottom-[16.75rem] 2xl:size-[4.5rem] 2xl:rounded-2xl ${
        show ? 'opacity-100' : 'pointer-events-none translate-y-2 opacity-0'
      }`}
    >
      <Icon name="chevron-down" size={24} className="rotate-180" />
    </button>
  );
}
