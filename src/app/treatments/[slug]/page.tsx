import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import PageHeader from '@/components/common/PageHeader';
import Container from '@/components/common/Container';
import Icon from '@/components/common/Icon';
import { clinic, treatments } from '@/data/clinic';
import { treatmentContents } from '@/data/treatments-content';
import { summarizeHours } from '@/lib/site-content';
import ImplantVisits from '@/components/treatments/ImplantVisits';
import CheckupTimeline from '@/components/treatments/CheckupTimeline';
import KindIcon from '@/components/treatments/KindIcon';
import ProsthodontistNote from '@/components/treatments/ProsthodontistNote';
import TreatmentFigure from '@/components/treatments/TreatmentFigure';
import { treatmentPhotos } from '@/data/treatment-photos';
import { getSiteContent } from '@/lib/site-content-server';

type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return treatments.map((t) => ({ slug: t.slug }));
}

export const dynamicParams = false;

/** 문구는 원장님이 /admin '문구 수정'에서 고친 것 (없으면 treatments-content.ts 기본값) */
async function find(slug: string) {
  const t = treatments.find((x) => x.slug === slug);
  if (!t) return null;
  const site = await getSiteContent();
  return {
    meta: t,
    content: { ...site.treatments[t.slug], insurance: treatmentContents[t.slug].insurance },
    hours: summarizeHours(site.hours, site.schedule),
    prosthodontist: site.prosthodontist,
  };
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const found = await find(slug);
  if (!found) return { title: '진료과목' };
  return {
    // 예: '임플란트 · 남양주 진접 치과 | 이종석치과의원'
    title: `${found.meta.label} · 남양주 진접 치과`,
    description: `${found.content.headline}. 남양주 진접읍 장현리 ${clinic.doctor.specialty}가 직접 진료하는 ${clinic.name}.`,
    alternates: { canonical: `/treatments/${found.meta.slug}` },
  };
}

/**
 * 진료과목 상세 템플릿: 소개 → 이런 분께 → 치료 과정 → 알아두세요 → (건강보험) → FAQ → 전화 예약
 * 문구 기본값은 src/data/treatments-content.ts, 원장님이 /admin 에서 고치면 그 문구로 바뀌어요
 */
