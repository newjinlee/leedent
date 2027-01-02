import type { DayHours } from '@/data/clinic';
import { holidayOn } from '@/data/holidays';
import { dayOfYmd, rowForDate } from './clinic-status';
import { closureOn, type Closure } from './closures';
import { addDays } from './dates';
import type { ScheduleRules } from './site-content';

/**
 * 달력 한 칸의 상태. 관리자 휴진 달력과 방문자 팝업 달력이 같이 써요.
 * - closure: 원장님이 등록한 휴진 (여름 휴가, 학회 …)
 * - holiday: 공휴일 (src/data/holidays.ts)
 * - regular: 정기 휴진 요일 (목·일)
 * - open: 진료 (holidayWeek 면 '공휴일 있는 주라서 문 여는 목요일')
 */
export type DayInfo =
  | { kind: 'closure'; label: string; closure: Closure }
  | { kind: 'holiday'; label: string }
  | { kind: 'regular'; label: string; override?: 'closed' }
  | { kind: 'open'; label: string; holidayWeek: boolean; override?: 'open' };

export function dayInfo(
  ymd: string,
  closures: readonly Closure[],
  rows?: readonly DayHours[],
  schedule?: ScheduleRules,
): DayInfo {
  const closure = closureOn(ymd, closures);
  if (closure) return { kind: 'closure', label: closure.reason, closure };
  const row = rowForDate(ymd, rows, schedule);
  if (row.override === 'closed') return { kind: 'regular', label: '휴진', override: 'closed' };
  if (row.override === 'open') return { kind: 'open', label: '진료', holidayWeek: false, override: 'open' };
  const holiday = holidayOn(ymd);
  if (holiday) return { kind: 'holiday', label: holiday };
  if (row.closed) return { kind: 'regular', label: row.note ?? '휴진' };
  const holidayWeek = row.holidayWeek === true;
  return { kind: 'open', label: holidayWeek ? '진료' : '', holidayWeek };
}

/** 원래 쉬는 날인지 (공휴일·정기 휴진) */
export const isRuleClosed = (info: DayInfo) => info.kind === 'holiday' || info.kind === 'regular';

/** 'YYYY-MM' + n개월 */
export function addMonths(ym: string, n: number) {
  const [y, m] = ym.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1 + n, 1));
  return t.toISOString().slice(0, 7);
}

/** 달력 칸 (일요일 시작, 한 주 7칸). 앞뒤 빈칸은 null */
export function monthGrid(ym: string): (string | null)[][] {
  const first = `${ym}-01`;
  const lead = dayOfYmd(first);
  const days: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let d = first; d.startsWith(ym); d = addDays(d, 1)) days.push(d);
  while (days.length % 7) days.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  return weeks;
}

/** 시작일 ~ 마지막 날이 걸친 달들 (최대 max 개) */
export function monthsBetween(start: string, end: string, max = 2) {
  const out: string[] = [];
  for (let ym = start.slice(0, 7); ym <= end.slice(0, 7) && out.length < max; ym = addMonths(ym, 1)) out.push(ym);
  return out;
}

/**
 * 고른 날짜들 → 이어진 구간들.
 * 사이에 낀 날이 전부 원래 쉬는 날(목·일·공휴일)이면 하나로 이어요.
 * 예: 12/26(토)·12/28(월) 선택 → 12/27(일)은 원래 휴진이라 '12/26 ~ 12/28' 한 건
 */
export function groupRuns(
  days: Iterable<string>,
  closures: readonly Closure[],
  rows?: readonly DayHours[],
  schedule?: ScheduleRules,
) {
  const sorted = [...new Set(days)].sort();
  const runs: { start: string; end: string }[] = [];
  for (const d of sorted) {
    const last = runs[runs.length - 1];
    if (last) {
      let bridge = true;
      for (let g = addDays(last.end, 1); g < d; g = addDays(g, 1)) {
        if (!isRuleClosed(dayInfo(g, closures, rows, schedule))) {
          bridge = false;
          break;
        }
      }
      if (bridge) {
        last.end = d;
        continue;
      }
    }
    runs.push({ start: d, end: d });
  }
  return runs;
}

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

/** 스크린리더용: '12월 25일 금요일, 휴진 (성탄절)' */
export function dayAria(ymd: string, info: DayInfo) {
  const [, m, d] = ymd.split('-').map(Number);
  const head = `${m}월 ${d}일 ${WEEK[dayOfYmd(ymd)]}요일`;
  const tail =
    info.kind === 'closure'
      ? `휴진 (${info.label})`
      : info.kind === 'holiday'
        ? `공휴일 휴진 (${info.label})`
        : info.kind === 'regular'
          ? info.override
            ? '휴진 (직접 바꿈)'
            : info.label
          : info.override
            ? '진료 (직접 바꿈)'
            : info.holidayWeek
              ? '공휴일이 있는 주라 진료'
              : '진료';
  return `${head}, ${tail}`;
}

/** 휴진 기간이 걸친 주(일~토)들. 주가 max 개보다 많으면 null (그땐 한 달 달력으로) */
export function weekRows(start: string, end: string, max = 3): string[][] | null {
  let d = addDays(start, -dayOfYmd(start));
  const rows: string[][] = [];
  while (d <= end) {
    rows.push(Array.from({ length: 7 }, (_, i) => addDays(d, i)));
    if (rows.length > max) return null;
    d = addDays(d, 7);
  }
  return rows;
}

/** 휴진이 끝난 뒤 처음 진료하는 날과 시작 시간 (정기 휴진·공휴일·다른 휴진은 건너뛰어요) */
export function reopenAfter(end: string, closures: readonly Closure[], rows?: readonly DayHours[], schedule?: ScheduleRules) {
  for (let i = 1; i <= 60; i++) {
    const ymd = addDays(end, i);
    const row = rowForDate(ymd, rows, schedule);
    if (row.closed || closureOn(ymd, closures)) continue;
    return { ymd, open: row.open };
  }
  return null;
}
