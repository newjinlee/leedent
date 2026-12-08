'use client';

import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';
import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { refreshSite } from '@/app/admin/actions';
import { CLOSURE_REASONS, type Closure } from '@/lib/closures';
import { daysInclusive, formatRange, isYmd, kstDate } from '@/lib/dates';
import { firebase, firebaseConfigured } from '@/lib/firebase-client';
import { adminMessage, inputCls, primaryCls, secondaryCls } from './admin-ui';
import ContentEditor from './ContentEditor';

const input = inputCls;
const primary = primaryCls;
const secondary = secondaryCls;
const message = adminMessage;

/** 원장님 관리 화면: 로그인 → [휴진 관리 | 문구 수정] */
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
  if (!user) return <Login />;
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
      <p className="mt-2 text-body text-ink-muted">로그인하면 휴진을 등록하고 홈페이지 문구를 고칠 수 있습니다.</p>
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
  { id: 'closures', label: '휴진 관리' },
  { id: 'content', label: '문구 수정' },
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
      <div className="mt-6 grid grid-cols-2 gap-2 rounded-2xl border border-line bg-surface p-1.5">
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

      {tab === 'closures' ? <ClosuresPanel user={user} /> : <ContentEditor user={user} />}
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

  return (
    <div>
      <ClosureForm user={user} onSaved={changed} />
      {loadError && (
        <p role="alert" className="mt-6 rounded-xl bg-brand-soft px-4 py-3 font-semibold">
          {loadError}
        </p>
      )}
      <ClosureList items={items} onDeleted={changed} />
    </div>
  );
}

function ClosureForm({ user, onSaved }: { user: User; onSaved: () => Promise<void> }) {
  const today = kstDate();
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const [reason, setReason] = useState<string>(CLOSURE_REASONS[0]);
  const [custom, setCustom] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const finalReason = reason === '직접 입력' ? custom.trim() : reason;
  const valid = isYmd(start) && isYmd(end) && end >= start && finalReason.length > 0 && finalReason.length <= 30 && note.length <= 200;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    setStatus(null);
    try {
      await addDoc(collection(firebase().db, 'closures'), {
        start,
        end,
        reason: finalReason,
        ...(note.trim() ? { note: note.trim() } : {}),
        createdAt: serverTimestamp(),
        updatedBy: user.email ?? '',
      });
      setStatus({ ok: true, text: `저장했습니다. ${formatRange(start, end)} 휴진이 사이트에 곧 표시됩니다.` });
      setNote('');
      await onSaved();
    } catch (err) {
      setStatus({ ok: false, text: message(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} aria-labelledby="new-closure" className="mt-8 rounded-[1.75rem] border border-line bg-surface p-6 md:p-8">
      <h2 id="new-closure" className="text-h3 font-bold">
        휴진 등록
      </h2>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <label className="block text-[1rem] font-semibold">
          시작일
          <input
            type="date"
            required
            value={start}
            onChange={(e) => {
              setStart(e.target.value);
              if (end < e.target.value) setEnd(e.target.value);
            }}
            className={input}
          />
        </label>
        <label className="block text-[1rem] font-semibold">
          마지막 날
          <input type="date" required min={start} value={end} onChange={(e) => setEnd(e.target.value)} className={input} />
        </label>
      </div>

      <fieldset className="mt-6">
        <legend className="text-[1rem] font-semibold">사유</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {[...CLOSURE_REASONS, '직접 입력'].map((r) => (
            <label
              key={r}
              className="inline-flex min-h-12 cursor-pointer items-center rounded-full border border-line bg-paper px-4 text-[1rem] has-[:checked]:border-brand has-[:checked]:bg-brand has-[:checked]:text-on-brand has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-deep"
            >
              <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="sr-only" />
              {r}
            </label>
          ))}
        </div>
        {reason === '직접 입력' && (
          <label className="mt-3 block text-[0.9375rem] font-semibold">
            사유 (30자 이내)
            <input type="text" maxLength={30} value={custom} onChange={(e) => setCustom(e.target.value)} className={input} />
          </label>
        )}
      </fieldset>

      <label className="mt-6 block text-[1rem] font-semibold">
        덧붙일 말 <span className="font-normal text-ink-muted">(선택, 200자 이내)</span>
        <textarea
          rows={2}
          maxLength={200}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="예: 12월 29일부터 정상 진료합니다."
          className={`${input} py-3`}
        />
      </label>

      {valid && (
        <p className="mt-6 rounded-xl bg-paper px-4 py-3 text-[1rem]">
          <strong className="font-semibold">{formatRange(start, end)}</strong> · {daysInclusive(start, end)}일 · {finalReason}
          {start < today && <span className="block text-caption text-ink-muted">지난 날짜가 포함되어 있습니다.</span>}
        </p>
      )}
      {status && (
        <p role="status" className={`mt-4 rounded-xl px-4 py-3 font-semibold ${status.ok ? 'bg-brand-soft' : 'border border-ink'}`}>
          {status.text}
        </p>
      )}
      <button type="submit" disabled={!valid || busy} className={`${primary} mt-6 w-full`}>
        {busy ? '저장 중…' : '휴진 저장'}
      </button>
    </form>
  );
}

function ClosureList({ items, onDeleted }: { items: Closure[] | null; onDeleted: () => Promise<void> }) {
  const today = kstDate();
  const [confirmId, setConfirmId] = useState<string | null>(null);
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

  const row = (c: Closure) => (
    <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-4">
      <span>
        <strong className="block text-[1.0625rem] font-semibold">{formatRange(c.start, c.end)}</strong>
        <span className="text-[0.9375rem] text-ink-muted">
          {c.reason}
          {c.note ? ` · ${c.note}` : ''}
        </span>
      </span>
      {confirmId === c.id ? (
        <span className="flex gap-2">
          <button type="button" onClick={() => remove(c.id)} disabled={busyId === c.id} className={`${secondary} border-ink`}>
            {busyId === c.id ? '삭제 중…' : '정말 삭제'}
          </button>
          <button type="button" onClick={() => setConfirmId(null)} className={secondary}>
            취소
          </button>
        </span>
      ) : (
        <button type="button" onClick={() => setConfirmId(c.id)} className={secondary}>
          삭제
        </button>
      )}
    </li>
  );

  return (
    <section aria-labelledby="closure-list" className="mt-8 rounded-[1.75rem] border border-line bg-surface p-6 md:p-8">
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
