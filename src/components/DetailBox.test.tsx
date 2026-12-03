import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { Round, UnitView } from "@/lib/types";

import { DetailBox } from "./DetailBox";

const past: Round = {
  id: "2026001:1",
  min: 1100000000,
  rate: 0.9,
  fail: 5,
  stat: "유찰",
  be: "2026-11-20T10:00:00+09:00",
  pv: false,
  url: "https://www.onbid.co.kr/old",
};
const cur: Round = {
  id: "2026001:2",
  min: 960000000,
  rate: 0.795,
  fail: 6,
  stat: "유찰",
  be: "2026-12-07T10:00:00+09:00",
  pv: true,
  url: "https://www.onbid.co.kr/cur",
};

const view: UnitView = {
  uid: "2026001",
  nm: "테스트 물건",
  sd: "서울특별시",
  sgg: "성북구",
  lat: 37.6,
  lng: 127.0,
  geo: "approx",
  use: "상가용및업무용건물",
  prpt: "건물",
  apr: 1208080000,
  seen: "2026-12-01",
  rounds: [past, cur],
  g: 1,
  cur,
};

describe("DetailBox", () => {
  it("renders one table row per round with the current round marked", () => {
    render(<DetailBox view={view} refYear={2026} now={new Date("2026-12-03T10:00:00+09:00")} onClose={() => {}} />);
    const rows = within(screen.getAllByRole("table")[0]).getAllByRole("row");
    // 헤더 1줄 + 회차 2줄
    expect(rows).toHaveLength(3);
    const curRow = rows[2];
    expect(within(curRow).getByText("지금")).toBeInTheDocument();
    expect(within(rows[1]).queryByText("지금")).toBeNull();
  });

  it("links the original notice to the current round url", () => {
    render(<DetailBox view={view} refYear={2026} now={new Date("2026-12-03T10:00:00+09:00")} onClose={() => {}} />);
    const link = screen.getByRole("link", { name: "온비드 원문에서 확인하기" });
    expect(link).toHaveAttribute("href", cur.url);
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("does not link urls outside onbid", () => {
    const bad = { ...view, cur: { ...cur, url: "javascript:alert(1)" } };
    render(<DetailBox view={bad} refYear={2026} now={new Date("2026-12-03T10:00:00+09:00")} onClose={() => {}} />);
    expect(screen.queryByRole("link", { name: "온비드 원문에서 확인하기" })).toBeNull();
    expect(screen.getByText(/원문 링크가 없습니다/)).toBeInTheDocument();
  });
});

describe("DetailBox — 일괄 입찰", () => {
  const now = new Date("2026-12-03T10:00:00+09:00");

  it("bat true 면 일괄 입찰 표식과 합계 문구를 보인다", () => {
    render(<DetailBox view={{ ...view, bat: true }} refYear={2026} now={now} onClose={() => {}} />);
    expect(screen.getByText("일괄 입찰")).toBeInTheDocument();
    expect(screen.getByText("금액은 함께 파는 물건들의 합계입니다")).toBeInTheDocument();
  });

  it("bat 이 없으면 일괄 입찰 표식과 합계 문구를 보이지 않는다", () => {
    render(<DetailBox view={view} refYear={2026} now={now} onClose={() => {}} />);
    expect(screen.queryByText("일괄 입찰")).toBeNull();
    expect(screen.queryByText("금액은 함께 파는 물건들의 합계입니다")).toBeNull();
  });
});
