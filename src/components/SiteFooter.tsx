interface SiteFooterProps {
  /** 자료 생성 시각 (ISO, +09:00) */
  generatedAt: string;
}

/**
 * 바닥글 — 출처 · 면책 · 자료 기준 시각.
 * @param props 자료 생성 시각
 * @returns 바닥글
 */
export function SiteFooter({ generatedAt }: SiteFooterProps) {
  return (
    <footer className="flex flex-col gap-1.5 px-4 pb-6 pt-4 text-xs leading-relaxed text-[#5A6573] md:px-6">
      <p className="m-0">
        출처: 온비드(한국자산관리공사) · 공공데이터포털 · 행정안전부 도로명주소 내비게이션용DB · © OpenStreetMap
        contributors · CARTO(바탕 지도) · 수도권 철도 공사 현황(새 노선 · 역)
      </p>
      <p className="m-0">
        이 사이트는 공식 자료가 아니며 추천이나 평가를 하지 않습니다. 입찰 전에 반드시 온비드 원문을 확인하세요.
      </p>
      <p className="m-0">{`자료 기준 ${generatedAt.slice(0, 10)} ${generatedAt.slice(11, 16)}`}</p>
    </footer>
  );
}
