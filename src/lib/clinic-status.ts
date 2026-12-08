import { clinic, type DayHours } from '@/data/clinic';
import { closureOn, type Closure } from './closures';
import { addDays, formatKoreanDate, kstDate } from './dates';

/** 진료 상태. 정기 휴진(요일) + 원장님이 /admin 에서 등록한 임시 휴진(공휴일 포함)을 함께 봐요. */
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

function nextOpening(fromDay: number, fromYmd: string, closures: readonly Closure[], rows: readonly DayHours[]) {
  for (let i = 1; i <= 60; i++) {
    const d = (fromDay + i) % 7;
    const row = rowForDay(d, rows);
    if (row.closed || closureOn(addDays(fromYmd, i), closures)) continue;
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
  const row = rowForDay(day, rows);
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
