'use client';

import { useSiteContent } from '@/components/common/SiteContentProvider';
import { useClinicStatus } from '@/lib/use-clinic-status';

const ROW_BY_DAY = ['일·공휴일', '월', '화', '수', '목', '금', '토'];

/**
 * 요일별 진료시간 표. 오늘 요일 행을 강조해요 (화면에 붙은 뒤).
 * 데이터는 원장님이 /admin 에서 고친 진료시간 (없으면 src/data/clinic.ts 기본값).
 */
export default function HoursTable({ compact = false }: { compact?: boolean }) {
  const state = useClinicStatus();
  const today = state ? ROW_BY_DAY[state.day] : null;
  const { rows } = useSiteContent();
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
        {rows.map((h) => {
          const isToday = h.day === today;
          return (
            <tr key={h.day} className={`border-b border-line ${isToday ? 'bg-brand-soft' : ''}`} aria-current={isToday ? 'date' : undefined}>
              <th scope="row" className="py-3.5 pr-2 pl-2 font-semibold whitespace-nowrap">
                {h.day}
                {isToday && (
                  <span className="ml-2 rounded-full bg-brand px-2 py-0.5 align-middle text-[0.75rem] font-semibold text-on-brand">
                    오늘
                  </span>
                )}
              </th>
              {h.closed ? (
                <td colSpan={compact ? 1 : 2} className="py-3.5 pr-2 font-semibold text-brand-deep">
                  {h.note ?? '휴진'}
                </td>
              ) : (
                <>
                  <td className="tabular py-3.5 pr-2 text-[1.0625rem] font-bold whitespace-nowrap">
                    {h.open} - {h.close}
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
