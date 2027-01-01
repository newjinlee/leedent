import type { Fact } from '@/lib/site-content';

/**
 * 첫 화면 '숫자로 보는 이종석치과' 띠. 원장님이 /admin 콘텐츠 수정 → 첫 화면에서 고쳐요.
 * 숫자는 사실만 (기준 연도·조건을 label 에 함께 적어요).
 */
const MD_COLS = ['', 'md:grid-cols-1', 'md:grid-cols-2', 'md:grid-cols-3', 'md:grid-cols-4'];

export default function FactsBand({ facts }: { facts: Fact[] }) {
  if (!facts.length) return null;
  return (
    <dl
      aria-label="숫자로 보는 이종석치과"
      className={`grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line [&>*:last-child:nth-child(odd)]:col-span-2 md:[&>*:last-child:nth-child(odd)]:col-span-1 ${MD_COLS[facts.length] ?? 'md:grid-cols-4'}`}
    >
      {facts.map((f) => (
        <div key={f.value + f.label} className="flex flex-col-reverse justify-end gap-2 bg-paper p-5 md:p-7">
          <dt className="text-[0.9375rem] leading-snug text-ink-muted md:text-[1rem]">{f.label}</dt>
          <dd className="tabular text-[1.5rem] leading-tight font-bold tracking-[-0.02em] text-brand md:text-[1.875rem]">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}
