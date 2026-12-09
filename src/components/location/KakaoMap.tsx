'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from '@/components/common/Icon';
import { clinic } from '@/data/clinic';

/**
 * 오시는 길 카카오 지도.
 * - 키: 아래 KEY (카카오디벨로퍼스 JavaScript 키, 도메인 등록 필요)
 * - 키가 없거나 지도를 못 불러오면 '카카오맵에서 보기' 안내로 대신해요 (페이지는 그대로)
 * - 마우스 휠로는 확대되지 않게 해서 페이지 스크롤이 지도에 걸리지 않아요. 확대·축소는 버튼으로.
 * - 휴대폰에서는 한 손가락 드래그가 페이지 스크롤이 되도록 지도 끌기를 꺼요. 길찾기는 카카오맵 앱으로.
 */

// 카카오디벨로퍼스 '이종석 치과' 앱(ID 1329911)의 JavaScript 키. 브라우저에 공개되는 키라 코드에 둬도 되고,
// 등록한 도메인(leedent.co.kr, leedent.netlify.app, localhost:3000)에서만 동작해요. 바꾸려면 환경변수로 덮어써요.
const KEY = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY || '31d70724fb59946dda8b178e9357a83b';
const LEVEL = 3;
const SDK_ID = 'kakao-map-sdk';

/* 카카오 지도 SDK 에서 쓰는 부분만 타입으로 */
type KakaoLatLng = object;
type KakaoMapInstance = {
  getLevel(): number;
  setLevel(level: number, opts?: { animate?: boolean }): void;
  setCenter(latlng: KakaoLatLng): void;
  relayout(): void;
  setZoomable(on: boolean): void;
  setDraggable(on: boolean): void;
};
type KakaoMaps = {
  load(cb: () => void): void;
  LatLng: new (lat: number, lng: number) => KakaoLatLng;
  Map: new (el: HTMLElement, opts: { center: KakaoLatLng; level: number }) => KakaoMapInstance;
  Marker: new (opts: { position: KakaoLatLng; map: KakaoMapInstance; title?: string }) => object;
  CustomOverlay: new (opts: { position: KakaoLatLng; content: HTMLElement; yAnchor: number; map: KakaoMapInstance }) => object;
};
declare global {
  interface Window {
    kakao?: { maps: KakaoMaps };
  }
}

