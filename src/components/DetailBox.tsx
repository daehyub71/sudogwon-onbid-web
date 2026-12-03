import { formatDate, formatDistance, formatWon } from "@/lib/format";
import type { Station, UnitView } from "@/lib/types";
import { deadlineText, geoLabel, roundMinText, roundRateText, useLabel } from "./viewText";

interface DetailBoxProps {
  view: UnitView;
  station?: Station;
  refYear: number;
  now: Date;
  onClose: () => void;
}

/**
 * 고른 물건 상자 — 데스크톱은 지도 위 오른쪽, 휴대폰은 아래에서 올라오는 시트.
 * 위치 · 크기는 부모(지도 영역)의 Tailwind 클래스가 정한다.
 * @param props 물건 · 역 · 기준 해 · 기준 시각 · 닫기 처리
 * @returns 물건 상자
 */
export function DetailBox({ view, station, refYear, now, onClose }: DetailBoxProps) {
  const cur = view.cur;
  const nowMs = now.getTime();
  const isPast = (be: string | undefined): boolean => be !== undefined && Date.parse(be) < nowMs;
  const period = `${cur.bs !== undefined ? formatDate(cur.bs, refYear) : "없음"} ~ ${
    cur.be !== undefined ? deadlineText(cur.be, refYear) : "없음"
  }`;
  const apr = view.apr !== undefined ? formatWon(view.apr) : "없음";
  const showStation = station !== undefined && view.d !== undefined;

  return (
    <section
      aria-label="고른 물건"
      className="fixed inset-x-0 bottom-0 z-[1100] flex max-h-[75vh] flex-col gap-4 overflow-y-auto rounded-t-2xl border border-[#DDE2E8] bg-white p-5 shadow-lg md:absolute md:inset-auto md:right-4 md:top-4 md:z-[1000] md:max-h-[688px] md:w-[380px] md:rounded-[10px]"
    >
      <span aria-hidden="true" className="mx-auto h-1 w-10 shrink-0 rounded-full bg-[#C9D0D8] md:hidden" />
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 text-xs">
          <span className="rounded-full bg-[#EEF1F4] px-2 py-0.5 text-[#3D4855]">{useLabel(view.use)}</span>
          {cur.pv && (
            <span className="rounded-full bg-[#E8F0FB] px-2 py-0.5 text-[#174A96]">수의계약 가능</span>
          )}
          {view.bat === true && (
            <span className="rounded-full bg-[#FDF0E6] px-2 py-0.5 text-[#B4500A]">일괄 입찰</span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] min-w-[44px] shrink-0 rounded-lg px-2 text-sm text-[#1F5FBF] hover:bg-[#E8F0FB]"
        >
          닫기
        </button>
      </div>
      <h2 className="m-0 break-words text-lg font-bold leading-snug">{view.nm}</h2>
      {showStation && (
        <p className="m-0 text-sm text-[#5A6573]">{`${station.name} ${formatDistance(view.d ?? 0)}`}</p>
      )}
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-[#5A6573]">최저입찰가</dt>
        <dd className="m-0 font-bold">
          {roundMinText(cur)}
          {view.bat === true && (
            <span className="block text-xs font-normal text-[#5A6573]">금액은 함께 파는 물건들의 합계입니다</span>
          )}
        </dd>
        <dt className="text-[#5A6573]">감정가</dt>
        <dd className="m-0">{apr}</dd>
        <dt className="text-[#5A6573]">최저가율</dt>
        <dd className="m-0">
          {roundRateText(cur)}
          {cur.rate !== undefined && <span className="text-xs text-[#5A6573]"> = 최저입찰가 ÷ 감정가</span>}
        </dd>
        <dt className="text-[#5A6573]">유찰</dt>
        <dd className="m-0">{`${cur.fail}회`}</dd>
        <dt className="text-[#5A6573]">입찰 기간</dt>
        <dd className="m-0">{period}</dd>
        <dt className="text-[#5A6573]">상태</dt>
        <dd className="m-0">{cur.stat}</dd>
        <dt className="text-[#5A6573]">재산 유형</dt>
        <dd className="m-0 break-words">{view.prpt}</dd>
      </dl>
      <div className="flex flex-col gap-2">
        <h3 className="m-0 text-sm font-medium text-[#3D4855]">{`입찰 회차 ${view.rounds.length}회`}</h3>
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-[#DDE2E8] text-[#5A6573]">
              <th className="py-1.5 pr-2 font-normal">마감</th>
              <th className="py-1.5 pr-2 font-normal">최저입찰가</th>
              <th className="py-1.5 font-normal">최저가율</th>
            </tr>
          </thead>
          <tbody>
            {view.rounds.map((r) => {
              const isCur = r.id === cur.id;
              const past = isPast(r.be);
              let rowCls = "border-b border-[#EEF1F4]";
              if (isCur) rowCls += " bg-[#E8F0FB] font-bold";
              else if (past) rowCls += " text-[#8A93A0]";
              return (
                <tr key={r.id} className={rowCls}>
                  <td className="py-1.5 pr-2">
                    {r.be !== undefined ? formatDate(r.be, refYear) : "없음"}
                    {isCur && (
                      <span className="ml-1.5 rounded-full bg-[#1F5FBF] px-2 py-0.5 text-xs font-medium text-white">
                        지금
                      </span>
                    )}
                  </td>
                  <td className="py-1.5 pr-2">{roundMinText(r)}</td>
                  <td className="py-1.5">{roundRateText(r)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="m-0 text-sm text-[#3D4855]">
        {`${geoLabel(view.geo)}${view.emd !== undefined ? ` · ${view.emd}` : ""}`}
      </p>
      <p className="m-0 text-xs text-[#5A6573]">{`처음 본 날 ${formatDate(view.seen, refYear)}`}</p>
      {isOnbidUrl(cur.url) ? (
        <a
          href={cur.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-12 items-center justify-center rounded-full bg-[#1F5FBF] text-[15px] font-medium text-white hover:bg-[#174A96]"
        >
          온비드 원문에서 확인하기
        </a>
      ) : (
        <p className="m-0 text-sm text-[#5A6573]">원문 링크가 없습니다. 온비드에서 물건관리번호 {view.uid} 로 찾아 주세요.</p>
      )}
      <p className="m-0 text-xs leading-relaxed text-[#5A6573]">
        공식 자료가 아닙니다. 입찰 조건과 일정은 온비드 원문이 기준입니다.
      </p>
    </section>
  );
}

/** 온비드 원문 주소만 링크로 낸다 — 피드가 바뀌어도 다른 곳으로 보내지 않는다(배포 전 보안 점검). */
export function isOnbidUrl(url: string): boolean {
  return url.startsWith("https://www.onbid.co.kr/");
}
