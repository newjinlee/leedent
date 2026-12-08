'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { TreatmentSlug } from '@/data/clinic';
import { DEFAULT_CONTENT, summarizeHours, toDayHours, type HoursDay } from '@/lib/site-content';

/** 브라우저 쪽 컴포넌트(진료 상태, 시간표, 헤더, 메뉴)가 쓰는 부분만 내려보내요. */
export type ClientContent = {
  hours: HoursDay[];
  descriptions: Record<TreatmentSlug, string>;
};

const fallback: ClientContent = {
  hours: DEFAULT_CONTENT.hours,
  descriptions: Object.fromEntries(
    Object.entries(DEFAULT_CONTENT.treatments).map(([slug, t]) => [slug, t.description]),
  ) as Record<TreatmentSlug, string>,
};

const Ctx = createContext<ClientContent>(fallback);

export function SiteContentProvider({ value, children }: { value: ClientContent; children: ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** 진료시간 행 + 요약 문구 + 진료과목 짧은 설명 */
export function useSiteContent() {
  const value = useContext(Ctx);
  return useMemo(
    () => ({ ...value, rows: toDayHours(value.hours), summary: summarizeHours(value.hours) }),
    [value],
  );
}
