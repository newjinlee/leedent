import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import PageHeader from '@/components/common/PageHeader';
import Container from '@/components/common/Container';
import Icon from '@/components/common/Icon';
import { clinic, treatments } from '@/data/clinic';
import { treatmentContents } from '@/data/treatments-content';

type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return treatments.map((t) => ({ slug: t.slug }));
}

export const dynamicParams = false;

function find(slug: string) {
  const t = treatments.find((x) => x.slug === slug);
  return t ? { meta: t, content: treatmentContents[t.slug] } : null;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const found = find(slug);
  if (!found) return { title: '진료과목' };
  return {
    title: `${found.meta.label} | 진접 치과`,
    description: `${found.content.headline}. ${clinic.doctor.specialty}가 직접 진료하는 남양주 진접 ${clinic.name}.`,
  };
}

/**
 * 진료과목 상세 템플릿: 소개 → 이런 분께 → 치료 과정 → 알아두세요 → (건강보험) → FAQ → 전화 예약
 * 문구는 src/data/treatments-content.ts (원장님 검수 필요)
 */
export default async function TreatmentPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const found = find(slug);
  if (!found) notFound();
  const { meta, content } = found;
  const others = treatments.filter((t) => t.slug !== meta.slug);

  return (
    <>
      <PageHeader eyebrow="진료과목" title={meta.label} description={content.headline} />

      {/* 소개 + 이런 분께 */}
      <section aria-labelledby="for-who">
        <Container className="grid gap-10 py-12 md:py-16 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div className="max-w-[34em] space-y-4 text-body">
            {content.intro.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <div className="rounded-2xl border border-line bg-surface p-6 md:p-7">
            <h2 id="for-who" className="text-h3">
              이런 분께 필요합니다
            </h2>
            <ul className="mt-4 space-y-3">
              {content.forWho.map((w) => (
                <li key={w} className="flex gap-3 text-[1.0625rem] leading-relaxed">
                  <span
                    aria-hidden="true"
                    className="mt-1 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-brand text-on-brand"
                  >
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3">
                      <path d="m5 12 5 5L20 7" />
                    </svg>
                  </span>
                  {w}
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      {/* 치료 과정 */}
      <section aria-labelledby="steps" className="border-y border-line bg-surface">
        <Container className="py-12 md:py-16">
          <h2 id="steps" className="text-h2">
            치료 과정
          </h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-2">
            {content.steps.map((s, i) => (
              <li key={s.title} className="rounded-2xl border border-line bg-paper p-6 md:p-8">
                <p className="tabular text-[2.75rem] leading-none font-light tracking-[-0.04em] text-metal-dark" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </p>
                <h3 className="mt-3 text-h3">
                  <span className="sr-only">{i + 1}단계: </span>
                  {s.title}
                </h3>
                <p className="mt-2 text-[1.0625rem] leading-relaxed text-ink-muted">{s.body}</p>
              </li>
            ))}
          </ol>

          <div className="mt-8 rounded-2xl border border-line bg-surface p-6 md:p-8">
            <h3 className="text-eyebrow text-brand-deep">알아두세요</h3>
            <ul className="mt-3 space-y-2 text-[1rem] leading-relaxed">
              {content.notes.map((n) => (
                <li key={n} className="flex gap-2">
                  <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-brand-deep" />
                  {n}
                </li>
              ))}
            </ul>
            {content.insurance && (
              <Link
                href="/guide#insurance-heading"
                className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-xl border border-line bg-paper px-5 text-button hover:border-ink"
              >
                만 65세 이상 건강보험 기준 보기
                <Icon name="arrow-right" size={18} />
              </Link>
            )}
          </div>
        </Container>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq">
        <Container className="py-12 md:py-16">
          <h2 id="faq" className="text-h2">
            자주 묻는 질문
          </h2>
          <div className="mt-6 divide-y divide-line border-y border-line">
            {content.faq.map((f) => (
              <details key={f.q} className="group">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 text-[1.125rem] font-semibold [&::-webkit-details-marker]:hidden">
                  <span>
                    <span aria-hidden="true" className="mr-2 text-brand-deep">
                      Q.
                    </span>
                    {f.q}
                  </span>
                  <Icon name="chevron-down" size={22} className="shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <p className="pb-5 pl-7 text-body text-ink-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      {/* 전화 예약 */}
      <section aria-labelledby="cta" className="bg-brand text-paper">
        <Container className="flex flex-col items-start gap-6 py-14 md:py-16">
          <div>
            <h2 id="cta" className="text-h2">
              상담은 원장이 직접 합니다
            </h2>
            <p className="mt-2 text-body text-paper/80">검사 후 꼭 필요한 치료만 설명드립니다.</p>
            <p className="mt-2 text-body text-paper/80">
              {clinic.hoursSummary.weekday} · {clinic.hoursSummary.saturday} · {clinic.hoursSummary.closed}
            </p>
          </div>
          <a
            href={clinic.phoneHref}
            className="tabular inline-flex min-h-14 shrink-0 items-center justify-center gap-2 rounded-xl bg-surface px-7 text-button text-ink transition-colors hover:bg-brand-soft"
          >
            <Icon name="phone" size={20} />
            {clinic.phone} 전화 예약
          </a>
        </Container>
      </section>

      {/* 다른 진료과목 */}
      <nav aria-labelledby="others">
        <Container className="py-12 md:py-14">
          <h2 id="others" className="text-eyebrow text-brand-deep">
            다른 진료과목
          </h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {others.map((t) => (
              <li key={t.slug}>
                <Link
                  href={`/treatments/${t.slug}`}
                  className="inline-flex min-h-12 items-center rounded-full border border-line bg-surface px-5 text-[1rem] font-semibold hover:border-ink"
                >
                  {t.label}
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </nav>
    </>
  );
}
