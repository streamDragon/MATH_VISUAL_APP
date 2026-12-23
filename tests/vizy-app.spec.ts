import { test, expect, type Page } from "@playwright/test";
const start = async (page: Page, grade: "9" | "11", hash = "") => { await page.goto("/learn.html"); await page.locator(`[data-g="${grade}"]`).click(); await expect(page.locator(".now")).toBeVisible(); if (hash) await page.goto("/learn.html" + hash); };

test("first visit: choose a grade, land on one next lesson", async ({ page }) => {
  await start(page, "11"); await expect(page.locator(".now strong")).toContainText("נגזרת"); await expect(page.locator(".row")).toHaveCount(19);
  await page.locator('.seg [data-g="9"]').click(); await expect(page.locator(".row")).toHaveCount(20);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test("a wrong answer explains, a right one continues, and the place is kept", async ({ page }) => {
  await start(page, "9"); await page.locator(".now").click();
  await page.getByRole("button", { name: "בחלק הכחול" }).click(); await expect(page.locator(".l-say")).toContainText("לפני ההרחבה"); await expect(page.locator(".l-foot .btn")).toBeHidden();
  await page.getByRole("button", { name: "בחלק הכתום" }).click(); await page.getByRole("button", { name: "ממשיכים" }).click(); await expect(page.locator(".l-q")).toContainText("מה השטח");
  await page.getByRole("button", { name: "יציאה מהשיעור" }).click(); await expect(page.locator(".now")).toContainText("ממשיכים"); await page.locator(".now").click(); await expect(page.locator(".l-q")).toContainText("מה השטח");
});
test("dragging with a finger solves a hands-on step", async ({ page }) => {
  await start(page, "9"); await page.evaluate(() => localStorage.setItem("vizy2_done", JSON.stringify({ "9-shift": { s: 1, n: 6 } }))); await page.goto("/learn.html#lesson/9-shift"); await page.reload();
  const box = (await page.locator(".l-canvas svg").boundingBox())!, at = (x: number, y: number) => [box.x + (x + 5) / 10 * box.width, box.y + (6 - y) / 11 * box.height] as const;
  await page.mouse.move(...at(0, 0)); await page.mouse.down(); await page.mouse.move(...at(1, -1), { steps: 4 }); await page.mouse.move(...at(2, -3), { steps: 4 }); await page.mouse.up();
  await expect(page.locator(".solved")).toBeVisible();
});
test("question from a book: phrases build a kit, a photo reaches Haggai, the answer comes back and joins the bank", async ({ page, browser }) => {
  await start(page, "11", "#question"); await page.getByRole("button", { name: "משיק לגרף" }).click(); await expect(page.locator("#kit .row").first()).toContainText("נגזרת");
  await page.getByLabel("ספר").fill("בני גורן"); const leaf = String(Date.now() % 1e6); await page.getByLabel("עמוד").fill(leaf); await page.locator('[name="num"]').fill("5"); await page.getByRole("button", { name: "חיפוש במאגר" }).click(); await expect(page.locator("#hit")).toContainText("עוד לא במאגר");
  await page.locator('[data-f]').last().setInputFiles("public/vz/photos/dice.jpg"); await expect(page.locator(".shot img")).toBeVisible(); await page.locator("#qt").fill("לא הבנתי את הסעיף השני");
  await page.getByRole("button", { name: "שליחה לחגי" }).click(); await expect(page.locator("#mine")).toContainText("מחכה לחגי");
  const t = await (await browser.newContext()).newPage(); await t.goto("/learn.html#inbox"); await t.locator('[name="k"]').fill("local-teacher"); await t.getByRole("button", { name: "כניסה" }).click();
  const q = t.locator(".inq").first(); await q.locator("summary").click(); await q.getByRole("button", { name: "הצגת הצילום" }).click(); await expect(q.locator("img.full")).toBeVisible();
  await q.locator("textarea").fill("ציירו קודם את המשיק"); await q.locator('[data-k="11-slope"]').click(); await q.getByRole("button", { name: "שליחת תשובה" }).click(); await expect(t.locator("body")).toContainText("עמ׳ " + leaf);
  await page.reload(); await expect(page.locator("#mine")).toContainText("ציירו קודם את המשיק"); await page.getByRole("button", { name: "חיפוש במאגר" }).click(); await expect(page.locator("#hit .row")).toHaveCount(1);
});
test("class mode: code, locked lessons, progress to the teacher", async ({ page, browser }) => {
  const t = await (await browser.newContext()).newPage(); await start(t, "9", "#teacher"); await t.locator('#nc [name="name"]').fill("ט׳ 2"); await t.getByRole("button", { name: "יצירת קוד" }).click();
  const code = (await t.locator(".codebox>b").textContent())!; await t.locator("#allo").click(); await t.locator('[data-o="9-area"]').click(); await expect(t.locator('[data-o="9-area"]')).toHaveAttribute("aria-checked", "true");
  await start(page, "9", "#class"); await page.locator('[name="code"]').fill(code); await page.locator('[name="nick"]').fill("נועה"); await page.getByRole("button", { name: "הצטרפות" }).click(); await expect(page.locator("h1")).toHaveText("ט׳ 2"); await expect(page.locator(".row")).toHaveCount(1);
  await page.goto("/learn.html#"); await expect(page.locator(".row.locked")).toHaveCount(19); await page.locator('[data-l="9-area"]').click(); await page.getByRole("button", { name: "בחלק הכתום" }).click(); await page.getByRole("button", { name: "יציאה מהשיעור" }).click();
  await page.waitForTimeout(500); await t.reload(); await t.locator(".stu summary").click(); await expect(t.locator(".stu")).toContainText("באמצע"); await expect(t.locator(".stu")).toContainText("נועה");
});
test("lessons work without a network, and wiping clears the phone", async ({ page, context }) => {
  await start(page, "9"); await context.setOffline(true); await page.locator(".now").click(); await expect(page.locator(".l-q")).toBeVisible(); await context.setOffline(false);
  await page.goto("/learn.html#settings"); await page.locator("#wipe").click(); await page.locator("#wipe").click(); await expect(page.locator(".welcome")).toBeVisible();
});
test("the earned break game runs and returns to the lessons", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", e => errors.push(e.message)); await start(page, "9");
  await page.evaluate(() => dispatchEvent(new CustomEvent("vizy:progress", { detail: { type: "activity", lesson: "9-area", id: "done" } }))); await page.goto("/play.html?return=/learn.html");
  await expect(page.locator("#distance")).not.toHaveText("0 מטר", { timeout: 15_000 }); expect(errors).toEqual([]); await page.locator("#exit-game").click(); await expect(page.locator(".now")).toBeVisible();
});
