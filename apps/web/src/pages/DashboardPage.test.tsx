// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import DashboardPage from "./DashboardPage";
import TeamsProvider from "../context/TeamsProvider";
import {
  buildPost,
  catalogRoute,
  feedRoute,
  stubFetch,
  viewerRoute,
} from "../test/fixtures";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function openDashboard() {
  render(
    <MemoryRouter initialEntries={["/dashboard"]}>
      <TeamsProvider>
        <Routes>
          <Route path="/dashboard" element={<DashboardPage />} />
        </Routes>
      </TeamsProvider>
    </MemoryRouter>,
  );
}

it("shows the feed", async () => {
  stubFetch(
    viewerRoute,
    catalogRoute,
    feedRoute({
      team: [buildPost({ id: 1, content: "Straight into the top bins" })],
    }),
  );
  openDashboard();

  expect(await screen.findByText("Straight into the top bins")).toBeTruthy();
});
