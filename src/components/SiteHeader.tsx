interface SiteHeaderProps {
  /** 자료 생성 시각 (ISO, +09:00) */
  generatedAt: string;
  /** 공매 물건 수 */
  count: number;
  className?: string;
}

/**
 * 머리줄 — 제목 · 자료 기준 시각 · 건수 · 철도 공사 현황 링크.
 * @param props 자료 기준 시각 · 건수 · 바깥 클래스
 * @returns 머리줄
 */
export function SiteHeader({ generatedAt, count, className = "" }: SiteHeaderProps) {
  const ymd = generatedAt.slice(0, 10);
  const hm = generatedAt.slice(11, 16);
  return (
    <header
      className={`flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-[#DDE2E8] bg-white px-4 py-3 md:px-6 ${className}`}
    >
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="m-0 text-lg font-bold tracking-tight md:text-xl">수도권 공매 물건 지도</h1>
        <span className="text-[13px] text-[#5A6573]">
          {`자료 기준 ${ymd} ${hm} · 공매 물건 ${count.toLocaleString("ko-KR")}개`}
        </span>
      </div>
      <a
        href="https://seoul-redev-progress.50vibelog.workers.dev"
        target="_blank"
        rel="noopener noreferrer"
        className="ml-auto min-h-[44px] content-center text-sm text-[#1F5FBF] hover:text-[#174A96]"
      >
        서울 정비사업 지도 ↗
      </a>
      <a
        href="https://seoul-rail-progress.vercel.app"
        target="_blank"
        rel="noopener noreferrer"
        className="min-h-[44px] content-center text-sm text-[#1F5FBF] hover:text-[#174A96]"
      >
        수도권 철도 공사 현황 ↗
      </a>
    </header>
  );
}
