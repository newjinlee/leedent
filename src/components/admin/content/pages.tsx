'use client';

import Image from 'next/image';
import type { ReactNode } from 'react';
import TreatmentIcon from '@/components/common/TreatmentIcon';
import KindIcon from '@/components/treatments/KindIcon';
import { clinic, treatments, type TreatmentSlug } from '@/data/clinic';
import { equipment } from '@/data/equipment';
import { concerns as concernLinks } from '@/data/concerns';
import { LIMITS, type SiteContent } from '@/lib/site-content';
import lobbySign from '../../../../public/images/lobby-sign.jpg';
import doctorFull from '../../../../public/images/doctor-full.jpg';
import og from '../../../../public/images/og.jpg';
import { AddButton, Editable, EditableList, EditablePairs, MiniButton } from './Editable';
import { heroTitleError, type PageId } from './rules';

/**
 * 콘텐츠 수정 화면의 '사이트와 똑같이 생긴' 편집 화면들.
 * 실제 페이지(src/app/...)와 같은 글꼴·크기·배치로 그리고, 글자 자리에 Editable 을 넣었어요.
 * 바깥이 @container 라서 '폰으로 보기 / PC로 보기' 폭에 맞춰 배치가 바뀌어요 (@3xl = 넓은 화면).
 */

type Set = (fn: (d: SiteContent) => void) => void;
type Props = { d: SiteContent; set: Set };

export function PageCanvas({ id, d, set }: Props & { id: PageId }) {
  // 홈페이지는 한 페이지라 사이트 순서대로 한 화면에 (03 진료과목 설명은 각 진료과목에서, 06은 진료시간에서 자동)
  if (id === 'home')
    return (
      <>
        <HomePage d={d} set={set} />
        <ConcernsPage d={d} set={set} />
        <EquipmentPage d={d} set={set} />
        <PrinciplesPage d={d} set={set} />
      </>
    );
  if (id === 'doctor') return <DoctorPage d={d} set={set} />;
  if (id === 'aftercare') return <AftercarePage d={d} set={set} />;
  if (id === 'share') return <SharePage d={d} set={set} />;
  return <TreatmentPage slug={id.slice(2) as TreatmentSlug} d={d} set={set} />;
}

/** 편집 화면 안의 작은 안내 꼬리표 (실제 사이트에는 없어요) */
function Tag({ children }: { children: ReactNode }) {
  return (
    <p className="mb-3 inline-flex rounded-full bg-ink px-3 py-1 text-[0.75rem] font-semibold tracking-normal text-paper">{children}</p>
  );
}

const pad = 'px-5 py-10 @3xl:px-10 @3xl:py-14';

/** 칸을 눌렀을 때만 보이는 안내: 감싼 곳에 group/hint 를 달고, 그 안의 글자 칸을 누르면 나타나요 */
function Hint({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`hidden text-[0.8125rem] text-ink-muted group-focus-within/hint:block ${className}`}>{children}</p>;
}

