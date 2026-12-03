import type { SortKey, Station, UnitView } from "@/lib/types";
import { UnitCard } from "./UnitCard";

interface UnitListProps {
  /** 걸러 보기를 지나 정렬된 전체 물건 */
  views: UnitView[];
  /** 화면에 보이는 개수 */
  visible: number;
  /** 「걸러 보기 요약」 문구 */
  summary: string;
  sort: SortKey;
  onSort: (s: SortKey) => void;
  onMore: () => void;
  onOpen: (uid: string) => void;
  stationByI: Map<number, Station>;
  refYear: number;
}

const SORT_LABELS: [SortKey, string][] = [
  ["deadline", "입찰 마감 순"],
  ["price", "최저입찰가 낮은 순"],
  ["station", "역에서 가까운 순"],
];

/**
 * 물건 목록 — 건수 줄 · 정렬 · 카드 격자 · 더 보기.
 * @param props 물건 목록과 처리들
 * @returns 목록 영역
 */
export function UnitList({
  views,
  visible,
  summary,
  sort,
  onSort,
  onMore,
  onOpen,
  stationByI,
  refYear,
}: UnitListProps) {
  const shown = views.slice(0, visible);
  const rest = views.length - shown.length;

  return (
    <section aria-label="물건 목록" className="flex flex-col gap-3.5 px-4 md:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="m-0 min-w-0 break-words text-[17px] font-bold">
          {`${views.length.toLocaleString("ko-KR")}건`}
          <span className="ml-1 text-[15px] font-normal text-[#5A6573]">{`· ${summary}`}</span>
        </h2>
        <label className="ml-auto flex items-center gap-1.5 text-[13px] text-[#5A6573]">
          정렬
          <select
            value={sort}
            onChange={(e) => onSort(e.target.value as SortKey)}
            className="h-9 rounded-lg border border-[#C9D0D8] bg-white px-2 text-sm text-[#17202B]"
          >
            {SORT_LABELS.map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {views.length === 0 ? (
        <p className="m-0 text-sm text-[#5A6573]">조건에 맞는 물건이 없습니다.</p>
      ) : (
        <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((v) => (
            <li key={v.uid} className="min-w-0">
              <UnitCard view={v} station={v.st !== undefined ? stationByI.get(v.st) : undefined} refYear={refYear} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      )}
      {rest > 0 && (
        <button
          type="button"
          onClick={onMore}
          className="min-h-[44px] self-center rounded-[22px] border border-[#C9D0D8] bg-white px-5 text-sm text-[#17202B]"
        >
          {`${rest.toLocaleString("ko-KR")}건 더 보기`}
        </button>
      )}
    </section>
  );
}
