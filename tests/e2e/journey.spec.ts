import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { catalogSchema, settingsSchema } from "../../src/domain/schemas";
import { recommend } from "../../src/domain/recommend";
import { defaults } from "../../src/domain/config";

const cars = catalogSchema.parse(
  JSON.parse(readFileSync("src/data/generated/cars.json", "utf8")),
);
const settings = settingsSchema.parse(
  JSON.parse(readFileSync("src/data/generated/settings.json", "utf8")),
);
const punch = cars.find((car) => car.model === "Tata Punch EV")!;
const keyRoute = `/cars/${punch.id}/`;
const camry = cars.find((car) => car.model === "Toyota Camry")!;
const galleryRoute = `/cars/${camry.id}/`;
const winner = recommend(cars, settings, defaults).overall!.car.model;
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const results = (page: Page) =>
  page.getByRole("region", { name: "Finder results" });

async function finish(page: Page, ...labels: string[]) {
  for (const label of labels.length
    ? labels
    : ["Next", "Next", "Next", "Review answers", "Find my cars"])
    await button(page, label).click();
}
async function choice(page: Page, group: string, option: string) {
  await page
    .getByRole("radiogroup", { name: group })
    .getByRole("radio", { name: option, exact: true })
    .click();
}
async function waitForResults(page: Page) {
  await expect(
    page.getByRole("heading", { name: "Your recommendations" }),
  ).toBeFocused();
}

test("navigates home, education, both comparison levels and source methodology", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (event) => {
    if (event.type() === "error") errors.push(event.text());
  });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Find your drive." }),
  ).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  await nav.getByRole("link", { name: "Learn", exact: true }).click();
  await expect(page).toHaveURL(/\/learn\/$/);
  await page.getByText("Car-buying glossary").click();
  await expect(page.locator("#glossary dt")).toHaveCount(7);
  await nav.getByRole("link", { name: "Compare", exact: true }).click();
  await page.getByText("Full comparison · 15 factors").click();
  await expect(page.locator("#compare table tbody tr")).toHaveCount(15);
  await expect(
    page.getByRole("heading", { name: "Compare vehicles" }),
  ).toBeVisible();
  await page
    .getByRole("navigation", { name: "Footer" })
    .getByRole("link", { name: "Methodology and sources" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Methodology and sources" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Privacy policy" }).click();
  await expect(page).toHaveURL(/\/privacy\/$/);
  await expect(
    page.getByRole("heading", { name: "Privacy policy" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("runs all four wizard steps, keyboard submission, edit and reset without sending answers", async ({
  page,
  baseURL,
}) => {
  const failures: string[] = [],
    requests: string[] = [];
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("console", (event) => {
    if (event.type() === "error") failures.push(event.text());
  });
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (
      url.origin !== baseURL ||
      request.method() !== "GET" ||
      /budget=|seats=|years=|traffic=/.test(url.search)
    )
      requests.push(request.url());
  });
  const doc = await page.goto("/finder/");
  expect(doc?.headers()["content-security-policy"]).toContain(
    "form-action 'none'",
  );
  await expect(page.getByRole("slider", { name: "Your budget" })).toHaveValue(
    "20",
  );
  await expect(
    page.getByRole("navigation", { name: "Finder progress" }),
  ).toContainText("Step 1 of 4");
  await button(page, "Next").focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Driving habits" }),
  ).toBeFocused();
  await expect(
    page.getByRole("slider", { name: "Kilometres per day" }),
  ).toHaveValue("40");
  await expect(
    page.getByRole("slider", { name: "Share of city driving" }),
  ).toHaveValue("70");
  await finish(page, "Next", "Next", "Review answers");
  await expect(
    page.getByRole("heading", { name: "Review your answers" }),
  ).toBeFocused();
  await button(page, "Find my cars").focus();
  await page.keyboard.press("Enter");
  await waitForResults(page);
  await expect(results(page).getByRole("status")).toContainText(
    `Overall match: ${winner}.`,
  );
  await expect(
    results(page).getByRole("heading", {
      name: "Electric vs petrol break-even",
    }),
  ).toBeVisible();
  await expect(
    results(page).getByRole("region", {
      name: "Estimated energy and emissions charts",
    }),
  ).toBeVisible();
  await button(page, "Edit answers").click();
  const budget = page.getByRole("slider", { name: "Your budget" });
  await expect(budget).toHaveValue("20");
  await budget.press("Home");
  await choice(page, "Seats you need", "7 people");
  await expect(
    results(page).getByRole("heading", { name: "Answers updated" }),
  ).toBeVisible();
  await finish(page);
  await expect(
    results(page).getByRole("heading", {
      name: "No matches for these answers",
    }),
  ).toBeVisible();
  await button(page, "Reset answers").click();
  await expect(budget).toHaveValue("20");
  await expect(
    results(page).getByRole("heading", { name: "Your recommendations" }),
  ).toHaveCount(0);
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
  expect(failures).toEqual([]);
  expect(requests).toEqual([]);
});

