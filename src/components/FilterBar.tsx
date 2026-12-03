import { DEFAULT_FILTER } from "@/lib/filter";
import { USE_CHIPS, type Filter, type UseKey } from "@/lib/types";
import { Chip } from "./Chip";
import { PRICE_OPTIONS, priceKey } from "./viewText";

interface FilterBarProps {
  filter: Filter;
  onChange: (f: Filter) => void;
  /** 자료에 있는 시도 목록 */
  sds: string[];
  /** 고른 시도의 시군구 목록 (시도가 없으면 빈 배열) */
  sggs: string[];
}

const SELECT_CLS =
  "h-11 w-full min-w-0 rounded-lg border border-[#C9D0D8] bg-white px-2.5 text-[15px] text-[#17202B] disabled:bg-[#EEF1F4]";
const LABEL_CLS = "flex min-w-0 flex-col gap-1.5 text-[13px] text-[#5A6573]";
const FIELD_CLS = "min-w-0 flex-1 basis-[150px]";

/**
 * 걸러 보기 묶음. 데스크톱 가로 줄과 휴대폰 전체 화면 시트에서 같이 쓴다.
 * @param props 상태 · 바뀜 처리 · 시도 · 시군구 목록
 * @returns 걸러 보기 폼 영역
 */
export function FilterBar({ filter, onChange, sds, sggs }: FilterBarProps) {
  const toggleUse = (k: UseKey): void => {
    const set = new Set<UseKey>(filter.uses);
    if (set.has(k)) set.delete(k);
    else set.add(k);
    const uses = USE_CHIPS.map((c) => c.key).filter((key) => set.has(key));
    onChange({ ...filter, uses });
  };

  const toggleKm = (v: 0.5 | 1 | 2): void => {
    onChange({ ...filter, km: filter.km === v ? null : v });
  };

  const pk = priceKey(filter.minPrice, filter.maxPrice);
  const setPrice = (key: string): void => {
    const hit = PRICE_OPTIONS.find((o) => o.key === key);
    if (hit === undefined) return;
    onChange({ ...filter, minPrice: hit.min, maxPrice: hit.max });
  };

  return (
    <div role="search" aria-label="걸러 보기" className="flex flex-col gap-3 bg-white p-4">
      <div className="flex flex-wrap items-end gap-2.5">
        <label className={`${LABEL_CLS} min-w-0 flex-[3] basis-[240px]`}>
          주소 · 물건명 검색
          <input
            type="search"
            placeholder="예: 하월곡동, 상계동"
            value={filter.q}
            onChange={(e) => onChange({ ...filter, q: e.target.value })}
            className={SELECT_CLS}
          />
        </label>
        <label className={`${LABEL_CLS} ${FIELD_CLS}`}>
          시도
          <select
            className={SELECT_CLS}
            value={filter.sd ?? ""}
            onChange={(e) => onChange({ ...filter, sd: e.target.value || null, sgg: null })}
          >
            <option value="">전체</option>
            {sds.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className={`${LABEL_CLS} ${FIELD_CLS}`}>
          시군구
          <select
            className={SELECT_CLS}
            disabled={filter.sd === null}
            value={filter.sgg ?? ""}
            onChange={(e) => onChange({ ...filter, sgg: e.target.value || null })}
          >
            <option value="">전체</option>
            {sggs.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className={`${LABEL_CLS} ${FIELD_CLS}`}>
          최저입찰가
          <select className={SELECT_CLS} value={pk} onChange={(e) => setPrice(e.target.value)}>
            {PRICE_OPTIONS.map((o) => (
              <option key={o.key} value={o.key}>
                {o.label}
              </option>
            ))}
            {pk === "custom" && <option value="custom">직접 지정</option>}
          </select>
        </label>
        <label className={`${LABEL_CLS} ${FIELD_CLS}`}>
          유찰 횟수
          <select
            className={SELECT_CLS}
            value={filter.minFail === null ? "" : String(filter.minFail)}
            onChange={(e) =>
              onChange({ ...filter, minFail: e.target.value === "" ? null : Number(e.target.value) })
            }
          >
            <option value="">전체</option>
            <option value="1">1회 이상</option>
            <option value="3">3회 이상</option>
            <option value="5">5회 이상</option>
          </select>
        </label>
        <label className={`${LABEL_CLS} ${FIELD_CLS}`}>
          입찰 마감
          <select
            className={SELECT_CLS}
            value={filter.deadline ?? ""}
            onChange={(e) =>
              onChange({
                ...filter,
                deadline: e.target.value === "week" || e.target.value === "month" ? e.target.value : null,
              })
            }
          >
            <option value="">전체</option>
            <option value="week">이번 주</option>
            <option value="month">이번 달</option>
          </select>
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-x-7 gap-y-2.5">
        <fieldset className="flex flex-wrap items-center gap-2 border-0 p-0">
          <legend className="float-left mr-1 p-0 text-[13px] text-[#5A6573]">새 노선 역에서</legend>
          {([0.5, 1, 2] as const).map((v) => (
            <Chip key={v} solid active={filter.km === v} onClick={() => toggleKm(v)}>
              {`${v}km`}
            </Chip>
          ))}
        </fieldset>
        <fieldset className="flex flex-wrap items-center gap-2 border-0 p-0">
          <legend className="float-left mr-1 p-0 text-[13px] text-[#5A6573]">용도</legend>
          {USE_CHIPS.map((c) => (
            <Chip key={c.key} active={filter.uses.includes(c.key)} onClick={() => toggleUse(c.key)}>
              {c.label}
            </Chip>
          ))}
        </fieldset>
        <label className="flex min-h-[36px] items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="h-5 w-5 m-0"
            checked={filter.pv}
            onChange={(e) => onChange({ ...filter, pv: e.target.checked })}
          />
          수의계약 가능만
        </label>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_FILTER)}
          className="ml-auto min-h-[36px] px-1 text-sm text-[#1F5FBF] hover:text-[#174A96]"
        >
          지우기
        </button>
      </div>
    </div>
  );
}
