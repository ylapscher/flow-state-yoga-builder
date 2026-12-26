import { expect, test as base, type Page } from "@playwright/test";
import { FakeNeon } from "./fakeNeon";

const test = base.extend<{ neon: FakeNeon; errors: string[] }>({
  neon: [async ({ page }, use) => {
    const neon = new FakeNeon();
    await neon.attach(page);
    await use(neon);
  }, { auto: true }],
  // Any uncaught error in the page fails the test, whatever it was checking.
  errors: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await use(errors);
    expect(errors).toEqual([]);
  }, { auto: true }],
});

const poses = (page: Page) => page.getByRole("list", { name: "Poses" }).getByRole("listitem");
const poseNames = (page: Page) => poses(page).locator("p.font-semibold").allTextContents();

async function create(page: Page, ...choices: string[]) {
  await page.goto("/");
  for (const name of choices) await page.getByLabel(name, { exact: true }).check();
  await page.getByRole("button", { name: "Create my flow" }).click();
  await expect(page).toHaveURL("/build");
  await expect(poses(page).first()).toBeVisible();
}

test("a visitor builds and edits a flow without an account", async ({ page }) => {
  await create(page, "20 min", "Hips", "Knees");
  await expect(page.getByLabel("Flow name")).toHaveValue("20-Minute Hip-Opening Flow");
  await expect(page.getByText(/^20 min, \d+ poses$/)).toBeVisible();
  const before = await poseNames(page);
  expect(before[before.length - 1]).toBe("Savasana");

  await page.getByRole("button", { name: `Remove ${before[1]}` }).click();
  await expect(poses(page)).toHaveCount(before.length - 1);
  await page.getByRole("button", { name: "Undo" }).click();
  expect(await poseNames(page)).toEqual(before);

  await page.getByRole("button", { name: `Swap ${before[1]}` }).click();
  await page.getByRole("dialog").getByRole("listitem").first().getByRole("button").click();
  await expect.poll(async () => (await poseNames(page))[1]).not.toBe(before[1]);

  await page.getByRole("button", { name: "Add a pose" }).click();
  await page.getByLabel("Search poses").fill("eagle");
  await page.getByRole("dialog").getByRole("button", { name: /Eagle Pose/ }).click();
  const added = await poseNames(page);
  expect(added.slice(-2)).toEqual(["Eagle Pose", "Savasana"]);

  await page.getByRole("button", { name: "Lengthen Savasana" }).click();
  await page.getByRole("button", { name: "Note for Eagle Pose" }).click();
  await page.getByRole("textbox", { name: "Note for Eagle Pose" }).fill("Use the wall");
  await page.getByLabel("Flow name").fill("Tuesday hips");
  await page.reload();
  await expect(page.getByLabel("Flow name")).toHaveValue("Tuesday hips");
  await expect(page.getByText("Use the wall").first()).toBeVisible();
  expect(await poseNames(page)).toEqual(added);
});

test("poses reorder by keyboard, and dropping one outside the list is harmless", async ({ page, isMobile }) => {
  await create(page);
  const before = await poseNames(page);
  await page.getByRole("button", { name: `Move ${before[0]}`, exact: true }).focus();
  await page.keyboard.press("Space");
  await page.waitForTimeout(100);
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(300);
  await page.keyboard.press("Space");
  await expect.poll(async () => (await poseNames(page)).slice(0, 2)).toEqual([before[1], before[0]]);

  if (isMobile) return;
  const box = (await page.getByRole("button", { name: `Move ${before[0]}`, exact: true }).boundingBox())!;
  await page.mouse.move(box.x + 5, box.y + 5);
  await page.mouse.down();
  await page.mouse.move(1200, 5, { steps: 5 });
  await page.mouse.up();
  await expect(poses(page)).toHaveCount(before.length);
});

test("the player runs a whole class by itself, both sides, to the end", async ({ page }) => {
  await page.clock.install();
  await create(page, "10 min");
  await page.getByRole("button", { name: "Practice" }).click();
  await page.getByRole("button", { name: "Begin" }).click();
  const seen = new Set<string>();
  const status = page.getByText(/^(Move into|First side|Switch sides|Second side|Hold)$/);
  for (let s = 0; s < 640 && !(await page.getByText("Practice complete").isVisible()); s += 5) {
    if (await status.isVisible()) seen.add((await status.textContent())!);
    await page.clock.runFor(5000);
  }
  await expect(page.getByRole("heading", { name: "Practice complete" })).toBeVisible();
  await expect(page.getByText("You practiced for 10 min")).toBeVisible();
  expect(seen).toContain("First side");
  expect(seen).toContain("Second side");
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page).toHaveURL("/build");
  await expect(poses(page).first()).toBeVisible();
});