test("handles no charging, public charging, conditional charging and high-budget seats", async ({
  page,
}) => {
  await page.goto("/finder/");
  await finish(page, "Next", "Next");
  await choice(page, "Can you install a charger where you park?", "No");
  await choice(page, "Public fast chargers nearby or on your routes", "None");
  await finish(page, "Next", "Review answers", "Find my cars");
  await expect(
    results(page).getByText(/electric car is excluded/),
  ).toBeVisible();
  await button(page, "Edit charging access").click();
  await choice(page, "Public fast chargers nearby or on your routes", "Plenty");
  await finish(page, "Next", "Review answers", "Find my cars");
  await expect(
    results(page).getByText(/Public fast charging is modelled at ₹18/),
  ).toBeVisible();
  await button(page, "Edit charging access").click();
  await choice(page, "Can you install a charger where you park?", "Maybe");
  await finish(page, "Next", "Review answers", "Find my cars");
  await expect(
    results(page).getByText(/Public-only charging would cost about/),
  ).toBeVisible();
  await button(page, "Edit budget & people").click();
  const range = page.getByRole("slider", { name: "Your budget" });
  await range.press("End");
  await expect(range).toHaveAttribute("aria-valuetext", "₹100 lakh");
  await choice(page, "Seats you need", "7 people");
  await finish(page);
  await expect(
    results(page).locator("article").filter({ hasText: "7 seats" }),
  ).not.toHaveCount(0);
  await button(page, "Edit priorities").click();
  await choice(page, "Your top priority", "Performance");
  await finish(page, "Review answers", "Find my cars");
  await waitForResults(page);
  const highBudgetWinner = recommend(cars, settings, {
    ...defaults,
    home: 1,
    pub: 2,
    budget: 100,
    seats: 7,
    prio: "perf",
  }).overall!.car;
  await expect(
    results(page)
      .getByRole("heading", { name: highBudgetWinner.model, exact: true })
      .first(),
  ).toBeVisible();
});

