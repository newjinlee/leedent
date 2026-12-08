import type { ReactNode } from 'react';
import type { TreatmentSlug } from '@/data/clinic';

/** 진료과목 라인 일러스트 (치아 모양 기반, 1.5px 선). 장식용이라 화면 낭독기에서는 숨겨요. */
const TOOTH = 'M14 9c-3.5-1.8-7.5.2-7.5 5.2 0 3.6 1 6.3 1.9 9.2.9 3 1.2 7.6 2.6 9.3 1.3 1.6 2.8.2 3.3-2.2.6-3 1.2-6.5 3.7-6.5s3.1 3.5 3.7 6.5c.5 2.4 2 3.8 3.3 2.2 1.4-1.7 1.7-6.3 2.6-9.3.9-2.9 1.9-5.6 1.9-9.2C29.5 9.2 25.5 7.2 22 9c-1.6.8-2.4 1.2-4 1.2s-2.4-.4-4-1.2Z';

const art: Record<TreatmentSlug, ReactNode> = {
  prosthodontics: (
    <>
      <path d={TOOTH} />
      <path d="M8.2 16.5c3.2-1.4 6.5-2 9.8-2s6.6.6 9.8 2" />
      <path d="M8 13c3.3-1 6.6-1.5 10-1.5s6.7.5 10 1.5" opacity=".55" />
    </>
  ),
  implant: (
    <>
      <path d="M10.5 9.5c0-2.5 2.6-4.3 7.5-4.3s7.5 1.8 7.5 4.3c0 3.4-2.2 6-7.5 6s-7.5-2.6-7.5-6Z" />
      <path d="M15 15.5v2.2h6v-2.2" />
      <path d="M15.5 20h5M15.8 23h4.4M16.2 26h3.6M16.6 29h2.8" />
      <path d="M15 17.7 16.8 31h2.4L21 17.7" />
    </>
  ),
  denture: (
    <>
      <path d="M5 21c0-7.5 5.8-12.5 13-12.5S31 13.5 31 21" />
      <path d="M5 21c2 3 7 5 13 5s11-2 13-5" />
      <path d="M9.5 16.5v3.5M13.5 13.5v5M18 12.5v5M22.5 13.5v5M26.5 16.5v3.5" />
    </>
  ),
  general: (
    <>
      <path d={TOOTH} />
      <circle cx="21.5" cy="15.5" r="2.2" />
    </>
  ),
  gum: (
    <>
      <path d={TOOTH} />
      <path d="M5 19.5c2.2-1.6 4.4-1.6 6.6 0s4.4 1.6 6.4 0 4.2-1.6 6.4 0 4.4 1.6 6.6 0" />
    </>
  ),
  extraction: (
    <>
      <path d="M14 13c-3.2-1.6-6.5.3-6.5 4.6 0 3 .9 5.3 1.6 7.7.8 2.5 1 6.3 2.2 7.7 1.1 1.3 2.4.2 2.8-1.8.5-2.5 1-5.4 3.1-5.4s2.6 2.9 3.1 5.4c.4 2 1.7 3.1 2.8 1.8 1.2-1.4 1.4-5.2 2.2-7.7.7-2.4 1.6-4.7 1.6-7.7 0-4.3-3.3-6.2-6.5-4.6" />
      <path d="M18 9V3M15.5 5.5 18 3l2.5 2.5" />
    </>
  ),
};

export default function TreatmentIcon({ slug, size = 44, className = '' }: { slug: TreatmentSlug; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {art[slug]}
    </svg>
  );
}
