import Link from 'next/link';
import { clinic } from '@/data/clinic';
import LogoMark, { LogoLeaves } from './LogoMark';

/**
 * 로비 사인월 배치 그대로: 보철과 전문의 / 이종석 [사과] 치과 [잎]
 * 파일 원본(SVG·PNG·ICO)은 public/brand/ 에 있어요.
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
      <span className={`pl-0.5 text-[0.6875rem] leading-none font-semibold tracking-[0.14em] md:text-[0.75rem] ${sub}`}>
        보철과 전문의
      </span>
      <span
        className={`mt-1 inline-flex items-center text-[1.375rem] leading-none font-extrabold tracking-[0.04em] md:text-[1.5rem] ${ink}`}
      >
        이종석
        <LogoMark size={30} className="mx-1 -mt-1.5 md:mx-1.5 md:size-auto md:h-[34px]" />
        치과
        <LogoLeaves size={12} className="-mt-2.5 -ml-0.5 self-start md:-mt-3 md:h-[13px]" />
      </span>
    </Link>
  );
}
