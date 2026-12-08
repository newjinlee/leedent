import { isYmd } from './dates';

/**
 * 임시 휴진 (여름 휴가, 명절, 학회 등). 원장님이 /admin 에서 등록해요.
 * 저장소: Firebase Firestore 'closures' 컬렉션
 *   { start: 'YYYY-MM-DD', end: 'YYYY-MM-DD', reason: string, note?: string, createdAt, updatedBy }
 */
export type Closure = {
  id: string;
  start: string;
  end: string;
  reason: string;
  note?: string;
};

export const CLOSURE_REASONS = ['여름 휴가', '겨울 휴가', '설 연휴', '추석 연휴', '학회 참석', '임시 휴진'] as const;

export const firebaseProjectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;

/** 해당 날짜(YYYY-MM-DD)에 걸친 휴진 */
export function closureOn(ymd: string, closures: readonly Closure[]) {
  return closures.find((c) => c.start <= ymd && ymd <= c.end) ?? null;
}

/** 오늘 이후(오늘 포함) 끝나는 휴진, 시작일 순 */
export function upcomingClosures(today: string, closures: readonly Closure[]) {
  return closures.filter((c) => c.end >= today).sort((a, b) => a.start.localeCompare(b.start));
}

type FirestoreDoc = { name: string; fields?: Record<string, { stringValue?: string }> };

/**
 * 서버에서 휴진 목록 읽기 (Firestore REST, SDK 없이).
 * 1분 캐시 → 원장님이 저장하면 관리자 화면이 즉시 새로고침을 요청하고, 늦어도 1분 안에 반영돼요.
 * 설정값이 없거나 읽기에 실패하면 빈 목록으로 사이트는 그대로 동작해요.
 */
export async function fetchClosures(): Promise<Closure[]> {
  if (!firebaseProjectId) return [];
  const url = `https://firestore.googleapis.com/v1/projects/${firebaseProjectId}/databases/(default)/documents/closures?pageSize=300${
    apiKey ? `&key=${apiKey}` : ''
  }`;
  try {
    const res = await fetch(url, { next: { revalidate: 60, tags: ['closures'] } });
    if (!res.ok) return [];
    const data = (await res.json()) as { documents?: FirestoreDoc[] };
    return (data.documents ?? [])
      .map((d): Closure | null => {
        const f = d.fields ?? {};
        const start = f.start?.stringValue;
        const end = f.end?.stringValue;
        const reason = f.reason?.stringValue;
        if (!isYmd(start) || !isYmd(end) || !reason) return null;
        return { id: d.name.split('/').pop()!, start, end, reason, note: f.note?.stringValue || undefined };
      })
      .filter((c): c is Closure => c !== null);
  } catch {
    return [];
  }
}
