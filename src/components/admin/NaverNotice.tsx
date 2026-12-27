'use client';

import { useState } from 'react';
import { secondaryCls } from './admin-ui';

/** 스마트플레이스 관리 화면 (업체를 고르면 업체정보 · 소식으로 들어가요) */
export const SMARTPLACE_URL = 'https://new.smartplace.naver.com/';

/**
 * 휴진·진료일을 저장한 뒤 '네이버에도 알리기'.
 * 네이버 스마트플레이스는 외부에서 고칠 수 있는 공개 API 가 없어서 자동으로는 못 바꿔요.
 * 대신 바로 붙여 넣을 소식 문구와, 할 일 순서를 보여줘요.
 */
export default function NaverNotice({ text, closedDays }: { text: string; closedDays: boolean }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // 복사가 막힌 브라우저: 잠깐 텍스트 칸을 만들어 복사
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="mt-4 rounded-xl border border-[#03c75a]/40 bg-surface p-4 font-normal">
      <p className="text-[1rem] font-bold">
        <span aria-hidden="true" className="mr-1.5 inline-flex size-5 items-center justify-center rounded bg-[#03c75a] text-[0.75rem] font-black text-white">
          N
        </span>
        네이버 플레이스에도 알리기
      </p>
      <p className="mt-1 text-[0.875rem] text-ink-muted">네이버는 자동으로 바뀌지 않아서, 한 번만 직접 해 주세요.</p>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-[0.9375rem]">
        {closedDays && <li>업체정보 → 영업시간 → 휴무일에 같은 날짜 넣기</li>}
        <li>소식 → 새 소식에 아래 문구 붙여 넣기</li>
      </ol>
      <p className="mt-3 rounded-lg bg-paper px-3 py-2 text-[0.9375rem] leading-relaxed whitespace-pre-line">{text}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={copy} className={`${secondaryCls} flex-1 border-ink`}>
          {copied ? '복사했어요' : '문구 복사'}
        </button>
        <a
          href={SMARTPLACE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 flex-1 items-center justify-center rounded-xl bg-[#00843d] px-5 text-button text-white hover:bg-[#006e33]"
        >
          네이버 열기 ↗<span className="sr-only">(새 창)</span>
        </a>
      </div>
    </div>
  );
}
