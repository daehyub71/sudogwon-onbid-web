import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { Round, Station, UnitView } from "@/lib/types";

import { UnitCard } from "./UnitCard";

const round: Round = {
  id: "2026001:1",
  min: 960000000,
  rate: 0.795,
  fail: 6,
  stat: "유찰",
  be: "2026-12-07T10:00:00+09:00",
  pv: true,
  url: "https://www.onbid.co.kr/x",
};

function makeView(patch: Partial<UnitView> = {}): UnitView {
  return {
    uid: "2026001",
    nm: "서울특별시 성북구 하월곡동 88-500 토지 및 건물",
    sd: "서울특별시",
    sgg: "성북구",
    lat: 37.6,
    lng: 127.0,
    geo: "building",
    use: "상가용및업무용건물",
    prpt: "건물",
    apr: 1208080000,
    seen: "2026-12-01",
    rounds: [round],
    st: 3,
    d: 120,
    g: 1,
    cur: round,
    ...patch,
  };
}

const station: Station = { i: 3, name: "동북선 미아사거리(가칭)", line: "동북선", tier: 1, lat: 37.6, lng: 127.0 };

describe("UnitCard", () => {
  it("shows the current round amount and rate with the formula", () => {
    render(<UnitCard view={makeView()} station={station} refYear={2026} onOpen={() => {}} />);
    expect(screen.getByText("9억 6,000만원")).toBeInTheDocument();
    expect(screen.getByText("감정가 12억 808만원")).toBeInTheDocument();
    expect(screen.getByText("최저가율 79.5% = 최저입찰가 ÷ 감정가")).toBeInTheDocument();
    expect(screen.getByText("수의계약 가능")).toBeInTheDocument();
    expect(screen.getByText("마감 12월 7일")).toBeInTheDocument();
    expect(screen.getByText("동북선 미아사거리(가칭) 120m")).toBeInTheDocument();
  });

  it("shows the same-building count when more than one unit shares the building", () => {
    render(<UnitCard view={makeView({ g: 3 })} station={station} refYear={2026} onOpen={() => {}} />);
    expect(screen.getByText("같은 건물 3건")).toBeInTheDocument();
  });

  it("shows the approximate-location label for approx geo", () => {
    render(<UnitCard view={makeView({ geo: "approx" })} refYear={2026} onOpen={() => {}} />);
    expect(screen.getByText("개략 위치")).toBeInTheDocument();
  });

  it("calls onOpen with the uid when pressed", async () => {
    const onOpen = vi.fn();
    render(<UnitCard view={makeView()} refYear={2026} onOpen={onOpen} />);
    await userEvent.click(screen.getByRole("button"));
    expect(onOpen).toHaveBeenCalledWith("2026001");
  });
});

describe("UnitCard — 일괄 입찰", () => {
  it("bat true 면 일괄 입찰 표식과 합계 문구를 보인다", () => {
    render(<UnitCard view={makeView({ bat: true })} station={station} refYear={2026} onOpen={() => {}} />);
    expect(screen.getByText("일괄 입찰")).toBeInTheDocument();
    expect(screen.getByText("금액은 함께 파는 물건들의 합계입니다")).toBeInTheDocument();
  });

  it("bat 이 없으면 일괄 입찰 표식과 합계 문구를 보이지 않는다", () => {
    render(<UnitCard view={makeView()} station={station} refYear={2026} onOpen={() => {}} />);
    expect(screen.queryByText("일괄 입찰")).toBeNull();
    expect(screen.queryByText("금액은 함께 파는 물건들의 합계입니다")).toBeNull();
  });
});
