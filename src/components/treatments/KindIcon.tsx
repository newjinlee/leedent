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
        <g transform="translate(2 0) scale(1.1)">
          {/* 위에서 맞춰 들어가는 인레이 조각 */}
          <path d="M14 1.5h12l-1.6 6.5h-8.8z" fill="currentColor" />
          <path {...common} d="M20 10.5v2.5M17.8 11.8 20 14l2.2-2.2" />
          {/* 윗면이 사다리꼴로 파인 어금니 */}
          <path d="M15.2 16.5h9.6l-1.4 5h-6.8z" fill="currentColor" opacity={0.18} />
          <path
            {...common}
            d="M6 23c-1-4.5 1-7 5-7h4.2l1.4 5h6.8l1.4-5H29c4 0 6 2.5 5 7-1 3-2 6-2 10 0 5-1 9-3 9s-3-4-3-8c0-2-1-3-4-3s-4 1-4 3c0 4-1 8-3 8s-3-4-3-9c0-4-1-7-2-10z"
          />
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
        <g transform="translate(2 4)">
          {/* 앞에서 본 윗니 틀니: 잇몸 모양 바탕(분홍 레진 부분) + 가운데가 긴 치아 열 */}
          <path d="M6.0 14.1 C6.0 2.0999999999999996 30 1 46 1 S86.0 2.0999999999999996 86.0 14.1 L84.0 14.1 Q80.5 7.6 77.0 14.1 L77.0 15.4 Q73.5 8.9 70.0 15.4 L70.0 16.8 Q66.25 10.3 62.5 16.8 L62.5 18.1 Q58.75 11.6 55.0 18.1 L55.0 19.4 Q50.5 12.899999999999999 46.0 19.4 L46.0 19.4 Q41.5 12.899999999999999 37.0 19.4 L37.0 18.1 Q33.25 11.6 29.5 18.1 L29.5 16.8 Q25.75 10.3 22.0 16.8 L22.0 15.4 Q18.5 8.9 15.0 15.4 L15.0 14.1 Q11.5 7.6 8.0 14.1 Z" {...common} fill="currentColor" fillOpacity={0.2} />
          <rect x={8.5} y={11.1} width={6} height={10} rx={2.6} {...common} fill="#fff" />
          <rect x={15.5} y={12.4} width={6} height={11} rx={2.6} {...common} fill="#fff" />
          <rect x={22.5} y={13.8} width={6.5} height={13.5} rx={2.6} {...common} fill="#fff" />
          <rect x={30.0} y={15.1} width={6.5} height={12.5} rx={2.6} {...common} fill="#fff" />
          <rect x={37.5} y={16.4} width={8} height={15} rx={2.6} {...common} fill="#fff" />
          <rect x={46.5} y={16.4} width={8} height={15} rx={2.6} {...common} fill="#fff" />
          <rect x={55.5} y={15.1} width={6.5} height={12.5} rx={2.6} {...common} fill="#fff" />
          <rect x={63.0} y={13.8} width={6.5} height={13.5} rx={2.6} {...common} fill="#fff" />
          <rect x={70.5} y={12.4} width={6} height={11} rx={2.6} {...common} fill="#fff" />
          <rect x={77.5} y={11.1} width={6} height={10} rx={2.6} {...common} fill="#fff" />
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