/* ───────── 첫 화면 ───────── */
function HomePage({ d, set }: Props) {
  return (
    <div>
      {/* 히어로 */}
      <section className="p-3">
        <div className="relative overflow-hidden rounded-[1.75rem] border border-line bg-surface">
          <div className="relative aspect-[4/3] @3xl:absolute @3xl:inset-y-0 @3xl:right-0 @3xl:aspect-auto @3xl:w-[45%]">
            <Image
              src={lobbySign}
              alt=""
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover object-[50%_62%] @3xl:object-[100%_50%] @3xl:[mask-image:linear-gradient(to_right,transparent_0%,transparent_8%,black_34%)]"
            />
          </div>
          <div className="relative px-5 py-8 @3xl:flex @3xl:min-h-[30rem] @3xl:items-center @3xl:px-10">
            <div className="@3xl:max-w-[27rem]">
              <p className="text-eyebrow tracking-[0.04em] text-brand-deep">
                {/* 좁은 화면에서는 '·' 자리에서만 줄이 바뀌게 */}
                <span className="whitespace-nowrap">남양주 진접 장현리</span> ·{' '}
                <span className="whitespace-nowrap">
                  {clinic.doctor.specialty} · since {clinic.openedYear}
                </span>
              </p>
              <span aria-hidden="true" className="mt-4 block h-px w-16 bg-metal" />
              <div className="mt-5 text-hero @3xl:text-[2rem]">
                <Editable
                  label="큰 제목"
                  multiline
                  value={d.hero.title}
                  error={heroTitleError(d.hero.title)}
                  max={LIMITS.heroTitleLine * LIMITS.heroTitleLines + 1}
                  onChange={(v) => set((x) => void (x.hero.title = v))}
                  hint={`두 줄까지, 한 줄에 ${LIMITS.heroTitleLine}자. 줄을 바꾸면 PC에서 그 자리에서 줄이 바뀌어요.`}
                />
              </div>
              <div className="mt-5 text-body text-ink-muted">
                <Editable label="한 줄 소개" multiline max={LIMITS.heroLead} value={d.hero.lead} onChange={(v) => set((x) => void (x.hero.lead = v))} />
              </div>
              <div className="pointer-events-none mt-8 flex flex-col gap-3 opacity-60 @xl:flex-row" aria-hidden="true">
                <span className="inline-flex min-h-14 items-center justify-center rounded-xl bg-brand px-6 text-button text-on-brand">전화 예약</span>
                <span className="inline-flex min-h-14 items-center justify-center rounded-xl border border-line bg-surface px-6 text-button">
                  고민별로 찾기
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 01 원장 소개 (첫 화면) */}
      <section className={`border-y border-line bg-surface ${pad}`}>
        <div className="grid gap-8 @3xl:grid-cols-12 @3xl:gap-10">
          <div className="@3xl:col-span-5">
            <div className="relative mx-auto aspect-[4/5] w-full max-w-[20rem] overflow-hidden rounded-3xl border border-line bg-metal @3xl:max-w-none">
              <Image src={doctorFull} alt="" fill sizes="(min-width: 1024px) 25vw, 20rem" className="object-cover" />
            </div>
          </div>
          <div className="@3xl:col-span-7 @3xl:self-center">
            <p className="text-eyebrow text-brand-deep">01 · 원장 소개</p>
            <p className="mt-3 text-h2 whitespace-pre-line">{'이종석치과의원 대표원장\n치과보철과 전문의 이종석'}</p>
            <div className="mt-8 grid gap-x-6 gap-y-3 @xl:grid-cols-2">
              <EditableList
                label="주요 이력"
                value={d.doctor.highlights}
                max={LIMITS.highlight}
                maxItems={LIMITS.highlights}
                onChange={(v) => set((x) => void (x.doctor.highlights = v))}
                render={(field, i, tools) => (
                  <div key={i} className="group flex items-start gap-3 text-[1.0625rem]">
                    <span aria-hidden="true" className="mt-3 h-px w-4 shrink-0 bg-ink" />
                    <span className="min-w-0 flex-1">{field}</span>
                    <span className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">{tools}</span>
                  </div>
                )}
              />
            </div>
          </div>
        </div>

        <div className="mt-10">
          <ProsthodontistCard d={d} set={set} />
        </div>

        {/* 숫자로 보는 이종석치과 */}
        <div className="group/hint mt-10">
          <Tag>숫자 띠</Tag>
          <Hint className="mb-3">사실만, 기준 연도나 조건을 함께 적어 주세요.</Hint>
          <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-4">
            <EditablePairs
              value={d.facts.map((f) => ({ title: f.value, body: f.label }))}
              onChange={(v) => set((x) => void (x.facts = v.map((p) => ({ value: p.title, label: p.body }))))}
              itemName="숫자"
              titleMax={LIMITS.factValue}
              bodyMax={LIMITS.factLabel}
              maxItems={LIMITS.facts}
              render={(title, body, i, tools) => (
                <div key={i} className="group rounded-2xl border border-line bg-paper p-5">
                  <div className="tabular text-[1.5rem] leading-tight font-bold tracking-[-0.02em] text-brand">{title}</div>
                  <div className="mt-2 text-[0.9375rem] leading-snug text-ink-muted">{body}</div>
                  <div className="mt-2 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">{tools}</div>
                </div>
              )}
            />
          </div>
        </div>
      </section>
    </div>
  );
}

