'use client';

import type { User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, type Timestamp } from 'firebase/firestore';
import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { refreshSite } from '@/app/admin/actions';
import { treatments, type TreatmentSlug } from '@/data/clinic';
import { firebase } from '@/lib/firebase-client';
import {
  adWarnings,
  DAY_NAMES,
  DAY_ORDER,
  DEFAULT_CONTENT,
  LIMITS,
  sanitizeContent,
  summarizeHours,
  validDay,
  type HoursDay,
  type Pair,
  type SiteContent,
} from '@/lib/site-content';
import { adminMessage, inputCls, primaryCls, secondaryCls } from './admin-ui';

/**
 * 원장님 '문구 수정' 화면.
 * - 칸마다 글자 수 제한, '원래대로' 버튼, 의료광고 주의 표현 알림
 * - 저장하면 Firestore content/site 에 전체를 한 번에 저장 → 1분 안에 사이트 반영
 */
export default function ContentEditor({ user }: { user: User }) {
  const [saved, setSaved] = useState<SiteContent | null>(null);
  const [draft, setDraft] = useState<SiteContent | null>(null);
  const [meta, setMeta] = useState<{ at?: Date; by?: string }>({});
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let alive = true;
    getDoc(doc(firebase().db, 'content', 'site'))
      .then((snap) => {
        if (!alive) return;
        const data = snap.data() as { json?: string; updatedAt?: Timestamp; updatedBy?: string } | undefined;
        let content = DEFAULT_CONTENT;
        try {
          if (data?.json) content = sanitizeContent(JSON.parse(data.json));
        } catch {
          /* 깨진 데이터면 기본값으로 */
        }
        setSaved(content);
        setDraft(structuredClone(content));
        setMeta({ at: data?.updatedAt?.toDate(), by: data?.updatedBy });
      })
      .catch((err) => {
        if (!alive) return;
        setLoadError(adminMessage(err));
        setSaved(DEFAULT_CONTENT);
        setDraft(structuredClone(DEFAULT_CONTENT));
      });
    return () => {
      alive = false;
    };
  }, []);

  const problems = useMemo(() => (draft ? findProblems(draft) : []), [draft]);
  const dirty = useMemo(() => !!draft && !!saved && JSON.stringify(clean(draft)) !== JSON.stringify(saved), [draft, saved]);

  // 저장 안 하고 나가려 하면 한 번 물어봐요
  useEffect(() => {
    if (!dirty) return;
    const onLeave = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', onLeave);
    return () => window.removeEventListener('beforeunload', onLeave);
  }, [dirty]);

  if (!draft || !saved) return <p className="mt-8 text-ink-muted">문구 불러오는 중…</p>;

  const set = (fn: (d: SiteContent) => void) =>
    setDraft((prev) => {
      const next = structuredClone(prev!);
      fn(next);
      return next;
    });

  const save = async () => {
    if (problems.length) return;
    setBusy(true);
    setStatus(null);
    try {
      // 휴진 규칙은 '휴진 관리' 탭에서 바꾸니까, 저장 직전 최신 값을 다시 읽어 덮어쓰지 않게 해요
      const latest = await getDoc(doc(firebase().db, 'content', 'site'));
      const latestJson = (latest.data() as { json?: string } | undefined)?.json;
      let schedule = draft.schedule;
      try {
        if (latestJson) schedule = sanitizeContent(JSON.parse(latestJson)).schedule;
      } catch {
        /* 깨진 데이터면 지금 값 */
      }
      const content = { ...clean(draft), schedule };
      await setDoc(doc(firebase().db, 'content', 'site'), {
        json: JSON.stringify(content),
        updatedAt: serverTimestamp(),
        updatedBy: user.email ?? '',
      });
      setSaved(content);
      setDraft(structuredClone(content));
      setMeta({ at: new Date(), by: user.email ?? '' });
      await refreshSite();
      setStatus({ ok: true, text: '저장했습니다. 1분 안에 사이트에 반영됩니다.' });
    } catch (err) {
      setStatus({ ok: false, text: adminMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const tr = (slug: TreatmentSlug) => draft.treatments[slug];
  const dt = (slug: TreatmentSlug) => DEFAULT_CONTENT.treatments[slug];

  return (
    <div className="pb-40">
      <p className="mt-6 rounded-xl bg-paper px-4 py-3 text-[0.9375rem] leading-relaxed text-ink-muted">
        고칠 칸을 펼쳐서 바꾸고, 맨 아래 <strong className="font-semibold text-ink">저장</strong>을 누르세요. 칸마다
        &lsquo;원래대로&rsquo;를 누르면 처음 문구로 돌아갑니다.
        {meta.at && (
          <span className="mt-1 block text-caption">
            마지막 저장: {meta.at.toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' })}
            {meta.by ? ` · ${meta.by}` : ''}
          </span>
        )}
      </p>
      {loadError && (
        <p role="alert" className="mt-4 rounded-xl bg-brand-soft px-4 py-3 font-semibold">
          {loadError}
        </p>
      )}

      {/* ── 진료시간 ── */}
      <Group title="진료시간 · 점심시간 · 휴진 요일" summary={summarizeHours(draft.hours, draft.schedule).closed}>
        <HoursEditor value={draft.hours} onChange={(hours) => set((d) => void (d.hours = hours))} />
        <Reset show={!same(draft.hours, DEFAULT_CONTENT.hours)} onClick={() => set((d) => void (d.hours = structuredClone(DEFAULT_CONTENT.hours)))} />
        <p className="mt-3 text-caption text-ink-muted">
          공휴일은 자동으로 휴진, 공휴일이 있는 주에는 정기 휴진 요일(목요일)에도 진료로 안내합니다. 명절·휴가 같은 하루하루 휴진은 &lsquo;휴진 관리&rsquo; 탭에서 등록하세요.
        </p>
      </Group>

      {/* ── 첫 화면 · 공유 ── */}
      <Group title="첫 화면 문구 · 카카오톡 공유 미리보기" summary={draft.hero.title.replace('\n', ' ')}>
        <Field
          label="첫 화면 큰 제목"
          hint={`두 줄까지, 한 줄에 ${LIMITS.heroTitleLine}자 이내. 줄을 바꾸면 PC에서 그 자리에서 줄이 바뀝니다.`}
          value={draft.hero.title}
          def={DEFAULT_CONTENT.hero.title}
          multiline={2}
          error={heroTitleError(draft.hero.title)}
          onChange={(v) => set((d) => void (d.hero.title = v))}
        />
        <Field
          label="큰 제목 아래 한 줄 소개"
          max={LIMITS.heroLead}
          value={draft.hero.lead}
          def={DEFAULT_CONTENT.hero.lead}
          multiline={2}
          onChange={(v) => set((d) => void (d.hero.lead = v))}
        />
        <Field
          label="슬로건 (원장 소개 인용문 · 맨 아래 안내)"
          max={LIMITS.slogan}
          value={draft.slogan}
          def={DEFAULT_CONTENT.slogan}
          onChange={(v) => set((d) => void (d.slogan = v))}
        />
        <Field
          label="공유 미리보기 제목"
          hint="카카오톡·문자로 주소를 보냈을 때 굵게 보이는 줄"
          max={LIMITS.shareTitle}
          value={draft.share.title}
          def={DEFAULT_CONTENT.share.title}
          onChange={(v) => set((d) => void (d.share.title = v))}
        />
        <Field
          label="공유 미리보기 설명"
          max={LIMITS.shareDescription}
          value={draft.share.description}
          def={DEFAULT_CONTENT.share.description}
          onChange={(v) => set((d) => void (d.share.description = v))}
        />
        <p className="mt-3 text-caption text-ink-muted">
          카카오톡은 미리보기를 한동안 저장해 둬서, 바꾼 내용이 바로 안 보일 수 있습니다.
        </p>
      </Group>

      {/* ── 원장 소개 ── */}
      <Group title="원장 소개 · 약력" summary={`약력 ${draft.doctor.career.length}묶음`}>
        <Field
          label="인사말 (원장 소개 페이지)"
          max={LIMITS.greeting}
          value={draft.doctor.greeting}
          def={DEFAULT_CONTENT.doctor.greeting}
          multiline={5}
          onChange={(v) => set((d) => void (d.doctor.greeting = v))}
        />
        <Lines
          label="첫 화면에 보이는 주요 이력"
          max={LIMITS.highlight}
          maxItems={LIMITS.highlights}
          value={draft.doctor.highlights}
          def={DEFAULT_CONTENT.doctor.highlights}
          onChange={(v) => set((d) => void (d.doctor.highlights = v))}
        />
        <CareerEditor value={draft.doctor.career} onChange={(v) => set((d) => void (d.doctor.career = v))} />
        <Reset
          show={!same(draft.doctor.career, DEFAULT_CONTENT.doctor.career)}
          label="약력 전체 원래대로"
          onClick={() => set((d) => void (d.doctor.career = structuredClone(DEFAULT_CONTENT.doctor.career)))}
        />
      </Group>

      {/* ── 진료 원칙 ── */}
      <Group title="진료 원칙 (3가지)" summary={draft.principles.map((p) => p.title).join(' · ')}>
        <Pairs
          value={draft.principles}
          def={DEFAULT_CONTENT.principles}
          fixed
          titleLabel="제목"
          bodyLabel="설명"
          titleMax={LIMITS.principleTitle}
          bodyMax={LIMITS.principleBody}
          itemName="원칙"
          onChange={(v) => set((d) => void (d.principles = v))}
        />
      </Group>

      {/* ── 진료과목 ── */}
      <h2 className="mt-10 text-h3 font-bold">진료과목 설명</h2>
      {treatments.map((t) => (
        <Group key={t.slug} title={t.label} summary={tr(t.slug).description}>
          <Field
            label="짧은 설명 (목록 · 메뉴)"
            max={LIMITS.description}
            value={tr(t.slug).description}
            def={dt(t.slug).description}
            onChange={(v) => set((d) => void (d.treatments[t.slug].description = v))}
          />
          <Field
            label="페이지 첫 문장"
            max={LIMITS.headline}
            value={tr(t.slug).headline}
            def={dt(t.slug).headline}
            multiline={2}
            onChange={(v) => set((d) => void (d.treatments[t.slug].headline = v))}
          />
          <Lines
            label="소개 문단"
            hint="한 줄이 한 문단입니다."
            max={LIMITS.intro}
            maxItems={LIMITS.intros}
            rows={5}
            value={tr(t.slug).intro}
            def={dt(t.slug).intro}
            onChange={(v) => set((d) => void (d.treatments[t.slug].intro = v))}
          />
          <Lines
            label="이런 분께"
            max={LIMITS.forWho}
            maxItems={LIMITS.forWhos}
            value={tr(t.slug).forWho}
            def={dt(t.slug).forWho}
            onChange={(v) => set((d) => void (d.treatments[t.slug].forWho = v))}
          />
          <SubTitle>치료 과정</SubTitle>
          <Pairs
            value={tr(t.slug).steps}
            def={dt(t.slug).steps}
            titleLabel="단계 이름"
            bodyLabel="설명"
            titleMax={LIMITS.stepTitle}
            bodyMax={LIMITS.stepBody}
            maxItems={LIMITS.steps}
            itemName="단계"
            onChange={(v) => set((d) => void (d.treatments[t.slug].steps = v))}
          />
          <Lines
            label="알아두세요"
            hint="모두 지우면 이 칸이 사이트에서 숨겨집니다."
            max={LIMITS.note}
            maxItems={LIMITS.notes}
            allowEmpty
            value={tr(t.slug).notes}
            def={dt(t.slug).notes}
            onChange={(v) => set((d) => void (d.treatments[t.slug].notes = v))}
          />
          <SubTitle>자주 묻는 질문</SubTitle>
          <Pairs
            value={tr(t.slug).faq}
            def={dt(t.slug).faq}
            titleLabel="질문"
            bodyLabel="답변"
            titleMax={LIMITS.faqQ}
            bodyMax={LIMITS.faqA}
            maxItems={LIMITS.faqs}
            allowEmpty
            itemName="질문"
            onChange={(v) => set((d) => void (d.treatments[t.slug].faq = v))}
          />
        </Group>
      ))}

      {/* ── 저장 바 ── */}
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-paper/95 pb-safe backdrop-blur-xl">
        <div className="mx-auto flex max-w-[44rem] flex-col gap-2 px-5 py-3 md:px-8">
          {problems.length > 0 && (
            <p role="alert" className="text-[0.9375rem] font-semibold">
              고칠 곳 {problems.length}곳: {problems.slice(0, 2).join(', ')}
              {problems.length > 2 ? ' 외' : ''}
            </p>
          )}
          {status && (
            <p role="status" className={`text-[0.9375rem] font-semibold ${status.ok ? '' : 'underline'}`}>
              {status.text}
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!dirty || busy}
              onClick={() => {
                setDraft(structuredClone(saved));
                setStatus(null);
              }}
              className={secondaryCls}
            >
              바꾼 것 취소
            </button>
            <button type="button" onClick={save} disabled={!dirty || busy || problems.length > 0} className={`${primaryCls} flex-1`}>
              {busy ? '저장 중…' : dirty ? '저장' : '바뀐 내용 없음'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────── 저장 전 정리·검사 ───────── */

/** 빈 줄·빈 항목을 빼고 앞뒤 공백 정리 (검사를 통과한 상태에서만 저장해요) */
function clean(d: SiteContent): SiteContent {
  const lines = (a: string[]) => a.map((s) => s.trim()).filter(Boolean);
  const pairs = (a: Pair[]) =>
    a.map((p) => ({ title: p.title.trim(), body: p.body.trim() })).filter((p) => p.title || p.body);
  return {
    hours: d.hours.map((h) =>
      h.closed
        ? { ...h, note: h.note.trim() }
        : { ...h, note: '', ...(h.lunchStart && h.lunchEnd ? {} : { lunchStart: '', lunchEnd: '' }) },
    ),
    schedule: d.schedule,
    hero: {
      title: d.hero.title
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .join('\n'),
      lead: d.hero.lead.trim(),
    },
    slogan: d.slogan.trim(),
    share: { title: d.share.title.trim(), description: d.share.description.trim() },
    doctor: {
      greeting: d.doctor.greeting.trim(),
      highlights: lines(d.doctor.highlights),
      career: d.doctor.career
        .map((g) => ({ group: g.group.trim(), items: lines(g.items) }))
        .filter((g) => g.group || g.items.length),
    },
    principles: pairs(d.principles),
    treatments: Object.fromEntries(
      Object.entries(d.treatments).map(([slug, t]) => [
        slug,
        {
          description: t.description.trim(),
          headline: t.headline.trim(),
          intro: lines(t.intro),
          forWho: lines(t.forWho),
          steps: pairs(t.steps),
          notes: lines(t.notes),
          faq: pairs(t.faq),
        },
      ]),
    ) as SiteContent['treatments'],
  };
}

function heroTitleError(v: string) {
  const lines = v.split('\n').map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return '비어 있습니다.';
  if (lines.length > LIMITS.heroTitleLines) return '두 줄까지만 쓸 수 있습니다.';
  const long = lines.findIndex((l) => l.length > LIMITS.heroTitleLine);
  return long >= 0 ? `${long + 1}번째 줄이 ${LIMITS.heroTitleLine}자를 넘습니다.` : '';
}

/** 저장을 막는 문제 목록 (사람이 읽을 이름으로) */
function findProblems(d: SiteContent): string[] {
  const out: string[] = [];
  const need = (ok: boolean, name: string) => !ok && out.push(name);
  const text = (v: string, max: number, name: string) => need(v.trim().length > 0 && v.trim().length <= max, name);
  const lines = (a: string[], max: number, maxItems: number, name: string, allowEmpty = false) => {
    const l = a.map((s) => s.trim()).filter(Boolean);
    need((allowEmpty || l.length > 0) && l.length <= maxItems && l.every((s) => s.length <= max), name);
  };
  const pairs = (a: Pair[], tMax: number, bMax: number, maxItems: number, name: string, allowEmpty = false) => {
    const p = a.filter((x) => x.title.trim() || x.body.trim());
    need(
      (allowEmpty || p.length > 0) &&
        p.length <= maxItems &&
        p.every((x) => x.title.trim() && x.body.trim() && x.title.trim().length <= tMax && x.body.trim().length <= bMax),
      name,
    );
  };

  d.hours.forEach((h, i) => need(validDay(h) && h.note.trim().length <= LIMITS.dayNote, `${DAY_NAMES[i]}요일 진료시간`));
  need(!heroTitleError(d.hero.title), '첫 화면 큰 제목');
  text(d.hero.lead, LIMITS.heroLead, '한 줄 소개');
  text(d.slogan, LIMITS.slogan, '슬로건');
  text(d.share.title, LIMITS.shareTitle, '공유 미리보기 제목');
  text(d.share.description, LIMITS.shareDescription, '공유 미리보기 설명');
  text(d.doctor.greeting, LIMITS.greeting, '인사말');
  lines(d.doctor.highlights, LIMITS.highlight, LIMITS.highlights, '주요 이력');
  const groups = d.doctor.career.filter((g) => g.group.trim() || g.items.some((s) => s.trim()));
  need(groups.length > 0 && groups.length <= LIMITS.careerGroups, '약력');
  groups.forEach((g, i) => {
    text(g.group, LIMITS.careerGroup, `약력 ${i + 1}번째 묶음 이름`);
    lines(g.items, LIMITS.careerItem, LIMITS.careerItems, `약력 '${g.group || i + 1}' 내용`);
  });
  pairs(d.principles, LIMITS.principleTitle, LIMITS.principleBody, 3, '진료 원칙');
  need(d.principles.filter((p) => p.title.trim() && p.body.trim()).length === 3, '진료 원칙 3가지');
  for (const t of treatments) {
    const x = d.treatments[t.slug];
    text(x.description, LIMITS.description, `${t.label} 짧은 설명`);
    text(x.headline, LIMITS.headline, `${t.label} 첫 문장`);
    lines(x.intro, LIMITS.intro, LIMITS.intros, `${t.label} 소개`);
    lines(x.forWho, LIMITS.forWho, LIMITS.forWhos, `${t.label} 이런 분께`);
    pairs(x.steps, LIMITS.stepTitle, LIMITS.stepBody, LIMITS.steps, `${t.label} 치료 과정`);
    lines(x.notes, LIMITS.note, LIMITS.notes, `${t.label} 알아두세요`, true);
    pairs(x.faq, LIMITS.faqQ, LIMITS.faqA, LIMITS.faqs, `${t.label} 자주 묻는 질문`, true);
  }
  return [...new Set(out)];
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/* ───────── 화면 조각 ───────── */

function Group({ title, summary, children }: { title: string; summary?: string; children: ReactNode }) {
  return (
    <details className="group mt-4 rounded-[1.5rem] border border-line bg-surface open:pb-6">
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 px-6 py-4 md:px-8 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="block text-[1.125rem] font-bold">{title}</span>
          {summary && <span className="block truncate text-caption text-ink-muted">{summary}</span>}
        </span>
        <span aria-hidden="true" className="shrink-0 text-[1.5rem] leading-none text-ink-muted transition-transform group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="border-t border-line px-6 pt-2 md:px-8">{children}</div>
    </details>
  );
}

function SubTitle({ children }: { children: ReactNode }) {
  return <h3 className="mt-8 border-b border-ink pb-2 text-[1rem] font-bold">{children}</h3>;
}

function Reset({ show, onClick, label = '원래대로' }: { show: boolean; onClick: () => void; label?: string }) {
  if (!show) return null;
  return (
    <button type="button" onClick={onClick} className="mt-3 min-h-11 text-[0.9375rem] font-semibold text-brand-deep underline underline-offset-4">
      {label}
    </button>
  );
}

function Counter({ n, max }: { n: number; max: number }) {
  return (
    <span className={`tabular text-caption ${n > max ? 'font-bold text-ink underline' : 'text-ink-muted'}`}>
      {n}/{max}
    </span>
  );
}

function Warn({ text }: { text: string }) {
  const w = adWarnings(text);
  if (!w.length) return null;
  return (
    <p className="mt-2 rounded-lg border border-ink/30 bg-paper px-3 py-2 text-[0.875rem] leading-snug">
      의료광고 주의: {w.join(', ')}이 들어 있습니다. 의료법상 문제가 될 수 있으니 한 번 더 확인해 주세요.
    </p>
  );
}

function Field({
  label,
  hint,
  value,
  def,
  max,
  multiline,
  error,
  onChange,
}: {
  label: string;
  hint?: string;
  value: string;
  def: string;
  max?: number;
  multiline?: number;
  error?: string;
  onChange: (v: string) => void;
}) {
  const id = useId();
  const len = value.trim().length;
  const err = error ?? (len === 0 ? '비어 있습니다.' : max && len > max ? `${max}자를 넘습니다.` : '');
  return (
    <div className="mt-6">
      <div className="flex items-end justify-between gap-3">
        <label htmlFor={id} className="text-[1rem] font-semibold">
          {label}
        </label>
        {max && <Counter n={len} max={max} />}
      </div>
      {hint && <p className="mt-1 text-caption text-ink-muted">{hint}</p>}
      {multiline ? (
        <textarea
          id={id}
          rows={multiline}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!err}
          className={`${inputCls} py-3 leading-relaxed`}
        />
      ) : (
        <input id={id} type="text" value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!err} className={inputCls} />
      )}
      {err && <p className="mt-1 text-[0.875rem] font-semibold">{err}</p>}
      <Warn text={value} />
      <Reset show={value !== def} onClick={() => onChange(def)} />
    </div>
  );
}

/** 한 줄에 하나씩 쓰는 목록 */
function Lines({
  label,
  hint,
  value,
  def,
  max,
  maxItems,
  rows,
  allowEmpty,
  onChange,
}: {
  label: string;
  hint?: string;
  value: string[];
  def: string[];
  max: number;
  maxItems: number;
  rows?: number;
  allowEmpty?: boolean;
  onChange: (v: string[]) => void;
}) {
  const id = useId();
  const filled = value.map((s) => s.trim()).filter(Boolean);
  const longIdx = filled.findIndex((s) => s.length > max);
  const err =
    !allowEmpty && filled.length === 0
      ? '한 줄 이상 써 주세요.'
      : filled.length > maxItems
        ? `${maxItems}줄까지 쓸 수 있습니다.`
        : longIdx >= 0
          ? `${longIdx + 1}번째 줄이 ${max}자를 넘습니다.`
          : '';
  return (
    <div className="mt-6">
      <div className="flex items-end justify-between gap-3">
        <label htmlFor={id} className="text-[1rem] font-semibold">
          {label}
        </label>
        <span className="tabular text-caption text-ink-muted">
          {filled.length}/{maxItems}줄
        </span>
      </div>
      <p className="mt-1 text-caption text-ink-muted">
        {hint ?? '한 줄에 하나씩 쓰세요.'} 한 줄 {max}자 이내.
      </p>
      <textarea
        id={id}
        rows={rows ?? Math.min(Math.max(value.length, 3), 8)}
        value={value.join('\n')}
        onChange={(e) => onChange(e.target.value.split('\n'))}
        aria-invalid={!!err}
        className={`${inputCls} py-3 leading-relaxed`}
      />
      {err && <p className="mt-1 text-[0.875rem] font-semibold">{err}</p>}
      <Warn text={value.join(' ')} />
      <Reset show={!same(filled, def)} onClick={() => onChange([...def])} />
    </div>
  );
}

/** 제목 + 설명 묶음 목록 (진료 원칙, 치료 과정, 자주 묻는 질문) */
function Pairs({
  value,
  def,
  titleLabel,
  bodyLabel,
  titleMax,
  bodyMax,
  maxItems = 3,
  fixed,
  allowEmpty,
  itemName,
  onChange,
}: {
  value: Pair[];
  def: Pair[];
  titleLabel: string;
  bodyLabel: string;
  titleMax: number;
  bodyMax: number;
  maxItems?: number;
  fixed?: boolean;
  allowEmpty?: boolean;
  itemName: string;
  onChange: (v: Pair[]) => void;
}) {
  const update = (i: number, patch: Partial<Pair>) => onChange(value.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const move = (i: number, by: number) => {
    const next = [...value];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    onChange(next);
  };
  return (
    <div>
      {value.length === 0 && allowEmpty && <p className="mt-4 text-ink-muted">항목이 없어서 사이트에서 이 칸이 숨겨집니다.</p>}
      <ol>
        {value.map((p, i) => (
          <li key={i} className="mt-5 rounded-2xl border border-line bg-paper p-4 md:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[0.9375rem] font-bold">
                {itemName} {i + 1}
              </span>
              {!fixed && (
                <span className="flex gap-1">
                  <SmallButton disabled={i === 0} onClick={() => move(i, -1)} label={`${itemName} ${i + 1} 위로`}>
                    ↑
                  </SmallButton>
                  <SmallButton disabled={i === value.length - 1} onClick={() => move(i, 1)} label={`${itemName} ${i + 1} 아래로`}>
                    ↓
                  </SmallButton>
                  <SmallButton onClick={() => onChange(value.filter((_, j) => j !== i))} label={`${itemName} ${i + 1} 삭제`}>
                    삭제
                  </SmallButton>
                </span>
              )}
            </div>
            <PairInput label={titleLabel} value={p.title} max={titleMax} onChange={(v) => update(i, { title: v })} />
            <PairInput label={bodyLabel} value={p.body} max={bodyMax} rows={3} onChange={(v) => update(i, { body: v })} />
          </li>
        ))}
      </ol>
      {!fixed && value.length < maxItems && (
        <button type="button" onClick={() => onChange([...value, { title: '', body: '' }])} className={`${secondaryCls} mt-4`}>
          + {itemName} 추가
        </button>
      )}
      <Reset show={!same(value, def)} onClick={() => onChange(structuredClone(def))} />
    </div>
  );
}

function PairInput({
  label,
  value,
  max,
  rows,
  onChange,
}: {
  label: string;
  value: string;
  max: number;
  rows?: number;
  onChange: (v: string) => void;
}) {
  const id = useId();
  const len = value.trim().length;
  const err = len === 0 ? '비어 있습니다.' : len > max ? `${max}자를 넘습니다.` : '';
  return (
    <div className="mt-3">
      <div className="flex items-end justify-between gap-3">
        <label htmlFor={id} className="text-[0.9375rem] font-semibold">
          {label}
        </label>
        <Counter n={len} max={max} />
      </div>
      {rows ? (
        <textarea id={id} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!err} className={`${inputCls} mt-1 py-3`} />
      ) : (
        <input id={id} type="text" value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!err} className={`${inputCls} mt-1`} />
      )}
      {err && <p className="mt-1 text-[0.875rem] font-semibold">{err}</p>}
      <Warn text={value} />
    </div>
  );
}

function SmallButton({
  children,
  label,
  onClick,
  disabled,
}: {
  children: ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line bg-surface px-3 text-[0.9375rem] font-semibold hover:border-ink disabled:opacity-40"
    >
      {children}
    </button>
  );
}

/** 약력: 묶음 이름 + 한 줄에 하나씩 */
function CareerEditor({
  value,
  onChange,
}: {
  value: SiteContent['doctor']['career'];
  onChange: (v: SiteContent['doctor']['career']) => void;
}) {
  const update = (i: number, patch: Partial<{ group: string; items: string[] }>) =>
    onChange(value.map((g, j) => (j === i ? { ...g, ...patch } : g)));
  return (
    <div>
      <SubTitle>약력 (원장 소개 페이지)</SubTitle>
      {value.map((g, i) => (
        <div key={i} className="mt-5 rounded-2xl border border-line bg-paper p-4 md:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[0.9375rem] font-bold">묶음 {i + 1}</span>
            <SmallButton onClick={() => onChange(value.filter((_, j) => j !== i))} label={`약력 묶음 ${i + 1} 삭제`}>
              삭제
            </SmallButton>
          </div>
          <PairInput label="묶음 이름 (예: 학력 · 수련)" value={g.group} max={LIMITS.careerGroup} onChange={(v) => update(i, { group: v })} />
          <Lines
            label="내용"
            max={LIMITS.careerItem}
            maxItems={LIMITS.careerItems}
            value={g.items}
            def={DEFAULT_CONTENT.doctor.career[i]?.items ?? []}
            onChange={(v) => update(i, { items: v })}
          />
        </div>
      ))}
      {value.length < LIMITS.careerGroups && (
        <button type="button" onClick={() => onChange([...value, { group: '', items: [''] }])} className={`${secondaryCls} mt-4`}>
          + 약력 묶음 추가
        </button>
      )}
    </div>
  );
}

/** 요일별 진료시간 */
function HoursEditor({ value, onChange }: { value: HoursDay[]; onChange: (v: HoursDay[]) => void }) {
  const update = (i: number, patch: Partial<HoursDay>) => onChange(value.map((h, j) => (j === i ? { ...h, ...patch } : h)));
  return (
    <ul className="mt-4 space-y-3">
      {DAY_ORDER.map((i) => {
        const h = value[i];
        const ok = validDay(h);
        const hasLunch = Boolean(h.lunchStart || h.lunchEnd);
        const name = i === 0 ? '일요일' : `${DAY_NAMES[i]}요일`;
        return (
          <li key={i} className="rounded-2xl border border-line bg-paper p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[1.0625rem] font-bold">{name}</span>
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-[1rem] font-semibold">
                <input type="checkbox" checked={h.closed} onChange={(e) => update(i, { closed: e.target.checked })} className="size-5 accent-[var(--c-brand)]" />
                휴진
              </label>
            </div>
            {h.closed ? (
              <label className="mt-2 block text-[0.9375rem] font-semibold">
                표시할 말 <span className="font-normal text-ink-muted">(선택, 예: 정기 휴진)</span>
                <input
                  type="text"
                  maxLength={LIMITS.dayNote}
                  value={h.note}
                  onChange={(e) => update(i, { note: e.target.value })}
                  className={`${inputCls} mt-1 min-h-12`}
                />
              </label>
            ) : (
              <>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <TimeSelect label="시작" value={h.open} onChange={(v) => update(i, { open: v })} />
                  <TimeSelect label="마감" value={h.close} onChange={(v) => update(i, { close: v })} />
                </div>
                <label className="mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2 text-[0.9375rem] font-semibold">
                  <input
                    type="checkbox"
                    checked={hasLunch}
                    onChange={(e) =>
                      update(i, e.target.checked ? { lunchStart: '13:00', lunchEnd: '14:00' } : { lunchStart: '', lunchEnd: '' })
                    }
                    className="size-5 accent-[var(--c-brand)]"
                  />
                  점심시간 있음
                </label>
                {hasLunch && (
                  <div className="mt-1 grid grid-cols-2 gap-3">
                    <TimeSelect label="점심 시작" value={h.lunchStart} onChange={(v) => update(i, { lunchStart: v })} />
                    <TimeSelect label="점심 끝" value={h.lunchEnd} onChange={(v) => update(i, { lunchEnd: v })} />
                  </div>
                )}
              </>
            )}
            {!ok && (
              <p role="alert" className="mt-2 text-[0.875rem] font-semibold">
                시간을 확인해 주세요. 시작이 마감보다 빨라야 하고, 점심시간은 그 사이여야 합니다.
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** 10분 단위 시간 고르기 (휴대폰에서도 잘리지 않고, 형식이 항상 맞아요) */
const TIMES = Array.from({ length: (22 - 6) * 6 + 1 }, (_, k) => {
  const m = 6 * 60 + k * 10;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
});

function TimeSelect({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  const options = TIMES.includes(value) || !value ? TIMES : [value, ...TIMES];
  return (
    <div className="text-[0.9375rem] font-semibold">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`${inputCls} tabular mt-1 min-h-12 px-3`}>
        {options.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>
    </div>
  );
}
