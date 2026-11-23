// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import DashboardPage from "./DashboardPage";
import ComposerProvider from "../context/ComposerProvider";
import TeamsProvider from "../context/TeamsProvider";
import ViewerProvider from "../context/ViewerProvider";
import {
  buildPost,
  catalogRoute,
  feedRoute,
  sessionRoutes,
  stubFetch,
} from "../test/fixtures";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function openDashboard() {
  render(
    <MemoryRouter initialEntries={["/dashboard"]}>
      <TeamsProvider>
        <ViewerProvider>
          <ComposerProvider>
            <Routes>
              <Route path="/dashboard" element={<DashboardPage />} />
            </Routes>
          </ComposerProvider>
        </ViewerProvider>
      </TeamsProvider>
    </MemoryRouter>,
  );
}

it("shows the feed", async () => {
  stubFetch(
    ...sessionRoutes,
    catalogRoute,
    feedRoute({
      team: [buildPost({ id: 1, content: "Straight into the top bins" })],
    }),
  );
  openDashboard();

  expect(await screen.findByText("Straight into the top bins")).toBeTruthy();
  const kalos = await screen.findByText("12 Kalos");
  expect(kalos.closest("a")?.getAttribute("href")).toBe("/predictions");
});
