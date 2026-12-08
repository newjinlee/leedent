'use client';

import { statusText } from '@/lib/clinic-status';
import { useClinicStatus } from '@/lib/use-clinic-status';

/** 하단 고정 바 위 한 줄: 진료 중이 아닐 때만 다음 진료 시간을 알려 줘요. 전화 버튼은 그대로 둬요. */
export default function CtaStatusNote() {
  const state = useClinicStatus();
  if (!state || state.status.kind === 'open') return null;
  const t = statusText(state.status);
  return (
    <p className="border-b border-line bg-brand-soft px-4 py-1.5 text-center text-[0.875rem] text-ink">
      <strong className="font-semibold">{t.label}</strong> · {t.detail}
    </p>
  );
}
