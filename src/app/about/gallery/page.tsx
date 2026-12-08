import type { Metadata } from 'next';
import Container from '@/components/common/Container';
import ImagePlaceholder from '@/components/common/ImagePlaceholder';
import PageHeader from '@/components/common/PageHeader';
import PhotoImage from '@/components/common/PhotoImage';
import { getShowPhotos } from '@/lib/photos';

export const metadata: Metadata = { title: '둘러보기 · 장비' };

export default async function GalleryPage() {
  // 원장님이 /admin '사진' 탭에서 올린 사진 (최대 10장). 없으면 기본 사진
  const { photos, uploaded } = await getShowPhotos();
  return (
    <>
      <PageHeader eyebrow="병원 소개" title="둘러보기 · 장비" description="진료실과 장비를 소개합니다." />
      <section aria-label="원내 사진" className="section-y bg-surface">
        <Container>
          <ul className="grid gap-4 md:grid-cols-2 lg:gap-6">
            {photos.map((s, i) => (
              <li key={s.key} className={i === 0 ? 'md:col-span-2' : ''}>
                <figure>
                  <div className={`relative overflow-hidden rounded-2xl bg-brand-soft ${i === 0 ? 'aspect-[16/9]' : 'aspect-[4/3]'}`}>
                    <PhotoImage
                      photo={s}
                      priority={i === 0}
                      sizes={i === 0 ? '(min-width: 1200px) 1200px, 100vw' : '(min-width: 768px) 50vw, 100vw'}
                      className="saturate-[0.88]"
                    />
                  </div>
                  {s.caption && <figcaption className="mt-3 text-[1rem] font-semibold text-ink-muted">{s.caption}</figcaption>}
                </figure>
              </li>
            ))}
            {/* 기본 사진일 때만: 원장님이 사진을 올리면 콘빔CT 도 사진으로 올리면 돼요 */}
            {!uploaded && (
              <li>
                <figure>
                  {/* TODO: 콘빔CT 사진 (장비 정면, 4:3) */}
                  <ImagePlaceholder label="콘빔CT" ratio="aspect-[4/3]" />
                  <figcaption className="mt-3 text-[1rem] font-semibold text-ink-muted">
                    콘빔CT · 임플란트 전에 잇몸뼈의 높이와 폭, 신경 위치를 확인합니다
                  </figcaption>
                </figure>
              </li>
            )}
          </ul>
        </Container>
      </section>
    </>
  );
}
