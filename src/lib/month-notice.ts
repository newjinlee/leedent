import type { DayHours } from '@/data/clinic';
import { dayInfo } from './closure-calendar';
import { popupRange, type Closure } from './closures';
import { addDays, formatKoreanDate, formatRange } from './dates';
import { summarizeHours, type HoursDay, type MonthNotice, type ScheduleRules } from './site-content';

/** 팝업 안의 소제목 + 줄들. strong 이면 휴진 정보라 남색 글자로 보여요 */
export type NoticeSection = { heading: string; lines: string[]; strong?: boolean };

/** 'YYYY-MM' 의 마지막 날 */
export function monthEnd(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  return addDays(`${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, '0')}-01`, -1);
}

/** 오늘(YYYY-MM-DD) 이 설정으로 팝업이 떠야 하는지 */
export function monthNoticeActive(n: MonthNotice, today: string) {
  if (n.mode === 'always') return true;
  return n.mode === 'month' && n.month === today.slice(0, 7);
}

/**
 * 이번 달 진료 안내 팝업 내용.
 * 원장님 한마디 + 이번 달 휴진(임시 휴진·공휴일·날짜별로 바꾼 날) + 기본 진료시간 + 이번 달 달력.
 * 다음 달 휴진 공지가 이미 떠 있을 기간이면 그것도 한 줄 덧붙여요 (팝업은 한 번에 하나라서).
 */
export function buildMonthNotice({
  today,
  notice,
  closures,
  hours,
  rows,
  schedule,
}: {
  today: string;
  notice: MonthNotice;
  closures: readonly Closure[];
  hours: HoursDay[];
  rows: readonly DayHours[];
  schedule: ScheduleRules;
}) {
  const ym = today.slice(0, 7);
  const first = `${ym}-01`;
  const last = monthEnd(ym);
  const month = Number(ym.slice(5));

  // 이번 달 날짜를 하루씩 보며 '평소와 다른 날'을 모아요
  const closureLines = closures
    .filter((c) => c.start <= last && c.end >= first)
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((c) => `· ${formatRange(c.start, c.end)} ${c.reason}`);
  const holidayLines: string[] = [];
  const changedLines: string[] = [];
  for (let d = first; d <= last; d = addDays(d, 1)) {
    const info = dayInfo(d, closures, rows, schedule);
    if (info.kind === 'holiday') holidayLines.push(`· ${formatKoreanDate(d)} ${info.label}`);
    else if (info.kind === 'regular' && info.override === 'closed') changedLines.push(`· ${formatKoreanDate(d)} 휴진`);
    else if (info.kind === 'open' && (info.override === 'open' || info.holidayWeek)) changedLines.push(`· ${formatKoreanDate(d)} 진료`);
  }

  // 다음 달 휴진인데 공지 기간이 이미 시작된 것
  const nextLines = closures
    .filter((c) => c.start > last)
    .filter((c) => {
      const r = popupRange(c);
      return r && r.start <= today && today <= r.end;
    })
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((c) => `· ${formatRange(c.start, c.end)} ${c.reason}`);

  const s = summarizeHours(hours, schedule);
  const strip = (l: string) => l.replace(/^· /, '');
  const sections: NoticeSection[] = [
    { heading: '임시 휴진', lines: closureLines.length ? closureLines.map(strip) : ['이번 달은 임시 휴진 없이 진료합니다.'], strong: closureLines.length > 0 },
    ...(holidayLines.length ? [{ heading: '공휴일 휴진', lines: holidayLines.map(strip), strong: true }] : []),
    ...(changedLines.length ? [{ heading: '평소와 다른 날', lines: changedLines.map(strip), strong: true }] : []),
    ...(nextLines.length ? [{ heading: '다음 달 휴진 미리 안내', lines: nextLines.map(strip), strong: true }] : []),
    { heading: '기본 진료시간', lines: [[s.weekday, s.saturday].filter(Boolean).join(' · '), s.closed].filter(Boolean) },
  ];

  return {
    id: `month-${ym}`,
    title: `${month}월 진료 안내`,
    body: notice.message.trim(),
    sections,
    startDate: first,
    endDate: last,
    calendar: { start: first, end: last },
  };
}
