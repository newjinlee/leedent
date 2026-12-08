import { FirebaseError } from 'firebase/app';

/** 관리자 화면 공통 스타일·오류 문구 */
export const inputCls =
  'mt-2 block min-h-14 w-full rounded-xl border border-line bg-surface px-4 text-[1.0625rem] text-ink focus-visible:border-ink aria-[invalid=true]:border-ink';
export const primaryCls =
  'inline-flex min-h-14 items-center justify-center rounded-xl bg-brand px-6 text-button text-on-brand hover:bg-brand-hover disabled:opacity-50';
export const secondaryCls =
  'inline-flex min-h-12 items-center justify-center rounded-xl border border-line bg-surface px-5 text-button hover:border-ink disabled:opacity-50';

export function adminMessage(e: unknown) {
  const code = e instanceof FirebaseError ? e.code : '';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found')
    return '이메일 또는 비밀번호가 맞지 않습니다.';
  if (code === 'auth/too-many-requests') return '여러 번 틀려서 잠시 막혔습니다. 몇 분 뒤에 다시 해 주세요.';
  if (code === 'auth/network-request-failed' || code === 'unavailable') return '인터넷 연결을 확인해 주세요.';
  if (code === 'permission-denied') return '이 계정은 저장 권한이 없습니다. 관리자 이메일 설정을 확인해 주세요.';
  return '문제가 생겼습니다. 잠시 뒤 다시 해 주세요.';
}
