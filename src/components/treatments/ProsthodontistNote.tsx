import Link from 'next/link';
import { clinic } from '@/data/clinic';
import type { SiteContent } from '@/lib/site-content';

/**
 * '치과보철과 전문의란?' 설명 (원장님과 상의 2027-01-01: 일반인이 보철과를 이해하기 쉽게).
 * 글은 원장님이 관리자 '콘텐츠 수정 → 첫 화면 · 원장 소개'에서 고쳐요 (site-content.ts prosthodontist).
 * 수련 과정: 치과의사전문의의 수련 및 자격 인정 등에 관한 규정 제5조 (인턴 1년, 레지던트 3년).
 * 다른 치과의사와 비교하는 표현은 쓰지 않아요 (의료법 제56조 제2항 제4호).
 */
type Text = SiteContent['prosthodontist'];

export default function ProsthodontistNote({ text, headingLevel = 2 }: { text: Text; headingLevel?: 2 | 3 }) {
  const H = `h${headingLevel}` as 'h2' | 'h3';
  return (
    <div className="rounded-2xl border border-line bg-surface p-6 md:p-8">
      <H id="prosthodontist" className={headingLevel === 2 ? 'text-h2' : 'text-h3'}>
        치과보철과 전문의란?
      </H>
      <p className="mt-3 max-w-[40rem] text-body text-ink-muted">
        {text.definition}
      </p>

      {/* 단계 수는 원장님이 정해요 (1~6) → 칸 폭에 맞춰 한 줄에 */}
      <ol className="mt-8 grid gap-3 md:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
        {text.path.map((p, i) => (
          <li key={p.title} className="relative rounded-xl border border-line bg-paper p-5">
            <p className="tabular text-[0.8125rem] font-semibold tracking-[0.04em] text-brand-deep">STEP {String(i + 1).padStart(2, '0')}</p>
            <p className="mt-2 text-[1.125rem] font-bold">{p.title}</p>
            <p className="mt-1 text-[0.9375rem] leading-snug text-ink-muted">{p.body}</p>
            {i < text.path.length - 1 && (
              <span aria-hidden="true" className="absolute top-1/2 -right-3 z-10 hidden size-6 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface text-[0.875rem] text-ink-muted md:flex">
                →
              </span>
            )}
          </li>
        ))}
      </ol>

      <div className="mt-8 grid gap-6 md:grid-cols-[1fr_1fr] md:gap-10">
        <div>
          <p className="text-[1.0625rem] font-bold">보철 진료에서 함께 살피는 것</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {text.focus.map((f) => (
              <li key={f} className="rounded-full border border-line bg-paper px-4 py-2 text-[0.9375rem]">
                {f}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-[1.0625rem] font-bold">{clinic.doctor.name} 원장</p>
          <p className="mt-3 text-body text-ink-muted">{text.doctorLine}</p>
        </div>
      </div>
    </div>
  );
}

/**
 * 첫 화면 '01 원장 소개'용 짧은 설명: 보철과 전문의가 무엇이고, 보철 진료에서 무엇을 함께 보는지.
 * 자세한 수련 과정은 보철 페이지의 ProsthodontistNote 로 이어져요.
 */
export function ProsthodontistSummary({ text }: { text: Text }) {
  return (
    <div className="grid gap-6 rounded-2xl border border-line p-6 md:p-8 lg:grid-cols-[1.15fr_1fr_1fr] lg:gap-10">
      <div>
        <p className="text-h3 font-bold">치과보철과 전문의란?</p>
        <p className="mt-2 text-[1rem] leading-relaxed text-ink-muted">
          {text.definition}
        </p>
        <Link
          href="/treatments/prosthodontics#prosthodontist"
          className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-[0.9375rem] font-semibold underline-offset-4 hover:underline"
        >
          보철 진료 자세히 보기 <span aria-hidden="true">→</span>
        </Link>
      </div>
      <div>
        <p className="text-[0.9375rem] font-bold">수련 과정</p>
        <ol aria-label="전문의 수련 과정" className="mt-3 space-y-2">
          {text.path.map((p, i) => (
            <li key={p.title} className="flex items-baseline gap-3 text-[0.9375rem]">
              <span aria-hidden="true" className="tabular w-5 shrink-0 text-[0.8125rem] font-semibold text-ink-muted">
                {String(i + 1).padStart(2, '0')}
              </span>
              {/* 레지던트(보철과 수련) 단계는 남색으로 */}
              <span className={`font-semibold ${/레지던트|보철/.test(p.title) ? 'text-brand' : ''}`}>
                {p.title.includes('레지던트') && !p.title.includes('보철') ? `${p.title} (치과보철과)` : p.title}
              </span>
            </li>
          ))}
        </ol>
      </div>
      <div>
        <p className="text-[0.9375rem] font-bold">보철 진료에서 함께 살피는 것</p>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {text.focus.map((f) => (
            <li key={f} className="rounded-full border border-line px-3 py-1 text-[0.875rem]">
              {f}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
