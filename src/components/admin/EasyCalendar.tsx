'use client';

import type { User } from 'firebase/auth';
import { addDoc, collection, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { DayHours } from '@/data/clinic';
import MonthCalendar, { CalendarLegend } from '@/components/common/MonthCalendar';
import { NoticeDialog, closureNotice } from '@/components/layout/NoticePopup';
import { addMonths, dayInfo, type DayInfo } from '@/lib/closure-calendar';
import type { Closure } from '@/lib/closures';
import { addDays, daysInclusive, formatKoreanDate, formatRange, kstDate } from '@/lib/dates';
import { firebase } from '@/lib/firebase-client';
import type { ScheduleRules, SiteContent } from '@/lib/site-content';
import { adminMessage, inputCls, primaryCls, secondaryCls } from './admin-ui';
import PopupFields, { defaultPopup, popupFields, popupValid, type PopupValue } from './PopupFields';
import NaverNotice from './NaverNotice';
import { updateSite } from './site-doc';

/** 이유를 고르면 홈페이지 팝업으로 알려요 */
const REASONS = ['휴가', '학회 참석', '명절 연휴', '개인 사정'] as const;
const LENGTHS = [
  { label: '하루만', days: 1 },
  { label: '2일', days: 2 },
  { label: '3일', days: 3 },
  { label: '1주일', days: 7 },
];

const navBtn =
  'inline-flex size-12 items-center justify-center rounded-xl border border-line bg-surface text-[1.375rem] font-bold hover:border-ink disabled:opacity-30';
const bigBtn =
  'inline-flex min-h-16 flex-1 items-center justify-center rounded-2xl border-2 border-line bg-surface px-4 text-[1.1875rem] font-bold aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand';
const chip =
  'inline-flex min-h-12 items-center rounded-full border border-line bg-paper px-4 text-[1.0625rem] font-semibold aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand';

/** PC(가로 1024px 이상)인지. PC는 달력 옆 칸에서, 폰은 아래에서 올라오는 창에서 바꿔요 */
const DESKTOP = '(min-width: 1024px)';
function useIsDesktop() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(DESKTOP);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia(DESKTOP).matches,
    () => false,
  );
}

/** 이 날 이 상태가 '원래'(바꾸지 않은) 상태인지 계산할 때 쓰는 규칙: 날짜 하나만 뺀 것 */
function withoutDay(schedule: ScheduleRules, d: string): ScheduleRules {
  const overrides = { ...schedule.overrides };
  delete overrides[d];
  return { ...schedule, overrides };
}

/**
 * 원장님용 휴진 달력.
 * 날짜를 누르면 → [진료해요] [쉬어요] 둘 중 하나. 쉬면 언제까지·이유(선택)만 물어요.
 * - 이유를 고르면: 휴진 목록에 저장 + 홈페이지 팝업으로 알림 (팝업 기간은 자동, '자세히'에서 바꿀 수 있어요)
 * - 이유 없이: 그 날짜만 조용히 휴진 (팝업 없음)
 * - 진료해요: 원래 쉬는 날(목·일·공휴일)도 그 날만 진료로
 */
