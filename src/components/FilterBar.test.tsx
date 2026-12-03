import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DEFAULT_FILTER } from "@/lib/filter";

import { FilterBar } from "./FilterBar";

describe("FilterBar", () => {
  it("sets km to 1 when the 1km chip is pressed", async () => {
    const onChange = vi.fn();
    render(<FilterBar filter={DEFAULT_FILTER} onChange={onChange} sds={["서울특별시"]} sggs={[]} />);
    await userEvent.click(screen.getByRole("button", { name: "1km" }));
    expect(onChange).toHaveBeenCalledWith({ ...DEFAULT_FILTER, km: 1 });
  });

  it("clears km when the pressed distance chip is pressed again", async () => {
    const onChange = vi.fn();
    render(<FilterBar filter={{ ...DEFAULT_FILTER, km: 1 }} onChange={onChange} sds={[]} sggs={[]} />);
    await userEvent.click(screen.getByRole("button", { name: "1km" }));
    expect(onChange).toHaveBeenCalledWith({ ...DEFAULT_FILTER, km: null });
  });
});
