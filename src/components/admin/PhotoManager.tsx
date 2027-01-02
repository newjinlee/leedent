'use client';

import type { User } from 'firebase/auth';
import { addDoc, Bytes, collection, deleteDoc, doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, rectSwappingStrategy, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import NextImage from 'next/image';
import { useCallback, useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react';
import { refreshSite } from '@/app/admin/actions';
import { firebaseProjectId } from '@/lib/closures';
import { clinic } from '@/data/clinic';
import { firebase } from '@/lib/firebase-client';
import { CAPTION_MAX, MAX_PHOTOS, photoUrl, type Photo } from '@/lib/photos';
import { adminMessage, inputCls, primaryCls, secondaryCls } from './admin-ui';
import { loadSite, updateSite } from './site-doc';
import { equipmentList, slideIds } from '@/lib/home-media';
import { equipmentDefaultBody, LIMITS, type SiteContent } from '@/lib/site-content';
import { Editable } from './content/Editable';

/**
 * 원장님 '사진' 탭: 사이트에 나오는 자리 순서대로 세 칸 (최대 10장)
 *   1 전체 사진(둘러보기 페이지): 올리기·이름표·바꾸기·지우기, ◀ ▶ 또는 끌어서 자리 옮기기
 *   2 첫 화면 슬라이드: 로비 사인월 다음에 넣을 사진을 '고르기 창'에서 눌러 넣고, ▲ ▼ 로 순서
 *   3 진료 장비(첫 화면 04): 장비마다 사진 1~2장 + 이름(대표 사진 이름표) + 설명 200자
 * - 슬라이드·장비는 content/site 에 원장님이 정한 순서 그대로 저장 (고르기 전에는 자동, src/lib/home-media.ts)
 * - 저장하면 화면 아래에 잠깐 알림이 떠요
 * - 올릴 때 휴대폰에서 자동으로 줄여요 (긴 변 1600px + 목록용 800px, 합쳐서 1MB 이하)
 * - 올린 사진이 없으면 '기본 사진 불러오기'로 코드에 있는 기본 사진(clinic.spaces)을 설명까지 그대로 옮겨 와요
 */

const FULL_MAX = 1600;
const THUMB_MAX = 800;
/** Firestore 문서 하나는 1MB 까지라서 여유를 두고 */
const FULL_BYTES = 780_000;
const THUMB_BYTES = 190_000;

type Encoded = { blob: Blob; w: number; h: number };

export async function decode(file: Blob): Promise<ImageBitmap | HTMLImageElement> {
  try {
    // 휴대폰 사진의 회전 정보(EXIF)를 반영해서 읽어요
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string, q: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, q));
}

/** 긴 변을 max 로 줄이고, 용량 한도 안에 들 때까지 화질을 조금씩 낮춰요. WebP 를 못 만드는 브라우저(일부 아이폰)는 JPEG */
export async function encode(src: ImageBitmap | HTMLImageElement, max: number, limit: number): Promise<Encoded> {
  const sw = 'naturalWidth' in src ? src.naturalWidth : src.width;
  const sh = 'naturalHeight' in src ? src.naturalHeight : src.height;
  let scale = Math.min(1, max / Math.max(sw, sh));
  for (let attempt = 0; attempt < 4; attempt++) {
    const w = Math.round(sw * scale);
    const h = Math.round(sh * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, w, h);
    for (const q of [0.82, 0.72, 0.62]) {
      let blob = await toBlob(canvas, 'image/webp', q);
      if (!blob || blob.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg', q);
      if (blob && blob.size <= limit) return { blob, w, h };
    }
    scale *= 0.8;
  }
  throw new Error('too-large');
}

/** 사진을 줄여서 저장할 그림 필드로 */
async function imageFields(file: Blob) {
  const src = await decode(file);
  const full = await encode(src, FULL_MAX, FULL_BYTES);
  const thumb = await encode(src, THUMB_MAX, THUMB_BYTES);
  if ('close' in src) src.close();
  return {
    full: Bytes.fromUint8Array(new Uint8Array(await full.blob.arrayBuffer())),
    thumb: Bytes.fromUint8Array(new Uint8Array(await thumb.blob.arrayBuffer())),
    type: full.blob.type,
    w: full.w,
    h: full.h,
  };
}

/** 사진 한 장을 줄여서 Firestore 에 저장 */
async function addPhoto(file: Blob, caption: string, order: number, user: User) {
  await addDoc(collection(firebase().db, 'photos'), {
    ...(await imageFields(file)),
    caption: caption.slice(0, CAPTION_MAX),
    order,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.email ?? '',
  });
}

/** 목록 (그림 데이터는 빼고) — 공개 읽기라 REST 로 가볍게 */
async function listPhotos(): Promise<Photo[]> {
  const key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const mask = ['caption', 'w', 'h', 'order', 'createdAt', 'updatedAt'].map((f) => `mask.fieldPaths=${f}`).join('&');
  const res = await fetch(
    `https://firestore.googleapis.com/v1/projects/${firebaseProjectId}/databases/(default)/documents/photos?pageSize=50&${mask}${key ? `&key=${key}` : ''}`,
    { cache: 'no-store' },
  );
  if (!res.ok) throw new Error('list-failed');
  type F = { stringValue?: string; integerValue?: string; doubleValue?: number; timestampValue?: string };
  const data = (await res.json()) as { documents?: { name: string; fields?: Record<string, F> }[] };
  const num = (f?: F) => Number(f?.integerValue ?? f?.doubleValue ?? 0);
  return (data.documents ?? [])
    .map((d) => {
      const f = d.fields ?? {};
      const stamp = f.updatedAt?.timestampValue ?? f.createdAt?.timestampValue ?? '0';
      return {
        id: d.name.split('/').pop()!,
        caption: f.caption?.stringValue ?? '',
        w: num(f.w),
        h: num(f.h),
        v: String(Date.parse(stamp) || 0),
        order: num(f.order),
      };
    })
    .sort((a, b) => a.order - b.order);
}


export default function PhotoManager({ user }: { user: User }) {
  const [items, setItems] = useState<Photo[] | null>(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [uploading, setUploading] = useState<{ done: number; total: number } | null>(null);
  const [dropping, setDropping] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  /** 첫 화면 슬라이드·장비 설정 (content/site) */
  const [site, setSite] = useState<SiteContent | null>(null);
  useEffect(() => {
    let alive = true;
    loadSite()
      .then((c) => alive && setSite(c))
      .catch((err) => alive && setError(adminMessage(err)));
    return () => {
      alive = false;
    };
  }, []);
  // 마우스: 조금 움직이면 끌기 시작 (이름표 누르기는 그대로) / 폰: 꾹 누르면 끌기 (밀면 화면 스크롤)
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const load = useCallback(async () => {
    try {
      setItems(await listPhotos());
      setError('');
    } catch (err) {
      setError(adminMessage(err));
      setItems([]);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(load, 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const changed = async (text: string) => {
    toast(text);
    await load();
    await refreshSite();
  };

  const count = items?.length ?? 0;
  const remaining = MAX_PHOTOS - count;
  const canAdd = !!items && remaining > 0 && !uploading;

  const upload = async (files: FileList | File[] | null) => {
    const list = [...(files ?? [])].filter((f) => f.type.startsWith('image/'));
    if (!list.length || !items) return;
    const picked = list.slice(0, remaining);
    const skipped = list.length - picked.length;
    setError('');
    setStatus('');
    setUploading({ done: 0, total: picked.length });
    let order = items.reduce((m, p) => Math.max(m, p.order), 0);
    let ok = 0;
    const failed: string[] = [];
    for (const file of picked) {
      try {
        order += 1;
        await addPhoto(file, '', order, user);
        ok += 1;
      } catch (err) {
        failed.push(file.name);
        if (err instanceof Error && err.message !== 'too-large') setError(adminMessage(err));
      }
      setUploading((u) => (u ? { ...u, done: u.done + 1 } : u));
    }
    setUploading(null);
    if (fileRef.current) fileRef.current.value = '';
    const parts = [`${ok}장 올렸습니다. 사진 아래 이름표를 눌러 이름을 적어 주세요.`];
    if (failed.length) parts.push(`${failed.length}장은 올리지 못했습니다. 다른 사진으로 다시 해 주세요.`);
    if (skipped > 0) parts.push(`최대 ${MAX_PHOTOS}장이라 ${skipped}장은 빼고 올렸습니다.`);
    await changed(parts.join(' '));
  };

  /** 기본 사진을 설명까지 그대로 Firestore 로 옮겨요 (올린 사진이 하나도 없을 때만) */
  const importDefaults = async () => {
    if (!items || items.length) return;
    const list = clinic.spaces.slice(0, MAX_PHOTOS);
    setError('');
    setStatus('');
    setUploading({ done: 0, total: list.length });
    let ok = 0;
    for (const [i, s] of list.entries()) {
      try {
        const res = await fetch(s.src);
        if (!res.ok) throw new Error('fetch-failed');
        await addPhoto(await res.blob(), s.caption, i + 1, user);
        ok += 1;
      } catch (err) {
        setError(adminMessage(err));
      }
      setUploading((u) => (u ? { ...u, done: u.done + 1 } : u));
    }
    setUploading(null);
    await changed(`기본 사진 ${ok}장을 불러왔습니다. 이제 여기서 바로 지우거나 순서를 바꿀 수 있어요.`);
  };

  /** from 번째 사진과 to 번째 사진의 자리를 바꾸고, 순서를 1, 2, 3 … 으로 다시 저장 */
  const reorder = async (from: number, to: number) => {
    if (!items || from === to || to < 0 || to >= items.length) return;
    const next = [...items];
    [next[from], next[to]] = [next[to], next[from]];
    setItems(next.map((p, i) => ({ ...p, order: i + 1 })));
    try {
      const batch = writeBatch(firebase().db);
      next.forEach((p, i) => {
        if (p.order !== i + 1) batch.update(doc(firebase().db, 'photos', p.id), { order: i + 1 });
      });
      await batch.commit();
      await changed(to === 0 ? '대표 사진(1번)을 바꿨습니다.' : '순서를 바꿨습니다.');
    } catch (err) {
      setError(adminMessage(err));
      await load();
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDropping(false);
    if (e.dataTransfer.files.length && canAdd) upload(e.dataTransfer.files);
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!items || !over || active.id === over.id) return;
    reorder(
      items.findIndex((p) => p.id === active.id),
      items.findIndex((p) => p.id === over.id),
    );
  };

  // 사진마다 역할: 첫 화면 슬라이드 / 진료 장비 / 둘러보기에만. 고르기 전에는 자동 규칙(home-media.ts)
  const pics = (items ?? []).map((p) => ({ id: p.id, caption: p.caption }));
  const slides = site ? slideIds(site, pics) : [];
  const equip = site ? equipmentList(site, pics) : [];
  const bodyOf = new Map((site?.equipment ?? []).map((e) => [e.photoId, e.body]));
  const photoOf = new Map((items ?? []).map((p) => [p.id, p]));
  /** 사진이 어디에 쓰이는지 (사진 칸의 표시용) */
  const usage = (id: string) => {
    const s = slides.indexOf(id);
    if (s >= 0) return `첫 화면 ${s + 2}번째`;
    const e = equip.find((x) => x.photoIds.includes(id));
    if (e) return `장비 · ${e.name || '이름 없음'}`;
    return '';
  };
  /** 슬라이드·장비에 아직 안 쓴 사진 (고르기 창 후보) */
  const freePhotos = (items ?? []).filter((p) => !usage(p.id));
  const [roleBusy, setRoleBusy] = useState(false);
  /** 고르기 창: 무엇을 하려고 여는지 */
  const [picker, setPicker] = useState<null | { kind: 'slide' } | { kind: 'equip' } | { kind: 'more'; of: string }>(null);

  type Equip = { photoId: string; more: string[]; body: string };
  /** 슬라이드·장비 저장 (원장님이 정한 순서 그대로) */
  const saveRoles = async (nextSlides: string[], nextEquip: Equip[], text: string) => {
    setRoleBusy(true);
    setError('');
    try {
      const after = await updateSite(user, (c) => {
        c.heroSlides = nextSlides;
        c.equipment = nextEquip;
      });
      setSite(after);
      toast(text);
    } catch (err) {
      setError(adminMessage(err));
    } finally {
      setRoleBusy(false);
    }
  };

  const currentEquip = (): Equip[] => equip.map((e) => ({ photoId: e.photoId, more: e.more, body: bodyOf.get(e.photoId) ?? '' }));
  const move = <T,>(list: T[], i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= list.length) return list;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  };

  const addSlide = (id: string) => {
    if (slides.length >= LIMITS.heroSlides) return setError(`첫 화면 슬라이드는 로비 사인월 다음에 ${LIMITS.heroSlides}장까지예요. 한 장을 먼저 빼 주세요.`);
    return saveRoles([...slides, id], currentEquip(), '첫 화면 슬라이드에 넣었습니다. 1분 안에 반영됩니다.');
  };
  const addEquip = (id: string) => {
    if (equip.length >= LIMITS.equipment) return setError(`진료 장비는 ${LIMITS.equipment}개까지예요.`);
    return saveRoles(slides, [...currentEquip(), { photoId: id, more: [], body: '' }], '장비를 추가했습니다. 장비 이름을 적어 주세요.');
  };
  const addMore = (of: string, id: string) =>
    saveRoles(slides, currentEquip().map((e) => (e.photoId === of ? { ...e, more: [id] } : e)), '장비 사진을 한 장 더 넣었습니다. 1분 안에 반영됩니다.');

  const pick = (id: string) => {
    const p = picker;
    setPicker(null);
    if (!p) return;
    if (p.kind === 'slide') return addSlide(id);
    if (p.kind === 'equip') return addEquip(id);
    return addMore(p.of, id);
  };

  const saveBody = (id: string, body: string) => {
    const v = body.trim().slice(0, LIMITS.equipmentBody);
    if ((bodyOf.get(id) ?? '') === v) return;
    return saveRoles(slides, currentEquip().map((e) => (e.photoId === id ? { ...e, body: v } : e)), '장비 설명을 저장했습니다. 1분 안에 반영됩니다.');
  };

  /** 장비 이름 = 대표 사진의 이름표 */
  const saveName = async (id: string, name: string) => {
    const v = name.trim().slice(0, CAPTION_MAX);
    if ((photoOf.get(id)?.caption ?? '') === v) return;
    setRoleBusy(true);
    try {
      await updateDoc(doc(firebase().db, 'photos', id), { caption: v });
      await changed('장비 이름을 저장했습니다. 1분 안에 반영됩니다.');
    } catch (err) {
      setError(adminMessage(err));
    } finally {
      setRoleBusy(false);
    }
  };

  const [toastText, setToastText] = useState('');
  const toastTimer = useRef<number | undefined>(undefined);
  /** 저장 결과를 화면 아래에 잠깐 (위쪽 안내는 스크롤하면 안 보여서) */
  const toast = (text: string) => {
    setStatus(text);
    setToastText(text);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastText(''), 4000);
  };

  const smallBtn =
    'inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-line bg-surface px-3 text-[0.9375rem] font-semibold hover:border-ink disabled:opacity-35';
  const thumb = (id: string, cls = 'h-14 w-[4.5rem] sm:h-16 sm:w-20') => {
    const p = photoOf.get(id);
    return p ? (
      // eslint-disable-next-line @next/next/no-img-element -- 관리 화면 미리보기
      <img src={photoUrl(p, 'thumb')} alt="" className={`shrink-0 rounded-lg object-cover ${cls}`} />
    ) : null;
  };
  const sectionCls = 'mt-5 rounded-[1.75rem] border border-line bg-surface p-4 sm:p-6';
  const stepCls = 'inline-flex size-7 items-center justify-center rounded-full bg-brand text-[0.875rem] font-bold text-on-brand';

  /** 사진 칸 아래: 어디에 쓰이는지 + 앞/뒤로 옮기기 (끌기가 어려울 때) */
  const footer = (p: Photo, i: number) => {
    const u = usage(p.id);
    return (
      <div>
        <p className={`text-[0.8125rem] leading-snug font-semibold ${u ? 'text-brand' : 'text-ink-muted'}`}>{u ? `✓ ${u}` : '둘러보기에만 나와요'}</p>
        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
          <button type="button" aria-label={`${i + 1}번 사진 앞으로`} disabled={i === 0} onClick={() => reorder(i, i - 1)} className={`${smallBtn} px-1 text-[0.875rem] whitespace-nowrap`}>
            ◀ 앞으로
          </button>
          <button
            type="button"
            aria-label={`${i + 1}번 사진 뒤로`}
            disabled={i === (items?.length ?? 0) - 1}
            onClick={() => reorder(i, i + 1)}
            className={`${smallBtn} px-1 text-[0.875rem] whitespace-nowrap`}
          >
            뒤로 ▶
          </button>
        </div>
      </div>
    );
  };

  const tile = (p: Photo, i: number, cls: string) => (
    <PhotoTile key={p.id} photo={p} index={i} className={cls} onChanged={changed} onError={setError} footer={footer(p, i)} />
  );

  const pending = uploading ? Array.from({ length: uploading.total - uploading.done }, (_, k) => k) : [];
  const addTile = (cls: string) =>
    canAdd ? (
      <label
        htmlFor="photo-file"
        className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-line bg-surface text-ink-muted hover:border-ink hover:text-ink ${cls}`}
      >
        <span aria-hidden="true" className="text-[2rem] leading-none">
          +
        </span>
        <span className="text-[1rem] font-semibold">사진 추가</span>
      </label>
    ) : null;


  return (
    <div className="mt-8" onDragOver={(e) => e.dataTransfer.types.includes('Files') && (e.preventDefault(), setDropping(true))} onDragLeave={() => setDropping(false)} onDrop={onDrop}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-h3 font-bold">
            사진 <span className="tabular text-ink-muted">{count}/{MAX_PHOTOS}장</span>
          </h2>
          <p className="mt-1 text-[0.9375rem] text-ink-muted">
            ① 사진을 올리고 → ② 첫 화면 슬라이드, ③ 진료 장비에 골라 넣어요. 환자분 얼굴이 나온 사진은 올리지 마세요.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/about/gallery"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center rounded-xl border border-line bg-surface px-4 text-[0.9375rem] font-semibold hover:border-ink"
          >
            실제 페이지 열기 ↗<span className="sr-only">(새 창)</span>
          </a>
          <label htmlFor="photo-file" aria-disabled={!canAdd} className={`${primaryCls} cursor-pointer aria-disabled:cursor-not-allowed aria-disabled:opacity-50`}>
            {uploading ? `올리는 중… ${uploading.done}/${uploading.total}` : remaining > 0 ? '사진 올리기' : `${MAX_PHOTOS}장이 다 찼어요`}
          </label>
        </div>
      </div>
      <nav aria-label="사진 관리 바로가기" className="mt-4 grid grid-cols-3 gap-2">
        {[
          ['#photo-all', '1 전체 사진'],
          ['#photo-slides', '2 첫 화면'],
          ['#photo-equipment', '3 진료 장비'],
        ].map(([href, label]) => (
          <a key={href} href={href} className="inline-flex min-h-12 items-center justify-center rounded-xl border border-line bg-surface px-2 text-[0.9375rem] font-semibold hover:border-ink">
            {label}
          </a>
        ))}
      </nav>
      <input
        ref={fileRef}
        id="photo-file"
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        disabled={!canAdd}
        onChange={(e) => upload(e.target.files)}
      />

      {status && (
        <p role="status" className="mt-4 rounded-xl bg-brand-soft px-4 py-3 font-semibold">
          {status}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-ink px-4 py-3 font-semibold">
          {error}
        </p>
      )}

      <div
        id="photo-all"
        className={`@container relative mt-5 scroll-mt-24 rounded-[1.75rem] border bg-surface p-4 transition-colors sm:p-6 @3xl:p-8 ${
          dropping ? 'border-2 border-dashed border-ink bg-brand-soft' : 'border-line'
        }`}
      >
        {dropping && (
          <p className="pointer-events-none absolute inset-x-0 top-3 z-10 text-center text-[1rem] font-bold">여기에 놓으면 올라가요</p>
        )}

        {items === null ? (
          <p className="text-ink-muted">사진 불러오는 중…</p>
        ) : items.length === 0 && !uploading ? (
          <Defaults onImport={importDefaults} />
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={items.map((p) => p.id)} strategy={rectSwappingStrategy}>
            <h3 className="flex items-center gap-2 text-[1.1875rem] font-bold">
              <span className={stepCls}>1</span> 전체 사진 (둘러보기 페이지)
            </h3>
            <p className="mt-1 text-[0.9375rem] text-ink-muted">
              올린 사진은 모두 둘러보기 페이지에 이 순서로 나와요. 이름표를 눌러 이름을 고치고, ◀ ▶ 로 자리를 옮겨요.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-5 @3xl:grid-cols-3 @3xl:gap-x-4">
              {items.map((p, i) => tile(p, i, ''))}
              {pending.map((k) => (
                <PendingTile key={`p${k}`} className="aspect-[4/3]" />
              ))}
              {addTile('aspect-[4/3]')}
            </div>
            </SortableContext>
          </DndContext>
        )}
      </div>
      <p className="mt-3 text-[0.875rem] text-ink-muted">
        가로로 찍은 사진이 잘 어울려요. 올릴 때 자동으로 줄여서 크기는 신경 쓰지 않아도 돼요.
        <span className="hidden lg:inline"> 사진 파일을 이 칸에 끌어다 놓아도 올라가요.</span>
      </p>

      {/* ② 첫 화면 슬라이드 */}
      <section id="photo-slides" aria-labelledby="photo-slides-title" className={`${sectionCls} scroll-mt-24`}>
        <h3 id="photo-slides-title" className="flex items-center gap-2 text-[1.1875rem] font-bold">
          <span className={stepCls}>2</span> 첫 화면 슬라이드
        </h3>
        <p className="mt-1 text-[0.9375rem] text-ink-muted">
          사이트 맨 위 사진이 6초마다 이 순서로 넘어가요. 로비 사인월 다음에 {LIMITS.heroSlides}장까지 넣을 수 있어요.
        </p>
        {site && site.heroSlides === null && (
          <p className="mt-2 rounded-xl bg-brand-soft px-3 py-2 text-[0.875rem]">아직 고르지 않아서 자동으로 골라져 있어요. 하나라도 바꾸면 그때부터 원장님이 정한 대로 나와요.</p>
        )}
        <ol className="mt-4 space-y-2">
          <li className="flex items-center gap-3 rounded-2xl border border-line p-2.5 opacity-80">
            {/* eslint-disable-next-line @next/next/no-img-element -- 관리 화면 미리보기 */}
            <img src="/images/lobby-sign.jpg" alt="" className="h-14 w-[4.5rem] shrink-0 rounded-lg object-cover sm:h-16 sm:w-20" />
            <span className="tabular w-5 text-center font-bold">1</span>
            <span className="min-w-0 flex-1 font-semibold">로비 사인월 <span className="font-normal text-ink-muted">(항상 첫 장)</span></span>
          </li>
          {slides.map((id, i) => (
            <li key={id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-line p-2.5">
              {thumb(id)}
              <span className="tabular w-5 text-center font-bold">{i + 2}</span>
              <span className="min-w-[6rem] flex-1 font-semibold break-keep">{photoOf.get(id)?.caption || '이름 없는 사진'}</span>
              <div className="ml-auto flex shrink-0 gap-1">
                <button type="button" aria-label="앞으로" disabled={roleBusy || i === 0} onClick={() => saveRoles(move(slides, i, -1), currentEquip(), '순서를 바꿨습니다.')} className={smallBtn}>
                  ▲
                </button>
                <button type="button" aria-label="뒤로" disabled={roleBusy || i === slides.length - 1} onClick={() => saveRoles(move(slides, i, 1), currentEquip(), '순서를 바꿨습니다.')} className={smallBtn}>
                  ▼
                </button>
                <button type="button" disabled={roleBusy} onClick={() => saveRoles(slides.filter((x) => x !== id), currentEquip(), '슬라이드에서 뺐습니다. 사진은 그대로 있어요.')} className={smallBtn}>
                  빼기
                </button>
              </div>
            </li>
          ))}
        </ol>
        <button
          type="button"
          disabled={!site || roleBusy || slides.length >= LIMITS.heroSlides}
          onClick={() => setPicker({ kind: 'slide' })}
          className={`${secondaryCls} mt-3 w-full`}
        >
          {slides.length >= LIMITS.heroSlides ? `${LIMITS.heroSlides}장이 다 찼어요` : '+ 슬라이드에 사진 넣기'}
        </button>
      </section>

      {/* ③ 진료 장비 */}
      <section id="photo-equipment" aria-labelledby="photo-equipment-title" className={`${sectionCls} scroll-mt-24`}>
        <h3 id="photo-equipment-title" className="flex items-center gap-2 text-[1.1875rem] font-bold">
          <span className={stepCls}>3</span> 진료 장비 (첫 화면 04)
        </h3>
        <p className="mt-1 text-[0.9375rem] text-ink-muted">장비마다 사진 {LIMITS.equipmentPhotos}장까지, 이름과 설명을 적어요. 설명을 비워 두면 흐린 글씨(예시)가 그대로 나와요.</p>
        <ul className="mt-4 space-y-4">
          {equip.map((e, i) => (
            <li key={e.photoId} className="rounded-2xl border border-line p-3 sm:p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="tabular font-bold">장비 {i + 1}</span>
                <div className="ml-auto flex gap-1">
                  <button type="button" aria-label="앞으로" disabled={roleBusy || i === 0} onClick={() => saveRoles(slides, move(currentEquip(), i, -1), '순서를 바꿨습니다.')} className={smallBtn}>
                    ▲
                  </button>
                  <button type="button" aria-label="뒤로" disabled={roleBusy || i === equip.length - 1} onClick={() => saveRoles(slides, move(currentEquip(), i, 1), '순서를 바꿨습니다.')} className={smallBtn}>
                    ▼
                  </button>
                  <button type="button" disabled={roleBusy} onClick={() => saveRoles(slides, currentEquip().filter((x) => x.photoId !== e.photoId), '장비에서 뺐습니다. 사진은 그대로 있어요.')} className={smallBtn}>
                    장비에서 빼기
                  </button>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {e.photoIds.map((id, k) => (
                  <div key={id} className="relative">
                    {thumb(id, 'aspect-[4/3] w-full')}
                    <span className="absolute top-1.5 left-1.5 rounded-full bg-brand px-2 py-0.5 text-[0.75rem] font-semibold text-on-brand">{k === 0 ? '대표' : '2번째'}</span>
                    {k > 0 && (
                      <button
                        type="button"
                        disabled={roleBusy}
                        onClick={() => saveRoles(slides, currentEquip().map((x) => (x.photoId === e.photoId ? { ...x, more: [] } : x)), '두 번째 사진을 뺐습니다.')}
                        className="absolute top-1.5 right-1.5 min-h-9 rounded-lg bg-black/60 px-2.5 text-[0.8125rem] font-semibold text-white"
                      >
                        빼기
                      </button>
                    )}
                  </div>
                ))}
                {e.photoIds.length < LIMITS.equipmentPhotos && (
                  <button
                    type="button"
                    disabled={roleBusy}
                    onClick={() => setPicker({ kind: 'more', of: e.photoId })}
                    className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-line text-[0.9375rem] font-semibold text-ink-muted hover:border-ink hover:text-ink"
                  >
                    <span aria-hidden="true" className="text-[1.5rem] leading-none">+</span>
                    사진 한 장 더
                  </button>
                )}
              </div>
              <label className="mt-3 block text-[0.9375rem] font-semibold">
                장비 이름
                <input
                  key={`n-${e.photoId}-${e.name}`}
                  defaultValue={e.name}
                  maxLength={CAPTION_MAX}
                  placeholder="예: 콘빔 CT · 덴티움 bright CT"
                  onBlur={(ev) => saveName(e.photoId, ev.target.value)}
                  onKeyDown={(ev) => ev.key === 'Enter' && ev.currentTarget.blur()}
                  className={inputCls}
                />
              </label>
              <label className="mt-3 block text-[0.9375rem] font-semibold">
                장비 설명 <span className="font-normal text-ink-muted">({LIMITS.equipmentBody}자까지, 칸 밖을 누르면 저장)</span>
                <textarea
                  key={`b-${e.photoId}-${bodyOf.get(e.photoId) ?? ''}`}
                  defaultValue={bodyOf.get(e.photoId) ?? ''}
                  maxLength={LIMITS.equipmentBody}
                  rows={4}
                  placeholder={equipmentDefaultBody(e.name) || '예: 본 뜨는 재료 없이 입안을 촬영합니다.'}
                  onBlur={(ev) => saveBody(e.photoId, ev.target.value)}
                  className={`${inputCls} py-3 leading-relaxed`}
                />
              </label>
            </li>
          ))}
        </ul>
        {!equip.length && <p className="mt-3 text-ink-muted">아직 장비가 없어요. 장비 사진을 먼저 1번 칸에 올린 뒤 아래 버튼을 눌러요.</p>}
        <button
          type="button"
          disabled={!site || roleBusy || equip.length >= LIMITS.equipment}
          onClick={() => setPicker({ kind: 'equip' })}
          className={`${secondaryCls} mt-3 w-full`}
        >
          {equip.length >= LIMITS.equipment ? `장비 ${LIMITS.equipment}개가 다 찼어요` : '+ 장비 추가하기'}
        </button>
      </section>

      {picker && (
        <PhotoPicker
          title={picker.kind === 'slide' ? '슬라이드에 넣을 사진을 누르세요' : picker.kind === 'equip' ? '장비 대표 사진을 누르세요' : '같은 장비 사진을 누르세요'}
          photos={freePhotos}
          onPick={pick}
          onClose={() => setPicker(null)}
        />
      )}

      {toastText && (
        <p role="status" className="fixed inset-x-4 bottom-6 z-50 mx-auto max-w-[28rem] rounded-2xl bg-ink px-5 py-3.5 text-center text-[1rem] font-semibold text-paper shadow-xl">
          {toastText}
        </p>
      )}
    </div>
  );
}

/** 올린 사진이 없을 때: 지금 보이는 기본 사진 + 불러오기 */
function Defaults({ onImport }: { onImport: () => void }) {
  return (
    <div>
      <p className="text-[1rem]">
        아직 올린 사진이 없어서, 지금은 <strong className="font-semibold">기본 사진 {clinic.spaces.length}장</strong>이 사이트에 보여요.
      </p>
      <div className="mt-4 grid grid-cols-3 gap-2 opacity-70 @3xl:grid-cols-5">
        {clinic.spaces.slice(0, 10).map((s) => (
          <div key={s.src} className="relative aspect-[4/3] overflow-hidden rounded-xl bg-brand-soft">
            <NextImage src={s.src} alt="" fill sizes="160px" className="object-cover" />
          </div>
        ))}
      </div>
      <button type="button" onClick={onImport} className={`${primaryCls} mt-5 w-full`}>
        기본 사진 {Math.min(clinic.spaces.length, MAX_PHOTOS)}장 불러와서 고치기
      </button>
      <p className="mt-2 text-[0.875rem] text-ink-muted">불러오면 한 장씩 지우거나 순서·이름을 바꿀 수 있어요. 새 사진만 올려도 돼요.</p>
    </div>
  );
}

function PendingTile({ className }: { className: string }) {
  return (
    <div className={`flex items-center justify-center rounded-2xl border border-line bg-brand-soft text-[0.9375rem] font-semibold text-ink-muted ${className}`}>
      <span className="animate-pulse">올리는 중…</span>
    </div>
  );
}

/** 안쪽 버튼·이름표에서는 사진 끌기를 시작하지 않아요 */
const stopDrag = {
  onPointerDown: (e: { stopPropagation: () => void }) => e.stopPropagation(),
  onTouchStart: (e: { stopPropagation: () => void }) => e.stopPropagation(),
  onKeyDown: (e: { stopPropagation: () => void }) => e.stopPropagation(),
};

function MenuButton({ children, onClick, disabled }: { children: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="min-h-11 rounded-lg bg-white/95 px-1 text-[0.875rem] font-semibold text-ink disabled:opacity-35"
    >
      {children}
    </button>
  );
}

const tool =
  'inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg bg-black/55 px-2.5 text-[0.875rem] font-semibold text-white backdrop-blur hover:bg-black/75 disabled:opacity-30';

/** 사진 한 장: 사이트와 같은 모양 + 이름표 바로 고치기 + 도구 */
function PhotoTile({
  photo,
  index,
  className,
  onChanged,
  onError,
  footer,
}: {
  photo: Photo;
  index: number;
  className: string;
  onChanged: (text: string) => Promise<void>;
  onError: (text: string) => void;
  /** 사진 아래: 첫 화면 슬라이드 · 장비 고르기 */
  footer?: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging, isOver } = useSortable({ id: photo.id });
  const [caption, setCaption] = useState(photo.caption);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  /** 폰: '⋯'를 누르면 사진 위에 큰 버튼 */
  const [menu, setMenu] = useState(false);
  const replaceRef = useRef<HTMLInputElement>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      onError(err instanceof Error && err.message === 'too-large' ? '사진이 너무 커서 줄이지 못했어요. 다른 사진으로 해 주세요.' : adminMessage(err));
    } finally {
      setBusy(false);
    }
  };

  /** 이름표: 칸을 벗어나면 자동 저장 */
  const saveCaption = () => {
    const v = caption.trim().slice(0, CAPTION_MAX);
    if (v === photo.caption) return;
    run(async () => {
      await updateDoc(doc(firebase().db, 'photos', photo.id), { caption: v });
      await onChanged(`${index + 1}번 사진 이름을 저장했습니다.`);
    });
  };

  const pickReplacement = () => replaceRef.current?.click();

  const replace = (file: File | undefined) => {
    if (!file) return;
    run(async () => {
      await updateDoc(doc(firebase().db, 'photos', photo.id), { ...(await imageFields(file)), updatedAt: serverTimestamp() });
      await onChanged(`${index + 1}번 사진을 바꿨습니다. 이름과 순서는 그대로예요.`);
    });
  };

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      aria-roledescription="끌어서 자리를 바꿀 수 있는 사진"
      aria-label={`${index + 1}번 사진${photo.caption ? ` ${photo.caption}` : ''}`}
      className={`relative touch-manipulation rounded-2xl select-none [-webkit-touch-callout:none] ${
        isDragging ? 'z-30 cursor-grabbing shadow-2xl ring-4 ring-ink' : 'cursor-grab'
      } ${isOver && !isDragging ? 'ring-4 ring-brand-deep' : ''} ${className}`}
    >
      <div className="group relative aspect-[4/3] overflow-hidden rounded-2xl bg-brand-soft">
      {/* eslint-disable-next-line @next/next/no-img-element -- 관리 화면 미리보기 */}
      <img src={photoUrl(photo, 'thumb')} alt={photo.caption || `사진 ${index + 1}`} draggable={false} className="absolute inset-0 h-full w-full object-cover saturate-[0.88]" />

      <span className="absolute top-2.5 left-2.5 rounded-full bg-brand px-2.5 py-1 text-[0.8125rem] font-semibold text-on-brand">
        {index + 1}
        {index === 0 ? ' · 대표' : ''}
      </span>

      {/* 도구: PC는 마우스를 올리면 / 폰은 '⋯' 메뉴 */}
      <button {...stopDrag} type="button" aria-label={`${index + 1}번 사진 메뉴`} aria-expanded={menu} onClick={() => setMenu(true)} className={`${tool} absolute top-2 right-2 text-[1.125rem] lg:hidden`}>
        ⋯
      </button>
      <div {...stopDrag} className="absolute top-2 right-2 hidden gap-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 lg:flex">
        <button type="button" disabled={busy} onClick={pickReplacement} className={tool}>
          바꾸기
        </button>
        <button type="button" disabled={busy} onClick={() => setConfirm(true)} className={tool}>
          지우기
        </button>
      </div>

      <input ref={replaceRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={(e) => replace(e.target.files?.[0])} />

      {menu && (
        <div className="absolute inset-0 z-20 grid grid-cols-2 content-center gap-1.5 bg-black/70 p-2 lg:hidden" {...stopDrag}>
          <MenuButton disabled={busy} onClick={() => (setMenu(false), pickReplacement())}>
            바꾸기
          </MenuButton>
          <MenuButton disabled={busy} onClick={() => (setMenu(false), setConfirm(true))}>
            지우기
          </MenuButton>
          <button type="button" onClick={() => setMenu(false)} className="col-span-2 min-h-10 rounded-lg text-[0.875rem] font-semibold text-white underline">
            닫기
          </button>
        </div>
      )}

      {/* 이름표: 사이트의 유리 이름표 자리에서 바로 고쳐요 */}
      {/* 이름 고치는 중에는 끌기·키보드 끌기가 시작되지 않게 */}
      <div className="absolute right-3 bottom-3 left-3 cursor-text" onBlur={saveCaption} {...stopDrag}>
        <span className="glass inline-block max-w-full rounded-2xl border border-white/70 px-3 py-1 text-[0.875rem] font-semibold text-ink">
          <Editable
            label={`${index + 1}번 사진 이름`}
            value={caption}
            max={CAPTION_MAX}
            allowEmpty
            placeholder="이름 적기"
            onChange={setCaption}
            onEnter={() => (document.activeElement as HTMLElement | null)?.blur()}
            className="[&_textarea]:min-w-[7rem] [&_textarea]:[field-sizing:content]"
          />
        </span>
        <span className="sr-only" aria-live="polite">
          {busy ? '저장 중' : ''}
        </span>
      </div>

      {busy && <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/60 text-[0.9375rem] font-semibold">저장 중…</div>}

      {confirm && (
        <div {...stopDrag} className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/60 p-3 text-center text-white">
          <p className="text-[1rem] font-semibold">이 사진을 지울까요?</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setConfirm(false)} className={`${secondaryCls} min-h-11 text-ink`}>
              취소
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await deleteDoc(doc(firebase().db, 'photos', photo.id));
                  await onChanged('사진을 지웠습니다.');
                })
              }
              className={`${primaryCls} min-h-11`}
            >
              지우기
            </button>
          </div>
        </div>
      )}
      </div>
      {footer && (
        <div className="mt-2" {...stopDrag}>
          {footer}
        </div>
      )}
    </div>
  );
}

/** 사진 고르기 창: 아직 슬라이드·장비에 안 쓴 사진을 크게 보여 주고, 누르면 골라져요 */
function PhotoPicker({ title, photos, onPick, onClose }: { title: string; photos: Photo[]; onPick: (id: string) => void; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" onClick={onClose}>
      <div className="max-h-[85dvh] w-full max-w-[40rem] overflow-y-auto rounded-t-[1.75rem] bg-paper p-5 sm:rounded-[1.75rem]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3">
          <p className="text-[1.125rem] font-bold">{title}</p>
          <button type="button" onClick={onClose} className={secondaryCls}>
            닫기
          </button>
        </div>
        {photos.length ? (
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => onPick(p.id)} className="block w-full rounded-2xl border border-line p-1.5 text-left hover:border-ink focus-visible:border-ink">
                  {/* eslint-disable-next-line @next/next/no-img-element -- 관리 화면 미리보기 */}
                  <img src={photoUrl(p, 'thumb')} alt="" className="aspect-[4/3] w-full rounded-xl object-cover" />
                  <span className="mt-1.5 block truncate px-1 text-[0.9375rem] font-semibold">{p.caption || '이름 없는 사진'}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-ink-muted">고를 수 있는 사진이 없어요. 1번 칸에서 사진을 먼저 올리거나, 다른 곳에 쓴 사진을 빼 주세요.</p>
        )}
      </div>
    </div>
  );
}
