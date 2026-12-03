import { formatDate, formatDistance, formatWon } from "@/lib/format";
import type { Station, UnitView } from "@/lib/types";
import { deadlineText, geoLabel, rateLine, roundMinText, useLabel } from "./viewText";

interface UnitCardProps {
  view: UnitView;
  /** 가까운 새 노선 역 (없으면 역 줄을 내지 않는다) */
  station?: Station;
  refYear: number;
  onOpen: (uid: string) => void;
}

/**
 * 물건 한 장. 값은 지금 회차(cur)를 쓴다.
 * @param props 물건 · 역 · 기준 해 · 열기 처리
 * @returns 누를 수 있는 물건 카드
 */
export function UnitCard({ view, station, refYear, onOpen }: UnitCardProps) {
  const cur = view.cur;
  const apr = view.apr !== undefined ? formatWon(view.apr) : "없음";
  const showStation = station !== undefined && view.d !== undefined;
  const showGeo = view.geo !== "building";

  return (
    <button
      type="button"
      onClick={() => onOpen(view.uid)}
      className="flex w-full min-w-0 flex-col gap-1.5 rounded-[10px] border border-[#DDE2E8] bg-white p-4 text-left hover:border-[#1F5FBF] min-h-[44px]"
    >
      <span className="block break-words text-[15px] font-medium leading-snug text-[#17202B]">{view.nm}</span>
      <span className="flex flex-wrap gap-1.5 text-xs">
        <span className="rounded-full bg-[#EEF1F4] px-2 py-0.5 text-[#3D4855]">{useLabel(view.use)}</span>
        {cur.pv && (
          <span className="rounded-full bg-[#E8F0FB] px-2 py-0.5 text-[#174A96]">수의계약 가능</span>
        )}
        {view.bat === true && (
          <span className="rounded-full bg-[#FDF0E6] px-2 py-0.5 text-[#B4500A]">일괄 입찰</span>
        )}
      </span>
      <span className="block text-[13px] text-[#5A6573]">
        최저입찰가 <b className="text-base text-[#17202B]">{roundMinText(cur)}</b>
      </span>
      {view.bat === true && (
        <span className="block text-xs text-[#5A6573]">금액은 함께 파는 물건들의 합계입니다</span>
      )}
      <span className="block text-[13px] text-[#5A6573]">{`감정가 ${apr}`}</span>
      <span className="block text-[13px] text-[#5A6573]">
        {rateLine(cur)}
      </span>
      <span className="block text-[13px] text-[#5A6573]">{`유찰 ${cur.fail}회`}</span>
      {cur.be !== undefined && (
        <span className="block text-[13px] text-[#5A6573]">{`마감 ${deadlineText(cur.be, refYear)}`}</span>
      )}
      {showStation && (
        <span className="block text-[13px] text-[#5A6573]">
          {`${station.name} ${formatDistance(view.d ?? 0)}`}
        </span>
      )}
      {view.g > 1 && <span className="block text-[13px] text-[#5A6573]">{`같은 건물 ${view.g}건`}</span>}
      {showGeo && <span className="block text-[13px] text-[#5A6573]">{geoLabel(view.geo)}</span>}
    </button>
  );
}