/* ───────── 원장 소개 페이지 ───────── */
function DoctorPage({ d, set }: Props) {
  const { doctor } = clinic;
  const career = d.doctor.career;
  const setCareer = (fn: (c: SiteContent['doctor']['career']) => void) => set((x) => fn(x.doctor.career));
  return (
    <div>
      <section className={`border-b border-line bg-paper ${pad}`}>
        <p className="text-eyebrow tracking-[0.04em] text-brand-deep">병원 소개</p>
        <span aria-hidden="true" className="mt-3 block h-px w-16 bg-metal" />
        <p className="mt-4 text-hero">원장 소개</p>
      </section>
      <section className={`bg-surface ${pad}`}>
        <div className="grid gap-8 @3xl:grid-cols-12 @3xl:gap-10">
          <div className="@3xl:col-span-4">
            <div className="relative mx-auto aspect-[4/5] w-full max-w-[18rem] overflow-hidden rounded-3xl border border-line bg-metal @3xl:max-w-none">
              <Image src={doctorFull} alt="" fill sizes="(min-width: 1024px) 20vw, 18rem" className="object-cover" />
            </div>
          </div>
          <div className="@3xl:col-span-8">
            <p className="text-eyebrow tracking-[0.04em] text-brand-deep">
              {doctor.title} · {doctor.specialty}
            </p>
            <p className="mt-3 text-h2">{doctor.name} 원장</p>
            <blockquote className="mt-8 border-l-2 border-ink pl-5 text-[1.1875rem] leading-relaxed font-medium @3xl:text-[1.3125rem]">
              <Editable label="슬로건 (원장 소개 · 푸터에 보여요)" multiline max={LIMITS.slogan} value={d.slogan} onChange={(v) => set((x) => void (x.slogan = v))} />
            </blockquote>
            <div className="mt-6 max-w-[34em] text-body text-ink-muted">
              <Editable
                label="인사말"
                multiline
                max={LIMITS.greeting}
                value={d.doctor.greeting}
                onChange={(v) => set((x) => void (x.doctor.greeting = v))}
              />
            </div>

            <div className="mt-12 grid gap-8 @xl:grid-cols-2">
              {career.map((g, gi) => (
                <section key={gi} className="group/career">
                  <div className="flex items-end gap-2 border-b border-ink pb-2 text-[1rem] font-bold">
                    <span className="min-w-0 flex-1">
                      <Editable
                        label={`약력 ${gi + 1}번째 묶음 이름`}
                        max={LIMITS.careerGroup}
                        value={g.group}
                        placeholder="묶음 이름 (예: 학력)"
                        onChange={(v) => setCareer((c) => void (c[gi].group = v))}
                      />
                    </span>
                    <span className="opacity-0 group-focus-within/career:opacity-100 group-hover/career:opacity-100">
                      <MiniButton label={`약력 묶음 '${g.group || gi + 1}' 지우기`} onClick={() => setCareer((c) => void c.splice(gi, 1))}>
                        묶음 지우기
                      </MiniButton>
                    </span>
                  </div>
                  <div className="mt-3 space-y-2 text-[1.0625rem]">
                    <EditableList
                      label={`약력 '${g.group}'`}
                      value={g.items}
                      max={LIMITS.careerItem}
                      maxItems={LIMITS.careerItems}
                      onChange={(v) => setCareer((c) => void (c[gi].items = v))}
                      render={(field, i, tools) => (
                        <div key={i} className="group flex items-start gap-2">
                          <span className="min-w-0 flex-1">{field}</span>
                          <span className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">{tools}</span>
                        </div>
                      )}
                    />
                  </div>
                </section>
              ))}
            </div>
            {career.length < LIMITS.careerGroups && (
              <AddButton onClick={() => setCareer((c) => void c.push({ group: '', items: [''] }))}>+ 약력 묶음 추가</AddButton>
            )}
          </div>
        </div>
      </section>

      {/* 원장 소개 페이지 아래쪽: 치과보철과 전문의란 */}
      <section className={pad}>
        <ProsthodontistCard d={d} set={set} />
      </section>
    </div>
  );
}

