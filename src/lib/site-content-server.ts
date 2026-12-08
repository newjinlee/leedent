import { cache } from 'react';
import { firebaseProjectId } from './closures';
import { DEFAULT_CONTENT, sanitizeContent, type SiteContent } from './site-content';

const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;

/**
 * 원장님이 고친 문구 읽기 (Firestore REST, 1분 캐시). 휴진 목록과 같은 방식이에요.
 * 문서가 없거나 읽기에 실패하면 지금 코드의 문구(기본값)를 그대로 써요.
 * 한 번의 요청 안에서는 여러 컴포넌트가 불러도 한 번만 읽어요.
 */
export const getSiteContent = cache(async (): Promise<SiteContent> => {
  if (!firebaseProjectId) return DEFAULT_CONTENT;
  const url = `https://firestore.googleapis.com/v1/projects/${firebaseProjectId}/databases/(default)/documents/content/site${
    apiKey ? `?key=${apiKey}` : ''
  }`;
  try {
    const res = await fetch(url, { next: { revalidate: 60, tags: ['content'] } });
    if (!res.ok) return DEFAULT_CONTENT;
    const data = (await res.json()) as { fields?: { json?: { stringValue?: string } } };
    const json = data.fields?.json?.stringValue;
    return json ? sanitizeContent(JSON.parse(json)) : DEFAULT_CONTENT;
  } catch {
    return DEFAULT_CONTENT;
  }
});
