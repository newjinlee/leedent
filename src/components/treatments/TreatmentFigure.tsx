import Image from 'next/image';
import type { TreatmentPhoto } from '@/data/treatment-photos';

/** 진료과목 실물 사진 + 사진 아래 작은 글씨 출처 (작가 · 라이선스 · 출처 사이트) */
export default function TreatmentFigure({ photo }: { photo: TreatmentPhoto }) {
  return (
    <figure>
      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <Image
          src={photo.src}
          alt={photo.alt}
          width={photo.width}
          height={photo.height}
          sizes="(min-width: 640px) 22rem, 17rem"
          className="h-auto w-full"
        />
      </div>
      <figcaption className="mt-2 text-[0.8125rem] leading-snug text-ink-muted">
        <span className="text-ink">{photo.caption}</span>
        <br />
        <span className="text-[0.75rem]">
          사진: {photo.author} ·{' '}
          <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer license" className="underline underline-offset-2">
            {photo.license}
          </a>{' '}
          ·{' '}
          <a href={photo.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            {photo.sourceName}
          </a>
        </span>
      </figcaption>
    </figure>
  );
}
