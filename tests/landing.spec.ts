import { test as base, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { existsSync, globSync, readFileSync } from "node:fs";
import { join } from "node:path";

const paths = [...readFileSync("dist/sitemap.xml", "utf8").matchAll(/<loc>https:\/\/onpager\.ru(.*?)<\/loc>/g)]
  .map(match => match[1]);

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
    if (width <= 1040) {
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
    if (width <= 1040) await expect(nav).toBeHidden();
    const shots = page.locator(".topic");
    await expect(shots).toHaveCount(6);
    for (const topic of await shots.all()) {
      await topic.locator("label").click();
      await expect(topic.locator("input")).toBeChecked();
      await expect(page.locator("#features .shot:visible")).toHaveCount(1);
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
  for (const width of [320, 360, 390, 440, 520, 760, 761, 781, 820, 881, 940, 941, 961, 1024, 1041, 1071, 1201, 1280, 1920]) {
    await page.setViewportSize({ width, height: 850 });
    const issue = await page.evaluate(async () => {
      await document.fonts.ready;
      if (document.documentElement.scrollWidth > innerWidth) return "page";
      if (innerWidth > 1040) {
        const header = document.querySelector("header .wrap")!;
        if (header.scrollWidth > header.clientWidth + 1) return "menu";
      }
      return [...document.querySelectorAll("h1, .actions, .button, .network, .intro, .topic, p, label, summary")]
        .find(node => node.scrollWidth > node.clientWidth + 1)?.className;
    });
    expect(issue, "Width " + width).toBeUndefined();
  }
});

test("the replacement starts and ends at the scheduled times", async ({ page }) => {
  await page.goto("/#schedule");
  const assignment = page.locator("#schedule .assignment:visible");
  await expect(assignment).toContainText("Илья Серов");
  for (const [time, name] of [["13:59", "Иван Морозов"], ["15:00", "Илья Серов"], ["16:00", "Иван Морозов"]]) {
    await page.locator("#schedule label").filter({ hasText: time }).click();
    await expect(assignment).toContainText(name);
  }
});

test("catalog filters connectors by product, protocol and aliases", async ({ page }) => {
  await page.goto("/integrations/");
  const search = page.getByRole("searchbox");
  const sources = page.locator("#catalog a:visible");
  await search.fill("wazuh");
  await expect(sources).toHaveAttribute("href", "https://docs.onpager.ru/ru/source-wazuh.html");
  for (const term of ["1C", "1с", "PagerDuty"]) {
    await search.fill(term);
    await expect(sources).toHaveCount(2);
  }
  await search.fill("unknown");
  await expect(page.getByText(/Совпадений нет/)).toBeVisible();
  await page.getByRole("button", { name: "Сбросить" }).click();
  await expect(sources).toHaveCount(20);
  await expect(search).toBeFocused();
});

test("one webhook can assign a service owner and a second matching team", async ({ page }) => {
  await page.goto("/#integrations");
  const extra = page.getByRole("checkbox", { name: "team=infra" });
  const teams = page.locator("#recipients b:visible");
  await expect(teams).toHaveText(["Платежи"]);
  await extra.check();
  await expect(teams).toHaveText(["Платежи", "Инфраструктура"]);
  await extra.uncheck();
  await expect(teams).toHaveText(["Платежи"]);
});

test("export example only includes worklog flags when selected", async ({ page }) => {
  await page.goto("/reports/#export");
  const request = page.locator("#export output");
  const path = "GET /v1/workload-reports/{id}/export?format=";
  await expect(request).toHaveText(path + "json");
  await page.getByLabel("Формат").selectOption("csv");
  await page.getByLabel("Состав файла").selectOption("worklogs");
  await expect(request).toHaveText(path + "csv&include_worklogs=true&worklogs_only=true");
  await page.getByLabel("Состав файла").selectOption("all");
  await page.getByLabel("Формат").selectOption("xml");
  await expect(request).toHaveText(path + "xml&include_worklogs=true");
  await page.getByLabel("Состав файла").selectOption("duties");
  await expect(request).toHaveText(path + "xml");
});

test("the investigation example opens from the home page and the AI guide", async ({ page }) => {
  await page.goto("/");
  await page.locator("#ai .shot").click();
  await expect(page.getByRole("dialog")).toContainText("10 до 90 мс");
  await page.getByRole("button", { name: "Закрыть" }).click();
  await page.locator("#ai .button").click();
  await expect(page).toHaveURL(/\/ai\/$/);
  await page.locator(".shot").click();
  await expect(page.getByRole("dialog")).toContainText("Prometheus");
});

test("responsive layout and accessibility on every topic page", async ({ page }) => {
  for (const path of paths.filter(path => path !== "/")) {
    await page.goto(path);
    for (const width of [320, 390, 761, 881, 1041, 1201, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(async () => {
        await document.fonts.ready;
        return document.documentElement.scrollWidth > innerWidth;
      });
      expect(overflow, path + " at " + width).toBe(false);
    }
    const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect.soft(result.violations.map(v => [v.id, v.nodes.map(n => n.target)]), path).toEqual([]);
  }
});

test.describe("static content", () => {
  test.use({ javaScriptEnabled: false });
  test("sitemap, metadata, anchors and internal links match the generated HTML", async ({ page }) => {
    const built = globSync("**/index.html", { cwd: "dist" }).map(file => "/" + file.slice(0, -"index.html".length));
    expect([...paths].sort()).toEqual(built.sort());
    const targets = new Set(paths);
    const links = new Set<string>();
    const titles = new Set<string>();
    const headings = new Set<string>();
    const descriptions = new Set<string>();
    for (const path of paths) {
      await page.goto(path);
      const url = "https://onpager.ru" + path;
      await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", url);
      await expect(page.locator("meta[property='og:url']")).toHaveAttribute("content", url);
      const heading = page.getByRole("heading", { level: 1 });
      await expect(heading).toHaveCount(1);
      headings.add(await heading.innerText());
      const title = await page.title();
      const description = await page.locator("meta[name=description]").getAttribute("content");
      expect(title).toContain("OnPager");
      expect(description).toBeTruthy();
      titles.add(title);
      descriptions.add(description!);
      const ids = await page.locator("[id]").evaluateAll(nodes => nodes.map(node => node.id));
      expect(new Set(ids).size, path).toEqual(ids.length);
      for (const id of ids) targets.add(path + "#" + id);
      const hrefs = await page.locator("a").evaluateAll(nodes => nodes.map(a => a.getAttribute("href")));
      for (const href of hrefs) {
        expect(href, path).toBeTruthy();
        if (href === "mailto:info@onpager.ru") continue;
        if (href!.startsWith("https://docs.onpager.ru/")) {
          if (process.env.ONPAGER_DOCS_SITE) {
            const file = new URL(href!).pathname;
            expect(existsSync(join(process.env.ONPAGER_DOCS_SITE, file === "/" ? "index.html" : file)), href!).toBe(true);
          }
          continue;
        }
        if (href!.startsWith("/_astro/")) {
          expect(existsSync(join("dist", href!)), href!).toBe(true);
          continue;
        }
        links.add(href!.startsWith("#") ? path + href : href!);
      }
    }
    expect([...links].filter(link => !targets.has(link))).toEqual([]);
    expect(paths.filter(path => !links.has(path))).toEqual([]);
    expect(titles.size).toEqual(paths.length);
    expect(headings.size).toEqual(paths.length);
    expect(descriptions.size).toEqual(paths.length);
  });

  test("navigation, escalation explanation and gallery survive disabled JS", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/");
    await expect(page.getByRole("navigation")).toBeVisible();
    await expect(page.locator("#demo noscript p")).toBeVisible();
    await expect(page.getByRole("button", { name: "Принять" })).toBeHidden();
    await page.locator('label[for="polling"]').click();
    await expect(page.getByRole("link", { name: "Как работает опрос" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Связаться" })).toBeVisible();
    await page.goto("/integrations/");
    await expect(page.locator("#catalog a:visible")).toHaveCount(20);
    await expect(page.getByRole("searchbox")).toHaveCount(0);
  });
});
