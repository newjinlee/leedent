import Link from 'next/link';
import { clinic } from '@/data/clinic';
import LogoMark from './LogoMark';

/**
 * 로비 사인월 배치를 그대로 옮긴 워드마크: 보철과 전문의 / 이종석 [사과] 치과
 * 로고 원본(SVG)을 받으면 LogoMark 와 함께 교체해요.
 */
export default function Logo({ onClick, tone = 'dark' }: { onClick?: () => void; tone?: 'dark' | 'light' }) {
  const ink = tone === 'dark' ? 'text-ink' : 'text-paper';
  const sub = tone === 'dark' ? 'text-ink-muted' : 'text-paper/75';
  return (
    <Link
      href="/"
      onClick={onClick}
      className="inline-flex flex-col justify-center rounded-md py-1"
      aria-label={`${clinic.name} 홈으로`}
    >
      <span className={`text-[0.6875rem] leading-none font-semibold tracking-[0.12em] md:text-[0.75rem] ${sub}`}>
        보철과 전문의
      </span>
      <span className={`mt-1.5 inline-flex items-center gap-1 text-[1.375rem] leading-none font-extrabold tracking-[-0.02em] md:text-[1.5rem] ${ink}`}>
        이종석
        <LogoMark size={26} className="-mt-1 md:size-7" />
        치과
      </span>
    </Link>
  );
}
