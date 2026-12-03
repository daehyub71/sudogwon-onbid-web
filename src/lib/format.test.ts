import { describe, expect, it } from "vitest";
import { formatDate, formatDistance, formatRate, formatWon } from "./format";

describe("formatWon — 억 · 만원 (만원 미만 버림)", () => {
  it.each([
    [960000000, "9억 6,000만원"],
    [1208080000, "12억 808만원"],
    [15980000000, "159억 8,000만원"],
    [141900000, "1억 4,190만원"],
    [300000000, "3억원"],
    [85000000, "8,500만원"],
    [5000, "5,000원"],
    [1208089999, "12억 808만원"],
  ])("%d → %s", (n, s) => expect(formatWon(n)).toBe(s));
});

describe("formatRate", () => {
  it("소수 한 자리 %", () => {
    expect(formatRate(0.795)).toBe("79.5%");
    expect(formatRate(1)).toBe("100.0%");
    expect(formatRate(0.5551)).toBe("55.5%");
  });
});

describe("formatDistance", () => {
  it("1km 미만은 10m 단위 m, 이상은 소수 한 자리 km", () => {
    expect(formatDistance(123)).toBe("120m");
    expect(formatDistance(999)).toBe("1.0km");
    expect(formatDistance(1530)).toBe("1.5km");
  });
});

describe("formatDate — 기준 해와 같으면 해를 뺀다", () => {
  it("같은 해", () => expect(formatDate("2026-12-07T17:00:00+09:00", 2026)).toBe("12월 7일"));
  it("다른 해", () => expect(formatDate("2027-01-06T17:00:00+09:00", 2026)).toBe("2027년 1월 6일"));
  it("날짜만", () => expect(formatDate("2026-12-03", 2026)).toBe("12월 3일"));
});
