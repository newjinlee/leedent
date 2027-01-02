import { addDays, formatRange, isYmd } from './dates';

/**
 * 임시 휴진 (여름 휴가, 명절, 학회 등). 원장님이 /admin 에서 등록해요.
 * 저장소: Firebase Firestore 'closures' 컬렉션
 *   { start: 'YYYY-MM-DD', end: 'YYYY-MM-DD', reason: string, note?: string,
 *     popupStart?: 'YYYY-MM-DD', popupEnd?: 'YYYY-MM-DD', popupOff?: true, createdAt, updatedBy }
 *
 * 팝업 공지 기간: 원장님이 정한 popupStart ~ popupEnd. 값이 없으면(예전에 등록한 휴진) 기본값을 써요.
 */
export type Closure = {
  id: string;
  start: string;
  end: string;
  reason: string;
  note?: string;
  popupStart?: string;
  popupEnd?: string;
  /** true 면 팝업을 띄우지 않아요 (휴진 목록·진료 상태에는 그대로 나와요) */
  popupOff?: boolean;
};

/** 팝업 기본 기간: 휴진 14일 전부터 휴진 마지막 날까지 */
export const DEFAULT_POPUP_LEAD_DAYS = 14;

/** 이 휴진의 팝업이 뜨는 기간. 띄우지 않으면 null */
export function popupRange(c: Pick<Closure, 'start' | 'end' | 'popupStart' | 'popupEnd' | 'popupOff'>) {
  if (c.popupOff) return null;
  const start = isYmd(c.popupStart) ? c.popupStart : addDays(c.start, -DEFAULT_POPUP_LEAD_DAYS);
  const end = isYmd(c.popupEnd) ? c.popupEnd : c.end;
  return end >= start ? { start, end } : null;
}

/** 팝업에 보이는 제목·내용 (관리자 미리보기와 실제 팝업이 같은 걸 써요) */
export function popupText(c: Pick<Closure, 'start' | 'end' | 'reason' | 'note'>) {
  return {
    title: `${c.reason} 휴진 안내`,
    // 다시 진료하는 날은 팝업에서 그 주 달력과 함께 따로 보여 줘요
    body: `${formatRange(c.start, c.end)} 휴진합니다.${c.note ? `\n${c.note}` : ''}`,
  };
}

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

type FirestoreDoc = { name: string; fields?: Record<string, { stringValue?: string; booleanValue?: boolean }> };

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
        return {
          id: d.name.split('/').pop()!,
          start,
          end,
          reason,
          note: f.note?.stringValue || undefined,
          popupStart: f.popupStart?.stringValue || undefined,
          popupEnd: f.popupEnd?.stringValue || undefined,
          popupOff: f.popupOff?.booleanValue === true || undefined,
        };
      })
      .filter((c): c is Closure => c !== null);
  } catch {
    return [];
  }
}
