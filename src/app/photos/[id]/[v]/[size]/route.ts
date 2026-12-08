import { photosBase } from '@/lib/photos';
import { firebaseProjectId } from '@/lib/closures';

/**
 * 둘러보기 사진 한 장을 그림 파일로 내려줘요.
 * 주소에 버전(v)이 들어 있어서 내용이 바뀌지 않으므로 브라우저·CDN 에 1년 캐시해요.
 * (사진을 바꾸면 v 가 바뀌어 새 주소가 돼요)
 */
const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
const ID = /^[A-Za-z0-9_-]{1,64}$/;

export async function GET(_req: Request, { params }: { params: Promise<{ id: string; v: string; size: string }> }) {
  const { id, v, size } = await params;
  if (!firebaseProjectId || !ID.test(id) || !/^\d{1,16}$/.test(v) || (size !== 'full' && size !== 'thumb')) {
    return new Response('Not found', { status: 404 });
  }
  const url = `${photosBase()}/${id}?mask.fieldPaths=${size}&mask.fieldPaths=type${apiKey ? `&key=${apiKey}` : ''}`;
  try {
    const res = await fetch(url, { cache: 'force-cache' });
    if (!res.ok) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'public, max-age=60' } });
    const doc = (await res.json()) as { fields?: Record<string, { bytesValue?: string; stringValue?: string }> };
    const b64 = doc.fields?.[size]?.bytesValue;
    const type = doc.fields?.type?.stringValue;
    if (!b64 || (type !== 'image/webp' && type !== 'image/jpeg')) return new Response('Not found', { status: 404 });
    const body = Buffer.from(b64, 'base64');
    return new Response(body, {
      headers: {
        'Content-Type': type,
        'Content-Length': String(body.length),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Netlify-CDN-Cache-Control': 'public, max-age=31536000, immutable, durable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new Response('Unavailable', { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
