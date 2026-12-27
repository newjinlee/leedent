'use client';

import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';
import { addDoc, collection, deleteDoc, deleteField, doc, getDocs, orderBy, query, serverTimestamp, updateDoc } from 'firebase/firestore';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { refreshSite } from '@/app/admin/actions';
import { CLOSURE_REASONS, popupRange, type Closure } from '@/lib/closures';
import { addMonths, dayInfo, groupRuns, type DayInfo } from '@/lib/closure-calendar';
import type { DayHours } from '@/data/clinic';
import { daysInclusive, formatRange, isYmd, kstDate } from '@/lib/dates';
import MonthCalendar, { CalendarLegend } from '@/components/common/MonthCalendar';
import { addDays } from '@/lib/dates';
import { toDayHours, type ScheduleRules, type SiteContent } from '@/lib/site-content';
import ScheduleSettings from './ScheduleSettings';
import { loadSite, updateSite } from './site-doc';
import { firebase, firebaseConfigured } from '@/lib/firebase-client';
import { adminMessage, inputCls, primaryCls, secondaryCls } from './admin-ui';
import ContentEditor from './ContentEditor';
import PhotoManager from './PhotoManager';
import PopupFields, { defaultPopup, popupFields, popupValid, type PopupValue } from './PopupFields';

const input = inputCls;
const primary = primaryCls;
const secondary = secondaryCls;
const message = adminMessage;

/** 원장님 관리 화면: 로그인 → [휴진 관리 | 문구 수정 | 사진] */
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
      <p className="mt-2 text-body text-ink-muted">로그인하면 휴진 등록, 홈페이지 문구 수정, 사진 올리기를 할 수 있습니다.</p>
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
      {tab === 'content' && <ContentEditor user={user} />}
      {tab === 'photos' && <PhotoManager user={user} />}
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
      <ClosureForm
        user={user}
        items={items ?? []}
        rows={rows}
        schedule={site.schedule}
        onSaved={changed}
        onScheduleSaved={setSite}
        onPick={(c) => setFocus((f) => ({ id: c.id, n: (f?.n ?? 0) + 1 }))}
      />
      {loadError && (
        <p role="alert" className="mt-6 rounded-xl bg-brand-soft px-4 py-3 font-semibold">
          {loadError}
        </p>
      )}
      <ClosureList items={items} onDeleted={changed} focus={focus} />
      <ScheduleSettings user={user} site={site} onSaved={setSite} />
    </div>
  );
}

/** 달력 칸 버튼 (이전·다음 달) */
const navBtn =
  'inline-flex size-12 items-center justify-center rounded-xl border border-line bg-surface text-[1.25rem] font-bold hover:border-ink disabled:opacity-30';

/**
 * 휴진 등록: 달력에서 날짜를 눌러 고르고 → 사유 → 팝업 설정 → 저장.
 * - 목·일·공휴일은 원래 쉬는 날이라 회색으로 자동 표시되고 고를 필요가 없어요
 * - 고른 날 사이에 원래 쉬는 날만 끼어 있으면 한 건으로 이어서 저장해요 (예: 토 + 월 → 토~월)
 * - 이미 등록된 휴진(색칠된 날)을 누르면 아래 목록에서 그 휴진을 찾아 줘요
 */
