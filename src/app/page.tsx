"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";

import { DetailBox } from "@/components/DetailBox";
import { FilterBar } from "@/components/FilterBar";
import { MobileChips } from "@/components/MobileChips";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { UnitCard } from "@/components/UnitCard";
import { UnitList } from "@/components/UnitList";
import { activeCount, summarizeFilter } from "@/components/viewText";
import { DEFAULT_FILTER, applyFilter, currentRound, parseQuery, toQuery } from "@/lib/filter";
import type { Filter, SiteData, SortKey, UnitView } from "@/lib/types";

const MapView = dynamic(() => import("@/components/MapView"), { ssr: false });

const PAGE_SIZE = 30;

/** 휴대폰 아래 탭 — 지도 · 목록. 데스크톱은 둘 다 보여 준다. */
type MobileTab = "map" | "list";

/**
 * 첫 화면 — 걸러 보기 · 지도 · 물건 목록 · 고른 물건 상자.
 * @returns 공매 물건 지도 페이지
 */
export default function Home() {
  const [data, setData] = useState<SiteData | null>(null);
  const [failed, setFailed] = useState(false);
  const [now] = useState(() => new Date());
  const [filter, setFilter] = useState<Filter>(() =>
    typeof window === "undefined" ? DEFAULT_FILTER : parseQuery(window.location.search),
  );
  const [selected, setSelected] = useState<string | null>(() =>
    typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("id"),
  );
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [mobileTab, setMobileTab] = useState<MobileTab>("map");
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterExpanded, setFilterExpanded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/data/site.json")
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<SiteData>;
      })
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const allViews = useMemo<UnitView[]>(
    () => (data ? data.items.map((u) => ({ ...u, cur: currentRound(u, now) })) : []),
    [data, now],
  );
  const views = useMemo<UnitView[]>(
    () => (data ? applyFilter(data.items, filter, now) : []),
    [data, filter, now],
  );
  const selectedView = useMemo<UnitView | null>(
    () => (selected !== null ? (allViews.find((v) => v.uid === selected) ?? null) : null),
    [allViews, selected],
  );
  const selectedUid = selectedView?.uid ?? null;

  const stationByI = useMemo(
    () => new Map((data?.stations ?? []).map((s) => [s.i, s] as const)),
    [data],
  );
  const selStation =
    selectedView?.st !== undefined ? stationByI.get(selectedView.st) : undefined;

  const sds = useMemo(
    () => [...new Set((data?.items ?? []).map((u) => u.sd))].sort((a, b) => a.localeCompare(b, "ko")),
    [data],
  );
  const sggs = useMemo(
    () =>
      filter.sd === null
        ? []
        : [
            ...new Set(
              (data?.items ?? []).filter((u) => u.sd === filter.sd).map((u) => u.sgg),
            ),
          ].sort((a, b) => a.localeCompare(b, "ko")),
    [data, filter.sd],
  );

  // 주소창 쿼리를 걸러 보기 · 고른 물건과 맞춘다 (새 기록을 쌓지 않는다)
  useEffect(() => {
    if (data === null) return;
    const parts = [toQuery(filter)];
    if (selectedUid !== null) parts.push(`id=${encodeURIComponent(selectedUid)}`);
    const qs = parts.filter((p) => p !== "").join("&");
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  }, [data, filter, selectedUid]);

  const changeFilter = (f: Filter): void => {
    setFilter(f);
    setVisible(PAGE_SIZE);
  };
  const changeSort = (s: SortKey): void => changeFilter({ ...filter, sort: s });
  const openUnit = (uid: string): void => {
    setSelected(uid);
    setMobileTab("map");
  };

  const ring =
    selectedView !== null && selStation !== undefined && filter.km !== null
      ? { lat: selStation.lat, lng: selStation.lng, km: filter.km }
      : null;

  const nearby = useMemo<UnitView[]>(() => {
    if (selectedView === null || selectedView.st === undefined) return [];
    const st = selectedView.st;
    return allViews
      .filter((v) => v.st === st && v.uid !== selectedView.uid && v.d !== undefined && v.d <= 1000)
      .sort((a, b) => (a.d ?? 0) - (b.d ?? 0))
      .slice(0, 6);
  }, [allViews, selectedView]);

  if (failed) {
    return <main className="p-4 text-[15px]">자료를 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.</main>;
  }
  if (data === null) {
    return <main className="p-4 text-[15px]">자료를 불러오는 중…</main>;
  }

  const refYear = now.getFullYear();
  const count = activeCount(filter);
  const filterCollapsed = selectedView !== null && !filterExpanded;
  const listTabHidden = mobileTab === "map" ? "max-md:hidden" : "";
  const mapTabHidden = mobileTab === "list" ? "max-md:hidden" : "";
  const mapHeight = selectedView !== null ? "h-[calc(100dvh-72px)] md:h-[720px]" : "h-[calc(100dvh-72px)] md:h-[560px]";

  const filterBar = (
    <FilterBar filter={filter} onChange={changeFilter} sds={sds} sggs={sggs} />
  );

  return (
    <div className={`min-h-dvh bg-[#F6F7F9] text-[#17202B] ${mobileTab === "list" ? "pb-[88px] md:pb-0" : ""}`}>
      <div className="mx-auto flex w-full max-w-[1440px] min-w-0 flex-col">
        <div className={listTabHidden === "" ? "" : "max-md:hidden"}>
          <SiteHeader generatedAt={data.meta.generated_at} count={data.items.length} />
        </div>

        <div className="hidden md:block">
          {filterCollapsed ? (
            <div className="flex items-center gap-3 border-b border-[#DDE2E8] bg-white px-6 py-3 text-sm">
              <span className="min-w-0 truncate text-[#3D4855]">{summarizeFilter(filter)}</span>
              <button
                type="button"
                aria-expanded={false}
                onClick={() => setFilterExpanded(true)}
                className="ml-auto min-h-[36px] shrink-0 text-[#1F5FBF] hover:text-[#174A96]"
              >
                걸러 보기 펼치기
              </button>
            </div>
          ) : (
            <div className="flex flex-col">
              {filterBar}
              {selectedView !== null && (
                <button
                  type="button"
                  aria-expanded={true}
                  onClick={() => setFilterExpanded(false)}
                  className="self-end px-6 pb-2 text-sm text-[#1F5FBF] hover:text-[#174A96]"
                >
                  걸러 보기 접기
                </button>
              )}
            </div>
          )}
        </div>

        <section aria-label="지도" className={`relative w-full min-w-0 ${mapHeight} ${mapTabHidden}`}>
          <MapView
            className="h-full w-full"
            units={views}
            stations={data.stations}
            lines={data.lines}
            selectedUid={selectedUid}
            onSelect={openUnit}
            ring={ring}
          />

          <div className="absolute inset-x-0 top-0 z-[1000] flex flex-col gap-2 bg-gradient-to-b from-white to-white/95 p-3 md:hidden">
            <input
              type="search"
              aria-label="주소 · 물건명 검색"
              placeholder="예: 하월곡동, 상계동"
              value={filter.q}
              onChange={(e) => changeFilter({ ...filter, q: e.target.value })}
              className="h-11 w-full rounded-lg border border-[#C9D0D8] bg-white px-3 text-[15px] text-[#17202B]"
            />
            <button
              type="button"
              onClick={() => setFilterOpen(true)}
              className="min-h-[44px] self-start rounded-[22px] border border-[#C9D0D8] bg-white px-4 text-sm text-[#17202B]"
            >
              {`걸러 보기 ${count}`}
            </button>
          </div>

          {selectedView !== null && (
            <DetailBox
              view={selectedView}
              station={selStation}
              refYear={refYear}
              now={now}
              onClose={() => setSelected(null)}
            />
          )}
        </section>

        {selectedView !== null && selectedView.st !== undefined && (
          <section aria-label="근처 물건" className="hidden px-6 pt-5 md:block">
            <h2 className="m-0 mb-3 text-[17px] font-bold">
              {`${selStation?.name ?? "새 노선 역"} 1km 안 다른 물건`}
            </h2>
            {nearby.length === 0 ? (
              <p className="m-0 text-sm text-[#5A6573]">1km 안에 다른 물건이 없습니다.</p>
            ) : (
              <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
                {nearby.map((v) => (
                  <li key={v.uid} className="min-w-0">
                    <UnitCard view={v} station={selStation} refYear={refYear} onOpen={openUnit} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <div className={`flex flex-col gap-3 pt-5 ${listTabHidden}`}>
          <MobileChips
            filter={filter}
            sds={sds}
            onChange={changeFilter}
            onOpenSheet={() => setFilterOpen(true)}
            count={count}
          />
          <UnitList
            views={views}
            visible={visible}
            summary={summarizeFilter(filter)}
            sort={filter.sort}
            onSort={changeSort}
            onMore={() => setVisible((n) => n + PAGE_SIZE)}
            onOpen={openUnit}
            stationByI={stationByI}
            refYear={refYear}
          />
        </div>

        <div className={listTabHidden}>
          <SiteFooter generatedAt={data.meta.generated_at} />
        </div>
      </div>

      {filterOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="걸러 보기"
          className="fixed inset-0 z-[1200] flex flex-col bg-white md:hidden"
        >
          <div className="flex items-center justify-between border-b border-[#DDE2E8] px-4 py-3">
            <h2 className="m-0 text-lg font-bold">걸러 보기</h2>
            <button
              type="button"
              onClick={() => setFilterOpen(false)}
              className="min-h-[44px] min-w-[44px] text-[#1F5FBF]"
            >
              닫기
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">{filterBar}</div>
          <div className="border-t border-[#DDE2E8] p-3">
            <button
              type="button"
              onClick={() => setFilterOpen(false)}
              className="min-h-[48px] w-full rounded-full bg-[#1F5FBF] text-[15px] font-medium text-white"
            >
              {`${views.length.toLocaleString("ko-KR")}건 보기`}
            </button>
          </div>
        </div>
      )}

      <nav
        aria-label="보기 바꾸기"
        className="fixed inset-x-0 bottom-0 z-[1300] grid h-[72px] grid-cols-2 border-t border-[#DDE2E8] bg-white md:hidden"
      >
        <button
          type="button"
          aria-pressed={mobileTab === "map"}
          onClick={() => setMobileTab("map")}
          className={`min-h-[44px] text-[13px] ${mobileTab === "map" ? "font-bold text-[#1F5FBF]" : "text-[#5A6573]"}`}
        >
          지도
        </button>
        <button
          type="button"
          aria-pressed={mobileTab === "list"}
          onClick={() => setMobileTab("list")}
          className={`min-h-[44px] text-[13px] ${mobileTab === "list" ? "font-bold text-[#1F5FBF]" : "text-[#5A6573]"}`}
        >
          {`목록 ${views.length.toLocaleString("ko-KR")}건`}
        </button>
      </nav>
    </div>
  );
}