/* ───────── 진료 원칙 (첫 화면 05) ───────── */
function PrinciplesPage({ d, set }: Props) {
  return (
    <section className={`group/hint relative overflow-hidden border-y border-line bg-paper ${pad}`}>
      <div className="relative">
        <p className="text-eyebrow text-brand-deep">05 · 진료 원칙</p>
        <p className="mt-3 text-h2">이렇게 진료합니다</p>
        <div className="mt-10 grid gap-4 @3xl:grid-cols-3">
          <EditablePairs
            value={d.principles}
            onChange={(v) => set((x) => void (x.principles = v))}
            itemName="원칙"
            titleMax={LIMITS.principleTitle}
            bodyMax={LIMITS.principleBody}
            maxItems={3}
            fixed
            render={(title, body, i) => (
              <div key={i} className={`rounded-[1.5rem] border border-line bg-surface p-6 ${['', '@3xl:mt-10', '@3xl:mt-20'][i] ?? ''}`}>
                <span aria-hidden="true" className="tabular block text-[2.75rem] leading-none font-light tracking-[-0.04em] text-metal-3">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="mt-6 text-h3 font-bold">{title}</div>
                <div className="mt-3 text-body text-ink-muted">{body}</div>
              </div>
            )}
          />
        </div>
        <Hint className="mt-6">원칙은 3가지로 정해져 있어요 (화면 배치 때문에).</Hint>
      </div>
    </section>
  );
}

