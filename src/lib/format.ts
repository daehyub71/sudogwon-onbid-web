/** 세 자리마다 쉼표를 찍는다. 소수는 버린다. */
function groupDigits(n: number): string {
  return Math.trunc(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/**
 * 원 단위 금액을 「N억 N만원」 형식으로 바꾼다. 만원 미만은 버린다.
 * @param n 금액(원)
 * @returns 표시 문자열 (예: 960000000 → "9억 6,000만원")
 */
export function formatWon(n: number): string {
  if (n < 10000) return `${groupDigits(n)}원`;
  const man = Math.floor(n / 10000);
  if (man < 10000) return `${groupDigits(man)}만원`;
  const eok = Math.floor(man / 10000);
  const rem = man % 10000;
  return rem === 0 ? `${eok}억원` : `${eok}억 ${groupDigits(rem)}만원`;
}

/**
 * 비율(0~1)을 소수 한 자리 퍼센트로 바꾼다.
 * @param r 비율 (예: 0.795)
 * @returns 표시 문자열 (예: "79.5%")
 */
export function formatRate(r: number): string {
  return `${(r * 100).toFixed(1)}%`;
}

/**
 * 거리(m)를 표시한다. 1km 미만은 10m 단위, 그 이상은 소수 한 자리 km.
 * @param m 거리(m)
 * @returns 표시 문자열 (예: 1530 → "1.5km")
 */
export function formatDistance(m: number): string {
  const rounded = Math.round(m / 10) * 10;
  if (rounded < 1000) return `${rounded}m`;
  return `${(m / 1000).toFixed(1)}km`;
}

/**
 * ISO 날짜 문자열의 앞 10자(YYYY-MM-DD)를 읽어 표시한다. 시간대는 바꾸지 않는다.
 * 기준 해와 같으면 해를 뺀다.
 * @param iso ISO 8601 문자열 또는 YYYY-MM-DD
 * @param refYear 기준 연도
 * @returns 표시 문자열 (예: "12월 7일", "2027년 1월 6일")
 */
export function formatDate(iso: string, refYear: number): string {
  const s = iso.slice(0, 10);
  const y = Number(s.slice(0, 4));
  const m = Number(s.slice(5, 7));
  const d = Number(s.slice(8, 10));
  return y === refYear ? `${m}월 ${d}일` : `${y}년 ${m}월 ${d}일`;
}