test("filters, resets and pages the catalogue, then compares selections across static routes", async ({
  page,
}) => {
  await page.goto("/cars/?band=under-5");
  await expect(page.getByLabel("Price band", { exact: true })).toHaveValue(
    "under-5",
  );
  await expect(
    page.getByRole("heading", { name: "Maruti Alto K10", exact: true }),
  ).toBeVisible();
  await button(page, "Clear all filters").click();
  await button(page, "Show more cars").click();
  await expect(page.getByRole("article")).toHaveCount(24);
  const search = page.getByRole("searchbox", {
    name: "Search models, makes or trims",
  });
  await search.fill("not a model");
  await expect(
    page.getByRole("heading", { name: "No matching variants" }),
  ).toBeVisible();
  await search.fill("tata punch ev");
  await page.getByLabel("Price basis", { exact: true }).selectOption("ex");
  const originalTrim = page.getByRole("article").filter({
    hasText: "Estimated ex-showroom",
  });
  await expect(originalTrim.getByText("Estimated ex-showroom")).toBeVisible();
  await originalTrim
    .getByRole("button", { name: `Compare ${punch.model} ${punch.variant}` })
    .click();
  const tray = page.getByRole("complementary", { name: "Comparison tray" });
  await expect(tray).toContainText("1/3 selected");
  await originalTrim
    .getByRole("link", { name: "Tata Punch EV", exact: true })
    .click();
  await expect(page).toHaveURL(new RegExp(keyRoute + "$"));
  await expect(
    page.getByRole("heading", { name: "Tata Punch EV", level: 1 }),
  ).toBeVisible();
  await tray.getByRole("link", { name: "Compare", exact: true }).click();
  await expect(
    page.getByRole("table", { name: "Selected vehicle comparison" }),
  ).toBeVisible();
  await page
    .getByLabel("Add vehicle", { exact: true })
    .selectOption({ label: "Maruti Dzire · VXi AMT" });
  await button(page, "Add").click();
  await expect(
    page.getByRole("columnheader", { name: /Maruti Dzire/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("rowheader", { name: "Official electric range" }),
  ).toBeVisible();
  await expect(
    page.getByRole("rowheader", { name: "Official petrol mileage" }),
  ).toBeVisible();
  await tray
    .getByRole("button", { name: "Remove Maruti Dzire from comparison" })
    .click();
  await expect(tray).toContainText("1/3 selected");
  const otherPunch = cars.find(
    (car) =>
      car.model === punch.model &&
      car.id !== punch.id &&
      car.availabilityStatus !== "unavailable",
  )!;
  const picker = page.getByLabel("Add vehicle", { exact: true });
  await expect(picker.locator(`option[value="${punch.id}"]`)).toHaveCount(0);
  await picker.selectOption(otherPunch.id);
  await button(page, "Add").click();
  await expect(tray).toContainText("2/3 selected");
  await expect(
    page.getByRole("columnheader", { name: new RegExp(otherPunch.variant) }),
  ).toBeVisible();
});

test("uses the advanced filters and clears browser preferences from the privacy page", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/cars/");
  await button(page, "Electric").click();
  await button(page, "Advanced filters").click();
  const drawer = page.getByRole("dialog", { name: "Advanced filters" });
  await expect(drawer).toBeVisible();
  await drawer.getByLabel("Seats", { exact: true }).selectOption("7");
  await drawer
    .getByLabel("Transmission", { exact: true })
    .selectOption("Automatic");
  await drawer
    .getByLabel("Official EV range", { exact: true })
    .selectOption("400");
  await drawer.getByRole("button", { name: /Show \d+ vehicle/ }).click();
  await expect(button(page, "Advanced filters")).toBeFocused();
  const cards = page.getByRole("article");
  expect(await cards.count()).toBeGreaterThan(0);
  await expect(cards.first()).toContainText("7 seats");
  await cards
    .first()
    .getByRole("button", { name: /^Save / })
    .click();
  await page.reload();
  await page.getByRole("button", { name: /Saved vehicles \(1\)/ }).click();
  await expect(cards).toHaveCount(1);
  await page.getByRole("switch", { name: "Dark theme" }).click();
  await page.getByRole("link", { name: "Privacy policy" }).click();
  await button(page, "Reset preferences and selections").click();
  await expect(page.getByRole("status")).toContainText("shortlist reset");
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
  await expect(
    page.getByRole("switch", { name: "Dark theme" }),
  ).toHaveAttribute("aria-checked", "false");
});

test("uses the same supplied images in browse, shortlist, comparison and finder", async ({
  page,
}) => {
  const photo = /\/images\/supplied-tata-punch-ev(?:-\d+)?\.webp$/;
  const loaded = async (image: ReturnType<Page["locator"]>) => {
    await image.scrollIntoViewIfNeeded();
    await expect(image).toBeVisible();
    await expect
      .poll(() => image.evaluate((el) => (el as HTMLImageElement).currentSrc))
      .toMatch(photo);
    await expect
      .poll(() => image.evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
    await expect(image).toHaveCSS("object-fit", "contain");
  };
  await page.goto("/cars/");
  await page.getByRole("searchbox").fill("Tata Punch EV");
  const card = page
    .getByRole("article")
    .filter({ hasText: punch.variant })
    .last();
  await loaded(card.getByRole("img", { name: /Tata Punch EV/ }).first());
  await card.getByRole("button", { name: /^Save Tata Punch EV/ }).click();
  await page.getByRole("button", { name: /Saved vehicles \(1\)/ }).click();
  await expect(page.getByRole("article")).toHaveCount(1);
  await loaded(card.getByRole("img", { name: /Tata Punch EV/ }).first());

  await page.goto("/compare/");
  await page.getByLabel("Add vehicle", { exact: true }).selectOption(punch.id);
  await loaded(page.locator('[aria-label="Vehicle preview"] img'));
  await button(page, "Add").click();
  await loaded(
    page.getByRole("complementary", { name: "Comparison tray" }).locator("img"),
  );
  await loaded(
    page
      .getByRole("figure", { name: /Tata Punch EV.*photo gallery/ })
      .getByRole("img")
      .first(),
  );

  await page.goto(keyRoute);
  await loaded(
    page
      .getByRole("figure", { name: "Tata Punch EV photo gallery" })
      .getByRole("img")
      .first(),
  );

  await page.goto("/finder/");
  await finish(page);
  await waitForResults(page);
  await loaded(
    results(page)
      .getByRole("img", { name: /Tata Punch EV/ })
      .first(),
  );
});

test("browses licensed gallery with thumbnails, keyboard, fullscreen focus and failure fallback", async ({
  baseURL,
  browser,
  page,
}, info) => {
  await page.goto(galleryRoute);
  const gallery = page.getByRole("figure", {
    name: "Toyota Camry photo gallery",
  });
  await expect(gallery.getByText(/1 \/ [2-9]/).first()).toBeVisible();
  await expect(gallery.getByText(/Illustrative model photo/)).toBeVisible();
  const thumbnail = gallery.getByRole("button", { name: /Photo 2,/ });
  if (/mobile|emulation/.test(info.project.name)) await thumbnail.tap();
  else await thumbnail.click();
  await expect(gallery.getByText(/2 \/ [2-9]/).first()).toBeVisible();
  const full = gallery.getByRole("button", { name: "Open fullscreen photo" });
  await full.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(gallery.getByText(/1 \/ [2-9]/).first()).toBeVisible();
  if (info.project.name === "android-emulation") {
    const image = gallery.getByRole("img").first();
    await image.scrollIntoViewIfNeeded();
    const box = (await image.boundingBox())!;
    const x = Math.round(box.x + box.width * 0.75);
    const y = Math.round(box.y + box.height * 0.55);
    const session = await page.context().newCDPSession(page);
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: x - 90, y }],
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await session.detach();
    await expect(gallery.getByText(/2 \/ [2-9]/).first()).toBeVisible();
  }
  await full.click();
  const dialog = page.getByRole("dialog", {
    name: "Fullscreen photo of Toyota Camry",
  });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Close fullscreen photo" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(full).toBeFocused();
  // A new context keeps WebKit's decoded image cache from serving the photo.
  const brokenContext = await browser.newContext({
    baseURL,
    viewport: page.viewportSize() ?? undefined,
  });
  try {
    await brokenContext.route("**/images/v2-camry*.webp", (route) =>
      route.fulfill({ status: 404, body: "" }),
    );
    const broken = await brokenContext.newPage();
    await broken.goto(galleryRoute);
    await expect(
      broken
        .getByRole("figure", { name: "Toyota Camry photo gallery" })
        .getByText("Photo unavailable", { exact: true })
        .first(),
    ).toBeVisible();
  } finally {
    await brokenContext.close();
  }
});

