type Props = {
  /** 어떤 사진이 들어갈 자리인지 (개발자·검수용 표시) */
  label: string;
  /** 예: 'aspect-[4/5]' */
  ratio?: string;
  className?: string;
};

/**
 * 아직 없는 사진·로고 자리를 비워 두는 자리표시.
 * 실제 사진이 오면 next/image 로 교체하고 이 컴포넌트는 지워요.
 * 장식 요소라 화면 낭독기에는 읽히지 않게 했어요.
 */
export default function ImagePlaceholder({ label, ratio = 'aspect-[4/3]', className = '' }: Props) {
  return (
    <div
      aria-hidden="true"
      className={`flex ${ratio} w-full items-center justify-center rounded-3xl border border-line bg-metal p-6 opacity-90 text-center ${className}`}
    >
      <span className="rounded-full bg-surface/85 px-3 py-1 text-caption font-semibold text-ink-muted">사진 자리 · {label}</span>
    </div>
  );
}
