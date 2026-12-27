import type { User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { refreshSite } from '@/app/admin/actions';
import { firebase } from '@/lib/firebase-client';
import { DEFAULT_CONTENT, sanitizeContent, type SiteContent } from '@/lib/site-content';

/** content/site 최신 값 읽기 (없거나 깨졌으면 기본값) */
export async function loadSite(): Promise<SiteContent> {
  const snap = await getDoc(doc(firebase().db, 'content', 'site'));
  const json = (snap.data() as { json?: string } | undefined)?.json;
  try {
    return json ? sanitizeContent(JSON.parse(json)) : structuredClone(DEFAULT_CONTENT);
  } catch {
    return structuredClone(DEFAULT_CONTENT);
  }
}

/**
 * 최신 값을 다시 읽어서 일부만 바꿔 저장해요.
 * '콘텐츠 수정' 탭과 '진료시간 · 휴진' 탭이 같은 문서를 쓰니까, 서로 고친 걸 덮어쓰지 않게요.
 */
export async function updateSite(user: User, mutate: (c: SiteContent) => void): Promise<SiteContent> {
  const next = await loadSite();
  mutate(next);
  const clean = sanitizeContent(next);
  await setDoc(doc(firebase().db, 'content', 'site'), {
    json: JSON.stringify(clean),
    updatedAt: serverTimestamp(),
    updatedBy: user.email ?? '',
  });
  await refreshSite();
  return clean;
}
