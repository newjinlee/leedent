'use client';

import { useSiteContent } from '@/components/common/SiteContentProvider';
import { rowForDate } from '@/lib/clinic-status';
import { addDays } from '@/lib/dates';
import { useClinicStatus } from '@/lib/use-clinic-status';

const ROW_BY_DAY = ['일·공휴일', '월', '화', '수', '목', '금', '토'];

/**
 * 요일별 진료시간 표. 오늘 요일 행을 강조해요 (화면에 붙은 뒤).
 * 데이터는 원장님이 /admin 에서 고친 진료시간 (없으면 src/data/clinic.ts 기본값).
 * 화면에 붙은 뒤에는 '이번 주' 기준으로 공휴일(휴진)과 공휴일 있는 주의 목요일 진료를 반영해요.
 */
export default function HoursTable({ compact = false }: { compact?: boolean }) {
  const state = useClinicStatus();
  const today = state ? ROW_BY_DAY[state.day] : null;
  const { rows, schedule } = useSiteContent();
  return (
    <table className="w-full border-collapse text-left">
      <caption className="sr-only">요일별 진료시간 (점심시간 포함)</caption>
      <thead>
        <tr className="border-b border-ink text-caption text-ink-muted">
          <th scope="col" className="py-3 pr-2 font-semibold">
            요일
          </th>
          <th scope="col" className="py-3 pr-2 font-semibold">
            진료시간
          </th>
          {!compact && (
            <th scope="col" className="py-3 font-semibold">
              점심시간
            </th>
          )}
        </tr>
      </thead>
      <tbody>
        {rows.map((base) => {
          const isToday = base.day === today;
          // 이번 주 날짜 (월~토). '일·공휴일' 행은 그대로
          const offset = ROW_BY_DAY.indexOf(base.day) - 1;
          const monday = state ? addDays(state.ymd, -((state.day + 6) % 7)) : null;
          const h = monday && offset >= 0 ? rowForDate(addDays(monday, offset), rows, schedule) : base;
          const holidayWeek = 'holidayWeek' in h && h.holidayWeek === true;
          const changed = 'override' in h ? h.override : undefined;
          return (
            <tr key={h.day} className={`border-b ${isToday ? 'border-brand text-brand' : 'border-line'}`} aria-current={isToday ? 'date' : undefined}>
              <th scope="row" className="py-3.5 pr-2 pl-2 font-semibold whitespace-nowrap">
                {h.day}
                {isToday && (
                  <span className="ml-2 rounded-full border border-brand px-2 py-0.5 align-middle text-[0.75rem] font-semibold text-brand">
                    오늘
                  </span>
                )}
              </th>
              {h.closed ? (
                <td colSpan={compact ? 1 : 2} className="py-3.5 pr-2 font-semibold text-closed">
                  {h.note ?? '휴진'}
                  {schedule.holidayWeekOpen && base.closed && !changed && offset >= 0 && offset <= 4 && !h.note?.startsWith('휴진 (') && (
                    <span className="block text-caption font-normal text-ink-muted">공휴일이 있는 주에는 진료</span>
                  )}
                </td>
              ) : (
                <>
                  <td className="tabular py-3.5 pr-2 text-[1.0625rem] font-bold whitespace-nowrap">
                    {h.open} - {h.close}
                    {(holidayWeek || (changed === 'open' && base.closed)) && (
                      <span className="block font-sans text-caption font-semibold text-brand-deep">
                        {holidayWeek ? '이번 주는 공휴일이 있어 진료' : '이번 주는 진료'}
                      </span>
                    )}
                  </td>
                  {!compact && <td className="tabular py-3.5 text-ink-muted whitespace-nowrap">{h.lunch ?? '없음'}</td>}
                </>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