function ClosureForm({
  user,
  items,
  rows,
  schedule: savedSchedule,
  onSaved,
  onScheduleSaved,
  onPick,
}: {
  user: User;
  items: Closure[];
  rows: DayHours[];
  schedule: ScheduleRules;
  onSaved: () => Promise<void>;
  onScheduleSaved: (next: SiteContent) => void;
  onPick: (c: Closure) => void;
}) {
  const today = kstDate();
  const thisMonth = today.slice(0, 7);
  const [ym, setYm] = useState(thisMonth);
  /** closure: 휴진 등록(팝업 공지) / change: 날짜별로 진료 ↔ 휴진 바꾸기 */
  const [mode, setMode] = useState<'closure' | 'change'>('closure');
  /** 날짜별로 바꾸기: 아직 저장 안 한 것. null 은 '원래대로' */
  const [pending, setPending] = useState<Record<string, 'open' | 'closed' | null>>({});
  const [changeBusy, setChangeBusy] = useState(false);
  const [changeStatus, setChangeStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const schedule = useMemo<ScheduleRules>(() => {
    const overrides = { ...savedSchedule.overrides };
    for (const [d, v] of Object.entries(pending)) {
      if (v) overrides[d] = v;
      else delete overrides[d];
    }
    return { ...savedSchedule, overrides };
  }, [savedSchedule, pending]);
  const pendingDays = Object.keys(pending).sort();
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [reason, setReason] = useState<string>(CLOSURE_REASONS[0]);
  const [custom, setCustom] = useState('');
  const [note, setNote] = useState('');
  const [popup, setPopup] = useState<PopupValue>(() => defaultPopup(today, today));
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const runs = useMemo(() => groupRuns(selected, items, rows, schedule), [selected, items, rows, schedule]);
  const span = runs.length ? { start: runs[0].start, end: runs[runs.length - 1].end } : null;

  /** 날짜를 바꾸면, 팝업 기간을 직접 고치지 않았을 때만 기본값(2주 전 ~ 마지막 날)으로 따라가요 */
  const applySelection = (next: Set<string>) => {
    setSelected(next);
    setStatus(null);
    const r = groupRuns(next, items, rows, schedule);
    if (r.length && !popup.touched) setPopup({ ...defaultPopup(r[0].start, r[r.length - 1].end), on: popup.on });
  };

  /** 날짜별로 바꾸기: 진료일 ↔ 휴진일. 원래 상태로 돌아오면 바꾼 기록을 지워요 */
  const toggleDay = (d: string, info: DayInfo) => {
    const without = { ...schedule, overrides: { ...schedule.overrides } };
    delete without.overrides[d];
    const baseOpen = dayInfo(d, items, rows, without).kind === 'open';
    const wantOpen = info.kind !== 'open';
    const value = wantOpen === baseOpen ? undefined : wantOpen ? 'open' : 'closed';
    setChangeStatus(null);
    setPending((p) => {
      const next = { ...p };
      if (value === savedSchedule.overrides[d]) delete next[d];
      else next[d] = value ?? null;
      return next;
    });
  };

  const saveChanges = async () => {
    setChangeBusy(true);
    setChangeStatus(null);
    try {
      const cutoff = addDays(today, -7);
      const next = await updateSite(user, (c) => {
        for (const [d, v] of Object.entries(pending)) {
          if (v) c.schedule.overrides[d] = v;
          else delete c.schedule.overrides[d];
        }
        // 지난 날짜 기록은 정리
        for (const d of Object.keys(c.schedule.overrides)) if (d < cutoff) delete c.schedule.overrides[d];
      });
      onScheduleSaved(next);
      setPending({});
      setChangeStatus({ ok: true, text: '저장했습니다. 1분 안에 사이트에 반영됩니다.' });
    } catch (err) {
      setChangeStatus({ ok: false, text: message(err) });
    } finally {
      setChangeBusy(false);
    }
  };

  const clickDay = (d: string, info: DayInfo) => {
    if (info.kind === 'closure') {
      onPick(info.closure);
      return;
    }
    if (mode === 'change') {
      toggleDay(d, info);
      return;
    }
    const next = new Set(selected);
    if (next.has(d)) next.delete(d);
    else next.add(d);
    applySelection(next);
  };

  const finalReason = reason === '직접 입력' ? custom.trim() : reason;
  const valid =
    runs.length > 0 && finalReason.length > 0 && finalReason.length <= 30 && note.length <= 200 && popupValid(popup);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    setStatus(null);
    try {
      for (const r of runs) {
        // 팝업 기간을 직접 정했으면 모든 건에 같게, 아니면 건마다 기본값
        const p = popup.on && !popup.touched ? { ...defaultPopup(r.start, r.end), on: true } : popup;
        await addDoc(collection(firebase().db, 'closures'), {
          start: r.start,
          end: r.end,
          reason: finalReason,
          ...(note.trim() ? { note: note.trim() } : {}),
          ...popupFields(p),
          createdAt: serverTimestamp(),
          updatedBy: user.email ?? '',
        });
      }
      setStatus({
        ok: true,
        text: `저장했습니다. ${runs.map((r) => formatRange(r.start, r.end)).join(', ')} 휴진이 사이트에 곧 표시됩니다.`,
      });
      setSelected(new Set());
      setNote('');
      setPopup(defaultPopup(today, today));
      await onSaved();
    } catch (err) {
      setStatus({ ok: false, text: message(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} aria-labelledby="new-closure" className="mt-8 rounded-[1.75rem] border border-line bg-surface p-4 sm:p-6 md:p-8">
      <h2 id="new-closure" className="text-h3 font-bold">
        휴진 달력
      </h2>

      <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-line bg-paper p-1.5">
        {(
          [
            ['closure', '휴진 등록'],
            ['change', '날짜별로 바꾸기'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={mode === id}
            onClick={() => setMode(id)}
            className="min-h-12 rounded-xl text-[1rem] font-semibold text-ink-muted aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-sm"
          >
            {label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-[1rem] text-ink-muted">
        {mode === 'closure'
          ? '휴가·학회처럼 공지할 휴진을 달력에서 눌러 고르세요. 다시 누르면 취소됩니다. 정기 휴진일과 공휴일은 회색으로 자동 표시돼요.'
          : '이 날만 다르게 하고 싶을 때 쓰세요. 누를 때마다 진료 ↔ 휴진이 바뀝니다 (팝업은 뜨지 않아요). 예: 공휴일 있는 주지만 목요일은 쉬기, 원래 쉬는 목요일에 진료하기.'}
      </p>

      <div className="mt-5">
        <MonthCalendar
          ym={ym}
          size="lg"
          closures={items}
          today={today}
          selected={selected}
          onDayClick={clickDay}
          rows={rows}
          schedule={schedule}
          disabled={(d, info) => d < today || (mode === 'closure' && (info.kind === 'holiday' || info.kind === 'regular'))}
          caption="휴진 날짜 고르기"
          nav={{
            prev: (
              <button
                type="button"
                aria-label="이전 달"
                disabled={ym <= thisMonth}
                onClick={() => setYm(addMonths(ym, -1))}
                className={navBtn}
              >
                ‹
              </button>
            ),
            next: (
              <button
                type="button"
                aria-label="다음 달"
                disabled={ym >= addMonths(thisMonth, 12)}
                onClick={() => setYm(addMonths(ym, 1))}
                className={navBtn}
              >
                ›
              </button>
            ),
          }}
        />
        <div className="mt-3">
          <CalendarLegend size="lg" withSelected />
        </div>
        <p className="mt-2 text-[0.875rem] text-ink-muted">색칠된 날(이미 등록한 휴진)을 누르면 아래 목록에서 바로 찾아 드려요.</p>
      </div>

      {mode === 'change' ? (
        <div className="mt-6">
          {pendingDays.length > 0 ? (
            <div className="rounded-xl bg-paper px-4 py-3 text-[1rem]">
              <p className="font-semibold">저장 안 한 변경 {pendingDays.length}일</p>
              <ul className="mt-1 space-y-0.5">
                {pendingDays.map((d) => {
                  const now = dayInfo(d, items, rows, schedule);
                  return (
                    <li key={d}>
                      <strong className="font-semibold">{formatRange(d, d)}</strong> → {now.kind === 'open' ? '진료' : '휴진'}
                      {pending[d] === null && <span className="text-ink-muted"> (원래대로)</span>}
                    </li>
                  );
                })}
              </ul>
              <button type="button" onClick={() => setPending({})} className="mt-2 text-[0.9375rem] font-semibold underline underline-offset-4">
                변경 취소
              </button>
            </div>
          ) : (
            <p className="rounded-xl bg-paper px-4 py-3 text-[1rem] text-ink-muted">바꿀 날짜를 달력에서 눌러 주세요.</p>
          )}
          {Object.keys(savedSchedule.overrides).some((d) => d >= today) && (
            <p className="mt-3 text-[0.9375rem] text-ink-muted">
              점선 칸은 날짜만 바꾼 날이에요. 다시 누르면 원래대로 돌아갑니다.
            </p>
          )}
          {changeStatus && (
            <p role="status" className={`mt-4 rounded-xl px-4 py-3 font-semibold ${changeStatus.ok ? 'bg-brand-soft' : 'border border-ink'}`}>
              {changeStatus.text}
            </p>
          )}
          <button
            type="button"
            onClick={saveChanges}
            disabled={!pendingDays.length || changeBusy}
            className={`${primary} mt-6 w-full`}
          >
            {changeBusy ? '저장 중…' : pendingDays.length ? `바꾼 날 ${pendingDays.length}일 저장` : '바꾼 날 없음'}
          </button>
        </div>
      ) : (
        <>

      {runs.length > 0 ? (
        <div className="mt-6 rounded-xl bg-paper px-4 py-3 text-[1rem]">
          <p className="font-semibold">고른 휴진</p>
          <ul className="mt-1 space-y-0.5">
            {runs.map((r) => (
              <li key={r.start}>
                <strong className="font-semibold">{formatRange(r.start, r.end)}</strong> · {daysInclusive(r.start, r.end)}일
              </li>
            ))}
          </ul>
          {runs.length > 1 && <p className="mt-1 text-caption text-ink-muted">떨어진 날짜라 휴진 {runs.length}건으로 나눠 저장됩니다.</p>}
          <button type="button" onClick={() => applySelection(new Set())} className="mt-2 text-[0.9375rem] font-semibold underline underline-offset-4">
            고른 날짜 모두 지우기
          </button>
        </div>
      ) : (
        <p className="mt-6 rounded-xl bg-paper px-4 py-3 text-[1rem] text-ink-muted">아직 고른 날짜가 없습니다.</p>
      )}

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

      {span && (
        <div className="mt-8 border-t border-line pt-6">
          <PopupFields
            idPrefix="new"
            value={popup}
            onChange={setPopup}
            closure={{ start: span.start, end: span.end, reason: finalReason || '임시', note: note.trim() || undefined }}
            otherClosures={items}
          />
        </div>
      )}

      {status && (
        <p role="status" className={`mt-6 rounded-xl px-4 py-3 font-semibold ${status.ok ? 'bg-brand-soft' : 'border border-ink'}`}>
          {status.text}
        </p>
      )}
      <button type="submit" disabled={!valid || busy} className={`${primary} mt-6 w-full`}>
        {busy ? '저장 중…' : runs.length > 1 ? `휴진 ${runs.length}건 저장` : '휴진 저장'}
      </button>
        </>
      )}
    </form>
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
                팝업 기간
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
          {busy ? '저장 중…' : '팝업 기간 저장'}
        </button>
      </div>
    </div>
  );
}
