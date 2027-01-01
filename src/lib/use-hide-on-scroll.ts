'use client';

import { useEffect, useState } from 'react';

/**
 * 모바일 고정 바를 스크롤에 맞춰 숨길지 (아래로 읽는 중 → 숨김, 조금이라도 위로 → 다시 보임).
 * 맨 위 근처와 맨 아래(푸터)에서는 항상 보여요. 헤더와 하단 바가 같은 규칙을 써서 함께 움직여요.
 */
export function useHideOnScroll({ top = 80, distance = 24 } = {}) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    let acc = 0;
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = window.scrollY;
      const delta = y - last;
      last = y;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (y < top || y >= max - 4) {
        acc = 0;
        setHidden(false);
        return;
      }
      // 방향이 바뀌면 누적 거리를 새로 세요 (손가락이 살짝 떨리는 정도로는 안 바뀌게)
      if (delta > 0 !== acc > 0) acc = 0;
      acc += delta;
      if (acc > distance) setHidden(true);
      else if (acc < -distance) setHidden(false);
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [top, distance]);
  return hidden;
}
