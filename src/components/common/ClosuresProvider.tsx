'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { Closure } from '@/lib/closures';

const ClosuresContext = createContext<readonly Closure[]>([]);

/** 서버에서 읽은 휴진 목록을 화면 곳곳(진료 상태, 팝업, 시간표)에 나눠 줘요. */
export function ClosuresProvider({ closures, children }: { closures: readonly Closure[]; children: ReactNode }) {
  return <ClosuresContext.Provider value={closures}>{children}</ClosuresContext.Provider>;
}

export const useClosures = () => useContext(ClosuresContext);
