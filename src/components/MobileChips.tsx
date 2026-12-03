import { USE_CHIPS, type Filter } from "@/lib/types";
import { Chip } from "./Chip";

interface MobileChipsProps {
  filter: Filter;
  sds: string[];
  onChange: (f: Filter) => void;
  /** 「걸러 보기」 단추를 누르면 전체 화면 시트를 연다 */
  onOpenSheet: () => void;
  /** 걸러 보기에서 켜진 조건 수 */
  count: number;
}

/**
 * 휴대폰 목록 탭의 가로 칩 줄 — 걸러 보기 · 역 거리 · 시도 · 용도.
 * @param props 걸러 보기 상태와 처리들
 * @returns 가로로 넘기는 칩 줄 (데스크톱에서는 숨김)
 */
export function MobileChips({ filter, sds, onChange, onOpenSheet, count }: MobileChipsProps) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 md:hidden">
      <div className="flex w-max gap-1.5 py-1">
        <button
          type="button"
          onClick={onOpenSheet}
          className="min-h-[36px] shrink-0 rounded-[18px] border border-[#C9D0D8] bg-white px-3.5 text-sm text-[#17202B]"
        >
          {count > 0 ? `걸러 보기 ${count}` : "걸러 보기"}
        </button>
        {([0.5, 1, 2] as const).map((v) => (
          <Chip
            key={v}
            solid
            active={filter.km === v}
            onClick={() => onChange({ ...filter, km: filter.km === v ? null : v })}
          >
            {`${v}km`}
          </Chip>
        ))}
        {sds.map((s) => (
          <Chip
            key={s}
            active={filter.sd === s}
            onClick={() => onChange({ ...filter, sd: filter.sd === s ? null : s, sgg: null })}
          >
            {s}
          </Chip>
        ))}
        {USE_CHIPS.map((c) => (
          <Chip
            key={c.key}
            active={filter.uses.includes(c.key)}
            onClick={() => {
              const has = filter.uses.includes(c.key);
              const uses = USE_CHIPS.map((u) => u.key).filter((k) =>
                k === c.key ? !has : filter.uses.includes(k),
              );
              onChange({ ...filter, uses });
            }}
          >
            {c.label}
          </Chip>
        ))}
      </div>
    </div>
  );
}
