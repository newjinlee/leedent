'use client';

import { useState } from 'react';
import { NoticeDialog } from '@/components/layout/NoticePopup';
import { DEFAULT_POPUP_LEAD_DAYS, popupText, type Closure } from '@/lib/closures';
import { addDays, daysInclusive, formatRange, isYmd, kstDate } from '@/lib/dates';
import { inputCls } from './admin-ui';

/** 팝업 설정 값 (화면 상태) */
export type PopupValue = {
  on: boolean;
  start: string;
  end: string;
  /** 원장님이 직접 날짜를 고쳤는지. 안 고쳤으면 휴진 날짜를 바꿀 때 같이 따라가요 */
  touched: boolean;
};

const PRESETS = [
  { label: '3일 전부터', days: 3 },
  { label: '1주 전부터', days: 7 },
  { label: '2주 전부터', days: 14 },
  { label: '한 달 전부터', days: 30 },
];

/** 기본 팝업 기간: 휴진 2주 전(단, 오늘보다 이르지 않게) ~ 휴진 마지막 날 */
export function defaultPopup(start: string, end: string): PopupValue {
  const today = kstDate();
  const from = addDays(start, -DEFAULT_POPUP_LEAD_DAYS);
  return { on: true, start: from < today ? today : from, end, touched: false };
}

export function popupValid(p: PopupValue) {
  return !p.on || (isYmd(p.start) && isYmd(p.end) && p.end >= p.start);
}

/** Firestore 에 저장할 필드 */
export function popupFields(p: PopupValue) {
  return p.on ? { popupStart: p.start, popupEnd: p.end } : { popupOff: true as const };
}

/**
 * 휴진 팝업 설정: 띄울지, 언제부터 언제까지.
 * 빠른 선택(1주 전부터 등) + 날짜 직접 고르기 + 미리보기(방문자에게 뜨는 팝업 그대로)
 */
export default function PopupFields({
  value,
  onChange,
  closure,
  idPrefix,
  otherClosures = [],
}: {
  value: PopupValue;
  onChange: (v: PopupValue) => void;
  closure: { start: string; end: string; reason: string; note?: string };
  idPrefix: string;
  /** 미리보기 달력에 같이 표시할 다른 휴진 */
  otherClosures?: readonly Closure[];
}) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const today = kstDate();
  const ok = popupValid(value);
  const preview = popupText(closure);
  const chip =
    'inline-flex min-h-12 cursor-pointer items-center rounded-full border border-line bg-paper px-4 text-[1rem] has-[:checked]:border-brand has-[:checked]:bg-brand has-[:checked]:text-on-brand has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-deep';

  return (
    <fieldset>
      <legend className="text-[1rem] font-semibold">홈페이지 팝업 공지</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className={chip}>
          <input type="radio" name={`${idPrefix}-popup`} checked={value.on} onChange={() => onChange({ ...value, on: true })} className="sr-only" />
          팝업 띄우기
        </label>
        <label className={chip}>
          <input type="radio" name={`${idPrefix}-popup`} checked={!value.on} onChange={() => onChange({ ...value, on: false })} className="sr-only" />
          띄우지 않기
        </label>
      </div>

      {value.on ? (
        <>
          <p className="mt-4 text-[0.9375rem] font-semibold">언제부터 띄울까요?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {PRESETS.map((p) => {
              const from = addDays(closure.start, -p.days);
              const active = value.start === from && value.end === closure.end;
              return (
                <button
                  key={p.days}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange({ ...value, start: from, end: closure.end, touched: true })}
                  className="inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-4 text-[0.9375rem] font-semibold hover:border-ink aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand"
                >
                  휴진 {p.label}
                </button>
              );
            })}
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-[0.9375rem] font-semibold">
              팝업 시작일
              <input
                type="date"
                required
                value={value.start}
                onChange={(e) => onChange({ ...value, start: e.target.value, touched: true })}
                className={inputCls}
              />
            </label>
            <label className="block text-[0.9375rem] font-semibold">
              팝업 마지막 날
              <input
                type="date"
                required
                min={value.start}
                value={value.end}
                onChange={(e) => onChange({ ...value, end: e.target.value, touched: true })}
                className={inputCls}
              />
            </label>
          </div>

          {ok ? (
            <div className="mt-4 rounded-xl bg-paper px-4 py-3 text-[0.9375rem]">
              <p>
                <strong className="font-semibold">{formatRange(value.start, value.end)}</strong> 동안 홈페이지에 들어오면 팝업이
                뜹니다 ({daysInclusive(value.start, value.end)}일).
              </p>
              {value.end < today && <p className="mt-1 font-semibold">마지막 날이 지나서 팝업이 뜨지 않습니다.</p>}
              {value.end < closure.end && value.end >= today && (
                <p className="mt-1 text-ink-muted">휴진이 끝나기 전에 팝업이 먼저 내려갑니다.</p>
              )}
              {/* 미리보기: 실제 팝업과 같은 문구 */}
              <div className="mt-3 rounded-xl border border-line bg-surface p-4" aria-label="팝업 문구 미리보기">
                <p className="text-caption text-brand-deep">팝업 문구</p>
                <p className="mt-1 text-[1.0625rem] font-bold">{preview.title}</p>
                <p className="mt-1 whitespace-pre-line text-[0.9375rem]">{preview.body}</p>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-ink bg-surface px-5 text-button hover:bg-brand-soft"
                >
                  방문자에게 보이는 팝업 미리보기
                </button>
              </div>
              {previewOpen && (
                <NoticeDialog
                  previewLabel="미리보기 · 방문자에게는 이렇게 보여요"
                  notice={{
                    id: `preview-${idPrefix}`,
                    ...preview,
                    startDate: value.start,
                    endDate: value.end,
                    calendar: { start: closure.start, end: closure.end },
                  }}
                  closures={[
                    ...otherClosures.filter((c) => c.id !== `draft` && !(c.start === closure.start && c.end === closure.end)),
                    { id: 'draft', ...closure },
                  ]}
                  onClose={() => setPreviewOpen(false)}
                />
              )}
            </div>
          ) : (
            <p role="alert" className="mt-3 font-semibold">
              팝업 마지막 날은 시작일과 같거나 뒤여야 합니다.
            </p>
          )}
        </>
      ) : (
        <p className="mt-3 text-[0.9375rem] text-ink-muted">
          팝업은 뜨지 않고, 진료시간 아래 &lsquo;임시 휴진&rsquo; 목록과 오늘 진료 상태에만 표시됩니다.
        </p>
      )}
    </fieldset>
  );
}
