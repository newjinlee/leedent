/** 날짜 문자열(YYYY-MM-DD) 유틸. 모두 한국 시간 기준으로 다뤄요. */

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

/** 지금(또는 주어진 시각)의 한국 날짜 YYYY-MM-DD */
export function kstDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(date);
}

function toUTC(ymd: string) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function addDays(ymd: string, days: number) {
  const t = toUTC(ymd);
  t.setUTCDate(t.getUTCDate() + days);
  return t.toISOString().slice(0, 10);
}

/** 두 날짜 사이 일수 (끝 포함) */
export function daysInclusive(start: string, end: string) {
  return Math.round((toUTC(end).getTime() - toUTC(start).getTime()) / 86_400_000) + 1;
}

/** '2026-12-24' → '12월 24일(목)' */
export function formatKoreanDate(ymd: string) {
  const t = toUTC(ymd);
  return `${t.getUTCMonth() + 1}월 ${t.getUTCDate()}일(${WEEK[t.getUTCDay()]})`;
}

/** 시작~끝 → '12월 24일(목)' 또는 '12월 24일(목) ~ 12월 26일(토)' */
export function formatRange(start: string, end: string) {
  return start === end ? formatKoreanDate(start) : `${formatKoreanDate(start)} ~ ${formatKoreanDate(end)}`;
}

export const isYmd = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