test("respects reduced motion, persists manual theme and preserves a WebGL-disabled fallback", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/");
  const theme = page.getByRole("switch", { name: "Dark theme" });
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
  await button(page, "Open 3D showroom").click();
  await expect(
    page.getByText(/static concept illustration is shown for/),
  ).toBeVisible();
  await expect(theme).toBeChecked();
  await theme.focus();
  await page.keyboard.press("Space");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
  await page.reload();
  await expect(theme).not.toBeChecked();
  await theme.click();
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  await button(page, "Use system theme").click();
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      id: string,
      ...args: unknown[]
    ) {
      if (id.startsWith("webgl")) return null;
      return Reflect.apply(original, this, [id, ...args]);
    } as typeof original;
  });
  await page.reload();
  await button(page, "Open 3D showroom").click();
  await expect(
    page.getByText(/static concept illustration is shown for/),
  ).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
});

test("sets the stored theme before loading client bundles", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/privacy/");
  await page.getByRole("switch", { name: "Dark theme" }).click();
  await page.route(/\/_next\/static\/.*\.js(?:\?|$)/, (route) => route.abort());
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("hydrates when a static host inserts a comment in the document head", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/privacy/", async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      /(<meta charset="utf-8"\s*\/>)/i,
      "$1\n<!-- Hosting information -->",
    );
    expect(body).toContain("\n<!-- Hosting information -->");
    await route.fulfill({ response, body });
  });
  await page.goto("/privacy/");
  await page.getByRole("switch", { name: "Dark theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(errors).toEqual([]);
});

test("serves static deep links, preserves old anchors and excludes raw research", async ({
  browser,
  baseURL,
  request,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    baseURL,
  });
  const page = await context.newPage();
  const response = await page.goto("/finder/");
  expect(await response?.text()).toContain(
    "Enable JavaScript to calculate recommendations",
  );
  await expect(page.locator("main form")).toHaveCount(0);
  await button(page, "Next").click();
  await expect(page).toHaveURL(/\/finder\/$/);
  await expect(
    page.getByRole("heading", { name: "Budget & people" }),
  ).toBeVisible();
  await page.goto(keyRoute);
  await expect(
    page.getByRole("heading", { name: "Tata Punch EV", level: 1 }),
  ).toBeVisible();
  await page.goto("/#learn");
  await expect(page.locator("#learn")).toBeVisible();
  await expect(page.locator("#compare")).toBeVisible();
  await expect(page.locator("#finder")).toBeVisible();
  expect(
    (await request.get("/sources/Car_Finder_Website_Data.xlsx")).status(),
  ).toBe(404);
  expect(
    (await request.get("/sources/catalog-expansion.v2.json")).status(),
  ).toBe(404);
  await context.close();
});

