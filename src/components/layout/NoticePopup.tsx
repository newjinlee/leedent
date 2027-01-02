'use client';

import { useEffect, useRef, useState } from 'react';
import { notices, type Notice } from '@/data/notices';
import { popupRange, popupText, type Closure } from '@/lib/closures';
import { monthsBetween, reopenAfter, weekRows } from '@/lib/closure-calendar';
import { addDays, formatKoreanDate, kstDate } from '@/lib/dates';
import { speakTime } from '@/lib/clinic-status';
import { useClosures } from '@/components/common/ClosuresProvider';
import { useSiteContent } from '@/components/common/SiteContentProvider';
import { buildMonthNotice, monthNoticeActive, type NoticeSection } from '@/lib/month-notice';
import MonthCalendar, { CalendarLegend, WeekCalendar } from '@/components/common/MonthCalendar';

const HIDE_KEY = (id: string) => `leedent-notice-hide-${id}`;

/**
 * 팝업 한 건.
 * - calendar: 그 달 전체 달력 (월별 진료 안내)
 * - week: 휴진 기간 → 그 주(일~토)만 + '언제부터 다시 진료' (휴진 안내)
 */
export type PopupNotice = Notice & { calendar?: { start: string; end: string }; week?: { start: string; end: string }; sections?: NoticeSection[] };

/** 휴진이 이만큼 가까우면(또는 휴진 중이면) 월별 진료 안내보다 휴진 안내를 먼저 띄워요 */
const URGENT_DAYS = 7;

/** 임시 휴진 → 팝업 공지: 원장님이 정한 팝업 기간 (기본: 휴진 14일 전 ~ 마지막 날) */
export function closureNotice(c: Closure): PopupNotice | null {
  const range = popupRange(c);
  if (!range) return null;
  return { id: `closure-${c.id}`, ...popupText(c), startDate: range.start, endDate: range.end, week: { start: c.start, end: c.end } };
}

function findActiveNotice(closures: readonly Closure[], month: PopupNotice | null): PopupNotice | null {
  const today = kstDate();
  const fromClosures = closures.flatMap((c) => closureNotice(c) ?? []).sort((a, b) => a.endDate.localeCompare(b.endDate));
  // 순서: ① 7일 안으로 다가온(또는 진행 중인) 휴진 ② 월별 진료 안내 ③ 나머지 휴진 ④ 코드 공지. 한 번에 하나만 띄워요
  const soon = addDays(today, URGENT_DAYS);
  const urgent = fromClosures.filter((n) => n.week && n.week.start <= soon);
  const later = fromClosures.filter((n) => !urgent.includes(n));
  for (const n of [...urgent, ...(month ? [month] : []), ...later, ...notices] as PopupNotice[]) {
    if (n.startDate > today || n.endDate < today) continue;
    try {
      if (localStorage.getItem(HIDE_KEY(n.id)) === today) continue;
    } catch {
      /* 개인정보 보호 모드 등에서 localStorage 가 막혀 있으면 그냥 보여줘요 */
    }
    return n;
  }
  return null;
}

/** 휴진 안내 팝업. 원장님이 /admin 에서 등록한 임시 휴진 + src/data/notices.ts 의 공지를 보여줘요. */
export default function NoticePopup() {
  const [notice, setNotice] = useState<PopupNotice | null>(null);
  const closures = useClosures();
  const site = useSiteContent();

  useEffect(() => {
    const today = kstDate();
    const month = monthNoticeActive(site.monthNotice, today)
      ? buildMonthNotice({ today, notice: site.monthNotice, closures, rows: site.rows, schedule: site.schedule })
      : null;
    if (!month && !notices.length && !closures.length) return;
    const t = window.setTimeout(() => setNotice(findActiveNotice(closures, month)), 400);
    return () => window.clearTimeout(t);
  }, [closures, site]);

  if (!notice) return null;

  const hideToday = () => {
    try {
      localStorage.setItem(HIDE_KEY(notice.id), kstDate());
    } catch {
      /* 저장이 안 돼도 닫기는 동작 */
    }
    setNotice(null);
  };

  return <NoticeDialog notice={notice} closures={closures} onClose={() => setNotice(null)} onHideToday={hideToday} />;
}

