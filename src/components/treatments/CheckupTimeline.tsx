import { implantCheckups, implantWarranty } from '@/data/implant-visuals';

/**
 * 임플란트 정기 검진 타임라인 + 10년 보증 구간 (코드로 그려요).
 */
export default function CheckupTimeline() {
  const last = implantCheckups.length - 1;
  return (
    <figure className="rounded-2xl border border-line bg-surface p-6 md:p-8">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-h3">식립 후 정기 검진</span>
        <span className="text-[0.9375rem] text-ink-muted">검진 시기에 맞춰 문자로 안내드립니다</span>
      </figcaption>

      <div className="mt-8 overflow-x-auto pb-2">
        <div className="min-w-[34rem]">
          <ol className="grid" style={{ gridTemplateColumns: `repeat(${implantCheckups.length}, minmax(0, 1fr))` }}>
            {implantCheckups.map((c, i) => (
              <li key={c} className="relative flex flex-col items-center text-center">
                {/* 선 */}
                {i > 0 && <span aria-hidden="true" className="absolute top-[0.6875rem] right-1/2 left-[-50%] h-px bg-line" />}
                <span
                  aria-hidden="true"
                  className={`relative z-10 flex size-6 items-center justify-center rounded-full border-2 ${
                    i === 0 ? 'border-ink bg-ink' : i === last ? 'border-dashed border-brand bg-surface' : 'border-brand bg-surface'
                  }`}
                />
                <span className={`tabular mt-3 text-[0.9375rem] ${i === 0 ? 'font-bold' : 'font-semibold'}`}>{c}</span>
              </li>
            ))}
          </ol>
          {/* 보증 구간 */}
          <div className="mt-6 rounded-xl bg-brand px-4 py-3 text-center text-on-brand">
            <p className="text-[1rem] font-bold">
              {implantWarranty.years}년 보증 <span className="font-normal opacity-90">· {implantWarranty.condition}</span>
            </p>
          </div>
        </div>
      </div>
    </figure>
  );
}