test("passes automated accessibility checks across main routes and themes", async ({
  page,
}) => {
  const axe = () =>
    new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
  for (const path of [
    "/",
    "/cars/",
    "/compare/",
    "/learn/",
    keyRoute,
    "/methodology/",
    "/privacy/",
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    if (path === "/cars/")
      await expect(page.getByRole("searchbox")).toBeVisible();
    expect((await axe()).violations, `axe ${path}`).toEqual([]);
  }
  await page.goto("/finder/");
  await finish(page);
  expect((await axe()).violations, "results in system theme").toEqual([]);
  await page.emulateMedia({ colorScheme: "light" });
  await page.getByRole("switch", { name: "Dark theme" }).click();
  expect((await axe()).violations, "results in dark theme").toEqual([]);
});

test("screenshots, reflow, skip link and keyboard table scroll", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "chromium",
    "Viewport and screenshot matrix runs on Chromium",
  );
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  for (const [width, height] of [
    [320, 720],
    [375, 812],
    [390, 844],
    [430, 932],
    [600, 900],
    [768, 900],
    [834, 1112],
    [844, 390],
    [1024, 900],
    [1280, 900],
    [1440, 1000],
    [1920, 1080],
    [2560, 1440],
    [3840, 2160],
  ]) {
    await page.setViewportSize({ width, height });
    for (const route of [
      "/",
      "/finder/",
      "/cars/",
      "/compare/",
      keyRoute,
      "/privacy/",
      "/methodology/",
    ]) {
      await page.goto(route);
      if (route === "/cars/")
        await expect(page.getByRole("searchbox")).toBeVisible();
      const size = await page.evaluate(() => ({
        content: document.documentElement.scrollWidth,
        viewport: innerWidth,
      }));
      expect(
        size.content,
        `${route} at ${width}×${height}`,
      ).toBeLessThanOrEqual(size.viewport);
    }
  }
  await page.goto("/compare/");
  await page.setViewportSize({ width: 320, height: 720 });
  await page.getByText("Full comparison · 15 factors").click();
  const table = page.getByRole("region", {
    name: "Scrollable powertrain comparison",
  });
  await table.focus();
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(() => table.evaluate((element) => element.scrollLeft))
    .toBeGreaterThan(0);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.evaluate(() => {
    document.documentElement.style.zoom = "200%";
  });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(1280);

  for (const [theme, width, height] of [
    ["light", 1440, 1000],
    ["dark", 390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme: theme });
    for (const [route, label] of [
      ["/", "home"],
      ["/cars/", "catalogue"],
      ["/compare/", "compare"],
      ["/learn/", "learn"],
      ["/finder/", "wizard"],
      [keyRoute, "vehicle"],
    ]) {
      await page.goto(route);
      if (route === "/cars/")
        await expect(page.getByRole("searchbox")).toBeVisible();
      await page.screenshot({ path: info.outputPath(`${label}-${theme}.png`) });
    }
    await page.goto("/finder/");
    await finish(page);
    await waitForResults(page);
    await page.screenshot({ path: info.outputPath(`results-${theme}.png`) });
  }
});

test("loads a real on-demand 3D scene and changes orbit views", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "chromium",
    "WebGL is tested on Chromium; fallback is exercised in all engines",
  );
  await page.goto("/");
  await expect(page.locator("canvas")).toHaveCount(0);
  await button(page, "Open 3D showroom").click();
  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible({ timeout: 15000 });
  expect(
    await canvas.evaluate((element) =>
      Boolean((element as HTMLCanvasElement).getContext("webgl2")),
    ),
  ).toBe(true);
  await button(page, "Side").click();
  await expect(button(page, "Side")).toHaveAttribute("aria-pressed", "true");
  await button(page, "Reset view").click();
  await expect(button(page, "Front")).toHaveAttribute("aria-pressed", "true");
  await expect(canvas).toHaveAttribute("data-scene-ready", "true");
  await canvas.scrollIntoViewIfNeeded();
  const initial = await canvas.screenshot();
  const box = await canvas.boundingBox();
  if (!box) throw new Error("3D canvas has no viewport");
  await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.73, box.y + box.height * 0.47, {
    steps: 6,
  });
  await page.mouse.up();
  await expect
    .poll(async () => Buffer.compare(initial, await canvas.screenshot()))
    .not.toBe(0);
  await page.screenshot({ path: info.outputPath("showroom-3d.png") });
  await button(page, "Close 3D showroom").click();
  await expect(canvas).toHaveCount(0);
});
