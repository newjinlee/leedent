'use server';

import { revalidatePath } from 'next/cache';

/**
 * 저장·삭제 직후 사이트 캐시를 새로 읽게 해요 (안 불러도 1분 안에 반영돼요).
 * 데이터를 바꾸는 동작이 아니라 '다시 읽기'만 요청하므로 로그인 확인 없이도 안전해요.
 */
export async function refreshSite() {
  revalidatePath('/', 'layout');
}
