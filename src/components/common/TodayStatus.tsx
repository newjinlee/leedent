'use client';

import { statusText } from '@/lib/clinic-status';
import { useClinicStatus } from '@/lib/use-clinic-status';

const dot = {
  open: 'bg-[#2f8f5b]',
  pause: 'bg-[#c08a1e]',
  closed: 'bg-closed',
} as const;

/**
 * 오늘 진료 상태 한 줄 (예: 지금 진료 중 · 오후 6시까지).
 * 화면에 붙은 뒤 계산하므로 처음엔 자리만 잡아 둬요. 공휴일·공휴일 있는 주의 목요일 진료까지 반영해요.
 */
export default function TodayStatus({ className = '', tone = 'light' }: { className?: string; tone?: 'light' | 'dark' | 'bare' }) {
  const state = useClinicStatus();
  const text = state ? statusText(state.status) : null;
  return (
    <p
      className={`inline-flex min-h-10 items-start gap-2.5 text-[0.9375rem] leading-snug ${
        tone === 'light' ? 'rounded-2xl border border-line bg-surface px-4 py-2' : ''
      } ${className}`}
    >
      <span aria-hidden="true" className={`mt-[0.4rem] size-2 shrink-0 rounded-full ${text ? dot[text.tone] : 'bg-line'}`} />
      {text ? (
        // 상태(예: 오늘은 휴진)와 다음 진료 안내를 두 줄로
        <span className="flex flex-col text-left">
          <strong className={`font-semibold ${text.tone === 'closed' ? (tone === 'dark' ? '' : 'text-closed') : ''}`}>{text.label}</strong>
          <span className={tone === 'dark' ? 'text-paper/75' : 'text-ink-muted'}>{text.detail}</span>
        </span>
      ) : (
        <span className={tone === 'dark' ? 'text-paper/75' : 'text-ink-muted'}>진료시간 확인 중</span>
      )}
    </p>
  );
}
