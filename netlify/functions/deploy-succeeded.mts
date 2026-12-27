/**
 * 배포가 끝나면 Netlify 가 자동으로 부르는 함수 (이름이 deploy-succeeded 라서 자동 실행돼요).
 * Bing(→ ChatGPT 검색)·네이버 등 IndexNow 를 쓰는 검색엔진에 "페이지가 바뀌었어요" 하고 알려요.
 * 키 파일: public/818e496b7809b14b47a256f94d53715b.txt (지우면 안 돼요)
 */
const KEY = '818e496b7809b14b47a256f94d53715b';
const SITE = 'https://leedent.co.kr';

const deploySucceeded = async (req: Request) => {
  let context = 'production';
  try {
    const body = await req.json();
    context = body?.payload?.context ?? context;
  } catch {
    // 본문이 없으면 운영 배포로 봐요
  }
  if (context !== 'production') return new Response('skip: ' + context);

  const xml = await fetch(`${SITE}/sitemap.xml`).then((r) => r.text());
  const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (urlList.length === 0) return new Response('no urls', { status: 500 });

  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }),
  });
  console.log('IndexNow', res.status, urlList.length);
  return new Response(`IndexNow ${res.status} (${urlList.length} urls)`);
};

export default deploySucceeded;
