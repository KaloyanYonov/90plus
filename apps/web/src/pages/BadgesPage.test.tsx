// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import BadgesPage from "./BadgesPage";
import { ViewerContext } from "../context/ViewerContext";
import {
  errJson,
  okJson,
  profile,
  stubFetch,
  type FetchRoute,
} from "../test/fixtures";
import type { Badge, BadgeShop } from "../services/badges";

function badge(overrides: Partial<Badge> & { id: string; name: string }) {
  return {
    icon: "medal",
    image: null,
    price: 100,
    owned: false,
    ...overrides,
  };
}

const shop: BadgeShop = {
  kalos: 120,
  featuredBadgeId: "beginner",
  badges: [
    badge({
      id: "beginner",
      name: "Beginner",
      image: "/badges/beginner.webp",
      price: 50,
      owned: true,
    }),
    badge({ id: "unai-emery", name: "Unai Emery", price: 250, owned: true }),
    badge({
      id: "mikel-arteta",
      name: "Mikel Arteta",
      image: "/badges/arteta.webp",
      price: 100,
    }),
    badge({ id: "pep-guardiola", name: "Pep Guardiola", price: 10000 }),
  ],
};

function shopRoutes(
  options: {
    load?: () => ReturnType<typeof okJson>;
    purchase?: (badgeId: string) => ReturnType<typeof okJson>;
    feature?: (body: unknown) => ReturnType<typeof okJson>;
  } = {},
): FetchRoute {
  return (url, init) => {
    const method = init?.method ?? "GET";
    if (url.pathname.endsWith("/me/badges") && method === "GET")
      return (options.load ?? (() => okJson(shop)))();
    const purchased = /\/me\/badges\/([\w-]+)$/.exec(url.pathname)?.[1];
    if (purchased && method === "POST" && options.purchase)
      return options.purchase(purchased);
    if (url.pathname.endsWith("/me/featured-badge") && options.feature)
      return options.feature(JSON.parse(String(init?.body)));
    return null;
  };
}

function renderPage() {
  const refresh = vi.fn(async () => {});
  render(
    <ViewerContext.Provider value={{ id: 7, profile, refresh }}>
      <BadgesPage />
    </ViewerContext.Provider>,
  );
  return refresh;
}

