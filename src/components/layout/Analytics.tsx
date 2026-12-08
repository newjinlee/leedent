'use client';

import { GoogleAnalytics, sendGAEvent } from '@next/third-parties/google';
import { useEffect } from 'react';

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

/**
 * 방문 분석 (GA4). 환경변수 NEXT_PUBLIC_GA_ID 가 있을 때만 켜져요.
 * - 페이지 방문은 GA4 가 자동으로 기록해요.
 * - 전화 버튼(tel:) 클릭 → 'click_call', 길찾기(카카오맵) 클릭 → 'click_directions',
 *   네이버 플레이스·카페 클릭 → 'click_naver' 이벤트로 남겨서 어떤 버튼이 문의로 이어지는지 봐요.
 * - 유입 경로(네이버·구글·직접 방문 등)는 GA4 의 '트래픽 획득' 보고서에서 확인해요.
 */
export default function Analytics() {
  useEffect(() => {
    if (!GA_ID) return;
    const onClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement | null)?.closest('a');
      if (!link) return;
      const href = link.getAttribute('href') ?? '';
      const where = link.closest('[aria-label]')?.getAttribute('aria-label') ?? link.closest('header, footer, main')?.tagName.toLowerCase() ?? 'unknown';
      if (href.startsWith('tel:')) sendGAEvent('event', 'click_call', { location: where, page: location.pathname });
      else if (href.includes('map.kakao.com')) sendGAEvent('event', 'click_directions', { location: where, page: location.pathname });
      else if (href.includes('naver')) sendGAEvent('event', 'click_naver', { location: where, page: location.pathname });
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  return GA_ID ? <GoogleAnalytics gaId={GA_ID} /> : null;
}
