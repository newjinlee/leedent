'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

/** 관리자 화면(/admin)에서는 하단 전화 바·공지 팝업을 숨겨요 (저장 버튼을 가리지 않게) */
export default function HideOnAdmin({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return pathname?.startsWith('/admin') ? null : children;
}
