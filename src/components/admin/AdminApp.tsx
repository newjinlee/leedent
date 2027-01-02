'use client';

import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';
import { collection, deleteDoc, deleteField, doc, getDocs, orderBy, query, updateDoc } from 'firebase/firestore';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { refreshSite } from '@/app/admin/actions';
import { popupRange, type Closure } from '@/lib/closures';
import { formatRange, isYmd, kstDate } from '@/lib/dates';
import { firebase, firebaseConfigured } from '@/lib/firebase-client';
import { toDayHours, type SiteContent } from '@/lib/site-content';
import { adminMessage, inputCls, primaryCls, secondaryCls } from './admin-ui';
import ContentEditor from './ContentEditor';
import EasyCalendar from './EasyCalendar';
import PhotoManager from './PhotoManager';
import PopupFields, { defaultPopup, popupValid, type PopupValue } from './PopupFields';
import ScheduleSettings from './ScheduleSettings';
import MonthNoticeSettings from './MonthNoticeSettings';
import { loadSite } from './site-doc';

const input = inputCls;
const primary = primaryCls;
const secondary = secondaryCls;
const message = adminMessage;

/** 원장님 관리 화면: 로그인 → [진료시간 · 휴진 | 콘텐츠 수정 | 사진] */
export default function AdminApp() {
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    if (!firebaseConfigured) return;
    return onAuthStateChanged(firebase().auth, setUser);
  }, []);

  if (!firebaseConfigured) {
    return (
      <Notice title="Firebase 설정이 아직 없습니다">
        <code>.env.local</code> 에 <code>NEXT_PUBLIC_FIREBASE_*</code> 값 4개를 넣고 개발 서버를 다시 켜 주세요. (README 참고)
      </Notice>
    );
  }
  if (user === undefined) return <p className="text-body text-ink-muted">불러오는 중…</p>;
  if (!user)
    return (
      <div className="mx-auto max-w-[36rem]">
        <Login />
      </div>
    );
  return <Dashboard user={user} />;
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-6">
      <h1 className="text-h3 font-bold">{title}</h1>
      <p className="mt-2 text-body text-ink-muted">{children}</p>
    </div>
  );
}

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await signInWithEmailAndPassword(firebase().auth, email.trim(), password);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-[1.75rem] border border-line bg-surface p-6 md:p-10" aria-labelledby="login-title">
      <p className="text-eyebrow text-brand-deep">원장님 전용</p>
      <h1 id="login-title" className="mt-2 text-h2">
        병원 관리
      </h1>
      <p className="mt-2 text-body text-ink-muted">로그인하면 진료시간·휴진, 홈페이지 콘텐츠 수정, 사진 올리기를 할 수 있습니다.</p>
      <label className="mt-8 block text-[1rem] font-semibold">
        이메일
        <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
      </label>
      <label className="mt-5 block text-[1rem] font-semibold">
        비밀번호
        <input
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={input}
        />
      </label>
      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-brand-soft px-4 py-3 text-[0.9375rem] font-semibold">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className={`${primary} mt-8 w-full`}>
        {busy ? '확인 중…' : '로그인'}
      </button>
    </form>
  );
}

const TABS = [
  { id: 'closures', label: '진료시간 · 휴진' },
  { id: 'content', label: '콘텐츠 수정' },
  { id: 'photos', label: '사진' },
] as const;

function Dashboard({ user }: { user: User }) {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('closures');

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-eyebrow text-brand-deep">원장님 전용</p>
          <h1 className="mt-2 text-h2">병원 관리</h1>
        </div>
        <button type="button" onClick={() => signOut(firebase().auth)} className={secondary}>
          로그아웃
        </button>
      </div>
      <p className="mt-2 text-caption text-ink-muted">{user.email} 로 로그인했습니다.</p>

      {/* 큰 두 칸 탭. 화면이 서로 독립적이라 버튼(aria-pressed)으로 단순하게 */}
      <div className="mt-6 grid grid-cols-3 gap-2 rounded-2xl border border-line bg-surface p-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tab === t.id}
            onClick={() => setTab(t.id)}
            className="min-h-14 rounded-xl text-[1.0625rem] font-semibold text-ink-muted aria-pressed:bg-brand aria-pressed:text-on-brand"
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'closures' && <ClosuresPanel user={user} />}
      {/* 글 고치기·사진은 PC에서도 읽기 편한 폭으로 */}
      {tab === 'content' && <ContentEditor user={user} />}
      {tab === 'photos' && (
        <div className="mx-auto max-w-[44rem]">
          <PhotoManager user={user} />
        </div>
      )}
    </div>
  );
}

