'use client';

import type { User } from 'firebase/auth';
import { useState } from 'react';
import { DAY_NAMES, DAY_ORDER, type HoursDay, type SiteContent } from '@/lib/site-content';
import { adminMessage, primaryCls } from './admin-ui';
import { updateSite } from './site-doc';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const chip =
  'inline-flex min-h-12 min-w-12 items-center justify-center rounded-full border border-line bg-paper px-4 text-[1.0625rem] font-semibold aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand';

/**
 * 정기 휴진 설정 (휴진 관리 탭 위쪽)
 * - 쉬는 요일 고르기 (진료 시간 자체는 '문구 수정' 탭에서)
 * - 공휴일이 있는 주에 정기 휴진 요일에도 진료할지
 */
export default function ScheduleSettings({
  user,
  site,
  onSaved,
}: {
  user: User;
  site: SiteContent;
  onSaved: (next: SiteContent) => void;
}) {
  const [closedDays, setClosedDays] = useState(() => site.hours.map((h) => h.closed));
  const [holidayWeekOpen, setHolidayWeekOpen] = useState(site.schedule.holidayWeekOpen);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const dirty =
    holidayWeekOpen !== site.schedule.holidayWeekOpen || closedDays.some((c, i) => c !== site.hours[i].closed);
  const weekdayClosed = [1, 2, 3, 4, 5].filter((i) => closedDays[i]);
  const allClosed = closedDays.every(Boolean);

  const save = async () => {
    if (allClosed) return;
    setBusy(true);
    setStatus(null);
    try {
      const next = await updateSite(user, (c) => {
        // 다시 진료하는 요일에 시간이 비어 있으면 다른 평일 시간을 가져와요
        const ref = c.hours.find((h, i) => !h.closed && i >= 1 && i <= 5) ?? c.hours.find((h) => !h.closed);
        c.hours = c.hours.map((h, i): HoursDay => {
          const closed = closedDays[i];
          if (closed) return { ...h, closed: true, note: h.note || '정기 휴진' };
          const times = TIME.test(h.open) && TIME.test(h.close) ? h : ref ?? h;
          return {
            ...h,
            closed: false,
            open: times.open,
            close: times.close,
            lunchStart: h.closed ? times.lunchStart : h.lunchStart,
            lunchEnd: h.closed ? times.lunchEnd : h.lunchEnd,
            note: '',
          };
        });
        c.schedule.holidayWeekOpen = holidayWeekOpen;
      });
      onSaved(next);
      setStatus({ ok: true, text: '저장했습니다. 1분 안에 사이트에 반영됩니다.' });
    } catch (err) {
      setStatus({ ok: false, text: adminMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="schedule-settings" className="mt-8 rounded-[1.75rem] border border-line bg-surface p-4 sm:p-6 md:p-8">
      <h2 id="schedule-settings" className="text-h3 font-bold">
        정기 휴진 설정
      </h2>

      <fieldset className="mt-5">
        <legend className="text-[1rem] font-semibold">매주 쉬는 요일</legend>
        <p className="mt-1 text-[0.9375rem] text-ink-muted">누르면 쉬는 요일 ↔ 진료하는 요일이 바뀝니다. 공휴일은 따로 정하지 않아도 늘 쉬어요.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {DAY_ORDER.map((i) => (
            <button
              key={i}
              type="button"
              aria-pressed={closedDays[i]}
              aria-label={`${DAY_NAMES[i]}요일 ${closedDays[i] ? '휴진' : '진료'}`}
              onClick={() => setClosedDays((d) => d.map((v, j) => (j === i ? !v : v)))}
              className={chip}
            >
              {DAY_NAMES[i]}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[0.9375rem]">
          {closedDays.some(Boolean) ? (
            <>
              <strong className="font-semibold">
                {DAY_ORDER.filter((i) => closedDays[i])
                  .map((i) => `${DAY_NAMES[i]}요일`)
                  .join(' · ')}
              </strong>{' '}
              휴진
            </>
          ) : (
            '매일 진료 (공휴일 제외)'
          )}
        </p>
        {allClosed && (
          <p role="alert" className="mt-2 font-semibold">
            모든 요일을 쉬는 날로 할 수는 없습니다.
          </p>
        )}
        <p className="mt-1 text-[0.875rem] text-ink-muted">진료 시간·점심시간은 &lsquo;문구 수정&rsquo; 탭의 진료시간에서 바꿀 수 있어요.</p>
      </fieldset>

      <fieldset className="mt-6" disabled={weekdayClosed.length === 0}>
        <legend className="text-[1rem] font-semibold">공휴일이 있는 주</legend>
        <p className="mt-1 text-[0.9375rem] text-ink-muted">
          월~금 중에 공휴일이 있는 주에{' '}
          {weekdayClosed.length ? weekdayClosed.map((i) => `${DAY_NAMES[i]}요일`).join('·') : '정기 휴진 요일'}에도 진료할까요?
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" aria-pressed={holidayWeekOpen} onClick={() => setHolidayWeekOpen(true)} className={chip}>
            진료합니다
          </button>
          <button type="button" aria-pressed={!holidayWeekOpen} onClick={() => setHolidayWeekOpen(false)} className={chip}>
            그래도 쉽니다
          </button>
        </div>
        <p className="mt-2 text-[0.875rem] text-ink-muted">어느 한 주만 다르게 하려면 위쪽 휴진 달력의 &lsquo;날짜별로 바꾸기&rsquo;를 쓰세요.</p>
      </fieldset>

      {status && (
        <p role="status" className={`mt-5 rounded-xl px-4 py-3 font-semibold ${status.ok ? 'bg-brand-soft' : 'border border-ink'}`}>
          {status.text}
        </p>
      )}
      <button type="button" onClick={save} disabled={!dirty || busy || allClosed} className={`${primaryCls} mt-6 w-full`}>
        {busy ? '저장 중…' : dirty ? '정기 휴진 설정 저장' : '바뀐 내용 없음'}
      </button>
    </section>
  );
}