export default function EasyCalendar({
  user,
  items,
  rows,
  schedule,
  onClosuresChanged,
  onScheduleSaved,
  onPick,
  children,
  below,
}: {
  user: User;
  items: Closure[];
  rows: DayHours[];
  schedule: ScheduleRules;
  onClosuresChanged: () => Promise<void>;
  onScheduleSaved: (next: SiteContent) => void;
  /** 등록된 휴진의 팝업 기간을 바꾸러 아래 목록으로 */
  onPick: (c: Closure) => void;
  /** 오른쪽 칸(PC) / 달력 아래(폰)에 들어갈 것: 예정된 휴진 목록 등 */
  children?: ReactNode;
  /** 달력 바로 아래(PC: 왼쪽 칸) / 폰: 맨 아래: 진료시간 바꾸기 등 */
  below?: ReactNode;
}) {
  const desktop = useIsDesktop();
  const today = kstDate();
  const thisMonth = today.slice(0, 7);
  const [ym, setYm] = useState(thisMonth);
  const [day, setDay] = useState<string | null>(null);
  const [done, setDone] = useState<SheetResult | null>(null);
  const [preview, setPreview] = useState<Closure | null>(null);

  const sheet = day && (
    <DaySheet
      key={day}
      inline={desktop}
      user={user}
      day={day}
      items={items}
      rows={rows}
      schedule={schedule}
      onClose={() => setDay(null)}
      onPick={(c) => {
        setDay(null);
        onPick(c);
      }}
      onDone={async (result) => {
        setDay(null);
        setDone(result);
        if (result.schedule) onScheduleSaved(result.schedule);
        if (result.closuresChanged) await onClosuresChanged();
      }}
    />
  );

  const doneBox = done && (
    <div role="status" className="rounded-xl bg-brand-soft px-4 py-3 text-[1.0625rem] font-semibold">
      {done.text}
      {done.preview && (
        <button type="button" onClick={() => setPreview(done.preview!)} className={`${secondaryCls} mt-3 w-full border-ink font-semibold`}>
          홈페이지 팝업 미리보기
        </button>
      )}
      {done.naver && <NaverNotice text={done.naver.text} closedDays={done.naver.closedDays} />}
    </div>
  );

  return (
    <div className="mt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_25rem] lg:items-start lg:gap-8 xl:grid-cols-[minmax(0,1fr)_28rem]">
      <div>
        <section aria-labelledby="easy-cal" className="rounded-[1.75rem] border border-line bg-surface p-4 sm:p-6 md:p-8">
          <h2 id="easy-cal" className="text-h3 font-bold">
            진료 · 휴진 달력
          </h2>
          <p className="mt-2 text-[1.0625rem] text-ink-muted">바꾸고 싶은 날짜를 눌러 주세요.</p>

          <div className="mt-5">
            <MonthCalendar
              ym={ym}
              size="lg"
              closures={items}
              rows={rows}
              schedule={schedule}
              today={today}
              selected={day && desktop ? new Set([day]) : undefined}
              onDayClick={(d) => {
                setDone(null);
                setDay(d);
              }}
              disabled={(d) => d < today}
              caption="진료·휴진 달력. 날짜를 누르면 바꿀 수 있어요"
              nav={{
                prev: (
                  <button type="button" aria-label="이전 달" disabled={ym <= thisMonth} onClick={() => setYm(addMonths(ym, -1))} className={navBtn}>
                    ‹
                  </button>
                ),
                next: (
                  <button
                    type="button"
                    aria-label="다음 달"
                    disabled={ym >= addMonths(thisMonth, 12)}
                    onClick={() => setYm(addMonths(ym, 1))}
                    className={navBtn}
                  >
                    ›
                  </button>
                ),
              }}
            />
            <div className="mt-3">
              <CalendarLegend size="lg" />
            </div>
          </div>

          {!desktop && doneBox && <div className="mt-5">{doneBox}</div>}
        </section>
        {desktop && below}
      </div>

      <div>
        {/* PC: 고른 날짜를 바로 옆에서 바꿔요 */}
        {desktop && (
          <div className="mb-6">
            {sheet || (
              <div className="rounded-[1.75rem] border border-line bg-surface p-6">
                {doneBox ?? (
                  <p className="text-[1.0625rem] text-ink-muted">
                    왼쪽 달력에서 날짜를 누르면 여기에서 <strong className="font-semibold text-ink">진료해요 / 쉬어요</strong>를 고를 수 있어요.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
        {children}
        {!desktop && below}
      </div>

      {!desktop && sheet}

      {preview && (
        <NoticeDialog
          previewLabel="미리보기 · 방문자에게는 이렇게 보여요"
          notice={closureNotice(preview) ?? { id: 'preview', title: '', body: '', startDate: today, endDate: today }}
          closures={items.some((c) => c.id === preview.id) ? items : [...items, preview]}
          onClose={() => setPreview(null)}
        />
      )}
    </div>
  );
}

/** '휴가' → '휴가로', '학회 참석' → '학회 참석으로' (받침 있으면 '으로', ㄹ 받침은 '로') */
function withRo(word: string) {
  const w = word.trim();
  if (/(으로|로)$/.test(w)) return w;
  const code = w.charCodeAt(w.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return `${w}(으)로`;
  const jong = code % 28;
  return `${w}${jong === 0 || jong === 8 ? '로' : '으로'}`;
}

type SheetResult = {
  text: string;
  preview?: Closure;
  schedule?: SiteContent;
  closuresChanged?: boolean;
  /** 네이버 플레이스 소식에 붙여 넣을 문구 (closedDays: 휴무일도 넣어야 하는지) */
  naver?: { text: string; closedDays: boolean };
};

/** 날짜를 누르면 아래에서 올라오는 선택창 */
function DaySheet({
  inline = false,
  user,
  day,
  items,
  rows,
  schedule,
  onClose,
  onPick,
  onDone,
}: {
  user: User;
  day: string;
  items: Closure[];
  rows: DayHours[];
  schedule: ScheduleRules;
  onClose: () => void;
  onPick: (c: Closure) => void;
  onDone: (r: SheetResult) => Promise<void>;
  /** PC: 창 대신 달력 옆 칸에 그대로 */
  inline?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!inline && el && !el.open) el.showModal();
  }, [inline]);
  const close = () => (inline ? onClose() : ref.current?.close());

  const info = dayInfo(day, items, rows, schedule);
  const [choice, setChoice] = useState<'open' | 'closed' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  // 쉬어요: 언제까지 · 이유
  const [len, setLen] = useState(1);
  const [endInput, setEndInput] = useState('');
  const end = endInput && endInput >= day ? endInput : addDays(day, len - 1);
  const [reason, setReason] = useState<string>('');
  const [custom, setCustom] = useState('');
  const [note, setNote] = useState('');
  const [popupState, setPopup] = useState<PopupValue>(() => defaultPopup(day, day));
  // 팝업 기간을 직접 고치지 않았으면 휴진 날짜를 따라가요 (2주 전 ~ 마지막 날)
  const popup = popupState.touched ? popupState : { ...defaultPopup(day, end), on: popupState.on };
  const finalReason = reason === '직접 입력' ? custom.trim() : reason;

  const nowText = statusLabel(info);

  const run = async (fn: () => Promise<SheetResult>) => {
    setBusy(true);
    setError('');
    try {
      await onDone(await fn());
    } catch (err) {
      setError(adminMessage(err));
      setBusy(false);
    }
  };

  /** 진료해요: 이 날만 진료 (원래 진료일이면 바꾼 기록만 지워요) */
  const saveOpen = () =>
    run(async () => {
      const baseOpen = dayInfo(day, [], rows, withoutDay(schedule, day)).kind === 'open';
      const next = await updateSite(user, (c) => {
        if (baseOpen) delete c.schedule.overrides[day];
        else c.schedule.overrides[day] = 'open';
        pruneOld(c);
      });
      return {
        text: `${formatKoreanDate(day)}은 진료하는 날로 저장했습니다.`,
        schedule: next,
        naver: { text: `${formatKoreanDate(day)}은 정상 진료합니다.\n진료에 참고해 주세요.`, closedDays: false },
      };
    });

  /** 쉬어요: 이유가 있으면 휴진 등록(팝업), 없으면 날짜만 휴진 */
  const saveClosed = () =>
    run(async () => {
      const range = formatRange(day, end);
      if (finalReason) {
        const data = {
          start: day,
          end,
          reason: finalReason,
          ...(note.trim() ? { note: note.trim() } : {}),
          ...popupFields(popup),
        };
        const saved = await addDoc(collection(firebase().db, 'closures'), {
          ...data,
          createdAt: serverTimestamp(),
          updatedBy: user.email ?? '',
        });
        // 그 사이에 '이 날만 진료'로 바꿔 둔 날이 있으면 지워요 (휴진이 우선이라 헷갈리지 않게)
        let next: SiteContent | undefined;
        const opened = Object.keys(schedule.overrides).filter((d) => d >= day && d <= end && schedule.overrides[d] === 'open');
        if (opened.length) next = await updateSite(user, (c) => opened.forEach((d) => delete c.schedule.overrides[d]));
        return {
          text: `${range} ${finalReason} 휴진을 저장했습니다.${popup.on ? ' 홈페이지 팝업으로도 알려요.' : ''}`,
          naver: {
            text: `${range} ${withRo(finalReason)} 휴진합니다.${note.trim() ? `\n${note.trim()}` : ''}\n진료에 참고해 주세요.`,
            closedDays: true,
          },
          preview: popup.on ? { id: saved.id, ...data } : undefined,
          schedule: next,
          closuresChanged: true,
        };
      }
      const next = await updateSite(user, (c) => {
        for (let d = day; d <= end; d = addDays(d, 1)) {
          const baseOpen = dayInfo(d, [], rows, withoutDay(c.schedule, d)).kind === 'open';
          if (baseOpen) c.schedule.overrides[d] = 'closed';
          else delete c.schedule.overrides[d];
        }
        pruneOld(c);
      });
      return {
        text: `${range}은 쉬는 날로 저장했습니다. (팝업 없음)`,
        schedule: next,
        naver: { text: `${range} 휴진합니다.\n진료에 참고해 주세요.`, closedDays: true },
      };
    });

  const removeClosure = (c: Closure) =>
    run(async () => {
      await deleteDoc(doc(firebase().db, 'closures', c.id));
      return { text: `${formatRange(c.start, c.end)} ${c.reason} 휴진을 지웠습니다.`, closuresChanged: true };
    });

  const isOpen = info.kind === 'open';

  const body = (
      <div className="px-5 pt-6 pb-6 sm:px-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="day-sheet-title" className="text-[1.5rem] font-bold">
              {formatKoreanDate(day)}
            </h2>
            <p className="mt-1 text-[1.0625rem] text-ink-muted">지금: {nowText}</p>
          </div>
          <button type="button" onClick={close} className={secondaryCls}>
            닫기
          </button>
        </div>

        {info.kind === 'closure' ? (
          <div className="mt-6">
            <p className="rounded-xl bg-paper px-4 py-3 text-[1.0625rem]">
              등록된 휴진: <strong className="font-semibold">{formatRange(info.closure.start, info.closure.end)}</strong> ·{' '}
              {info.closure.reason}
            </p>
            {confirmDelete ? (
              <div className="mt-4 flex gap-2">
                <button type="button" onClick={() => setConfirmDelete(false)} className={`${secondaryCls} flex-1`}>
                  취소
                </button>
                <button type="button" disabled={busy} onClick={() => removeClosure(info.closure)} className={`${primaryCls} flex-1`}>
                  {busy ? '지우는 중…' : '정말 지우기'}
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmDelete(true)} className={`${secondaryCls} mt-4 w-full min-h-14`}>
                이 휴진 지우기 ({daysInclusive(info.closure.start, info.closure.end)}일 전체)
              </button>
            )}
            <button type="button" onClick={() => onPick(info.closure)} className={`${secondaryCls} mt-2 w-full min-h-14`}>
              팝업 기간 바꾸기
            </button>
          </div>
        ) : (
          <>
            <div className="mt-6 flex gap-3">
              <button type="button" aria-pressed={choice === 'open'} onClick={() => setChoice('open')} className={bigBtn}>
                진료해요
              </button>
              <button type="button" aria-pressed={choice === 'closed'} onClick={() => setChoice('closed')} className={bigBtn}>
                쉬어요
              </button>
            </div>

            {choice === 'open' && (
              <div className="mt-6">
                {isOpen ? (
                  <p className="rounded-xl bg-paper px-4 py-3 text-[1.0625rem]">이미 진료하는 날이에요.</p>
                ) : (
                  <button type="button" disabled={busy} onClick={saveOpen} className={`${primaryCls} w-full`}>
                    {busy ? '저장 중…' : '이 날 진료로 저장'}
                  </button>
                )}
              </div>
            )}

            {choice === 'closed' && (
              <div className="mt-6 space-y-6">
                <fieldset>
                  <legend className="text-[1.0625rem] font-semibold">언제까지 쉬세요?</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {LENGTHS.map((l) => (
                      <button
                        key={l.days}
                        type="button"
                        aria-pressed={!endInput && len === l.days}
                        onClick={() => {
                          setEndInput('');
                          setLen(l.days);
                        }}
                        className={chip}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                  <label className="mt-3 block text-[0.9375rem] font-semibold text-ink-muted">
                    다른 날까지
                    <input type="date" min={day} value={endInput} onChange={(e) => setEndInput(e.target.value)} className={inputCls} />
                  </label>
                  <p className="mt-2 text-[1.0625rem]">
                    <strong className="font-semibold">{formatRange(day, end)}</strong> · {daysInclusive(day, end)}일
                  </p>
                </fieldset>

                <fieldset>
                  <legend className="text-[1.0625rem] font-semibold">
                    이유 <span className="font-normal text-ink-muted">(고르면 홈페이지 팝업으로 알려요)</span>
                  </legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" aria-pressed={!reason} onClick={() => setReason('')} className={chip}>
                      알리지 않음
                    </button>
                    {[...REASONS, '직접 입력'].map((r) => (
                      <button key={r} type="button" aria-pressed={reason === r} onClick={() => setReason(r)} className={chip}>
                        {r}
                      </button>
                    ))}
                  </div>
                  {reason === '직접 입력' && (
                    <input
                      type="text"
                      maxLength={30}
                      value={custom}
                      onChange={(e) => setCustom(e.target.value)}
                      placeholder="예: 겨울 휴가"
                      aria-label="이유 직접 입력 (30자 이내)"
                      className={inputCls}
                    />
                  )}
                </fieldset>

                {finalReason && (
                  <details className="rounded-xl border border-line px-4 py-2">
                    <summary className="min-h-12 cursor-pointer py-3 font-semibold">자세히 (덧붙일 말 · 팝업 기간)</summary>
                    <label className="mt-2 block text-[1rem] font-semibold">
                      덧붙일 말 <span className="font-normal text-ink-muted">(선택)</span>
                      <textarea
                        rows={2}
                        maxLength={200}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="예: 1월 2일부터 정상 진료합니다."
                        className={`${inputCls} py-3`}
                      />
                    </label>
                    <div className="mt-5 pb-3">
                      <PopupFields
                        idPrefix="easy"
                        value={popup}
                        onChange={setPopup}
                        closure={{ start: day, end, reason: finalReason, note: note.trim() || undefined }}
                        otherClosures={items}
                      />
                    </div>
                  </details>
                )}

                <button
                  type="button"
                  disabled={busy || (reason === '직접 입력' && !finalReason) || !popupValid(popup)}
                  onClick={saveClosed}
                  className={`${primaryCls} w-full`}
                >
                  {busy ? '저장 중…' : finalReason ? '휴진 저장하고 알리기' : '쉬는 날로 저장'}
                </button>
              </div>
            )}
          </>
        )}

        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-ink px-4 py-3 font-semibold">
            {error}
          </p>
        )}
      </div>
  );

  if (inline) {
    return (
      <section aria-labelledby="day-sheet-title" className="rounded-[1.75rem] border-2 border-ink bg-surface">
        {body}
      </section>
    );
  }
  return (
    <dialog
      ref={ref}
      aria-labelledby="day-sheet-title"
      onClose={onClose}
      className="m-auto mb-0 max-h-[92svh] w-full max-w-none overflow-y-auto rounded-t-3xl bg-surface p-0 text-ink backdrop:bg-black/50 md:mb-auto md:max-w-[32rem] md:rounded-3xl"
    >
      {body}
    </dialog>
  );
}

/** 지난 날짜 기록 정리 (일주일 넘게 지난 것) */
function pruneOld(c: SiteContent) {
  const cutoff = addDays(kstDate(), -7);
  for (const d of Object.keys(c.schedule.overrides)) if (d < cutoff) delete c.schedule.overrides[d];
}

function statusLabel(info: DayInfo) {
  switch (info.kind) {
    case 'closure':
      return `휴진 (${info.label})`;
    case 'holiday':
      return `공휴일 휴진 (${info.label})`;
    case 'regular':
      return info.override ? '휴진 (이 날만 바꿈)' : '정기 휴진';
    case 'open':
      return info.override ? '진료 (이 날만 바꿈)' : info.holidayWeek ? '진료 (공휴일 있는 주)' : '진료';
  }
}
