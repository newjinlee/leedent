'use client';

import type { User } from 'firebase/auth';
import { useState } from 'react';
import { DAY_NAMES, LIMITS, validDay, type HoursDay, type SiteContent } from '@/lib/site-content';
import { adminMessage, primaryCls } from './admin-ui';
import { HoursEditor } from './content/HoursEditor';
import { updateSite } from './site-doc';

const chip =
  'inline-flex min-h-12 min-w-12 items-center justify-center rounded-full border border-line bg-paper px-4 text-[1.0625rem] font-semibold aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand';

/**
 * 진료시간 · 매주 쉬는 요일 (진료시간 · 휴진 탭 아래쪽, 접혀 있어요)
 * - 요일마다 진료시간·점심시간, 쉬는 요일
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
  const [hours, setHours] = useState<HoursDay[]>(() => structuredClone(site.hours));
  const [holidayWeekOpen, setHolidayWeekOpen] = useState(site.schedule.holidayWeekOpen);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const dirty = holidayWeekOpen !== site.schedule.holidayWeekOpen || JSON.stringify(hours) !== JSON.stringify(site.hours);
  const weekdayClosed = [1, 2, 3, 4, 5].filter((i) => hours[i].closed);
  const allClosed = hours.every((h) => h.closed);
  const valid = !allClosed && hours.every((h) => validDay(h) && h.note.trim().length <= LIMITS.dayNote);

  const save = async () => {
    if (!valid) return;
    setBusy(true);
    setStatus(null);
    try {
      const next = await updateSite(user, (c) => {
        c.hours = hours.map((h) =>
          h.closed
            ? { ...h, note: h.note.trim() }
            : { ...h, note: '', ...(h.lunchStart && h.lunchEnd ? {} : { lunchStart: '', lunchEnd: '' }) },
        );
        c.schedule.holidayWeekOpen = holidayWeekOpen;
      });
      onSaved(next);
      setHours(structuredClone(next.hours));
      setStatus({ ok: true, text: '저장했습니다. 1분 안에 사이트에 반영됩니다.' });
    } catch (err) {
      setStatus({ ok: false, text: adminMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="schedule-settings" className="pb-4">
      {/* 바깥 접기 제목이 보이는 제목 역할 */}
      <h2 id="schedule-settings" className="sr-only">
        진료시간 · 매주 쉬는 요일
      </h2>

      <p className="text-[0.9375rem] text-ink-muted">요일마다 진료시간을 고르고, 쉬는 요일은 &lsquo;휴진&rsquo;에 체크하세요. 공휴일은 따로 정하지 않아도 늘 쉬어요.</p>
      <HoursEditor value={hours} onChange={setHours} />
      {allClosed && (
        <p role="alert" className="mt-2 font-semibold">
          모든 요일을 쉬는 날로 할 수는 없습니다.
        </p>
      )}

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
        <p className="mt-2 text-[0.875rem] text-ink-muted">어느 한 날만 다르게 하려면 달력에서 그 날짜를 누르세요.</p>
      </fieldset>

      {status && (
        <p role="status" className={`mt-5 rounded-xl px-4 py-3 font-semibold ${status.ok ? 'bg-brand-soft' : 'border border-ink'}`}>
          {status.text}
        </p>
      )}
      <button type="button" onClick={save} disabled={!dirty || busy || !valid} className={`${primaryCls} mt-6 w-full`}>
        {busy ? '저장 중…' : dirty ? '진료시간 저장' : '바뀐 내용 없음'}
      </button>
    </section>
  );
}
