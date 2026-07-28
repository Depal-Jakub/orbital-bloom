import { expect, test, type Page } from "@playwright/test";

const configureLowQuality = async (page: Page) => {
  await page.addInitScript(() => {
    Object.defineProperty(window.navigator, "gpu", {
      configurable: true,
      value: undefined,
    });
    localStorage.setItem(
      "orbital-bloom-state",
      JSON.stringify({ state: { quality: "low" }, version: 0 }),
    );
  });
};

const pauseAndFreezeRenderer = async (page: Page) => {
  await expect(page.locator(".orbital-canvas canvas")).toBeVisible();
  await page.waitForTimeout(500);
  await page.keyboard.press("Space");
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
};

const enterOrbit = async (page: Page) => {
  await configureLowQuality(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "ORBITAL BLOOM" })).toBeVisible();
  await page.getByRole("button", { name: "Enter orbit" }).click();
  await expect(page.getByRole("region", { name: "Orbital timeline" })).toBeVisible();
  await pauseAndFreezeRenderer(page);
};

test("opens without console errors and enters the interactive theatre", async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  await page.route("**/assets/earth-day-2048.jpg", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    await route.continue();
  });
  await configureLowQuality(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Enter orbit" }).click();
  const loader = page.locator(".scene-loader");
  await expect(loader).toHaveCount(1);
  await expect(loader).toContainText("Loading local Earth textures");
  await expect(page.getByRole("region", { name: "Orbital timeline" })).toBeVisible();
  await pauseAndFreezeRenderer(page);
  await expect(page.getByRole("option", { name: /IRIS-07/ })).toHaveAttribute("aria-selected", "true");
  expect(consoleErrors).toEqual([]);
});

test("core selection, AOI, footprint, coverage and reset controls work", async ({ page }) => {
  await enterOrbit(page);
  await page.getByRole("option", { name: /Aurora Lens Prism/ }).click();
  const inspector = page.getByRole("complementary", { name: "Context inspector" });
  await expect(inspector.getByText("Aurora Lens Prism", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Open settings and layers" }).click();
  const graticule = page.getByRole("checkbox", { name: /Graticule/ });
  await expect(graticule).not.toBeChecked();
  await page
    .locator("label.switch-row")
    .filter({ hasText: "Graticule" })
    .click();
  await expect(graticule).toBeChecked();
  await page
    .getByRole("button", { name: "Define area of interest", exact: true })
    .click();
  await expect(page.getByText("SELECT ON GLOBE", { exact: true })).toBeVisible();
  const canvas = page.locator(".orbital-canvas canvas");
  const bounds = await canvas.boundingBox();
  expect(bounds).not.toBeNull();
  await canvas.click({
    position: { x: bounds!.width * 0.56, y: bounds!.height * 0.46 },
  });
  await expect(page.getByText("Opportunity windows", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Coverage Bloom" }).click();
  await expect(page.getByText("COVERAGE BLOOM", { exact: true })).toBeVisible();
  await page.keyboard.press("r");
  await expect(page.getByRole("button", { name: "Overview", pressed: true })).toBeVisible();
});

test("PNG export downloads and a share URL restores state", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await enterOrbit(page);
  await page.getByRole("option", { name: /Aurora Lens Ember/ }).click();
  await page.getByRole("button", { name: "Export" }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Current frame PNG" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("orbital-bloom-frame.png");
  await page.getByRole("button", { name: "Shareable URL" }).click();
  const sharedUrl = await page.evaluate(() => navigator.clipboard.readText());
  expect(sharedUrl).toContain("sat=aurora-lens-03");
  await page.goto(sharedUrl);
  await expect(
    page
      .getByRole("complementary", { name: "Context inspector" })
      .getByText("Aurora Lens Ember", { exact: true }),
  ).toBeVisible();
});

test("mobile portrait uses carousel, scrubber and expandable inspector sheet", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enterOrbit(page);
  await expect(page.getByRole("listbox", { name: "Select a synthetic satellite" })).toBeVisible();
  const inspect = page.getByRole("button", { name: "Inspect" });
  await expect(inspect).toBeVisible();
  await inspect.click();
  await expect(inspect).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("button", { name: "Return to globe" })).toBeVisible();
  await page.getByRole("button", { name: "Return to globe" }).click();
  await expect(inspect).toHaveAttribute("aria-expanded", "false");
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Zoom in" }).click();
  await page.getByRole("button", { name: "Restore globe orientation" }).click();
});

test("responsive viewport matrix keeps controls reachable without horizontal overflow", async ({ page }) => {
  for (const viewport of [
    { width: 1024, height: 768 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(viewport);
    await enterOrbit(page);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);

    if (viewport.height === 390) {
      const inspect = page.getByRole("button", { name: "Inspect" });
      await expect(inspect).toBeVisible();
      await inspect.click();
      await expect(inspect).toHaveAttribute("aria-expanded", "true");
      await expect(page.getByRole("dialog", { name: "Context inspector" })).toBeVisible();
      await page.getByRole("button", { name: "Return to globe" }).click();
    }
  }
});

test("serialized polygon and constellation state restore from the URL", async ({ page }) => {
  await configureLowQuality(page);
  const polygon = encodeURIComponent(
    JSON.stringify(["g", 52, 13, 53, 14, 51, 15]),
  );
  await page.goto(
    `/?renderer=static&v=1&m=aoi&t=2026-07-28T18%3A42%3A16.000Z&sat=aurora-lens-02&con=meridian-arc&spd=1&a=${polygon}`,
  );
  await expect(page.getByText("POLYGON", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Coverage Bloom" }).click();
  await expect(page.getByLabel("Constellation A")).toHaveValue("meridian-arc");
});

test("choreography can pause, advance, and exit", async ({ page }) => {
  await enterOrbit(page);
  await page.getByRole("button", { name: "Choreography" }).click();
  await expect(page.getByText("THE POLAR ARC", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Pause choreography" }).click();
  await page.getByRole("button", { name: "Next scene" }).click();
  await expect(page.getByText("CROSSING LIGHT", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Exit choreography" }).click();
  await expect(page.getByText("CROSSING LIGHT", { exact: true })).toBeHidden();
});

test("reduced motion and static renderer fallback stay usable", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await enterOrbit(page);
  await page.keyboard.press("f");
  await expect(page.getByRole("button", { name: "Exit follow" })).toBeVisible();
  await page.goto("/?renderer=static");
  await page.getByRole("button", { name: "Enter orbit" }).click();
  await expect(page.getByText("Static orbital view", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Export" })).toBeVisible();
});

test("captures release screenshots and makes no external runtime requests", async ({ page }) => {
  const externalRequests: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (!["127.0.0.1", "localhost"].includes(url.hostname) && !["data:", "blob:"].includes(url.protocol)) {
      externalRequests.push(request.url());
    }
  });

  await configureLowQuality(page);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/");
  await page.screenshot({ path: "screenshots/orbital-bloom-intro.png" });
  await page.getByRole("button", { name: "Enter orbit" }).click();
  await expect(page.locator(".orbital-canvas canvas")).toBeVisible();
  await page.mouse.move(960, 520);
  await page.waitForTimeout(1_000);
  await page.screenshot({ path: "screenshots/orbital-bloom-desktop.png" });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.mouse.move(180, 360);
  await page.waitForTimeout(500);
  await page.screenshot({ path: "screenshots/orbital-bloom-mobile.png" });
  expect(externalRequests).toEqual([]);
});
