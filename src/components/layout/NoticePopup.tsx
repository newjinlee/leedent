'use client';

import { useEffect, useRef, useState } from 'react';
import { notices, type Notice } from '@/data/notices';
import { type Closure } from '@/lib/closures';
import { addDays, formatRange } from '@/lib/dates';
import { useClosures } from '@/components/common/ClosuresProvider';

const HIDE_KEY = (id: string) => `leedent-notice-hide-${id}`;

/** 한국 시간 기준 YYYY-MM-DD */
function todayKST() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
}

/** 임시 휴진 → 팝업 공지: 휴진 시작 14일 전부터 마지막 날까지 띄워요 */
function closureNotices(closures: readonly Closure[]): Notice[] {
  return closures.map((c) => ({
    id: `closure-${c.id}`,
    title: `${c.reason} 휴진 안내`,
    body: `${formatRange(c.start, c.end)} 휴진합니다.${c.note ? `\n${c.note}` : ''}\n진료에 참고해 주세요.`,
    startDate: addDays(c.start, -14),
    endDate: c.end,
  }));
}

function findActiveNotice(closures: readonly Closure[]): Notice | null {
  const today = todayKST();
  const all = [...closureNotices(closures).sort((a, b) => a.endDate.localeCompare(b.endDate)), ...notices];
  for (const n of all) {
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

/** 휴진 안내 팝업. 원장님이 /admin 에서 등록한 임시 휴진 + src/data/notices.ts 의 공지를 보여줘요. 네이티브 <dialog> 라 포커스 가두기·Esc 닫기가 기본 동작해요. */
export default function NoticePopup() {
  const [notice, setNotice] = useState<Notice | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closures = useClosures();

  useEffect(() => {
    if (!notices.length && !closures.length) return;
    const t = window.setTimeout(() => setNotice(findActiveNotice(closures)), 400);
    return () => window.clearTimeout(t);
  }, [closures]);

  useEffect(() => {
    if (notice && !dialogRef.current?.open) dialogRef.current?.showModal();
  }, [notice]);

  if (!notice) return null;

  const close = () => {
    dialogRef.current?.close();
    setNotice(null);
  };

  const hideToday = () => {
    try {
      localStorage.setItem(HIDE_KEY(notice.id), todayKST());
    } catch {
      /* 저장이 안 돼도 닫기는 동작 */
    }
    close();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="notice-title"
      onClose={() => setNotice(null)}
      className="m-auto mb-0 w-full max-w-none rounded-t-3xl bg-surface p-0 text-ink backdrop:bg-black/50 md:mb-auto md:max-w-[28rem] md:rounded-3xl"
    >
      <div className="px-6 pt-7 pb-5 md:px-8 md:pt-8">
        <p className="text-eyebrow text-brand-deep">안내</p>
        <h2 id="notice-title" className="mt-1 text-h3">
          {notice.title}
        </h2>
        <p className="mt-3 whitespace-pre-line text-body text-ink">{notice.body}</p>
      </div>
      <div className="pb-safe grid grid-cols-2 border-t border-line">
        <button type="button" onClick={hideToday} className="min-h-14 text-button font-medium text-ink-muted">
          오늘 하루 보지 않기
        </button>
        <button type="button" onClick={close} autoFocus className="min-h-14 border-l border-line text-button">
          닫기
        </button>
      </div>
    </dialog>
  );
}
