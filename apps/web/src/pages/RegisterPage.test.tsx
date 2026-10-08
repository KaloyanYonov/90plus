// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import RegisterPage from "./RegisterPage";

vi.mock("../hooks/useSession", () => ({
  useSession: () => ({ loading: false, authenticated: false, error: "" }),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderPage() {
  render(
    <MemoryRouter initialEntries={["/register"]}>
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<h1>Login</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

function changeField(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(new RegExp(`^${label}`)), {
    target: { value },
  });
}

function blurField(label: string) {
  fireEvent.blur(screen.getByLabelText(new RegExp(`^${label}`)));
}

function fillValidForm() {
  changeField("Email", "kalo@example.com");
  changeField("Username", "Kalo");
  changeField("Password", "secret");
  changeField("Confirm password", "secret");
}

describe("RegisterPage", () => {
  it("blocks repeated submissions until the response body is processed and allows retry", async () => {
    let resolveBody!: (body: { error: string }) => void;
    const body = new Promise<{ error: string }>((resolve) => {
      resolveBody = resolve;
    });
    type ErrorResponse = { ok: boolean; json: () => typeof body };
    let resolveRequest!: (response: ErrorResponse) => void;
    const request = new Promise<ErrorResponse>((resolve) => {
      resolveRequest = resolve;
    });
    const fetch = vi.fn().mockReturnValueOnce(request).mockResolvedValueOnce({
      ok: true,
    });
    vi.stubGlobal("fetch", fetch);
    renderPage();
    fillValidForm();
    const button = screen.getByRole<HTMLButtonElement>("button", {
      name: "Register",
    });
    const form = button.closest("form")!;

    fireEvent.click(button);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(button.disabled).toBe(true);
    expect(button.textContent).toBe("Registering...");
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.querySelector(".animate-spin")).not.toBeNull();
    fireEvent.click(button);
    fireEvent.submit(form);
    expect(fetch).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveRequest({ ok: false, json: () => body });
    });
    expect(button.disabled).toBe(true);
    await act(async () => {
      resolveBody({ error: "Email already in use" });
    });
    expect(screen.getByText("Email already in use")).toBeTruthy();
    expect(button.disabled).toBe(false);
    expect(button.textContent).toBe("Register");
    expect(button.querySelector(".animate-spin")).toBeNull();
    fireEvent.click(button);
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Login" })).toBeTruthy();
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("clears loading after a network failure and keeps invalid forms disabled", async () => {
    let rejectRequest!: (error: Error) => void;
    const request = new Promise<Response>((_resolve, reject) => {
      rejectRequest = reject;
    });
    const fetch = vi.fn().mockReturnValue(request);
    vi.stubGlobal("fetch", fetch);
    renderPage();
    fillValidForm();
    const button = screen.getByRole<HTMLButtonElement>("button", {
      name: "Register",
    });
    fireEvent.click(button);
    changeField("Email", "");
    await act(async () => {
      rejectRequest(new Error("Network unavailable"));
    });
    expect(
      screen.getByText("Could not reach the server. Please try again."),
    ).toBeTruthy();
    expect(button.getAttribute("aria-busy")).toBe("false");
    expect(button.disabled).toBe(true);
    changeField("Email", "kalo@example.com");
    expect(button.disabled).toBe(false);
  });

  it("starts disabled without field errors and still guards direct form submission", () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    renderPage();
    expect(screen.queryByText("Enter a valid email address")).toBeNull();
    expect(screen.queryByText("Username must be 3-20 characters")).toBeNull();
    const button = screen.getByRole<HTMLButtonElement>("button", {
      name: "Register",
    });
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(screen.queryByText("Enter a valid email address")).toBeNull();
    fireEvent.submit(button.closest("form")!);
    expect(screen.getByText("Enter a valid email address")).toBeTruthy();
    expect(screen.getByText("Username must be 3-20 characters")).toBeTruthy();
    expect(
      screen.getByText("Password must be at least 6 characters"),
    ).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    ["Email", "invalid", "kalo@example.com", "Enter a valid email address"],
    ["Username", "ab", "Kalo", "Username must be 3-20 characters"],
    ["Password", "short", "secret", "Password must be at least 6 characters"],
  ])(
    "validates %s only on blur and clears its error on edit",
    (label, invalid, valid, message) => {
      renderPage();
      changeField(label, invalid);
      expect(screen.queryByText(message)).toBeNull();
      blurField(label);
      expect(screen.getByText(message)).toBeTruthy();
      changeField(label, valid);
      expect(screen.queryByText(message)).toBeNull();
      blurField(label);
      expect(screen.queryByText(message)).toBeNull();
    },
  );

  it("revalidates confirmation on blur, including after editing the password", () => {
    renderPage();
    changeField("Password", "secret");
    blurField("Password");
    expect(screen.queryByText("Passwords do not match")).toBeNull();
    changeField("Confirm password", "wrong");
    expect(screen.queryByText("Passwords do not match")).toBeNull();
    blurField("Confirm password");
    expect(screen.getByText("Passwords do not match")).toBeTruthy();
    changeField("Confirm password", "secret");
    blurField("Confirm password");
    expect(screen.queryByText("Passwords do not match")).toBeNull();
    changeField("Password", "changed");
    expect(screen.queryByText("Passwords do not match")).toBeNull();
    blurField("Password");
    expect(screen.getByText("Passwords do not match")).toBeTruthy();
    changeField("Confirm password", "changed");
    blurField("Confirm password");
    expect(screen.queryByText("Passwords do not match")).toBeNull();
  });

  it("blocks submission of mismatched passwords without requiring blur", () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    renderPage();
    changeField("Email", "kalo@example.com");
    changeField("Username", "Kalo");
    changeField("Password", "secret");
    changeField("Confirm password", "wrong");
    const button = screen.getByRole<HTMLButtonElement>("button", {
      name: "Register",
    });
    expect(button.disabled).toBe(true);
    fireEvent.submit(button.closest("form")!);
    expect(screen.getByText("Passwords do not match")).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("posts valid form values without confirmation and navigates to login", async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetch);
    renderPage();
    changeField("Email", "kalo@example.com");
    changeField("Username", "Kalo");
    changeField("Password", "secret");
    changeField("Confirm password", "secret");
    fireEvent.click(screen.getByRole("button", { name: "Register" }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Login" })).toBeTruthy();
    });
    expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/register$/), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "kalo@example.com",
        username: "Kalo",
        password: "secret",
      }),
    });
  });
});