test("pause, skip, back and the keyboard work in the player", async ({ page }) => {
  await page.clock.install();
  await create(page);
  const names = await poseNames(page);
  await page.getByRole("button", { name: "Practice" }).click();
  await page.getByRole("button", { name: "Begin" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(names[0]);
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(names[1]);
  await page.getByRole("button", { name: "Pause" }).click();
  const frozen = await page.getByRole("timer").textContent();
  await page.clock.runFor(20_000);
  await expect(page.getByRole("timer")).toHaveText(frozen!);
  await page.getByRole("button", { name: "Previous pose" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(names[0]);
});

test("saving asks for an email, then finishes the save when the link is opened", async ({ page, neon }) => {
  await create(page);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "Sign in to save your flow" })).toBeVisible();
  await page.getByLabel("Email").fill("sam@example.com");
  await page.getByRole("button", { name: "Email me a link" }).click();
  await expect(page.getByText("sam@example.com")).toBeVisible();
  const [link] = neon.linkRequests;
  expect(new URL(link.callbackURL).pathname + new URL(link.callbackURL).search).toBe("/build?save=1");

  neon.signedIn = true;
  await page.goto(link.callbackURL);
  await expect(page).toHaveURL(/\/flows\/0000/);
  expect(neon.flows).toHaveLength(1);
  await page.getByRole("link", { name: "My flows" }).first().click();
  await expect(page.getByRole("link", { name: /30-Minute Full-Body Flow 30 min/ })).toBeVisible();
});

test("edits save themselves, failures are shown, and sharing can be turned off", async ({ page, neon, browser }) => {
  neon.signedIn = true;
  await create(page);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(/\/flows\/0000/);
  await page.getByLabel("Flow name").fill("Sunday class");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await expect.poll(() => neon.flows[0].name).toBe("Sunday class");

  neon.failWrites = true;
  await page.getByLabel("Flow name").fill("Sunday class, slower");
  await expect(page.getByText("Not saved.")).toBeVisible();
  neon.failWrites = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect.poll(() => neon.flows[0].name).toBe("Sunday class, slower");

  await page.getByRole("button", { name: "Create a link" }).click();
  const url = await page.getByLabel("Share link").inputValue();

  const visitor = await (await browser.newContext()).newPage();
  const outside = new FakeNeon();
  outside.flows = neon.flows;
  await outside.attach(visitor);
  await visitor.goto(url);
  await expect(visitor.getByRole("heading", { name: "Sunday class, slower" })).toBeVisible();
  await visitor.getByRole("button", { name: "Practice" }).click();
  await expect(visitor.getByRole("button", { name: "Begin" })).toBeVisible();

  await page.getByRole("button", { name: "Stop sharing" }).click();
  await expect(page.getByRole("button", { name: "Create a link" })).toBeVisible();
  await visitor.goto(url);
  await expect(visitor.getByText("This link isn't active")).toBeVisible();
  await visitor.context().close();

  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Nothing saved yet.")).toBeVisible();
});

test("finished practice shows up in history", async ({ page, neon }) => {
  neon.signedIn = true;
  await page.clock.install();
  await create(page, "10 min");
  await page.getByRole("button", { name: "Practice" }).click();
  await page.getByRole("button", { name: "Begin" }).click();
  await page.clock.runFor(100_000);
  for (let i = 0; i < 30 && !(await page.getByText("Practice complete").isVisible()); i++) await page.keyboard.press("ArrowRight");
  await expect.poll(() => neon.sessions.length).toBe(1);
  // Skipped time is not counted.
  expect(neon.sessions[0].seconds).toBeLessThan(130);
  await page.goto("/flows");
  await expect(page.getByText("1 practice, 2 min")).toBeVisible();
});

test("private pages need sign-in, bad links explain themselves, and sign-in never leaves the site", async ({ page, neon }) => {
  await page.goto("/flows");
  await expect(page).toHaveURL("/sign-in?next=%2Fflows");
  await page.goto("/sign-in?error=EXPIRED_TOKEN");
  await expect(page.getByRole("alert")).toContainText("expired");
  await page.goto("/sign-in?next=//evil.example/x");
  await page.getByLabel("Email").fill("sam@example.com");
  await page.getByRole("button", { name: "Email me a link" }).click();
  await expect.poll(() => neon.linkRequests.length).toBe(1);
  expect(neon.linkRequests[0].callbackURL).toBe("http://localhost:4173/flows");
  await page.goto("/nowhere");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("signing out ends the session", async ({ page, neon }) => {
  neon.signedIn = true;
  await page.goto("/flows");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("no page scrolls sideways, and the class sheet prints", async ({ page }) => {
  await create(page);
  for (const path of ["/", "/build", "/practice", "/sign-in"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0);
  }
  await page.goto("/build");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("section h1")).toBeVisible();
  await expect(page.getByRole("button", { name: "Practice" })).toBeHidden();
});