function ClosuresPanel({ user }: { user: User }) {
  const [items, setItems] = useState<Closure[] | null>(null);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    try {
      const snap = await getDocs(query(collection(firebase().db, 'closures'), orderBy('start', 'desc')));
      setItems(
        snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Closure, 'id'>) }))
          .filter((c) => isYmd(c.start) && isYmd(c.end)),
      );
      setLoadError('');
    } catch (err) {
      setLoadError(message(err));
      setItems([]);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(load, 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const changed = async () => {
    await load();
    await refreshSite();
  };
  /** 달력에서 이미 등록된 휴진을 누르면 아래 목록에서 그 줄로 이동 */
  const [focus, setFocus] = useState<{ id: string; n: number } | null>(null);

  // 진료 요일·휴진 규칙 (content/site). 여기서 바꾸면 달력이 바로 따라 그려져요
  const [site, setSite] = useState<SiteContent | null>(null);
  useEffect(() => {
    let alive = true;
    loadSite()
      .then((c) => alive && setSite(c))
      .catch((err) => alive && setLoadError(message(err)));
    return () => {
      alive = false;
    };
  }, []);

  if (!site) return <p className="mt-8 text-ink-muted">불러오는 중…</p>;
  const rows = toDayHours(site.hours);

  return (
    <div>
      <EasyCalendar
        user={user}
        items={items ?? []}
        rows={rows}
        schedule={site.schedule}
        onClosuresChanged={changed}
        onScheduleSaved={setSite}
        onPick={(c) => setFocus((f) => ({ id: c.id, n: (f?.n ?? 0) + 1 }))}
        below={
          // 자주 안 바꾸는 설정이라 달력 아래에 접어 둬요 (PC: 달력 바로 밑 / 폰: 맨 아래)
          <details className="mt-8 rounded-[1.75rem] border border-line bg-surface px-4 sm:px-6 md:px-8 lg:mt-6 [&[open]]:pb-2">
            <summary className="min-h-16 cursor-pointer py-5 text-[1.125rem] font-bold">진료시간 · 매주 쉬는 요일 바꾸기</summary>
            <ScheduleSettings user={user} site={site} onSaved={setSite} />
          </details>
        }
      >
        {/* PC: 달력 오른쪽 칸 / 폰: 달력 아래 */}
        {loadError && (
          <p role="alert" className="mt-6 rounded-xl bg-brand-soft px-4 py-3 font-semibold lg:mt-0 lg:mb-6">
            {loadError}
          </p>
        )}
        <ClosureList items={items} onDeleted={changed} focus={focus} />
        <MonthNoticeSettings user={user} site={site} closures={items ?? []} onSaved={setSite} />
      </EasyCalendar>
    </div>
  );
}

function ClosureList({
  items,
  onDeleted,
  focus,
}: {
  items: Closure[] | null;
  onDeleted: () => Promise<void>;
  focus: { id: string; n: number } | null;
}) {
  const focusId = focus?.id ?? null;
  const today = kstDate();
  // 달력에서 고른 휴진으로 스크롤 (지난 휴진이면 접힌 목록을 펼쳐요)
  useEffect(() => {
    if (!focus) return;
    const el = document.getElementById(`closure-${focus.id}`);
    el?.closest('details')?.setAttribute('open', '');
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [focus]);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  if (items === null) return <p className="mt-8 text-ink-muted">목록 불러오는 중…</p>;
  const upcoming = items.filter((c) => c.end >= today).sort((a, b) => a.start.localeCompare(b.start));
  const past = items.filter((c) => c.end < today);

  const remove = async (id: string) => {
    setBusyId(id);
    setError('');
    try {
      await deleteDoc(doc(firebase().db, 'closures', id));
      setConfirmId(null);
      await onDeleted();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusyId(null);
    }
  };

  const row = (c: Closure) => {
    const range = popupRange(c);
    const showing = range && range.start <= today && today <= range.end;
    return (
      <li
        key={c.id}
        id={`closure-${c.id}`}
        className={`border-b border-line py-4 ${focusId === c.id ? '-mx-3 rounded-xl bg-brand-soft px-3' : ''}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>
            <strong className="block text-[1.0625rem] font-semibold">{formatRange(c.start, c.end)}</strong>
            <span className="text-[0.9375rem] text-ink-muted">
              {c.reason}
              {c.note ? ` · ${c.note}` : ''}
            </span>
            <span className="mt-1 block text-[0.875rem] text-ink-muted">
              팝업: {range ? formatRange(range.start, range.end) : '띄우지 않음'}
              {showing && <strong className="ml-1 font-semibold text-ink">· 지금 뜨는 중</strong>}
            </span>
          </span>
          <span className="flex flex-wrap gap-2">
            {c.end >= today && confirmId !== c.id && (
              <button
                type="button"
                aria-expanded={editId === c.id}
                onClick={() => setEditId(editId === c.id ? null : c.id)}
                className={secondary}
              >
                팝업 수정
              </button>
            )}
            {confirmId === c.id ? (
              <>
                <button type="button" onClick={() => remove(c.id)} disabled={busyId === c.id} className={`${secondary} border-ink`}>
                  {busyId === c.id ? '삭제 중…' : '정말 삭제'}
                </button>
                <button type="button" onClick={() => setConfirmId(null)} className={secondary}>
                  취소
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setConfirmId(c.id)} className={secondary}>
                삭제
              </button>
            )}
          </span>
        </div>
        {editId === c.id && (
          <PopupEditor
            closure={c}
            others={items}
            onDone={async (changed) => {
              setEditId(null);
              if (changed) await onDeleted();
            }}
          />
        )}
      </li>
    );
  };


  return (
    <section aria-labelledby="closure-list" className="mt-8 rounded-[1.75rem] border border-line bg-surface p-6 md:p-8 lg:mt-6 lg:p-6">
      <h2 id="closure-list" className="text-h3 font-bold">
        예정된 휴진
      </h2>
      {error && (
        <p role="alert" className="mt-3 font-semibold">
          {error}
        </p>
      )}
      {upcoming.length ? (
        <ul className="mt-2">{upcoming.map(row)}</ul>
      ) : (
        <p className="mt-3 text-ink-muted">예정된 휴진이 없습니다.</p>
      )}
      {past.length > 0 && (
        <details className="mt-6">
          <summary className="min-h-12 cursor-pointer py-3 font-semibold">지난 휴진 {past.length}건</summary>
          <ul>{past.map(row)}</ul>
        </details>
      )}
    </section>
  );
}

/** 이미 등록한 휴진의 팝업 기간만 고치기 */
function PopupEditor({
  closure,
  others,
  onDone,
}: {
  closure: Closure;
  others: readonly Closure[];
  onDone: (changed: boolean) => Promise<void>;
}) {
  const range = popupRange(closure);
  const [value, setValue] = useState<PopupValue>(() =>
    range ? { on: true, start: range.start, end: range.end, touched: true } : { ...defaultPopup(closure.start, closure.end), on: false },
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    if (!popupValid(value)) return;
    setBusy(true);
    setError('');
    try {
      await updateDoc(
        doc(firebase().db, 'closures', closure.id),
        value.on
          ? { popupStart: value.start, popupEnd: value.end, popupOff: deleteField() }
          : { popupOff: true, popupStart: deleteField(), popupEnd: deleteField() },
      );
      await onDone(true);
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  };

  return (
    <div className="mt-4 rounded-2xl border border-line bg-paper p-4 md:p-5">
      <PopupFields idPrefix={`edit-${closure.id}`} value={value} onChange={setValue} closure={closure} otherClosures={others} />
      {error && (
        <p role="alert" className="mt-3 font-semibold">
          {error}
        </p>
      )}
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={() => onDone(false)} className={secondary}>
          취소
        </button>
        <button type="button" onClick={save} disabled={busy || !popupValid(value)} className={`${primary} flex-1`}>
          {busy ? '저장 중…' : '팝업 수정'}
        </button>
      </div>
    </div>
  );
}