function loadSdk(): Promise<KakaoMaps> {
  return new Promise((resolve, reject) => {
    if (window.kakao?.maps) return window.kakao.maps.load(() => resolve(window.kakao!.maps));
    let s = document.getElementById(SDK_ID) as HTMLScriptElement | null;
    if (!s) {
      s = document.createElement('script');
      s.id = SDK_ID;
      s.async = true;
      s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KEY}&autoload=false`;
      document.head.appendChild(s);
    }
    s.addEventListener('load', () => (window.kakao?.maps ? window.kakao.maps.load(() => resolve(window.kakao!.maps)) : reject(new Error('sdk'))));
    s.addEventListener('error', () => reject(new Error('sdk')));
  });
}

/** compact: 메인 '오시는 길' 카드 안에 넣는 작은 지도 (안내 문구 없이, 카드 남는 높이를 채워요) */
export default function KakaoMap({ compact = false, className = '' }: { compact?: boolean; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<KakaoMapInstance | null>(null);
  const center = useRef<KakaoLatLng | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>(KEY ? 'loading' : 'error');
  const [level, setLevelState] = useState(LEVEL);

  useEffect(() => {
    const el = box.current;
    if (!KEY || !el) return;
    let alive = true;
    // 화면에 가까워졌을 때만 지도를 불러와요
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        loadSdk()
          .then((maps) => {
            if (!alive) return;
            const pos = new maps.LatLng(clinic.address.lat, clinic.address.lng);
            const m = new maps.Map(el, { center: pos, level: LEVEL });
            m.setZoomable(false);
            if (window.matchMedia('(pointer: coarse)').matches) m.setDraggable(false);
            new maps.Marker({ position: pos, map: m, title: clinic.name });
            const label = document.createElement('div');
            label.className = 'kmap-label';
            label.textContent = clinic.name;
            new maps.CustomOverlay({ position: pos, content: label, yAnchor: 2.6, map: m });
            map.current = m;
            center.current = pos;
            setState('ready');
          })
          .catch(() => alive && setState('error'));
      },
      { rootMargin: '300px' },
    );
    io.observe(el);
    // 화면 크기가 바뀌면 지도 다시 맞추기
    const ro = new ResizeObserver(() => {
      if (map.current && center.current) {
        map.current.relayout();
        map.current.setCenter(center.current);
      }
    });
    ro.observe(el);
    return () => {
      alive = false;
      io.disconnect();
      ro.disconnect();
    };
  }, []);

  const zoom = useCallback((by: number) => {
    const m = map.current;
    if (!m) return;
    const next = Math.min(9, Math.max(1, m.getLevel() + by));
    m.setLevel(next, { animate: true });
    setLevelState(next);
  }, []);

  const reset = useCallback(() => {
    const m = map.current;
    if (!m || !center.current) return;
    m.setLevel(LEVEL, { animate: true });
    m.setCenter(center.current);
    setLevelState(LEVEL);
  }, []);

  const btn =
    'flex size-12 items-center justify-center leading-none text-ink hover:bg-brand-soft disabled:opacity-40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-deep';

  return (
    <figure
      className={`flex flex-col overflow-hidden border border-line bg-surface ${compact ? 'rounded-xl' : 'rounded-[1.5rem]'} ${className}`}
    >
      <div
        className={`relative bg-brand-soft ${
          compact ? 'aspect-[4/3] sm:aspect-[16/9] lg:aspect-auto lg:min-h-64 lg:flex-1' : 'aspect-[4/3] sm:aspect-[16/9] lg:aspect-[21/8]'
        }`}
      >
        <div
          ref={box}
          role="region"
          aria-label={`${clinic.name} 위치 지도: ${clinic.address.road}`}
          className={`absolute inset-0 ${state === 'error' ? 'hidden' : ''}`}
        />

        {state === 'loading' && (
          <p className="absolute inset-0 flex items-center justify-center text-ink-muted" aria-live="polite">
            지도 불러오는 중…
          </p>
        )}

        {state === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
            <Icon name="map" size={32} />
            <p className="text-[1.0625rem] font-semibold">지도는 카카오맵에서 볼 수 있어요</p>
            <a
              href={clinic.links.kakaoMap}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-line bg-surface px-5 text-button hover:border-ink"
            >
              카카오맵에서 보기
              <Icon name="external" size={18} />
            </a>
          </div>
        )}

        {state === 'ready' && (
          <>
            <a
              href={clinic.links.kakaoMap}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute top-4 left-4 z-10 inline-flex min-h-12 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-[0.9375rem] font-semibold shadow-[0_6px_20px_rgba(20,24,28,0.08)] hover:border-ink"
            >
              카카오맵 크게 보기
              <Icon name="external" size={16} />
            </a>
            <div className="absolute top-4 right-4 z-10 flex flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-[0_6px_20px_rgba(20,24,28,0.08)]">
              <button type="button" aria-label="지도 확대" onClick={() => zoom(-1)} disabled={level <= 1} className={`${btn} text-[1.5rem]`}>
                +
              </button>
              <button type="button" aria-label="지도 축소" onClick={() => zoom(1)} disabled={level >= 9} className={`${btn} border-t border-line text-[1.5rem]`}>
                −
              </button>
              <button type="button" aria-label="처음 위치로" onClick={reset} className={`${btn} border-t border-line text-[0.8125rem] font-semibold`}>
                처음
              </button>
            </div>
          </>
        )}
      </div>
      {!compact && (
        <figcaption className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-line px-5 py-3 text-caption text-ink-muted md:px-6">
          <span>+ / − 버튼으로 확대·축소해요. 길찾기는 카카오맵에서 할 수 있어요.</span>
        </figcaption>
      )}
    </figure>
  );
}
