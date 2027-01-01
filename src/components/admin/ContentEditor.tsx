'use client';

import type { User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, type Timestamp } from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';
import { refreshSite } from '@/app/admin/actions';
import { firebase } from '@/lib/firebase-client';
import { DEFAULT_CONTENT, sanitizeContent, type SiteContent } from '@/lib/site-content';
import { adminMessage, primaryCls, secondaryCls } from './admin-ui';
import { PageCanvas } from './content/pages';
import { PAGES, allProblems, clean, pageMeta, pick, problemsFor, resetPage, same, type PageId } from './content/rules';

/**
 * 원장님 '콘텐츠 수정' 화면: 보이는 그대로 고치기.
 * - 왼쪽(폰은 첫 화면) 목록에서 고칠 화면을 고르고 → 실제 사이트와 같은 모양에서 글자를 눌러 바로 고쳐요
 * - 폰으로 보기 / PC로 보기로 줄바꿈 확인, 고친 화면엔 점 표시
 * - 저장하면 Firestore content/site 에 전체를 한 번에 저장 → 1분 안에 사이트 반영
 * - 진료시간은 '진료시간 · 휴진' 탭에서 고쳐요
 */
export default function ContentEditor({ user }: { user: User }) {
  const [saved, setSaved] = useState<SiteContent | null>(null);
  const [draft, setDraft] = useState<SiteContent | null>(null);
  const [meta, setMeta] = useState<{ at?: Date; by?: string }>({});
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  /** 폰: null 이면 목록 화면 / PC: null 이면 첫 화면 */
  const [page, setPage] = useState<PageId | null>(null);
  const [view, setView] = useState<'pc' | 'phone'>('pc');
  const [confirmReset, setConfirmReset] = useState(false);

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

  const cleaned = useMemo(() => (draft ? clean(draft) : null), [draft]);
  const problems = useMemo(() => (draft ? allProblems(draft) : []), [draft]);
  const changedPages = useMemo(
    () => (cleaned && saved ? PAGES.filter((p) => !same(pick(p.id, cleaned), pick(p.id, saved))) : []),
    [cleaned, saved],
  );
  const dirty = changedPages.length > 0;

  // 저장 안 하고 나가려 하면 한 번 물어봐요
  useEffect(() => {
    if (!dirty) return;
    const onLeave = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', onLeave);
    return () => window.removeEventListener('beforeunload', onLeave);
  }, [dirty]);

  if (!draft || !saved || !cleaned) return <p className="mt-8 text-ink-muted">불러오는 중…</p>;

  const set = (fn: (d: SiteContent) => void) => {
    setStatus(null);
    setDraft((prev) => {
      const next = structuredClone(prev!);
      fn(next);
      return next;
    });
  };

  const save = async () => {
    if (problems.length) return;
    setBusy(true);
    setStatus(null);
    try {
      // 진료시간·휴진 규칙은 다른 탭에서 바꾸니까, 저장 직전 최신 값을 다시 읽어 덮어쓰지 않게 해요
      const latest = await getDoc(doc(firebase().db, 'content', 'site'));
      const latestJson = (latest.data() as { json?: string } | undefined)?.json;
      let base = draft;
      try {
        if (latestJson) base = sanitizeContent(JSON.parse(latestJson));
      } catch {
        /* 깨진 데이터면 지금 값 */
      }
      const content = { ...cleaned, hours: base.hours, schedule: base.schedule, monthNotice: base.monthNotice, heroSlides: base.heroSlides, equipment: base.equipment };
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

  const current: PageId = page ?? 'home';
  const currentMeta = pageMeta(current);
  const pageProblems = problemsFor(current, draft);
  const isDefault = same(pick(current, cleaned), pick(current, clean(DEFAULT_CONTENT)));
  const go = (id: PageId) => {
    setPage(id);
    setConfirmReset(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="pb-48">
      <p className="mt-6 text-[0.9375rem] text-ink-muted">
        고칠 화면을 고르고, 글자를 눌러 바로 고치세요. 다 고치면 아래 <strong className="font-semibold text-ink">저장</strong>을 누르세요.
        {meta.at && (
          <span className="ml-1 text-caption">
            (마지막 저장: {meta.at.toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' })})
          </span>
        )}
      </p>
      {loadError && (
        <p role="alert" className="mt-4 rounded-xl bg-brand-soft px-4 py-3 font-semibold">
          {loadError}
        </p>
      )}

      <div className="mt-6 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-8">
        {/* 화면 목록 (폰: 처음 화면, PC: 왼쪽) */}
        <nav aria-label="고칠 화면" className={`${page ? 'hidden lg:block' : ''} lg:sticky lg:top-24`}>
          {(['홈페이지', '진료과목', '기타'] as const).map((group) => (
            <div key={group} className="mb-5">
              <p className="mb-2 text-[0.875rem] font-semibold text-ink-muted">{group}</p>
              <ul className="space-y-1.5">
                {PAGES.filter((p) => p.group === group).map((p) => {
                  const changed = changedPages.some((c) => c.id === p.id);
                  const bad = problems.some((x) => x.page.id === p.id);
                  const active = current === p.id;
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => go(p.id)}
                        aria-current={active ? 'page' : undefined}
                        className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-2.5 text-left hover:border-ink lg:aria-[current=page]:border-ink lg:aria-[current=page]:bg-brand-soft"
                      >
                        <span className="min-w-0">
                          <span className="block text-[1.0625rem] font-semibold">{p.label}</span>
                          <span className="block truncate text-[0.8125rem] text-ink-muted lg:hidden">{p.hint}</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5 text-[0.75rem] font-semibold">
                          {bad && <span className="rounded-full bg-[#d4503c] px-2 py-0.5 text-white">확인</span>}
                          {changed && !bad && <span className="rounded-full bg-brand px-2 py-0.5 text-on-brand">고침</span>}
                          <span aria-hidden="true" className="text-[1.125rem] text-ink-muted lg:hidden">
                            ›
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* 편집 화면 */}
        <div className={page ? '' : 'hidden lg:block'}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setPage(null)} className={`${secondaryCls} lg:hidden`}>
                ‹ 목록
              </button>
              <h2 className="text-h3 font-bold">{currentMeta.label}</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="hidden rounded-xl border border-line bg-surface p-1 lg:flex" role="group" aria-label="미리보기 크기">
                {(
                  [
                    ['pc', 'PC로 보기'],
                    ['phone', '폰으로 보기'],
                  ] as const
                ).map(([v, label]) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={view === v}
                    onClick={() => setView(v)}
                    className="min-h-10 rounded-lg px-3 text-[0.9375rem] font-semibold text-ink-muted aria-pressed:bg-brand aria-pressed:text-on-brand"
                  >
                    {label}
                  </button>
                ))}
              </div>
              <a
                href={currentMeta.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center rounded-xl border border-line bg-surface px-4 text-[0.9375rem] font-semibold hover:border-ink"
              >
                실제 페이지 열기 ↗<span className="sr-only">(새 창)</span>
              </a>
            </div>
          </div>
          <p className="mt-2 text-[0.9375rem] text-ink-muted">글자를 누르면 바로 고칠 수 있어요. 목록에서 Enter를 누르면 아래에 새 줄이 생겨요.</p>

          {pageProblems.length > 0 && (
            <p role="alert" className="mt-3 rounded-xl border border-[#d4503c] px-4 py-3 text-[0.9375rem] font-semibold">
              확인할 곳: {pageProblems.join(', ')}
            </p>
          )}

          <div
            className={`@container mx-auto mt-4 overflow-hidden rounded-[1.5rem] border border-line bg-paper shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.15)] transition-[max-width] ${
              view === 'phone' ? 'lg:max-w-[24rem]' : 'max-w-none'
            }`}
          >
            <PageCanvas id={current} d={draft} set={set} />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            {!isDefault &&
              (confirmReset ? (
                <>
                  <span className="text-[0.9375rem] font-semibold">이 화면을 처음 문구로 되돌릴까요?</span>
                  <button
                    type="button"
                    onClick={() => {
                      set((d) => resetPage(current, d));
                      setConfirmReset(false);
                    }}
                    className={`${secondaryCls} border-ink`}
                  >
                    되돌리기
                  </button>
                  <button type="button" onClick={() => setConfirmReset(false)} className={secondaryCls}>
                    취소
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => setConfirmReset(true)} className="min-h-11 text-[0.9375rem] font-semibold text-brand-deep underline underline-offset-4">
                  이 화면 처음 문구로 되돌리기
                </button>
              ))}
          </div>
        </div>
      </div>

      {/* ── 저장 바 ── */}
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-paper/95 pb-safe backdrop-blur-xl">
        <div className="mx-auto flex max-w-[76rem] flex-col gap-2 px-5 py-3 md:px-8 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
          <div className="min-w-0 text-[0.9375rem]">
            {problems.length > 0 ? (
              <p role="alert" className="font-semibold">
                확인할 곳 {problems.length}군데:{' '}
                {[...new Set(problems.map((x) => x.page))].map((p, i) => (
                  <span key={p.id}>
                    {i > 0 && ', '}
                    <button type="button" onClick={() => go(p.id)} className="underline underline-offset-4">
                      {p.label}
                    </button>
                  </span>
                ))}
              </p>
            ) : dirty ? (
              <p>
                <strong className="font-semibold">고친 화면 {changedPages.length}곳:</strong>{' '}
                {changedPages.map((p, i) => (
                  <span key={p.id}>
                    {i > 0 && ', '}
                    <button type="button" onClick={() => go(p.id)} className="underline underline-offset-4">
                      {p.label}
                    </button>
                  </span>
                ))}
              </p>
            ) : (
              <p className="text-ink-muted">{status?.ok ? status.text : '바뀐 내용이 없습니다.'}</p>
            )}
            {status && !status.ok && (
              <p role="status" className="font-semibold underline">
                {status.text}
              </p>
            )}
            {status?.ok && dirty && <p role="status">{status.text}</p>}
          </div>
          <div className="flex shrink-0 gap-2">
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
            <button type="button" onClick={save} disabled={!dirty || busy || problems.length > 0} className={`${primaryCls} flex-1 lg:min-w-40`}>
              {busy ? '저장 중…' : '저장'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
