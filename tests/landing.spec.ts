import { test as base, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { readFileSync } from "node:fs";

const test = base.extend({
  page: async ({ page, baseURL }, use) => {
    // Routing disables the HTTP cache. Keep the public network out of every test.
    const failures: string[] = [];
    page.on("pageerror", error => failures.push(error.message));
    page.on("response", response => {
      if (response.status() >= 400) failures.push(response.url());
    });
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.origin === baseURL) return route.continue();
      failures.push(url.href);
      return route.abort();
    });
    await use(page);
    expect(failures).toEqual([]);
  },
});

test("site metadata, self-contained assets, links and contact", async ({ page, context }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", "https://onpager.ru/");
  await expect(page.locator("meta[property='og:image']")).toHaveAttribute("content", "https://onpager.ru/preview.png");
  const card = readFileSync("dist/preview.png");
  expect([card.readUInt32BE(16), card.readUInt32BE(20)]).toEqual([1200, 630]);

  const brokenLinks = await page.locator("a").evaluateAll(anchors =>
    anchors.map(a => a.getAttribute("href")).filter(href => {
      if (!href) return true;
      if (href.startsWith("#")) return !document.getElementById(href.slice(1));
      return !href.startsWith("https://docs.onpager.ru/") &&
        !href.startsWith("/_astro/") && href !== "mailto:info@onpager.ru";
    }));
  expect(brokenLinks).toEqual([]);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(image => {
      image.loading = "eager";
      return image.decode();
    }));
  });
  expect(await page.evaluate(() => [...document.fonts].some(font =>
    font.family.includes("Manrope") && font.status === "loaded"))).toBe(true);

  await page.getByRole("link", { name: "Связаться" }).click();
  await expect(page).toHaveURL(/#contact$/);
  await expect(page.locator("#contact a")).toHaveAttribute("href", "mailto:info@onpager.ru");
  await context.grantPermissions(["clipboard-write", "clipboard-read"]);
  await page.getByRole("button", { name: "Скопировать адрес" }).click();
  await expect(page.getByRole("status")).toHaveText("Адрес скопирован");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("info@onpager.ru");
});

test("acknowledging early cancels later steps, missed alerts escalate", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Смотреть демо" }).click();
  await expect(page).toHaveURL(/#demo$/);
  const accept = page.getByRole("button", { name: "Принять" });
  const skip = page.getByRole("button", { name: "Пропустить" });
  const replay = page.getByRole("button", { name: "Повторить" });
  const active = page.locator('[aria-current="step"]');
  await accept.click();
  await expect(page.getByText("Вы приняли алерт")).toBeVisible();
  await expect(page.locator("li.cancelled")).toHaveCount(2);
  await expect(replay).toBeFocused();
  await replay.click();
  await expect(active).toContainText("02:14");
  await skip.click();
  await expect(active).toContainText("02:19");
  await accept.click();
  await expect(page.locator("li.cancelled")).toHaveCount(1);
  await expect(page.locator('[data-state="accepted"] time')).toHaveText("02:19");
  await replay.click();
  await skip.click();
  await skip.click();
  await expect(active).toContainText("02:24");
  await expect(page.getByText("Алерт принял Илья")).toBeVisible();
  await expect(skip).toBeHidden();
  await replay.click();
  await expect(accept).toBeFocused();
});

for (const width of [390, 1440]) {
  test("navigation, product examples, dialog and FAQ at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    const nav = page.getByRole("navigation");
    if (width < 940) {
      const menu = page.getByRole("button", { name: "Меню" });
      await expect(nav).toBeHidden();
      await menu.click();
      await page.keyboard.press("Tab");
      await expect(nav.locator("a").first()).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(menu).toBeFocused();
      await expect(nav).toBeHidden();
      await menu.click();
    }
    await nav.getByText("Возможности").click();
    await expect(page).toHaveURL(/#features$/);
    if (width < 940) await expect(nav).toBeHidden();
    const shots = page.locator(".topic");
    await expect(shots).toHaveCount(5);
    for (const topic of await shots.all()) {
      await topic.locator("label").click();
      await expect(topic.locator("input")).toBeChecked();
      await expect(page.locator(".shot:visible")).toHaveCount(1);
      const thumb = topic.locator("img");
      await thumb.evaluate(img => (img as HTMLImageElement).decode());
      expect((await thumb.boundingBox())!.height).toBeGreaterThan(100);
      await topic.locator(".shot").click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      expect((await dialog.locator("img").boundingBox())!.width).toBeGreaterThan((await thumb.boundingBox())!.width);
      await expect(dialog.locator("img")).toHaveAttribute("src", (await thumb.getAttribute("src"))!);
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
    }
    for (const question of await page.locator("summary").all()) {
      await question.click();
      await expect(question.locator("..").getByRole("link")).toBeVisible();
    }
    const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(result.violations.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([]);
  });
}

test("no horizontal overflow, including at the responsive breakpoints", async ({ page }) => {
  await page.goto("/");
  for (const width of [320, 360, 390, 440, 520, 760, 761, 781, 820, 940, 941, 961, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 850 });
    const issue = await page.evaluate(async () => {
      await document.fonts.ready;
      if (document.documentElement.scrollWidth > innerWidth) return "page";
      return [...document.querySelectorAll("h1, .actions, .button, .network, .intro, .topic, p, label, summary")]
        .find(node => node.scrollWidth > node.clientWidth + 1)?.className;
    });
    expect(issue, "Width " + width).toBeUndefined();
  }
});

test.describe("static content", () => {
  test.use({ javaScriptEnabled: false });
  test("navigation, escalation explanation and gallery survive disabled JS", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/");
    await expect(page.getByRole("navigation")).toBeVisible();
    await expect(page.locator("#demo noscript p")).toBeVisible();
    await expect(page.getByRole("button", { name: "Принять" })).toBeHidden();
    await page.locator('label[for="polling"]').click();
    await expect(page.getByRole("link", { name: "Как работает опрос" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Связаться" })).toBeVisible();
  });
});
