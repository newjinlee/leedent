'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { TreatmentSlug } from '@/data/clinic';
import { DEFAULT_CONTENT, summarizeHours, toDayHours, type HoursDay, type MonthNotice, type ScheduleRules } from '@/lib/site-content';

/** 브라우저 쪽 컴포넌트(진료 상태, 시간표, 헤더, 메뉴)가 쓰는 부분만 내려보내요. */
export type ClientContent = {
  hours: HoursDay[];
  /** 휴진 규칙 (공휴일 있는 주 목요일 진료, 날짜별로 바꾼 것) */
  schedule: ScheduleRules;
  /** 이번 달 진료 안내 팝업 설정 */
  monthNotice: MonthNotice;
  descriptions: Record<TreatmentSlug, string>;
};

const fallback: ClientContent = {
  hours: DEFAULT_CONTENT.hours,
  schedule: DEFAULT_CONTENT.schedule,
  monthNotice: DEFAULT_CONTENT.monthNotice,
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
    () => ({ ...value, rows: toDayHours(value.hours), summary: summarizeHours(value.hours, value.schedule) }),
    [value],
  );
}
