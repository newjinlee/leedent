/**
 * 페이지 전체를 지나는 1px 세로 격자선 (정밀함).
 * 배경색이 있는 섹션(흰 면·그래파이트)은 선을 가리고, 프로스트 바탕 위에서만 보여요.
 * 장식이라 화면 낭독기에서 숨기고 클릭도 통과시켜요.
 */
export default function GridLines() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 hidden md:block">
      {/* Container 와 같은 폭·여백 → 선이 본문 가장자리와 4등분 위치에 맞아요 */}
      <div className="mx-auto h-full max-w-[1200px] px-5 md:px-8 lg:px-10">
        <div className="grid h-full grid-cols-4 border-x border-ink/[0.05]">
          <span className="border-r border-ink/[0.05]" />
          <span className="border-r border-ink/[0.05]" />
          <span className="border-r border-ink/[0.05]" />
          <span />
        </div>
      </div>
    </div>
  );
}