/* ───────── 치과보철과 전문의란? (첫 화면 01 · 보철 진료 · 원장 소개 같은 글) ───────── */
function ProsthodontistCard({ d, set }: Props) {
  const x = d.prosthodontist;
  return (
    <div className="group/hint">
      <Tag>치과보철과 전문의란</Tag>
      <Hint className="mb-3">첫 화면 01 · 보철 진료 · 원장 소개 페이지에 같은 글이 나와요.</Hint>
      <div className="rounded-2xl border border-line bg-surface p-6 @3xl:p-8">
        <p className="text-h2">치과보철과 전문의란?</p>
        <div className="mt-3 text-body text-ink-muted">
          <Editable label="전문의란 설명" multiline max={LIMITS.prosDefinition} value={x.definition} onChange={(v) => set((c) => void (c.prosthodontist.definition = v))} />
        </div>

        <p className="mt-8 text-[1.0625rem] font-bold">수련 과정</p>
        <div className="mt-3 grid gap-3 @3xl:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
          <EditablePairs
            value={x.path}
            onChange={(v) => set((c) => void (c.prosthodontist.path = v))}
            itemName="단계"
            titleMax={LIMITS.prosPathTitle}
            bodyMax={LIMITS.prosPathBody}
            maxItems={LIMITS.prosPaths}
            render={(title, body, i, tools) => (
              <div key={i} className="group rounded-xl border border-line bg-paper p-5">
                <p className="tabular text-[0.8125rem] font-semibold tracking-[0.04em] text-brand-deep">STEP {String(i + 1).padStart(2, '0')}</p>
                <div className="mt-2 text-[1.125rem] font-bold">{title}</div>
                <div className="mt-1 text-[0.9375rem] leading-snug text-ink-muted">{body}</div>
                <div className="mt-2 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">{tools}</div>
              </div>
            )}
          />
        </div>

        <div className="mt-8 grid gap-6 @3xl:grid-cols-2 @3xl:gap-10">
          <div>
            <p className="text-[1.0625rem] font-bold">보철 진료에서 함께 살피는 것</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <EditableList
                label="함께 살피는 것"
                value={x.focus}
                max={LIMITS.prosFocus}
                maxItems={LIMITS.prosFocuses}
                onChange={(v) => set((c) => void (c.prosthodontist.focus = v))}
                render={(field, i, tools) => (
                  <div key={i} className="group flex items-center gap-1 rounded-full border border-line bg-paper px-4 py-2 text-[0.9375rem]">
                    <span className="min-w-[4rem]">{field}</span>
                    <span className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">{tools}</span>
                  </div>
                )}
              />
            </div>
          </div>
          <div>
            <p className="text-[1.0625rem] font-bold">{clinic.doctor.name} 원장</p>
            <div className="mt-3 text-body text-ink-muted">
              <Editable
                label="원장 한 줄"
                multiline
                max={LIMITS.prosDoctorLine}
                value={x.doctorLine}
                onChange={(v) => set((c) => void (c.prosthodontist.doctorLine = v))}
                hint="보철 진료 · 원장 소개 페이지에만 나와요."
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────── 고민별로 찾기 (첫 화면 02): 4가지 고정, 관련 진료 링크는 고정 ───────── */
function ConcernsPage({ d, set }: Props) {
  return (
    <section className={`group/hint border-y border-line bg-surface ${pad}`}>
      <p className="text-eyebrow text-brand-deep">02 · 고민별로 찾기</p>
      <p className="mt-3 text-h2">어떤 점이 불편하세요?</p>
      <Hint className="mt-2">질문은 4가지로 정해져 있어요. 아래 &lsquo;관련 진료&rsquo; 버튼은 고정이에요.</Hint>
      <div className="mt-8 space-y-6">
        {d.concerns.map((c, i) => (
          <div key={i} className="rounded-[1.75rem] border border-line bg-surface p-6 @3xl:p-10">
            <div className="flex items-baseline gap-3 text-[1.1875rem] font-semibold">
              <span className="tabular w-8 shrink-0 text-[0.9375rem] font-medium text-ink-muted">{String(i + 1).padStart(2, '0')}</span>
              <span className="min-w-0 flex-1">
                <Editable label={`고민 ${i + 1} 질문 (왼쪽 탭)`} max={LIMITS.concernQuestion} value={c.question} onChange={(v) => set((x) => void (x.concerns[i].question = v))} />
              </span>
            </div>
            <div className="mt-5 border-t border-line pt-5">
              <div className="text-h2">
                <Editable label={`고민 ${i + 1} 제목`} multiline max={LIMITS.concernTitle} value={c.title} onChange={(v) => set((x) => void (x.concerns[i].title = v))} />
              </div>
              <div className="mt-4 text-body text-ink-muted">
                <Editable label={`고민 ${i + 1} 설명`} multiline max={LIMITS.concernBody} value={c.body} onChange={(v) => set((x) => void (x.concerns[i].body = v))} />
              </div>
              <p className="mt-8 text-[1rem] font-bold">진료실에서 먼저 확인하는 것 (3가지)</p>
              <ol className="mt-3 grid gap-2 @xl:grid-cols-3">
                {c.checks.map((ch, k) => (
                  <li key={k} className="rounded-xl border border-line bg-paper px-4 py-3 text-[0.9375rem] leading-snug">
                    <span aria-hidden="true" className="tabular mb-1 block text-[0.8125rem] font-semibold text-brand-deep">
                      {String(k + 1).padStart(2, '0')}
                    </span>
                    <Editable label={`고민 ${i + 1} 확인 ${k + 1}`} max={LIMITS.concernCheck} value={ch} onChange={(v) => set((x) => void (x.concerns[i].checks[k] = v))} />
                  </li>
                ))}
              </ol>
              {concernLinks[i]?.note && (
                <div className="mt-6 text-[0.9375rem] text-ink-muted">
                  <Editable
                    label={`고민 ${i + 1} 건강보험 한 줄`}
                    allowEmpty
                    placeholder="비워 두면 안 보여요"
                    max={LIMITS.concernNote}
                    value={c.note}
                    onChange={(v) => set((x) => void (x.concerns[i].note = v))}
                  />
                  <span className="font-semibold text-ink underline underline-offset-4">{concernLinks[i].note!.linkLabel}</span>
                </div>
              )}
              <div className="pointer-events-none mt-8 flex flex-wrap gap-2 border-t border-line pt-6 opacity-60" aria-hidden="true">
                <span className="mr-1 self-center text-caption text-ink-muted">관련 진료</span>
                {concernLinks[i]?.related.map((r) => (
                  <span key={r.slug + r.label} className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-[0.9375rem] font-semibold">
                    {r.label} →
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ───────── 진료 장비 (첫 화면 04): 사진·이름은 고정, 설명만 ───────── */
function EquipmentPage({ d, set }: Props) {
  return (
    <section className={`group/hint border-y border-line bg-surface ${pad}`}>
      <p className="text-eyebrow text-brand-deep">04 · 진료 장비</p>
      <p className="mt-3 text-h2">진료에 쓰는 장비</p>
      <Hint className="mt-2">
        사진과 장비 이름은 고정이에요. 설명만 고칠 수 있어요 ({LIMITS.equipmentBody}자까지). 첫 문장은 전문적인 설명, 둘째 문장은 쉬운 설명으로 쓰면 좋아요.
      </Hint>
      <div className="mt-8 grid gap-4">
        {equipment.map((e) => (
          <div key={e.slug} className="overflow-hidden rounded-2xl border border-line bg-surface @3xl:grid @3xl:grid-cols-[1fr_1.2fr]">
            <div className={`relative aspect-[4/3] bg-brand-soft ${e.photos.length > 1 ? 'grid grid-cols-2 gap-0.5' : ''}`}>
              {e.photos.length ? (
                e.photos.map((ph) => (
                  <div key={ph.src.src} className="relative">
                    <Image src={ph.src} alt="" fill sizes="(min-width: 1024px) 20vw, 50vw" className="object-cover" />
                  </div>
                ))
              ) : (
                <p className="absolute inset-0 flex items-center justify-center p-4 text-center text-[0.9375rem] font-semibold text-ink-muted">
                  사진 준비 중 · 사진이 들어오면 사이트에 보여요
                </p>
              )}
            </div>
            <div className="p-5 @3xl:p-8">
              <p className="text-h3 font-bold">{e.name}</p>
              <p className="mt-1 text-caption text-ink-muted">{e.model}</p>
              <div className="mt-3 text-body text-ink-muted">
                <Editable
                  label={`${e.name} 설명`}
                  multiline
                  max={LIMITS.equipmentBody}
                  value={d.equipmentText[e.slug]}
                  onChange={(v) => set((x) => void (x.equipmentText[e.slug] = v))}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ───────── 진료과목 페이지 ───────── */
function TreatmentPage({ slug, d, set }: Props & { slug: TreatmentSlug }) {
  const meta = treatments.find((t) => t.slug === slug)!;
  const t = d.treatments[slug];
  const up = (fn: (x: SiteContent['treatments'][TreatmentSlug]) => void) => set((x) => fn(x.treatments[slug]));
  return (
    <div>
      {/* 진료과목 목록 카드 (첫 화면 · 진료과목 페이지 · 메뉴) */}
      <section className="border-b border-line bg-paper px-5 py-8 @3xl:px-10">
        <Tag>진료과목 목록 · 메뉴에 보이는 카드</Tag>
        <div className="max-w-[22rem] rounded-2xl border border-line bg-surface p-5">
          <TreatmentIcon slug={slug} size={40} className="text-brand" />
          <p className="mt-4 text-h3 font-bold">{meta.label}</p>
          <div className="mt-1 text-[0.9375rem] text-ink-muted">
            <Editable label="짧은 설명" max={LIMITS.description} value={t.description} onChange={(v) => up((x) => void (x.description = v))} />
          </div>
        </div>
      </section>

      {/* 페이지 머리 */}
      <section className={`border-b border-line bg-paper ${pad}`}>
        <Tag>{meta.label} 페이지</Tag>
        <p className="text-eyebrow tracking-[0.04em] text-brand-deep">진료과목</p>
        <span aria-hidden="true" className="mt-3 block h-px w-16 bg-metal" />
        <p className="mt-4 text-hero">{meta.label}</p>
        <div className="mt-4 max-w-[40rem] text-body text-ink-muted">
          <Editable label="첫 문장" multiline max={LIMITS.headline} value={t.headline} onChange={(v) => up((x) => void (x.headline = v))} />
        </div>
      </section>

      {/* 소개 + 이런 분께 */}
      <section className={pad}>
        <div className="grid gap-10 @3xl:grid-cols-[1.1fr_1fr] @3xl:gap-12">
          <div className="max-w-[34em] space-y-4 text-body">
            <EditableList
              label="소개 문단"
              multiline
              value={t.intro}
              max={LIMITS.intro}
              maxItems={LIMITS.intros}
              addLabel="+ 문단 추가"
              onChange={(v) => up((x) => void (x.intro = v))}
              render={(field, i, tools) => (
                <div key={i} className="group flex items-start gap-2">
                  <div className="min-w-0 flex-1">{field}</div>
                  <span className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">{tools}</span>
                </div>
              )}
            />
          </div>
          <div className="rounded-2xl border border-line bg-surface p-6">
            <p className="text-h3">이런 분께 필요합니다</p>
            <div className="mt-4 space-y-3">
              <EditableList
                label="이런 분께"
                value={t.forWho}
                max={LIMITS.forWho}
                maxItems={LIMITS.forWhos}
                onChange={(v) => up((x) => void (x.forWho = v))}
                render={(field, i, tools) => (
                  <div key={i} className="group flex gap-3 text-[1.0625rem] leading-relaxed">
                    <span aria-hidden="true" className="mt-1 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-brand text-on-brand">
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3">
                        <path d="m5 12 5 5L20 7" />
                      </svg>
                    </span>
                    <span className="min-w-0 flex-1">{field}</span>
                    <span className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">{tools}</span>
                  </div>
                )}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 종류 한눈에 보기 */}
      <section className={`group/hint border-t border-line ${pad}`}>
        <p className="text-h2">{meta.label} 종류 한눈에 보기</p>
        <Hint className="mt-2">
          제목에 크라운·인레이·브릿지·틀니·임플란트가 들어가면 그 그림이 같이 나와요. 비어 있으면 사이트에서 숨겨져요.
        </Hint>
        <div className="mt-6 grid gap-4 @xl:grid-cols-2 @3xl:grid-cols-3">
          <EditablePairs
            value={t.kinds}
            onChange={(v) => up((x) => void (x.kinds = v))}
            itemName="종류"
            titleMax={LIMITS.kindTitle}
            bodyMax={LIMITS.kindBody}
            maxItems={LIMITS.kinds}
            render={(title, body, i, tools) => (
              <div key={i} className="group rounded-2xl border border-line bg-surface p-6">
                <KindIcon title={t.kinds[i]?.title ?? ''} className="text-brand" />
                <div className="mt-4 text-h3">{title}</div>
                <div className="mt-2 text-[1.0625rem] leading-relaxed text-ink-muted">{body}</div>
                <div className="mt-2 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">{tools}</div>
              </div>
            )}
          />
        </div>
      </section>

      {/* 치료 과정 + 알아두세요 */}
      <section className={`border-y border-line bg-surface ${pad}`}>
        <p className="text-h2">치료 과정</p>
        <div className="mt-8 grid gap-4 @3xl:grid-cols-2">
          <EditablePairs
            value={t.steps}
            onChange={(v) => up((x) => void (x.steps = v))}
            itemName="단계"
            titleMax={LIMITS.stepTitle}
            bodyMax={LIMITS.stepBody}
            maxItems={LIMITS.steps}
            render={(title, body, i, tools) => (
              <div key={i} className="group rounded-2xl border border-line bg-paper p-6">
                <div className="flex items-start justify-between gap-2">
                  <p className="tabular text-[2.75rem] leading-none font-light tracking-[-0.04em] text-brand" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </p>
                  <span className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">{tools}</span>
                </div>
                <div className="mt-3 text-h3">{title}</div>
                <div className="mt-2 text-[1.0625rem] leading-relaxed text-ink-muted">{body}</div>
              </div>
            )}
          />
        </div>

        <div className="mt-8 rounded-2xl border border-line bg-surface p-6">
          <p className="text-eyebrow text-brand-deep">알아두세요</p>
          <div className="mt-3 space-y-2 text-[1rem] leading-relaxed">
            <EditableList
              label="알아두세요"
              value={t.notes}
              max={LIMITS.note}
              maxItems={LIMITS.notes}
              allowEmpty
              emptyText="비어 있으면 사이트에서 이 칸이 숨겨져요."
              onChange={(v) => up((x) => void (x.notes = v))}
              render={(field, i, tools) => (
                <div key={i} className="group flex gap-2">
                  <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-brand-deep" />
                  <span className="min-w-0 flex-1">{field}</span>
                  <span className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">{tools}</span>
                </div>
              )}
            />
          </div>
        </div>
      </section>

      {/* 보증과 점검 */}
      <section className={`border-b border-line ${pad}`}>
        <p className="text-h2">보증과 점검</p>
        <div className="mt-6 grid gap-4 @3xl:grid-cols-3">
          {t.care.length === 0 && <p className="text-[0.9375rem] text-ink-muted @3xl:col-span-3">비어 있으면 사이트에서 이 칸이 숨겨져요.</p>}
          <EditablePairs
            value={t.care}
            onChange={(v) => up((x) => void (x.care = v))}
            itemName="보증 · 점검"
            titleMax={LIMITS.careTitle}
            bodyMax={LIMITS.careBody}
            maxItems={LIMITS.cares}
            render={(title, body, i, tools) => (
              <div key={i} className="group rounded-2xl border border-line bg-surface p-6">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 text-h3">{title}</div>
                  <span className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">{tools}</span>
                </div>
                <div className="mt-2 text-[1.0625rem] leading-relaxed text-ink-muted">{body}</div>
              </div>
            )}
          />
        </div>
      </section>

      {/* 자주 묻는 질문 (편집 화면에서는 펼쳐서 보여요) */}
      <section className={pad}>
        <p className="text-h2">자주 묻는 질문</p>
        <div className="mt-6 divide-y divide-line border-y border-line">
          {t.faq.length === 0 && <p className="py-5 text-[0.9375rem] text-ink-muted">질문이 없으면 사이트에서 이 칸이 숨겨져요.</p>}
          <EditablePairs
            value={t.faq}
            onChange={(v) => up((x) => void (x.faq = v))}
            itemName="질문"
            titleMax={LIMITS.faqQ}
            bodyMax={LIMITS.faqA}
            maxItems={LIMITS.faqs}
            render={(title, body, i, tools) => (
              <div key={i} className="group py-4">
                <div className="flex items-start gap-2 text-[1.125rem] font-semibold">
                  <span aria-hidden="true" className="text-brand-deep">
                    Q.
                  </span>
                  <span className="min-w-0 flex-1">{title}</span>
                  <span className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">{tools}</span>
                </div>
                <div className="mt-2 pl-7 text-body text-ink-muted">{body}</div>
              </div>
            )}
          />
        </div>
      </section>
    </div>
  );
}

/* ───────── 진료 안내 · 치료 후 관리 ───────── */
function AftercarePage({ d, set }: Props) {
  return (
    <section className={`group/hint ${pad}`}>
      <Tag>진료 안내 페이지</Tag>
      <p className="text-h2">치료 후 관리</p>
      <p className="mt-3 max-w-[40rem] text-body text-ink-muted">치료가 끝난 뒤에도 {clinic.doctor.name} 원장이 직접 점검합니다.</p>
      <div className="mt-8 divide-y divide-line border-y border-line">
        {d.aftercare.length === 0 && <p className="py-5 text-[0.9375rem] text-ink-muted">비어 있으면 사이트에서 이 칸이 숨겨져요.</p>}
        <EditablePairs
          value={d.aftercare}
          onChange={(v) => set((x) => void (x.aftercare = v))}
          itemName="항목"
          titleMax={LIMITS.aftercareTitle}
          bodyMax={LIMITS.aftercareBody}
          maxItems={LIMITS.aftercares}
          render={(title, body, i, tools) => (
            <div key={i} className="group grid gap-1 py-5 @3xl:grid-cols-[11rem_1fr_auto] @3xl:gap-6">
              <div className="text-h3">{title}</div>
              <div className="text-body text-ink-muted">{body}</div>
              <span className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">{tools}</span>
            </div>
          )}
        />
      </div>
      <Hint className="mt-4">직원 연락처 같은 개인 번호는 적지 말아 주세요.</Hint>
    </section>
  );
}

/* ───────── 카카오톡 공유 미리보기 ───────── */
function SharePage({ d, set }: Props) {
  return (
    <section className={`bg-[#b2c7d9] ${pad}`}>
      <Tag>카카오톡 대화방에서 주소를 보냈을 때</Tag>
      <div className="ml-auto max-w-[20rem]">
        <p className="mb-1 text-right text-[0.75rem] text-ink/60">오후 2:14</p>
        <div className="overflow-hidden rounded-2xl bg-white text-[#191919] shadow-sm">
          <div className="relative aspect-[1200/630]">
            <Image src={og} alt="" fill sizes="20rem" className="object-cover" />
          </div>
          <div className="px-4 py-3">
            <div className="text-[1rem] leading-snug font-bold">
              <Editable label="공유 제목" max={LIMITS.shareTitle} value={d.share.title} onChange={(v) => set((x) => void (x.share.title = v))} />
            </div>
            <div className="mt-1 text-[0.875rem] leading-snug text-[#555]">
              <Editable
                label="공유 설명"
                multiline
                max={LIMITS.shareDescription}
                value={d.share.description}
                onChange={(v) => set((x) => void (x.share.description = v))}
              />
            </div>
            <p className="mt-2 text-[0.75rem] text-[#999]">leedent.co.kr</p>
          </div>
        </div>
      </div>
      <p className="mt-6 text-[0.8125rem] text-ink/70">
        카카오톡은 미리보기를 한동안 저장해 둬서, 바꾼 내용이 바로 안 보일 수 있어요. 사진은 간판 사진으로 고정이에요.
      </p>
    </section>
  );
}
