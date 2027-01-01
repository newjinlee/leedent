import { implantVisits, implantVisitsNote } from '@/data/implant-visuals';

/**
 * 임플란트 치료 일정 도식 (코드로 그려요: 글자는 HTML 이라 검색·AI 가 읽을 수 있어요).
 * PC: 가로 흐름 / 폰: 세로 흐름
 */
export default function ImplantVisits() {
  return (
    <figure className="rounded-2xl border border-line bg-paper p-6 md:p-8">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-h3">내원 일정 한눈에 보기</span>
        <span className="text-[0.9375rem] text-ink-muted">보통 약 3개월 · 4회 내원</span>
      </figcaption>
      <ol className="mt-8 grid gap-6 md:grid-cols-4 md:gap-4">
        {implantVisits.map((v, i) => {
          const last = i === implantVisits.length - 1;
          // 마지막 직전 구간(실밥 제거 → 최종 보철)은 골유착 기간이라 점선
          const healing = i === implantVisits.length - 2;
          return (
            <li key={v.title} className="relative flex gap-4 md:flex-col md:items-center md:gap-3 md:text-center">
              {!last && (
                <span
                  aria-hidden="true"
                  className={`absolute top-7 -bottom-5 left-[0.6875rem] md:top-[0.6875rem] md:right-[-50%] md:bottom-auto md:left-1/2 ${
                    healing ? 'border-l border-dashed border-metal-3 md:border-t md:border-l-0' : 'w-px bg-line md:h-px md:w-auto'
                  }`}
                />
              )}
              <span
                aria-hidden="true"
                className={`relative z-10 mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-brand md:mt-0 ${
                  last ? 'bg-brand' : 'bg-paper'
                }`}
              >
                <span className={`size-2 rounded-full ${last ? 'bg-paper' : 'bg-brand'}`} />
              </span>
              <div>
                <p className="tabular text-[0.875rem] font-semibold tracking-[0.02em] text-brand-deep">{v.when}</p>
                <p className="mt-1 text-[1.125rem] font-bold">{v.title}</p>
                <p className="mt-1 text-[0.9375rem] leading-snug text-ink-muted">{v.detail}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-8 border-t border-line pt-4 text-[0.875rem] text-ink-muted">
        <span className="mr-2 inline-block w-6 border-t border-dashed border-metal-3 align-middle" aria-hidden="true" />
        점선 구간은 인공 치근이 잇몸뼈와 붙는 골유착 기간입니다. {implantVisitsNote}
      </p>
    </figure>
  );
}
