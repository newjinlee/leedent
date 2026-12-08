/**
 * 휴진 안내 팝업. 공지 게시판 대신 이 배열만 고치면 돼요.
 * - startDate ~ endDate 사이에만 팝업이 떠요 (YYYY-MM-DD, 한국 시간 기준).
 * - 방문자가 "오늘 하루 보지 않기"를 누르면 그날은 다시 뜨지 않아요.
 *
 * 예시:
 * {
 *   id: '2026-lunar-new-year',
 *   title: '설 연휴 휴진 안내',
 *   body: '2월 16일(월)부터 2월 18일(수)까지 휴진합니다.\n2월 19일(목)은 정기 휴진일입니다.',
 *   startDate: '2026-02-09',
 *   endDate: '2026-02-18',
 * },
 */

export type Notice = {
  id: string;
  title: string;
  body: string;
  startDate: string;
  endDate: string;
};

export const notices: Notice[] = [];
