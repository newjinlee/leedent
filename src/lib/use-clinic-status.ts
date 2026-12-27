'use client';

import { useEffect, useState } from 'react';
import { useClosures } from '@/components/common/ClosuresProvider';
import { useSiteContent } from '@/components/common/SiteContentProvider';
import { getClinicStatus, nowInSeoul, type ClinicStatus } from './clinic-status';
import { kstDate } from './dates';

/**
 * 현재 진료 상태 (1분마다 갱신).
 * 서버 렌더링 때는 시간을 알 수 없어서 null → 화면에 붙은 뒤 계산해요 (하이드레이션 불일치 방지).
 */
export function useClinicStatus() {
  const closures = useClosures();
  const { rows, schedule } = useSiteContent();
  const [state, setState] = useState<{ status: ClinicStatus; day: number; ymd: string } | null>(null);
  useEffect(() => {
    const tick = () => setState({ status: getClinicStatus(new Date(), closures, rows, schedule), day: nowInSeoul().day, ymd: kstDate() });
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 60_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [closures, rows, schedule]);
  return state;
}
