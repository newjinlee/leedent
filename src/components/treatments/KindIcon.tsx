/**
 * 보철 종류 그림 (코드로 그린 선 그림). 제목에 들어 있는 낱말로 그림을 골라요.
 * 원장님이 제목을 바꿔도 낱말(크라운·인레이·브릿지·틀니·임플란트)이 있으면 같은 그림이 나와요.
 */
const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

/** 어금니 하나 (x: 왼쪽, y: 위) */
function Tooth({ x = 0, dim = false }: { x?: number; dim?: boolean }) {
  return (
    <path
      {...common}
      opacity={dim ? 0.35 : 1}
      d={`M${x + 6} 22c-2-6 0-12 6-12 3 0 4 2 6 2s3-2 6-2c6 0 8 6 6 12-1 3-2 6-2 10 0 5-1 9-3 9s-3-4-3-8c0-2-1-3-4-3s-4 1-4 3c0 4-1 8-3 8s-3-4-3-9c0-4-1-7-2-10z`}
    />
  );
}

export default function KindIcon({ title, className }: { title: string; className?: string }) {
  const k = /크라운|씌우/.test(title)
    ? 'crown'
    : /인레이|온레이|채우/.test(title)
      ? 'inlay'
      : /브릿지|잇기/.test(title)
        ? 'bridge'
        : /틀니/.test(title)
          ? 'denture'
          : /임플란트/.test(title)
            ? 'implant'
            : 'tooth';
  return (
    <svg viewBox="0 0 96 56" width="120" height="70" aria-hidden="true" className={className}>
      {k === 'crown' && (
        <g transform="translate(4 4)">
          <Tooth />
          <path {...common} strokeWidth={2.4} d="M5 21c-1-6 1-11 7-11 3 0 4 2 6 2s3-2 6-2c6 0 8 5 7 11" />
          <path {...common} d="M5 21h26" strokeDasharray="2 3" />
        </g>
      )}
      {k === 'inlay' && (
        <g transform="translate(4 4)">
          <Tooth />
          <path d="M13 13h10l-2 6h-6z" fill="currentColor" opacity={0.85} />
        </g>
      )}
      {k === 'bridge' && (
        <g transform="translate(6 4)">
          <Tooth x={0} />
          <Tooth x={28} dim />
          <Tooth x={56} />
          <path {...common} strokeWidth={2.4} d="M5 20c0-6 2-10 7-10h60c5 0 7 4 7 10" />
        </g>
      )}
      {k === 'denture' && (
        <g transform="translate(8 6)">
          <path {...common} d="M4 30c0-14 16-24 36-24s36 10 36 24" />
          <path {...common} strokeWidth={2.4} d="M2 34c0-18 18-30 38-30s38 12 38 30" opacity={0.5} />
          {[12, 22, 32, 44, 54, 64].map((x) => (
            <rect key={x} x={x} y={14 - Math.abs(x - 38) * 0.15} width="8" height="9" rx="3" {...common} />
          ))}
        </g>
      )}
      {k === 'implant' && (
        <g transform="translate(6 2)">
          <path {...common} strokeWidth={2.4} d="M4 16c-1-6 1-11 7-11 3 0 4 2 6 2s3-2 6-2c6 0 8 5 7 11H4z" />
          <path {...common} d="M12 16v5h10v-5" />
          <path {...common} d="M11 21h12l-1 24-5 6-5-6z" />
          {[27, 32, 37, 42].map((y) => (
            <path key={y} {...common} d={`M11 ${y}h12`} />
          ))}
        </g>
      )}
      {k === 'tooth' && (
        <g transform="translate(4 4)">
          <Tooth />
        </g>
      )}
    </svg>
  );
}
