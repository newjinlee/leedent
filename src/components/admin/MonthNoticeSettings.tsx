'use client';

import type { User } from 'firebase/auth';
import { useState } from 'react';
import { NoticeDialog } from '@/components/layout/NoticePopup';
import type { Closure } from '@/lib/closures';
import { kstDate } from '@/lib/dates';
import { buildMonthNotice, monthNoticeActive } from '@/lib/month-notice';
import { LIMITS, toDayHours, type MonthNotice, type SiteContent } from '@/lib/site-content';
import { adminMessage, inputCls, primaryCls, secondaryCls } from './admin-ui';
import { updateSite } from './site-doc';

const chip =
  'inline-flex min-h-12 items-center rounded-full border border-line bg-paper px-4 text-[1.0625rem] font-semibold aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand';

/**
 * 이번 달 진료 안내 팝업 (진료시간 · 휴진 탭)
 * - 띄우지 않기 / 이번 달만 / 매달 계속
 * - 원장님 한마디(선택) + 이번 달 휴진·공휴일·기본 진료시간·달력은 자동으로 채워져요
 * - 켜져 있으면 휴진 팝업보다 먼저 떠요 (휴진 내용이 안에 다 들어 있어서)
 */
export default function MonthNoticeSettings({
  user,
  site,
  closures,
  onSaved,
}: {
  user: User;
  site: SiteContent;
  closures: readonly Closure[];
  onSaved: (next: SiteContent) => void;
}) {
  const today = kstDate();
  const thisMonth = today.slice(0, 7);
  const monthLabel = `${Number(thisMonth.slice(5))}월`;

  const [mode, setMode] = useState<MonthNotice['mode']>(site.monthNotice.mode);
  const [message, setMessage] = useState(site.monthNotice.message);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  // '이번 달만'을 고르면 지금 달로 저장해요
  const next: MonthNotice = { mode, month: mode === 'month' ? thisMonth : '', message: message.trim() };
  const saved = site.monthNotice;
  const dirty = next.mode !== saved.mode || next.message !== saved.message || (next.mode === 'month' && saved.month !== thisMonth);
  const tooLong = message.trim().length > LIMITS.monthNoticeMessage;
  const showingNow = monthNoticeActive(saved, today);
  const expired = saved.mode === 'month' && saved.month !== thisMonth;

  const notice = buildMonthNotice({
    today,
    notice: next,
    closures,
    hours: site.hours,
    rows: toDayHours(site.hours),
    schedule: site.schedule,
  });

  const save = async () => {
    if (tooLong) return;
    setBusy(true);
    setStatus(null);
    try {
      const after = await updateSite(user, (c) => {
        c.monthNotice = next;
      });
      onSaved(after);
      setStatus({
        ok: true,
        text:
          after.monthNotice.mode === 'off'
            ? '팝업을 내렸습니다. 1분 안에 사이트에 반영됩니다.'
            : '저장했습니다. 1분 안에 홈페이지에 팝업이 뜹니다.',
      });
    } catch (err) {
      setStatus({ ok: false, text: adminMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="month-notice" className="mt-8 rounded-[1.75rem] border border-line bg-surface px-4 py-6 sm:px-6 md:px-8 lg:mt-6 lg:px-6">
      <h2 id="month-notice" className="text-[1.125rem] font-bold">
        {monthLabel} 진료 안내 팝업
      </h2>
      <p className="mt-1 text-[0.9375rem] text-ink-muted">
        이번 달 휴진·공휴일·진료시간과 달력을 팝업 하나로 보여 드려요. 휴진을 등록하면 팝업 내용도 저절로 바뀝니다.
      </p>
      <p className="mt-3 text-[0.9375rem] font-semibold">
        지금 상태:{' '}
        {showingNow ? (
          <span className="text-brand">홈페이지에 떠 있음{saved.mode === 'always' ? ' (매달 계속)' : ` (${monthLabel}만)`}</span>
        ) : expired ? (
          '지난달에만 띄우도록 해 두어서 지금은 뜨지 않음'
        ) : (
          '띄우지 않음'
        )}
      </p>

      <fieldset className="mt-5">
        <legend className="text-[1rem] font-semibold">팝업을 띄울까요?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" aria-pressed={mode === 'off'} onClick={() => setMode('off')} className={chip}>
            띄우지 않기
          </button>
          <button type="button" aria-pressed={mode === 'month'} onClick={() => setMode('month')} className={chip}>
            {monthLabel}만 띄우기
          </button>
          <button type="button" aria-pressed={mode === 'always'} onClick={() => setMode('always')} className={chip}>
            매달 계속 띄우기
          </button>
        </div>
        <p className="mt-2 text-[0.875rem] text-ink-muted">
          {mode === 'month' && `${monthLabel} 말일까지 뜨고, 다음 달 1일에 저절로 내려갑니다.`}
          {mode === 'always' && '달이 바뀌면 그 달 안내로 저절로 바뀝니다.'}
          {mode === 'off' && '휴진을 등록할 때 정한 휴진 팝업만 뜹니다.'}
        </p>
      </fieldset>

      {mode !== 'off' && (
        <>
          <label className="mt-5 block text-[1rem] font-semibold">
            원장님 한마디 <span className="font-normal text-ink-muted">(없어도 됩니다)</span>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              maxLength={LIMITS.monthNoticeMessage + 20}
              placeholder="예: 새해 복 많이 받으세요. 설 연휴 전후로 예약이 많으니 미리 전화 주세요."
              aria-invalid={tooLong}
              className={`${inputCls} py-3 leading-relaxed`}
            />
          </label>
          <p className={`mt-1 text-[0.875rem] ${tooLong ? 'font-semibold' : 'text-ink-muted'}`}>
            {message.trim().length} / {LIMITS.monthNoticeMessage}자
          </p>
          <button type="button" onClick={() => setPreview(true)} className={`${secondaryCls} mt-4 w-full`}>
            방문자에게 보이는 팝업 미리보기
          </button>
        </>
      )}

      {preview && (
        <NoticeDialog
          previewLabel="미리보기 · 방문자에게는 이렇게 보여요"
          notice={{ ...notice, id: 'preview-month' }}
          closures={closures}
          onClose={() => setPreview(false)}
        />
      )}

      {status && (
        <p role="status" className={`mt-5 rounded-xl border px-4 py-3 font-semibold ${status.ok ? 'border-brand text-brand' : 'border-ink'}`}>
          {status.text}
        </p>
      )}
      <button type="button" onClick={save} disabled={!dirty || busy || tooLong} className={`${primaryCls} mt-5 w-full`}>
        {busy ? '저장 중…' : dirty ? (mode === 'off' ? '팝업 내리기' : '팝업 저장') : '바뀐 내용 없음'}
      </button>
    </section>
  );
}