export default async function TreatmentPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const found = await find(slug);
  if (!found) notFound();
  const { meta, content, hours, prosthodontist } = found;
  const others = treatments.filter((t) => t.slug !== meta.slug);

  return (
    <>
      <PageHeader eyebrow="진료과목" title={meta.label} description={content.headline} />

      {/* 소개 + 이런 분께 */}
      <section aria-labelledby="for-who">
        <Container className="grid gap-10 py-12 md:py-16 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div className="max-w-[34em]">
            <div className="space-y-4 text-body">
              {content.intro.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            {/* 설명을 돕는 실물 사진: 글 바로 아래, 작게 (제목 옆에 크게 두면 기구 사진이 첫인상이 돼요) */}
            <div className="mt-8 max-w-[17rem] sm:max-w-[22rem]">
              <TreatmentFigure photo={treatmentPhotos[meta.slug]} />
            </div>
          </div>
          <div className="self-start rounded-2xl border border-line bg-surface p-6 md:p-7">
            <h2 id="for-who" className="text-h3">
              이런 분께 필요합니다
            </h2>
            <ul className="mt-4 space-y-3">
              {content.forWho.map((w, i) => (
                <li key={i} className="flex gap-3 text-[1.0625rem] leading-relaxed">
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

      {/* 종류 한눈에 보기 (보철) */}
      {content.kinds.length > 0 && (
        <section aria-labelledby="kinds" className="border-t border-line">
          <Container className="py-12 md:py-16">
            <h2 id="kinds" className="text-h2">
              {meta.label} 종류 한눈에 보기
            </h2>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {content.kinds.map((k) => (
                <li key={k.title} className="rounded-2xl border border-line bg-surface p-6">
                  <KindIcon title={k.title} className="text-brand" />
                  <h3 className="mt-4 text-h3">{k.title}</h3>
                  <p className="mt-2 text-[1.0625rem] leading-relaxed text-ink-muted">{k.body}</p>
                </li>
              ))}
            </ul>
            {meta.slug === 'prosthodontics' && (
              <div className="mt-10">
                <ProsthodontistNote text={prosthodontist} headingLevel={3} />
              </div>
            )}
          </Container>
        </section>
      )}

      {/* 치료 과정 */}
      <section aria-labelledby="steps" className="border-y border-line bg-surface">
        <Container className="py-12 md:py-16">
          <h2 id="steps" className="text-h2">
            치료 과정
          </h2>
          {meta.slug === 'implant' && (
            <div className="mt-8">
              <ImplantVisits />
            </div>
          )}
          <ol className="mt-8 grid gap-4 md:grid-cols-2">
            {content.steps.map((s, i) => (
              <li key={i} className="rounded-2xl border border-line bg-paper p-6 md:p-8">
                <p className="tabular text-[2.75rem] leading-none font-light tracking-[-0.04em] text-brand" aria-hidden="true">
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

          {(content.notes.length > 0 || content.insurance) && (
            <div className="mt-8 rounded-2xl border border-line bg-surface p-6 md:p-8">
              <h3 className="text-eyebrow text-brand-deep">알아두세요</h3>
              {content.notes.length > 0 && (
                <ul className="mt-3 space-y-2 text-[1rem] leading-relaxed">
                  {content.notes.map((n, i) => (
                    <li key={i} className="flex gap-2">
                      <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-brand-deep" />
                      {n}
                    </li>
                  ))}
                </ul>
              )}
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
          )}
        </Container>
      </section>

      {/* 보증 · 점검 (원장님이 비우면 숨겨요) */}
      {content.care.length > 0 && (
        <section aria-labelledby="care" className="border-b border-line">
          <Container className="py-12 md:py-16">
            <h2 id="care" className="text-h2">
              보증과 점검
            </h2>
            {meta.slug === 'implant' && (
              <div className="mt-8">
                <CheckupTimeline />
              </div>
            )}
            <ul className={`mt-8 grid gap-4 ${content.care.length >= 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
              {content.care.map((c, i) => (
                <li key={i} className="rounded-2xl border border-line bg-surface p-6 md:p-7">
                  <h3 className="text-h3">{c.title}</h3>
                  <p className="mt-2 text-[1.0625rem] leading-relaxed text-ink-muted">{c.body}</p>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}

      {/* FAQ (원장님이 질문을 모두 지우면 숨겨요) */}
      {content.faq.length > 0 && (
        <section aria-labelledby="faq">
          {/* 검색·AI 답변용: 원장님이 고친 질문·답변 그대로 */}
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'FAQPage',
                mainEntity: content.faq.map((f) => ({
                  '@type': 'Question',
                  name: f.title,
                  acceptedAnswer: { '@type': 'Answer', text: f.body },
                })),
              }).replace(/</g, '\\u003c'),
            }}
          />
          <Container className="py-12 md:py-16">
            <h2 id="faq" className="text-h2">
              자주 묻는 질문
            </h2>
            <div className="mt-6 divide-y divide-line border-y border-line">
              {content.faq.map((f, i) => (
                <details key={i} className="group">
                  <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 text-[1.125rem] font-semibold [&::-webkit-details-marker]:hidden">
                    <span>
                      <span aria-hidden="true" className="mr-2 text-brand-deep">
                        Q.
                      </span>
                      {f.title}
                    </span>
                    <Icon name="chevron-down" size={22} className="shrink-0 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="pb-5 pl-7 text-body text-ink-muted">{f.body}</p>
                </details>
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* 다른 진료과목 */}
      <nav aria-labelledby="others">
        <Container className="pt-12 md:pt-14">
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

      {/* 전화 예약 — 본문 안의 카드로 (꽉 찬 남색 띠는 바로 아래 푸터와 붙어 푸터가 두 개처럼 보여요) */}
      <section aria-labelledby="cta">
        <Container className="py-12 md:py-14">
          <div className="flex flex-col gap-6 rounded-2xl border border-line bg-surface p-6 md:flex-row md:items-center md:justify-between md:p-10">
            <div>
              <h2 id="cta" className="text-h2">
                상담은 원장이 직접 합니다
              </h2>
              <p className="mt-2 text-body text-ink-muted">검사 후 꼭 필요한 치료만 설명드립니다.</p>
              <p className="mt-1 text-[1rem] text-ink-muted">
                {[hours.weekday, hours.saturday, hours.closed].filter(Boolean).join(' · ')}
              </p>
            </div>
            <a
              href={clinic.phoneHref}
              className="tabular inline-flex min-h-14 shrink-0 items-center justify-center gap-2 btn-fill rounded-xl px-7 text-button transition-colors"
            >
              <Icon name="phone" size={20} />
              {clinic.phone} 전화 예약
            </a>
          </div>
        </Container>
      </section>
    </>
  );
}
