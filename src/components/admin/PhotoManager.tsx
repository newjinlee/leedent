'use client';

import type { User } from 'firebase/auth';
import { addDoc, Bytes, collection, deleteDoc, doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { useCallback, useEffect, useRef, useState } from 'react';
import { refreshSite } from '@/app/admin/actions';
import { firebaseProjectId } from '@/lib/closures';
import { clinic } from '@/data/clinic';
import { firebase } from '@/lib/firebase-client';
import { CAPTION_MAX, MAX_PHOTOS, photoUrl, type Photo } from '@/lib/photos';
import { adminMessage, inputCls, primaryCls, secondaryCls } from './admin-ui';

/**
 * 원장님 '사진' 탭: 휴대폰 사진첩·카메라에서 바로 올리고, 설명·순서를 바꾸고, 지워요.
 * - 최대 10장
 * - 올릴 때 휴대폰에서 자동으로 줄여요 (긴 변 1600px + 목록용 800px, 합쳐서 1MB 이하)
 * - 첫 화면 '둘러보기'에는 앞의 5장, '둘러보기 · 장비' 페이지에는 전부 나와요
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

/** 사진 한 장을 줄여서 Firestore 에 저장 */
async function addPhoto(file: Blob, caption: string, order: number, user: User) {
  const src = await decode(file);
  const full = await encode(src, FULL_MAX, FULL_BYTES);
  const thumb = await encode(src, THUMB_MAX, THUMB_BYTES);
  if ('close' in src) src.close();
  await addDoc(collection(firebase().db, 'photos'), {
    full: Bytes.fromUint8Array(new Uint8Array(await full.blob.arrayBuffer())),
    thumb: Bytes.fromUint8Array(new Uint8Array(await thumb.blob.arrayBuffer())),
    type: full.blob.type,
    w: full.w,
    h: full.h,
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
  const fileRef = useRef<HTMLInputElement>(null);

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
    setStatus(text);
    await load();
    await refreshSite();
  };

  const count = items?.length ?? 0;
  const remaining = MAX_PHOTOS - count;

  const upload = async (files: FileList | null) => {
    if (!files?.length || !items) return;
    const picked = [...files].slice(0, remaining);
    const skipped = files.length - picked.length;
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
    const parts = [`${ok}장 올렸습니다. 아래에서 설명을 적어 주세요.`];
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

  return (
    <div className="mt-8">
      <section aria-labelledby="photo-upload" className="rounded-[1.75rem] border border-line bg-surface p-6 md:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="photo-upload" className="text-h3 font-bold">
            둘러보기 사진
          </h2>
          <span className="tabular text-[1rem] font-semibold">
            {count}/{MAX_PHOTOS}장
          </span>
        </div>
        <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-muted">
          첫 화면 &lsquo;둘러보기&rsquo;에는 앞의 5장, &lsquo;둘러보기 · 장비&rsquo; 페이지에는 전부 보입니다. 가로로 찍은 사진이
          잘 어울립니다. 환자분 얼굴이 나온 사진은 올리지 마세요.
        </p>

        <input
          ref={fileRef}
          id="photo-file"
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          disabled={!items || remaining <= 0 || !!uploading}
          onChange={(e) => upload(e.target.files)}
        />
        <label
          htmlFor="photo-file"
          aria-disabled={!items || remaining <= 0 || !!uploading}
          className={`${primaryCls} mt-6 w-full cursor-pointer aria-disabled:cursor-not-allowed aria-disabled:opacity-50`}
        >
          {uploading
            ? `올리는 중… ${uploading.done}/${uploading.total}`
            : remaining > 0
              ? `사진 올리기 (${remaining}장 더 올릴 수 있어요)`
              : `${MAX_PHOTOS}장이 다 찼습니다. 지우고 올려 주세요`}
        </label>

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
      </section>

      <section aria-label="올린 사진" className="mt-6">
        {items === null ? (
          <p className="text-ink-muted">사진 불러오는 중…</p>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-surface px-5 py-8 text-center">
            <p className="text-ink-muted">
              아직 올린 사진이 없습니다. 지금은 기본 사진 {clinic.spaces.length}장이 사이트에 보입니다.
              <br />
              기본 사진을 여기로 불러오면 한 장씩 지우거나 순서를 바꿀 수 있어요.
            </p>
            <button type="button" disabled={!!uploading} onClick={importDefaults} className={`${secondaryCls} mt-5`}>
              {uploading ? `불러오는 중… ${uploading.done}/${uploading.total}` : `기본 사진 ${Math.min(clinic.spaces.length, MAX_PHOTOS)}장 불러오기`}
            </button>
          </div>
        ) : (
          <ol className="space-y-4">
            {items.map((p, i) => (
              <PhotoRow
                key={p.id}
                photo={p}
                index={i}
                total={items.length}
                onChanged={changed}
                onMove={async (by) => {
                  const other = items[i + by];
                  if (!other) return;
                  try {
                    const batch = writeBatch(firebase().db);
                    batch.update(doc(firebase().db, 'photos', p.id), { order: other.order });
                    batch.update(doc(firebase().db, 'photos', other.id), { order: p.order === other.order ? other.order + by : p.order });
                    await batch.commit();
                    await changed('순서를 바꿨습니다.');
                  } catch (err) {
                    setError(adminMessage(err));
                  }
                }}
                onError={setError}
              />
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

function PhotoRow({
  photo,
  index,
  total,
  onChanged,
  onMove,
  onError,
}: {
  photo: Photo;
  index: number;
  total: number;
  onChanged: (text: string) => Promise<void>;
  onMove: (by: number) => Promise<void>;
  onError: (text: string) => void;
}) {
  const [caption, setCaption] = useState(photo.caption);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const dirty = caption.trim() !== photo.caption;

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      onError(adminMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const small = 'inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl border border-line bg-surface px-3 text-[0.9375rem] font-semibold hover:border-ink disabled:opacity-40';

  return (
    <li className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="relative aspect-[4/3] bg-brand-soft">
        {/* eslint-disable-next-line @next/next/no-img-element -- 관리 화면 미리보기 */}
        <img src={photoUrl(photo, 'thumb')} alt={photo.caption || `사진 ${index + 1}`} className="absolute inset-0 h-full w-full object-cover" />
        <span className="absolute top-3 left-3 rounded-full bg-brand px-3 py-1 text-[0.875rem] font-semibold text-on-brand">
          {index + 1}번{index < 5 ? ' · 첫 화면' : ''}
        </span>
      </div>
      <div className="p-4 md:p-5">
        <label className="block text-[0.9375rem] font-semibold">
          사진 설명 <span className="font-normal text-ink-muted">(예: 진료실, 콘빔CT · {CAPTION_MAX}자 이내)</span>
          <input type="text" maxLength={CAPTION_MAX} value={caption} onChange={(e) => setCaption(e.target.value)} className={inputCls} />
        </label>
        <div className="mt-3 flex flex-wrap gap-2">
          {dirty && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await updateDoc(doc(firebase().db, 'photos', photo.id), { caption: caption.trim() });
                  await onChanged('설명을 저장했습니다.');
                })
              }
              className={`${primaryCls} min-h-12 flex-1`}
            >
              설명 저장
            </button>
          )}
          <button type="button" aria-label={`${index + 1}번 사진 앞으로`} disabled={busy || index === 0} onClick={() => run(() => onMove(-1))} className={small}>
            ↑ 앞으로
          </button>
          <button type="button" aria-label={`${index + 1}번 사진 뒤로`} disabled={busy || index === total - 1} onClick={() => run(() => onMove(1))} className={small}>
            ↓ 뒤로
          </button>
          {confirm ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    await deleteDoc(doc(firebase().db, 'photos', photo.id));
                    await onChanged('사진을 지웠습니다.');
                  })
                }
                className={`${secondaryCls} border-ink`}
              >
                {busy ? '지우는 중…' : '정말 지우기'}
              </button>
              <button type="button" onClick={() => setConfirm(false)} className={secondaryCls}>
                취소
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setConfirm(true)} className={secondaryCls}>
              지우기
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
