import Image from 'next/image';
import type { ShowPhoto } from '@/lib/photos';

/**
 * 둘러보기 사진 한 장 (부모 칸을 꽉 채워요).
 * - 원장님이 올린 사진: 이미 휴대폰에서 줄여 두었으니 작은 것(800px)·큰 것(1600px) 중 화면에 맞는 걸 골라 받아요
 * - 기본 사진(public/images): next/image 로 최적화
 */
export default function PhotoImage({ photo, sizes, priority = false, className = '' }: { photo: ShowPhoto; sizes: string; priority?: boolean; className?: string }) {
  const cls = `absolute inset-0 h-full w-full object-cover ${className}`;
  if (photo.full.startsWith('/photos/')) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- 이미 줄인 사진을 CDN 캐시 주소로 그대로 받아요
      <img
        src={photo.full}
        srcSet={`${photo.thumb} 800w, ${photo.full} 1600w`}
        sizes={sizes}
        alt={photo.alt}
        width={photo.w}
        height={photo.h}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className={cls}
      />
    );
  }
  return <Image src={photo.full} alt={photo.alt} fill sizes={sizes} priority={priority} className={className.includes('object-') ? className : `object-cover ${className}`} />;
}
