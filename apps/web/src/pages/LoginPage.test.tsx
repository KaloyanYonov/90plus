// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import LoginPage from "./LoginPage";

vi.mock("../hooks/useSession", () => ({
  useSession: () => ({ loading: false, authenticated: false, error: "" }),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function submit() {
  render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<p>Dashboard</p>} />
      </Routes>
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "login@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "password" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Log in" }));
}

it("sends credentials with cookies and redirects to dashboard", async () => {
  const fetch = vi.fn().mockResolvedValue({ ok: true });
  vi.stubGlobal("fetch", fetch);
  submit();
  expect(await screen.findByText("Dashboard")).toBeTruthy();
  expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/login$/), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email: "login@example.com", password: "password" }),
  });
});

it("shows the server error and allows retry", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: "Invalid email or password" }),
    }),
  );
  submit();
  expect((await screen.findByRole("alert")).textContent).toBe(
    "Invalid email or password",
  );
  expect(
    screen.getByRole<HTMLButtonElement>("button", { name: "Log in" }).disabled,
  ).toBe(false);
});