/**
 * 팝업 화면 자체. 방문자 팝업과 관리자 '실제 팝업 미리보기'가 같은 걸 써요.
 * 네이티브 <dialog> 라 포커스 가두기·Esc 닫기가 기본 동작해요.
 */
export function NoticeDialog({
  notice,
  closures,
  onClose,
  onHideToday,
  previewLabel,
}: {
  notice: PopupNotice;
  closures: readonly Closure[];
  onClose: () => void;
  onHideToday?: () => void;
  /** 관리자 미리보기일 때 위에 띄우는 표시 */
  previewLabel?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const today = kstDate();

  useEffect(() => {
    const el = dialogRef.current;
    if (el && !el.open) el.showModal();
    // showModal 은 첫 버튼('오늘 하루 보지 않기')에 포커스를 줘서, '닫기'로 옮겨요
    closeRef.current?.focus();
  }, []);

  const close = () => {
    dialogRef.current?.close();
  };

  const site = useSiteContent();
  // 휴진 안내: 그 주만 (3주보다 길면 한 달 달력으로)
  const week = notice.week && weekRows(notice.week.start, notice.week.end) ? notice.week : null;
  const monthRange = notice.calendar ?? (notice.week && !week ? notice.week : null);
  const months = monthRange ? monthsBetween(monthRange.start, monthRange.end) : [];
  const reopen = notice.week ? reopenAfter(notice.week.end, closures, site.rows, site.schedule) : null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="notice-title"
      onClose={onClose}
      className="m-auto mb-0 max-h-[92svh] w-full max-w-none overflow-y-auto rounded-t-3xl bg-surface p-0 text-ink backdrop:bg-black/50 md:mb-auto md:max-w-[28rem] md:rounded-3xl"
    >
      {previewLabel && (
        <p className="bg-ink px-6 py-2 text-center text-[0.875rem] font-semibold text-paper md:px-8">{previewLabel}</p>
      )}
      <div className="px-6 pt-7 pb-5 md:px-8 md:pt-8">
        <p className="text-eyebrow text-brand-deep">안내</p>
        <h2 id="notice-title" className="mt-1 text-h3">
          {notice.title}
        </h2>

        {/* 달력 먼저: 제목 바로 아래 */}
        {months.length > 0 && (
          <div className="mt-4 space-y-5 rounded-2xl border border-line p-3 sm:p-4">
            {months.map((ym) => (
              <MonthCalendar key={ym} ym={ym} closures={closures} today={today} />
            ))}
            <CalendarLegend />
          </div>
        )}

        {notice.body && <p className="mt-5 whitespace-pre-line text-body text-ink">{notice.body}</p>}

        {/* 휴진 안내: '그럼 언제 가면 되지?' 먼저, 그 아래 그 주 달력 */}
        {reopen && (
          <p className="mt-3 text-[1.0625rem] font-bold text-brand">
            {formatKoreanDate(reopen.ymd)} {speakTime(reopen.open)}부터 진료합니다.
          </p>
        )}
        {week && (
          <div className="mt-4 space-y-3 rounded-2xl border border-line p-3 sm:p-4">
            <WeekCalendar start={week.start} end={week.end} closures={closures} today={today} />
            <CalendarLegend />
          </div>
        )}

        {notice.sections && (
          <dl className="mt-5 space-y-4">
            {notice.sections.map((s) => (
              <div key={s.heading} className={s.strong ? 'border-l-2 border-l-closed pl-3' : 'pl-3.5'}>
                <dt className={`text-[0.9375rem] font-bold ${s.strong ? 'text-closed' : 'text-ink-muted'}`}>{s.heading}</dt>
                {s.lines.map((l) => (
                  <dd key={l} className="tabular mt-0.5 text-[1rem] leading-relaxed">
                    {l}
                  </dd>
                ))}
              </div>
            ))}
          </dl>
        )}

      </div>
      <div className="pb-safe sticky bottom-0 grid grid-cols-2 border-t border-line bg-surface">
        <button
          type="button"
          onClick={() => {
            onHideToday?.();
            close();
          }}
          className="min-h-14 text-button font-medium text-ink-muted"
        >
          오늘 하루 보지 않기
        </button>
        <button ref={closeRef} type="button" onClick={close} className="min-h-14 border-l border-line text-button">
          닫기
        </button>
      </div>
    </dialog>
  );
}
