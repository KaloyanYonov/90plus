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

function renderPage() {
  render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<p>Dashboard</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

function submit() {
  renderPage();
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "login@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "password" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Log in" }));
}

it("disables invalid inputs and guards direct form submission", () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  renderPage();
  const button = screen.getByRole<HTMLButtonElement>("button", {
    name: "Log in",
  });
  expect(button.disabled).toBe(true);
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "a" },
  });
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "invalid" },
  });
  expect(button.disabled).toBe(true);
  fireEvent.submit(button.closest("form")!);
  expect(fetch).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "login@example.com" },
  });
  expect(button.disabled).toBe(false);
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "" },
  });
  expect(button.disabled).toBe(true);
});

it("disables the button and blocks duplicate submissions while logging in", async () => {
  let resolve!: (response: {
    ok: boolean;
    json: () => Promise<{ error: string }>;
  }) => void;
  const fetch = vi.fn().mockReturnValue(
    new Promise((done) => {
      resolve = done;
    }),
  );
  vi.stubGlobal("fetch", fetch);
  submit();
  const button = screen.getByRole<HTMLButtonElement>("button", {
    name: "Logging in...",
  });
  expect(button.disabled).toBe(true);
  fireEvent.submit(button.closest("form")!);
  expect(fetch).toHaveBeenCalledTimes(1);
  resolve({
    ok: false,
    json: async () => ({ error: "Invalid email or password" }),
  });
  await screen.findByRole("alert");
  expect(button.disabled).toBe(false);
});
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
