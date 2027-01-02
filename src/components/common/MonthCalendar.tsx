'use client';

import type { ReactNode } from 'react';
import { useSiteContent } from '@/components/common/SiteContentProvider';
import { dayAria, dayInfo, monthGrid, weekRows, type DayInfo } from '@/lib/closure-calendar';
import type { Closure } from '@/lib/closures';
import type { DayHours } from '@/data/clinic';
import type { ScheduleRules } from '@/lib/site-content';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

/**
 * 한 달 달력. 정기 휴진(목·일)·공휴일·공휴일 있는 주의 목요일 진료는 자동으로, 원장님이 등록한 휴진은 closures 로 표시해요.
 * - size 'sm': 방문자 휴진 팝업 안 (보기 전용)
 * - size 'lg': 관리자 휴진 달력 (onDayClick 으로 날짜 선택)
 */
export default function MonthCalendar({
  ym,
  closures,
  size = 'sm',
  today,
  selected,
  onDayClick,
  disabled,
  nav,
  caption,
  rows: rowsProp,
  schedule: scheduleProp,
}: {
  /** 'YYYY-MM' */
  ym: string;
  closures: readonly Closure[];
  size?: 'sm' | 'lg';
  today?: string;
  selected?: ReadonlySet<string>;
  onDayClick?: (ymd: string, info: DayInfo) => void;
  disabled?: (ymd: string, info: DayInfo) => boolean;
  /** 제목 양옆 이전/다음 달 버튼 자리 */
  nav?: { prev?: ReactNode; next?: ReactNode };
  caption?: string;
  /** 관리자 화면처럼 방금 고친 값으로 그릴 때 (없으면 사이트 값) */
  rows?: readonly DayHours[];
  schedule?: ScheduleRules;
}) {
  const site = useSiteContent();
  const rows = rowsProp ?? site.rows;
  const schedule = scheduleProp ?? site.schedule;
  const [y, m] = ym.split('-').map(Number);
  const lg = size === 'lg';

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        {nav?.prev ?? <span />}
        <p className={`font-bold tabular ${lg ? 'text-[1.25rem]' : 'text-[1rem]'}`} aria-live="polite">
          {y}년 {m}월
        </p>
        {nav?.next ?? <span />}
      </div>
      <table className={`w-full table-fixed border-separate ${lg ? 'mt-3 border-spacing-1' : 'mt-2 border-spacing-0.5'}`}>
        <caption className="sr-only">{caption ?? `${y}년 ${m}월 진료·휴진 달력`}</caption>
        <thead>
          <tr>
            {WEEK.map((w, i) => (
              <th
                key={w}
                scope="col"
                className={`pb-1 text-center font-semibold ${lg ? 'text-[0.9375rem]' : 'text-[0.75rem]'} ${
                  i === 0 ? 'text-closed' : 'text-ink-muted'
                }`}
              >
                {w}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {monthGrid(ym).map((week, wi) => (
            <tr key={wi}>
              {week.map((d, di) => {
                if (!d) return <td key={di} />;
                const info = dayInfo(d, closures, rows, schedule);
                const isSel = selected?.has(d) ?? false;
                const off = disabled?.(d, info) ?? false;
                const label = dayAria(d, info) + (isSel ? ', 선택함' : '') + (d === today ? ', 오늘' : '');
                const cell = <DayCell d={d} info={info} lg={lg} selected={isSel} today={d === today} muted={off} />;
                return (
                  <td key={di} className="p-0 align-top">
                    {onDayClick ? (
                      <button
                        type="button"
                        aria-label={label}
                        aria-pressed={isSel}
                        disabled={off}
                        onClick={() => onDayClick(d, info)}
                        className="block w-full cursor-pointer rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-deep disabled:cursor-not-allowed [&:not(:disabled):hover>span]:border-ink"
                      >
                        {cell}
                      </button>
                    ) : (
                      <span role="img" aria-label={label} className="block">
                        {cell}
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DayCell({
  d,
  info,
  lg,
  selected,
  today,
  muted,
  visitor = false,
}: {
  d: string;
  info: DayInfo;
  lg: boolean;
  selected: boolean;
  today: boolean;
  muted: boolean;
  /** 방문자 팝업: '진료로 바꿈'처럼 원장님용 표시 대신 '진료' / '휴진'만, 점선도 없이 */
  visitor?: boolean;
}) {
  const n = Number(d.slice(8));
  // 정기 휴진·공휴일·임시 휴진은 모두 '휴진' 한 가지로 (붉은 계열)
  const off = info.kind === 'closure' || info.kind === 'holiday' || info.kind === 'regular';
  const tone = selected
    ? 'border-2 border-ink bg-brand-soft text-ink'
    : off
      ? 'border border-transparent bg-closed-soft text-closed'
      : 'border border-line bg-surface text-ink';
  const ring = today ? 'outline-2 outline-offset-1 outline-ink' : '';
  const changed = !visitor && 'override' in info && info.override && !selected ? 'border-dashed !border-ink' : '';
  const dim = muted && !selected && info.kind !== 'closure' ? 'opacity-45' : '';

  if (!lg) {
    return (
      <span
        aria-hidden="true"
        className={`flex h-9 flex-col items-center justify-center rounded-md text-[0.875rem] leading-none font-semibold tabular ${tone} ${ring}`}
      >
        <span>{n}</span>
      </span>
    );
  }

  const small = visitor ? visitorLabel(info) : selected ? '선택' : adminLabel(info);
  return (
    <span
      aria-hidden="true"
      className={`flex min-h-16 flex-col justify-between rounded-lg px-1.5 py-1.5 sm:min-h-20 sm:px-2 lg:min-h-24 lg:px-2.5 lg:py-2 ${tone} ${ring} ${dim} ${changed}`}
    >
      <span className="text-[1rem] font-bold tabular sm:text-[1.0625rem]">{n}</span>
      {small && (
        <span className="line-clamp-2 text-[0.6875rem] leading-tight font-semibold break-keep sm:text-[0.75rem]">{small}</span>
      )}
    </span>
  );
}

/**
 * 휴진 팝업용 주간 달력: 휴진이 걸친 주(일~토)만, 칸마다 '정기 휴진·겨울 휴가'처럼 이름까지.
 * 3주보다 길면 한 달 달력으로 보여 줘요.
 */
export function WeekCalendar({ start, end, closures, today }: { start: string; end: string; closures: readonly Closure[]; today?: string }) {
  const site = useSiteContent();
  const weeks = weekRows(start, end);
  if (!weeks) return null;
  const first = weeks[0][0];
  const last = weeks[weeks.length - 1][6];
  const label = (ymd: string) => `${Number(ymd.slice(0, 4))}년 ${Number(ymd.slice(5, 7))}월`;
  const title = first.slice(0, 7) === last.slice(0, 7) ? label(first) : `${label(first)} ~ ${Number(last.slice(5, 7))}월`;
  return (
    <div>
      <p className="text-center text-[1rem] font-bold tabular">{title}</p>
      <table className="mt-2 w-full table-fixed border-separate border-spacing-1">
        <caption className="sr-only">휴진 주간 달력</caption>
        <thead>
          <tr>
            {WEEK.map((w, i) => (
              <th key={w} scope="col" className={`pb-1 text-center text-[0.75rem] font-semibold ${i === 0 ? 'text-closed' : 'text-ink-muted'}`}>
                {w}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, wi) => (
            <tr key={wi}>
              {week.map((d) => {
                const info = dayInfo(d, closures, site.rows, site.schedule);
                return (
                  <td key={d} className="p-0 align-top">
                    <span role="img" aria-label={dayAria(d, info) + (d === today ? ', 오늘' : '')} className="block">
                      <DayCell
                        d={d}
                        info={info}
                        lg
                        selected={false}
                        today={d === today}
                        muted={false}
                        visitor
                      />
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 원장님 달력의 작은 글씨: 날짜만 바꾼 날은 '진료로 바꿈' / '휴진으로 바꿈' */
function adminLabel(info: DayInfo) {
  if (info.kind === 'open') return info.override ? '진료로 바꿈' : info.holidayWeek ? '진료' : '';
  if (info.kind === 'regular') return info.override ? '휴진으로 바꿈' : '정기 휴진';
  return info.label;
}

/** 방문자에게 보일 작은 글씨: 바꾼 날도 그냥 '진료' / '휴진' */
function visitorLabel(info: DayInfo) {
  if (info.kind === 'open') return info.override || info.holidayWeek ? '진료' : '';
  if (info.kind === 'regular') return info.override ? '휴진' : '정기 휴진';
  return info.label;
}

/** 달력 아래 범례 */
export function CalendarLegend({ size = 'sm', withSelected = false }: { size?: 'sm' | 'lg'; withSelected?: boolean }) {
  const dot = 'inline-block size-3.5 shrink-0 rounded';
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-1.5 text-ink-muted ${size === 'lg' ? 'text-[0.9375rem]' : 'text-[0.8125rem]'}`}>
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className={`${dot} bg-closed-soft ring-1 ring-closed/30`} />
        휴진 (정기 휴진 · 공휴일 포함)
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className={`${dot} border border-line bg-surface`} />
        진료
      </li>
      {size === 'lg' && (
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className={`${dot} border border-dashed border-ink bg-surface`} />
          날짜만 바꾼 날
        </li>
      )}
      {withSelected && (
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className={`${dot} border-2 border-ink bg-brand-soft`} />
          새로 고른 날
        </li>
      )}
    </ul>
  );
}
