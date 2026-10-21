// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useDebouncedValue } from "./useDebouncedValue";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

function renderDebounced(initial: string) {
  return renderHook(({ value }) => useDebouncedValue(value, 300), {
    initialProps: { value: initial },
  });
}

it("returns the first value without waiting", () => {
  const { result } = renderDebounced("kalo");

  expect(result.current).toBe("kalo");
});

it("holds a new value back until the delay has passed", () => {
  const { result, rerender } = renderDebounced("");

  rerender({ value: "kalo" });
  expect(result.current).toBe("");

  act(() => vi.advanceTimersByTime(299));
  expect(result.current).toBe("");

  act(() => vi.advanceTimersByTime(1));
  expect(result.current).toBe("kalo");
});

it("restarts the delay on every change and skips the values in between", () => {
  const { result, rerender } = renderDebounced("");

  for (const value of ["k", "ka", "kal"]) {
    rerender({ value });
    act(() => vi.advanceTimersByTime(200));
    expect(result.current).toBe("");
  }

  act(() => vi.advanceTimersByTime(300));
  expect(result.current).toBe("kal");
});
