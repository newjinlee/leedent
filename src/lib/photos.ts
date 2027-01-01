import { clinic } from '@/data/clinic';
import { firebaseProjectId } from './closures';

/**
 * 둘러보기 사진. 원장님이 /admin '사진' 탭에서 휴대폰으로 올리고 지워요.
 * 저장소: Firestore 'photos' 컬렉션 (카드 등록이 필요한 Storage 대신)
 *   { full: bytes(긴 변 1600px), thumb: bytes(긴 변 800px), type: 'image/webp'|'image/jpeg',
 *     w, h, caption, order, createdAt, updatedBy }
 * - 올릴 때 휴대폰에서 자동으로 줄여 문서 하나(1MB) 안에 들어가게 해요.
 * - 사이트는 /photos/[id]/[v]/[size] 주소로 그림을 받아 CDN 에 오래 캐시해요.
 * - 사진이 하나도 없으면 코드에 있는 기본 사진(clinic.spaces)을 보여줘요.
 */

export const MAX_PHOTOS = 10;
export const CAPTION_MAX = 30;

export type Photo = {
  id: string;
  caption: string;
  w: number;
  h: number;
  /** 바뀔 때마다 달라지는 값 (캐시 구분용) */
  v: string;
  order: number;
};

/** 화면에 쓰는 사진 한 장 (Firestore 사진이든 기본 사진이든 같은 모양) */
export type ShowPhoto = { id: string; key: string; full: string; thumb: string; alt: string; caption: string; w: number; h: number };

export const photoUrl = (p: Pick<Photo, 'id' | 'v'>, size: 'full' | 'thumb') => `/photos/${p.id}/${p.v}/${size}`;

const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
export const photosBase = () =>
  `https://firestore.googleapis.com/v1/projects/${firebaseProjectId}/databases/(default)/documents/photos`;

type Field = { stringValue?: string; integerValue?: string; doubleValue?: number; timestampValue?: string };

/** 사진 목록 (그림 데이터는 빼고 설명만, 1분 캐시) */
export async function fetchPhotos(): Promise<Photo[]> {
  if (!firebaseProjectId) return [];
  const mask = ['caption', 'w', 'h', 'order', 'createdAt', 'updatedAt'].map((f) => `mask.fieldPaths=${f}`).join('&');
  try {
    const res = await fetch(`${photosBase()}?pageSize=50&${mask}${apiKey ? `&key=${apiKey}` : ''}`, {
      next: { revalidate: 60, tags: ['photos'] },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { documents?: { name: string; fields?: Record<string, Field> }[] };
    const num = (f?: Field) => Number(f?.integerValue ?? f?.doubleValue ?? 0);
    return (data.documents ?? [])
      .map((d) => {
        const f = d.fields ?? {};
        const stamp = f.updatedAt?.timestampValue ?? f.createdAt?.timestampValue ?? '0';
        return {
          id: d.name.split('/').pop()!,
          caption: (f.caption?.stringValue ?? '').slice(0, CAPTION_MAX),
          w: num(f.w) || 1600,
          h: num(f.h) || 1200,
          v: String(Date.parse(stamp) || 0),
          order: num(f.order),
        };
      })
      .sort((a, b) => a.order - b.order)
      .slice(0, MAX_PHOTOS);
  } catch {
    return [];
  }
}

/** 사이트에 보여줄 사진: 올린 사진이 있으면 그것, 없으면 기본 사진 */
export async function getShowPhotos(): Promise<{ photos: ShowPhoto[]; uploaded: boolean }> {
  const list = await fetchPhotos();
  if (list.length) {
    return {
      uploaded: true,
      photos: list.map((p) => ({
        id: p.id,
        key: p.id + p.v,
        full: photoUrl(p, 'full'),
        thumb: photoUrl(p, 'thumb'),
        alt: p.caption ? `${p.caption} 사진` : '이종석치과의원 원내 사진',
        caption: p.caption,
        w: p.w,
        h: p.h,
      })),
    };
  }
  return {
    uploaded: false,
    photos: clinic.spaces.map((s) => ({ id: s.src, key: s.src, full: s.src, thumb: s.src, alt: s.alt, caption: s.caption, w: s.w, h: s.h })),
  };
}
