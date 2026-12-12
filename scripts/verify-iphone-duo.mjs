/**
 * Headless checks for the iPhone Duo viewports.
 * Usage: BASE_URL=http://127.0.0.1:3000 node scripts/verify-iphone-duo.mjs
 */
import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const outDir = process.env.OUT_DIR || "/opt/cursor/artifacts/iphone-duo";

const viewports = [
  { name: "folded-466x678", width: 466, height: 678 },
  { name: "folded-382x678", width: 382, height: 678 },
  { name: "unfolded-951x669", width: 951, height: 669 },
  { name: "unfolded-890x626", width: 890, height: 626 },
  { name: "portrait-669x890", width: 669, height: 890 },
];

const routes = [
  { name: "home", path: "/" },
  { name: "directory", path: "/directory" },
  { name: "join", path: "/join" },
];

const safeCss = `
  :root {
    --nc-sat: 0px !important;
    --nc-sab: 21px !important;
    --nc-sal: 0px !important;
    --nc-sar: 84px !important;
  }
`;

function fail(errors, message) {
  errors.push(message);
  console.error("FAIL", message);
}

async function overflow(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    return {
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
      bodyScroll: document.body.scrollWidth,
    };
  });
}

async function boxOf(locator) {
  if ((await locator.count()) === 0) return null;
  return locator.first().boundingBox();
}

const browser = await chromium.launch();
const errors = [];
await mkdir(outDir, { recursive: true });

for (const viewport of viewports) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 2,
  });
  await context.addInitScript(() => {
    localStorage.setItem("nc_cookie_consent", "true");
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);

  for (const route of routes) {
    const response = await page.goto(base + route.path, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(400);
    const status = response ? response.status() : 0;
    if (status >= 500) fail(errors, `${viewport.name} ${route.name} HTTP ${status}`);

    const metrics = await overflow(page);
    if (metrics.scrollWidth > metrics.clientWidth + 1 || metrics.bodyScroll > viewport.width + 1) {
      fail(errors, `${viewport.name} ${route.name} horizontal overflow scroll=${metrics.scrollWidth} client=${metrics.clientWidth} body=${metrics.bodyScroll}`);
    } else {
      console.log("OK overflow", viewport.name, route.name);
    }

    if (route.name === "home") {
      const button = page.getByRole("button", { name: "Find doctors near me" });
      const box = await boxOf(button);
      if (!box) fail(errors, `${viewport.name} home missing search button`);
      else if (box.y + box.height > viewport.height + 1) {
        fail(errors, `${viewport.name} home search CTA below the fold (bottom ${Math.round(box.y + box.height)} > ${viewport.height})`);
      } else console.log("OK fold", viewport.name, "cta bottom", Math.round(box.y + box.height));
    }

    if (route.name === "directory") {
      const input = page.getByTestId("location-input");
      const box = await boxOf(input);
      if (!box) fail(errors, `${viewport.name} directory missing search`);
      else if (box.y + box.height > viewport.height) fail(errors, `${viewport.name} directory search below the fold`);
      else console.log("OK directory search", viewport.name);
    }

    const file = path.join(outDir, `${route.name}-${viewport.name}.png`);
    await page.screenshot({ path: file, fullPage: false });
  }

  await context.close();
}

// Trailing status bar: backgrounds reach x = viewport width, controls stay left of the 84px band.
{
  const viewport = { width: 951, height: 669 };
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2 });
  await context.addInitScript(() => localStorage.setItem("nc_cookie_consent", "true"));
  const page = await context.newPage();
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await page.addStyleTag({ content: safeCss });
  await page.waitForTimeout(100);

  const band = await page.evaluate(() => {
    const overlay = document.createElement("div");
    overlay.setAttribute("data-safe-band", "right");
    overlay.style.cssText = "position:fixed;top:0;bottom:0;right:0;width:84px;background:rgba(214,40,40,0.28);z-index:10000;pointer-events:none;";
    document.body.appendChild(overlay);
    const header = document.querySelector("header.nc-site-header");
    const headerBox = header.getBoundingClientRect();
    const menu = document.querySelector("[aria-label='Open menu']");
    const menuBox = menu.getBoundingClientRect();
    const footer = document.querySelector("footer");
    const footerBox = footer ? footer.getBoundingClientRect() : null;
    return {
      headerRight: headerBox.right,
      headerLeft: headerBox.left,
      menuRight: menuBox.right,
      footerRight: footerBox ? footerBox.right : null,
      innerWidth: window.innerWidth,
    };
  });
  console.log("safe-area home", band);
  if (Math.abs(band.headerLeft) > 1) fail(errors, `header left is ${band.headerLeft}, expected 0`);
  if (band.headerRight < viewport.width - 1) fail(errors, `header right ${band.headerRight} stops before the viewport (${viewport.width})`);
  if (band.menuRight > viewport.width - 84 + 1) fail(errors, `menu button overlaps the trailing status bar (${band.menuRight})`);
  if (band.footerRight != null && band.footerRight < viewport.width - 1) fail(errors, `footer right ${band.footerRight} stops before the viewport`);

  await page.screenshot({ path: path.join(outDir, "safe-home-unfolded-951x669.png") });

  await page.goto(base + "/directory", { waitUntil: "domcontentloaded" });
  await page.addStyleTag({ content: safeCss });
  await page.waitForTimeout(100);
  const directory = await page.evaluate(() => {
    const overlay = document.createElement("div");
    overlay.style.cssText = "position:fixed;top:0;bottom:0;right:0;width:84px;background:rgba(214,40,40,0.28);z-index:10000;pointer-events:none;";
    document.body.appendChild(overlay);
    const shell = document.querySelector(".nc-directory-mobile");
    const shellBox = shell.getBoundingClientRect();
    const chip = document.querySelector("[data-testid='country-chip']");
    const chipBox = chip.getBoundingClientRect();
    return { shellRight: shellBox.right, shellLeft: shellBox.left, chipRight: chipBox.right, innerWidth: window.innerWidth };
  });
  console.log("safe-area directory", directory);
  if (Math.abs(directory.shellLeft) > 1 || directory.shellRight < viewport.width - 1) {
    fail(errors, `directory shell is not full-bleed (${directory.shellLeft}..${directory.shellRight})`);
  }
  if (directory.chipRight > viewport.width - 84 + 1) fail(errors, `country chip overlaps the trailing status bar (${directory.chipRight})`);
  await page.screenshot({ path: path.join(outDir, "safe-directory-unfolded-951x669.png") });
  await context.close();
}

await browser.close();
await writeFile(path.join(outDir, "results.json"), JSON.stringify({ errors }, null, 2));
if (errors.length) {
  console.error(`\n${errors.length} check(s) failed`);
  process.exit(1);
}
console.log("\nAll iPhone Duo viewport checks passed");
