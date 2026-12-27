'use client';

import { useId } from 'react';
import { DAY_NAMES, DAY_ORDER, LIMITS, validDay, type HoursDay } from '@/lib/site-content';
import { inputCls } from '../admin-ui';

/** 요일별 진료시간 */
export function HoursEditor({ value, onChange }: { value: HoursDay[]; onChange: (v: HoursDay[]) => void }) {
  const update = (i: number, patch: Partial<HoursDay>) => onChange(value.map((h, j) => (j === i ? { ...h, ...patch } : h)));
  return (
    <ul className="mt-4 space-y-3">
      {DAY_ORDER.map((i) => {
        const h = value[i];
        const ok = validDay(h);
        const hasLunch = Boolean(h.lunchStart || h.lunchEnd);
        const name = i === 0 ? '일요일' : `${DAY_NAMES[i]}요일`;
        return (
          <li key={i} className="rounded-2xl border border-line bg-paper p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[1.0625rem] font-bold">{name}</span>
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-[1rem] font-semibold">
                <input type="checkbox" checked={h.closed} onChange={(e) => update(i, { closed: e.target.checked })} className="size-5 accent-[var(--c-brand)]" />
                휴진
              </label>
            </div>
            {h.closed ? (
              <label className="mt-2 block text-[0.9375rem] font-semibold">
                표시할 말 <span className="font-normal text-ink-muted">(선택, 예: 정기 휴진)</span>
                <input
                  type="text"
                  maxLength={LIMITS.dayNote}
                  value={h.note}
                  onChange={(e) => update(i, { note: e.target.value })}
                  className={`${inputCls} mt-1 min-h-12`}
                />
              </label>
            ) : (
              <>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <TimeSelect label="시작" value={h.open} onChange={(v) => update(i, { open: v })} />
                  <TimeSelect label="마감" value={h.close} onChange={(v) => update(i, { close: v })} />
                </div>
                <label className="mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2 text-[0.9375rem] font-semibold">
                  <input
                    type="checkbox"
                    checked={hasLunch}
                    onChange={(e) =>
                      update(i, e.target.checked ? { lunchStart: '13:00', lunchEnd: '14:00' } : { lunchStart: '', lunchEnd: '' })
                    }
                    className="size-5 accent-[var(--c-brand)]"
                  />
                  점심시간 있음
                </label>
                {hasLunch && (
                  <div className="mt-1 grid grid-cols-2 gap-3">
                    <TimeSelect label="점심 시작" value={h.lunchStart} onChange={(v) => update(i, { lunchStart: v })} />
                    <TimeSelect label="점심 끝" value={h.lunchEnd} onChange={(v) => update(i, { lunchEnd: v })} />
                  </div>
                )}
              </>
            )}
            {!ok && (
              <p role="alert" className="mt-2 text-[0.875rem] font-semibold">
                시간을 확인해 주세요. 시작이 마감보다 빨라야 하고, 점심시간은 그 사이여야 합니다.
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** 10분 단위 시간 고르기 (휴대폰에서도 잘리지 않고, 형식이 항상 맞아요) */
const TIMES = Array.from({ length: (22 - 6) * 6 + 1 }, (_, k) => {
  const m = 6 * 60 + k * 10;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
});

function TimeSelect({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  const options = TIMES.includes(value) || !value ? TIMES : [value, ...TIMES];
  return (
    <div className="text-[0.9375rem] font-semibold">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`${inputCls} tabular mt-1 min-h-12 px-3`}>
        {options.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>
    </div>
  );
}
