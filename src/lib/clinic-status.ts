import { clinic, type DayHours } from '@/data/clinic';
import { holidayOn } from '@/data/holidays';
import { closureOn, type Closure } from './closures';
import { addDays, formatKoreanDate, kstDate } from './dates';

/**
 * 진료 상태. 정기 휴진(요일) + 공휴일(src/data/holidays.ts) + 원장님이 /admin 에서 등록한 임시 휴진을 함께 봐요.
 * 공휴일이 있는 주(월~금)에는 정기 휴진 요일(목요일)에도 진료해요.
 */
export type ClinicStatus =
  | { kind: 'open'; until: string }
  | { kind: 'lunch'; resume: string }
  | { kind: 'before'; opens: string }
  | { kind: 'closed'; reason: string; next: { label: string; time: string } };

/** 요일 순서: 0=일 … 6=토 (Date.getDay 와 같음) → clinic.hours 의 행 */
const ROW_BY_DAY = ['일·공휴일', '월', '화', '수', '목', '금', '토'] as const;

/** 한국 시간 기준 요일과 분(0~1439) */
export function nowInSeoul(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Seoul',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { day, minutes: Number(get('hour')) * 60 + Number(get('minute')) };
}

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** rows: 원장님이 고친 진료시간 (없으면 clinic.ts 기본값) */
export function rowForDay(day: number, rows: readonly DayHours[] = clinic.hours) {
  return rows.find((h) => h.day === ROW_BY_DAY[day])!;
}

/** "09:30" → "오전 9시 30분", "18:00" → "오후 6시" */
export function speakTime(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  const ampm = h < 12 ? '오전' : '오후';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${ampm} ${h12}시${m ? ` ${m}분` : ''}`;
}

/** 'YYYY-MM-DD' 의 요일 (0=일) */
export function dayOfYmd(ymd: string) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** 그 날짜가 속한 주(월~금)에 공휴일이 있는지 */
export function weekHasHoliday(ymd: string) {
  const monday = addDays(ymd, -((dayOfYmd(ymd) + 6) % 7));
  return [0, 1, 2, 3, 4].some((i) => holidayOn(addDays(monday, i)));
}

/**
 * 그 날짜에 실제로 적용되는 진료시간 행.
 * - 공휴일이면 휴진 (note 에 공휴일 이름)
 * - 평일 정기 휴진 요일인데 그 주에 공휴일이 있으면, 다른 평일과 같은 시간으로 진료 (holidayWeek: true)
 */
export function rowForDate(ymd: string, rows: readonly DayHours[] = clinic.hours): DayHours & { holidayWeek?: boolean } {
  const day = dayOfYmd(ymd);
  const row = rowForDay(day, rows);
  const holiday = holidayOn(ymd);
  if (holiday) return { day: row.day, closed: true, note: `휴진 (${holiday})` };
  if (row.closed && day >= 1 && day <= 5 && weekHasHoliday(ymd)) {
    // 같은 주의 다른 평일 진료시간을 그대로 써요 (수 → 화 → 월 → 금 순으로 찾기)
    const ref = [3, 2, 1, 5].map((d) => rowForDay(d, rows)).find((r) => !r.closed);
    if (ref && !ref.closed) return { ...ref, day: row.day, holidayWeek: true };
  }
  return row;
}

function nextOpening(fromDay: number, fromYmd: string, closures: readonly Closure[], rows: readonly DayHours[]) {
  for (let i = 1; i <= 60; i++) {
    const d = (fromDay + i) % 7;
    const ymd = addDays(fromYmd, i);
    const row = rowForDate(ymd, rows);
    if (row.closed || closureOn(ymd, closures)) continue;
    const label = i === 1 ? '내일' : i < 7 ? `${ROW_BY_DAY[d]}요일` : formatKoreanDate(addDays(fromYmd, i));
    return { label, time: row.open };
  }
  return { label: '', time: '' };
}

export function getClinicStatus(
  date = new Date(),
  closures: readonly Closure[] = [],
  rows: readonly DayHours[] = clinic.hours,
): ClinicStatus {
  const { day, minutes } = nowInSeoul(date);
  const today = kstDate(date);
  const row = rowForDate(today, rows);
  const special = closureOn(today, closures);
  if (special) {
    return { kind: 'closed', reason: `휴진 (${special.reason})`, next: nextOpening(day, today, closures, rows) };
  }
  if (row.closed) {
    return { kind: 'closed', reason: row.note ?? '휴진일', next: nextOpening(day, today, closures, rows) };
  }
  const open = toMin(row.open);
  const close = toMin(row.close);
  if (minutes < open) return { kind: 'before', opens: row.open };
  if (minutes >= close) return { kind: 'closed', reason: '오늘 진료 종료', next: nextOpening(day, today, closures, rows) };
  if (row.lunch) {
    const [ls, le] = row.lunch.split(' - ');
    if (minutes >= toMin(ls) && minutes < toMin(le)) return { kind: 'lunch', resume: le };
  }
  return { kind: 'open', until: row.close };
}

/** 화면에 보여줄 한 줄 */
export function statusText(s: ClinicStatus) {
  switch (s.kind) {
    case 'open':
      return { tone: 'open' as const, label: '지금 진료 중', detail: `${speakTime(s.until)}까지` };
    case 'lunch':
      return { tone: 'pause' as const, label: '점심시간', detail: `${speakTime(s.resume)}부터 진료` };
    case 'before':
      return { tone: 'pause' as const, label: '진료 전', detail: `${speakTime(s.opens)}부터 진료` };
    case 'closed':
      return {
        tone: 'closed' as const,
        label: s.reason === '오늘 진료 종료' ? '오늘 진료 종료' : `오늘은 ${s.reason}`,
        detail: `${s.next.label} ${speakTime(s.next.time)}부터 진료`,
      };
  }
}
