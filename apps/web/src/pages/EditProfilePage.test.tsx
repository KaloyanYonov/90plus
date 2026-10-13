// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import EditProfilePage from "./EditProfilePage";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("prefills the profile and saves changes before returning to the profile", async () => {
  const fetch = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith("/me")) {
      return Promise.resolve({
        ok: true,
        json: async () => ({
          user: { id: 7, email: "user@example.com", username: "kalo" },
        }),
      });
    }
    if (url.endsWith("/users/7")) {
      return Promise.resolve({
        ok: true,
        json: async () => ({
          user: {
            id: 7,
            username: "kalo",
            firstName: "Alex",
            lastName: "Smith",
            bio: "Gooner since 2004.",
            profilePictureUrl: "https://example.com/alex.png",
            favoriteTeam: { id: 12, name: "Arsenal FC" },
          },
        }),
      });
    }
    if (url.endsWith("/leagues")) {
      return Promise.resolve({
        ok: true,
        json: async () => ({
          leagues: [
            {
              id: 1,
              name: "Premier League",
              code: "PL",
              country: "England",
              crestUrl: null,
            },
            {
              id: 2,
              name: "La Liga",
              code: "PD",
              country: "Spain",
              crestUrl: null,
            },
          ],
        }),
      });
    }
    if (url.endsWith("/teams")) {
      return Promise.resolve({
        ok: true,
        json: async () => ({
          teams: [
            {
              id: 12,
              name: "Arsenal FC",
              shortName: "Arsenal",
              tla: "ARS",
              crestUrl: null,
              leagues: [
                { id: 1, name: "Premier League", code: "PL", season: 2026 },
              ],
            },
            {
              id: 13,
              name: "Real Madrid CF",
              shortName: "Real Madrid",
              tla: "RMA",
              crestUrl: null,
              leagues: [{ id: 2, name: "La Liga", code: "PD", season: 2026 }],
            },
          ],
        }),
      });
    }
    if (url.endsWith("/me/profile") && init?.method === "PATCH") {
      return Promise.resolve({ ok: true, status: 204 });
    }
    throw new Error(`Unexpected request: ${url}`);
  });
  vi.stubGlobal("fetch", fetch);

  render(
    <MemoryRouter initialEntries={["/profile/edit"]}>
      <Routes>
        <Route path="/profile/edit" element={<EditProfilePage />} />
        <Route path="/profile/:id" element={<h1>Profile page</h1>} />
      </Routes>
    </MemoryRouter>,
  );

  expect(await screen.findByDisplayValue("Alex")).toBeTruthy();
  expect(screen.getByDisplayValue("Smith")).toBeTruthy();
  expect(screen.getByDisplayValue("Gooner since 2004.")).toBeTruthy();
  expect(screen.getByDisplayValue("https://example.com/alex.png")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Arsenal FC" }));
  expect(screen.getByRole("dialog")).toBeTruthy();
  expect(
    (screen.getByLabelText("Choose league") as HTMLSelectElement).value,
  ).toBe("PL");
  fireEvent.click(screen.getByRole("button", { name: "Real Madrid" }));
  expect(screen.getByRole("dialog")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Done" }));
  expect(screen.queryByRole("dialog")).toBeNull();

  fireEvent.change(screen.getByRole("textbox", { name: /Bio/ }), {
    target: { value: "Updated bio" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

  await screen.findByRole("heading", { name: "Profile page" });
  await waitFor(() => {
    expect(fetch).toHaveBeenCalledWith(
      "http://localhost:4000/me/profile",
      expect.objectContaining({
        method: "PATCH",
        credentials: "include",
        body: JSON.stringify({
          firstName: "Alex",
          lastName: "Smith",
          bio: "Updated bio",
          profilePictureUrl: "https://example.com/alex.png",
          favoriteTeamId: 13,
        }),
      }),
    );
  });
});