function card(name: string) {
  return within(screen.getByRole("article", { name: new RegExp(`^${name},`) }));
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("shows the balance, owned and locked badges, and which one is on the profile", async () => {
  const fetch = stubFetch(shopRoutes());
  renderPage();
  expect(screen.getByText("Loading badges...")).toBeTruthy();

  expect(await screen.findByText("120 Kalos")).toBeTruthy();
  expect(fetch).toHaveBeenCalledWith("http://localhost:4000/me/badges", {
    credentials: "include",
  });
  expect(screen.getByRole("article", { name: "Beginner, owned" })).toBeTruthy();
  expect(card("Beginner").getByText("Shown on your profile")).toBeTruthy();
  expect(
    card("Beginner").getByRole("img", { name: "Beginner badge" }).className,
  ).not.toContain("grayscale");
  expect(
    card("Unai Emery").getByRole("button", { name: "Show on profile" }),
  ).toBeTruthy();

  expect(
    screen.getByRole("article", { name: "Mikel Arteta, locked" }),
  ).toBeTruthy();
  expect(card("Mikel Arteta").getByText("100 Kalos")).toBeTruthy();
  expect(
    card("Mikel Arteta").getByRole("img", { name: "Mikel Arteta badge" })
      .className,
  ).toContain("grayscale");
  expect(
    (
      card("Mikel Arteta").getByRole("button", {
        name: "Unlock",
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(false);

  const pep = card("Pep Guardiola");
  expect(
    (pep.getByRole("button", { name: "Unlock" }) as HTMLButtonElement).disabled,
  ).toBe(true);
  expect(pep.getByText("9,880 Kalos")).toBeTruthy();
});

it("asks for confirmation, then spends Kalos and refreshes the profile", async () => {
  const purchase = vi.fn((badgeId: string) =>
    okJson({
      ...shop,
      kalos: 20,
      badges: shop.badges.map((entry) =>
        entry.id === badgeId ? { ...entry, owned: true } : entry,
      ),
    }),
  );
  const fetch = stubFetch(shopRoutes({ purchase }));
  const refresh = renderPage();

  fireEvent.click(
    (await screen.findAllByRole("button", { name: "Unlock" }))[0]!,
  );
  expect(card("Mikel Arteta").getByText(/Spend/).textContent).toContain(
    "100 Kalos",
  );
  fireEvent.click(card("Mikel Arteta").getByRole("button", { name: "Cancel" }));
  expect(purchase).not.toHaveBeenCalled();

  fireEvent.click(card("Mikel Arteta").getByRole("button", { name: "Unlock" }));
  fireEvent.click(
    card("Mikel Arteta").getByRole("button", { name: "Confirm" }),
  );

  expect(
    await screen.findByRole("article", { name: "Mikel Arteta, owned" }),
  ).toBeTruthy();
  expect(fetch).toHaveBeenCalledWith(
    "http://localhost:4000/me/badges/mikel-arteta",
    { method: "POST", credentials: "include" },
  );
  expect(screen.getByText("20 Kalos")).toBeTruthy();
  expect(refresh).toHaveBeenCalled();
  expect(
    card("Mikel Arteta").getByRole("button", { name: "Show on profile" }),
  ).toBeTruthy();
});

it("shows the server's reason when a purchase is refused", async () => {
  stubFetch(
    shopRoutes({
      purchase: () => errJson(409, { error: "You need 30 more Kalos" }),
    }),
  );
  renderPage();
  fireEvent.click(
    (await screen.findAllByRole("button", { name: "Unlock" }))[0]!,
  );
  fireEvent.click(
    card("Mikel Arteta").getByRole("button", { name: "Confirm" }),
  );
  expect((await card("Mikel Arteta").findByRole("alert")).textContent).toBe(
    "You need 30 more Kalos",
  );
  expect(
    screen.getByRole("article", { name: "Mikel Arteta, locked" }),
  ).toBeTruthy();
});

it("switches and hides the badge shown on the profile", async () => {
  const feature = vi.fn((body: unknown) =>
    okJson({
      ...shop,
      featuredBadgeId: (body as { badgeId: string | null }).badgeId,
    }),
  );
  const fetch = stubFetch(shopRoutes({ feature }));
  const refresh = renderPage();

  await screen.findByText("120 Kalos");
  fireEvent.click(
    card("Unai Emery").getByRole("button", { name: "Show on profile" }),
  );
  expect(
    await card("Unai Emery").findByText("Shown on your profile"),
  ).toBeTruthy();
  expect(fetch).toHaveBeenCalledWith(
    "http://localhost:4000/me/featured-badge",
    {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ badgeId: "unai-emery" }),
    },
  );
  expect(
    card("Beginner").getByRole("button", { name: "Show on profile" }),
  ).toBeTruthy();

  fireEvent.click(card("Unai Emery").getByRole("button", { name: "Hide" }));
  expect(
    await card("Unai Emery").findByRole("button", { name: "Show on profile" }),
  ).toBeTruthy();
  expect(feature).toHaveBeenLastCalledWith({ badgeId: null });
  expect(refresh).toHaveBeenCalledTimes(2);
});

it.each(["server", "network"])(
  "allows retries after a %s failure",
  async (failure) => {
    let attempts = 0;
    stubFetch(
      shopRoutes({
        load: () => {
          if (++attempts > 1) return okJson(shop);
          if (failure === "network")
            return Promise.reject(new Error("Offline"));
          return errJson(500);
        },
      }),
    );
    renderPage();
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Could not load your badges",
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("120 Kalos")).toBeTruthy();
  },
);
