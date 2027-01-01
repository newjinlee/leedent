'use client';

import { statusText } from '@/lib/clinic-status';
import { useClinicStatus } from '@/lib/use-clinic-status';

/** 하단 고정 바 위 두 줄(상태 / 다음 진료): 진료 중이 아닐 때만 다음 진료 시간을 알려 줘요. 전화 버튼은 그대로 둬요. */
export default function CtaStatusNote() {
  const state = useClinicStatus();
  if (!state || state.status.kind === 'open') return null;
  const t = statusText(state.status);
  return (
    <p className="flex flex-col border-b border-line bg-surface px-4 py-1.5 text-center text-[0.875rem] leading-snug text-ink">
      <strong className={`font-semibold ${t.tone === 'closed' ? 'text-closed' : ''}`}>{t.label}</strong>
      <span className="text-ink-muted">{t.detail}</span>
    </p>
  );
}
