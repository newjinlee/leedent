'use client';

import { useEffect, useState } from 'react';
import { upcomingClosures } from '@/lib/closures';
import { formatRange, kstDate } from '@/lib/dates';
import { useClosures } from './ClosuresProvider';

/** 다가오는 임시 휴진 목록 (없으면 아무것도 그리지 않아요) */
export default function UpcomingClosures({ className = '' }: { className?: string }) {
  const closures = useClosures();
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    const t = window.setTimeout(() => setToday(kstDate()), 0);
    return () => window.clearTimeout(t);
  }, []);
  if (!today) return null;
  const list = upcomingClosures(today, closures).slice(0, 4);
  if (!list.length) return null;
  return (
    <section aria-labelledby="upcoming-closures" className={`rounded-xl border border-ink/15 bg-brand-soft p-4 ${className}`}>
      <h4 id="upcoming-closures" className="text-[0.9375rem] font-bold">
        임시 휴진 안내
      </h4>
      <ul className="mt-2 space-y-1.5 text-[0.9375rem]">
        {list.map((c) => (
          <li key={c.id}>
            <strong className="font-semibold">{formatRange(c.start, c.end)}</strong> · {c.reason}
            {c.note && <span className="block text-caption text-ink-muted">{c.note}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
