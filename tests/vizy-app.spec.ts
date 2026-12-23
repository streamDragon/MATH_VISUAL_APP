import { test, expect, type Page } from "@playwright/test";
const start = async (page: Page, grade: "9" | "11", hash = "") => { await page.goto("/learn.html"); await page.locator(`[data-g="${grade}"]`).click(); await expect(page.locator(".now")).toBeVisible(); if (hash) await page.goto("/learn.html" + hash); };

/* the student draws the four arrows of (x+2)(x+4) and joins the two middle terms */
const expand = async (page: Page) => { for (const [n, ids] of [[0, ["c", "d"]], [0, ["c", "d"]], [1, ["q", "r"]]] as const) { for (const id of ids) await page.locator(".w-row").nth(n).locator(`.w-t.hot[data-id="${id}"]`).click(); await page.waitForTimeout(500); } await expect(page.locator(".solved")).toBeVisible(); };
const openLesson = async (page: Page, q = ".now") => { await page.locator(q).click(); const b = page.getByRole("button", { name: "מתחילים", exact: true }); await expect(page.locator(".l-body")).toBeVisible(); if (await b.isVisible()) await b.click(); };
test("first visit: choose a grade, land on one next lesson", async ({ page }) => {
  await start(page, "11"); await expect(page.locator(".now strong")).toContainText("נגזרת"); await expect(page.locator(".row")).toHaveCount(19);
  await page.locator('.seg [data-g="9"]').click(); await expect(page.locator(".row")).toHaveCount(20);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test("a wrong answer explains, a right one continues, and the place is kept", async ({ page }) => {
  await start(page, "9"); await openLesson(page);
  await page.locator('.w-t.hot[data-id="b"]').click(); await expect(page.locator(".l-say")).toContainText("בסוגריים השניים"); await expect(page.locator(".l-foot .btn")).toBeHidden();
  await expand(page); await page.getByRole("button", { name: "ממשיכים" }).click(); await expect(page.locator(".l-q")).toContainText("איזה מלבן");
  await page.getByRole("button", { name: "יציאה מהשיעור" }).click(); await expect(page.locator(".now")).toContainText("להמשיך"); await openLesson(page); await expect(page.locator(".l-q")).toContainText("איזה מלבן");
});
test("dragging with a finger solves a hands-on step", async ({ page }) => {
  await start(page, "9"); await page.evaluate(() => localStorage.setItem("vizy2_done", JSON.stringify({ "9-shift": { s: 1, n: 6 } }))); await page.goto("/learn.html#lesson/9-shift"); await page.reload();
  const box = (await page.locator(".l-canvas svg").boundingBox())!, at = (x: number, y: number) => [box.x + (x + 5) / 10 * box.width, box.y + (6 - y) / 11 * box.height] as const;
  await page.mouse.move(...at(0, 0)); await page.mouse.down(); await page.mouse.move(...at(1, -1), { steps: 4 }); await page.mouse.move(...at(2, -3), { steps: 4 }); await page.mouse.up();
  await expect(page.locator(".solved")).toBeVisible();
});
test("question from a book: phrases build a kit, a photo reaches Haggai, the answer comes back and joins the bank", async ({ page, browser }) => {
  await start(page, "11", "#question"); await page.getByRole("button", { name: "משיק לגרף" }).click(); await expect(page.locator("#kit .row").first()).toContainText("נגזרת");
  await page.locator('[name="series"]').selectOption("בני גורן, י״א 4 יח״ל"); const leaf = String(1 + Date.now() % 340); await page.locator('[name="page"]').selectOption(leaf); await page.locator('[name="num"]').selectOption("5"); await page.getByRole("button", { name: "חיפוש השאלה" }).click(); await expect(page.locator("#hit")).toContainText("בחרו גם חלק");
  await page.locator('[data-b$="חלק ב׳"]').click(); await page.getByRole("button", { name: "חיפוש השאלה" }).click(); await expect(page.locator("#hit")).toContainText("עוד לא נמצאת");
  await page.locator('[data-f]').last().setInputFiles("public/vz/photos/dice.jpg"); await expect(page.locator(".shot img")).toBeVisible(); await page.locator("#qt").fill("לא הבנתי את הסעיף השני");
  await page.getByRole("button", { name: "שליחה לחגי" }).click(); await expect(page.locator("#mine")).toContainText("מחכה לחגי");
  const t = await (await browser.newContext()).newPage(); await t.goto("/learn.html#inbox"); await t.locator('[name="k"]').fill("local-teacher"); await t.getByRole("button", { name: "כניסה" }).click();
  const q = t.locator(".inq").first(); await q.locator("summary").click(); await q.getByRole("button", { name: "הצגת הצילום" }).click(); await expect(q.locator("img.full")).toBeVisible();
  await q.locator("textarea").fill("ציירו קודם את המשיק"); await q.locator('[data-k="11-slope"]').click(); await q.getByRole("button", { name: "שליחת תשובה" }).click(); await expect(t.locator("body")).toContainText("עמ׳ " + leaf);
  await page.reload(); await expect(page.locator("#mine")).toContainText("ציירו קודם את המשיק"); await page.getByRole("button", { name: "חיפוש השאלה" }).click(); await expect(page.locator("#hit .row")).toHaveCount(1);
  await page.locator('[data-b$="חלק א׳"]').click(); await page.getByRole("button", { name: "חיפוש השאלה" }).click(); await expect(page.locator("#hit")).toContainText("עוד לא נמצאת");
});
test("a book outside the list is added by Haggai and then offered to students", async ({ page, browser }) => {
  const t = await (await browser.newContext()).newPage(); await t.goto("/learn.html#inbox"); await t.locator('[name="k"]').fill("local-teacher"); await t.getByRole("button", { name: "כניסה" }).click();
  await expect(t.locator('#bf [name="series"] option')).toHaveCount(await t.evaluate(() => (window as any).VzTools.BOOKS.length) + 2 + await t.locator('#bf optgroup[label="ספרים נוספים במאגר"] option').count());
  const name = "חוברת " + Date.now() % 1e6; await t.locator('#bf [name="series"]').selectOption("*"); await t.locator('#bf [name="other"]').fill(name); await t.locator('#bf [name="page"]').selectOption("7"); await t.locator('#bf [data-k="9-area"]').click(); await t.locator("#bf").getByRole("button", { name: "שמירה" }).click(); await expect(t.locator("body")).toContainText(name + ", עמ׳ 7");
  await start(page, "9", "#question"); await page.locator('[name="series"]').selectOption("*"); await page.locator('[name="other"]').fill(name); await page.locator('[name="page"]').selectOption("7"); await page.getByRole("button", { name: "חיפוש השאלה" }).click(); await expect(page.locator("#hit .row")).toHaveCount(1);
  await page.reload(); await expect(page.locator('[name="series"]')).toHaveValue(name);
});
test("class mode: code, locked lessons, progress to the teacher", async ({ page, browser }) => {
  const t = await (await browser.newContext()).newPage(); await start(t, "9", "#teacher"); await t.locator('#nc [name="name"]').fill("ט׳ 2"); await t.getByRole("button", { name: "יצירת קוד" }).click();
  const code = (await t.locator(".codebox>b").textContent())!; await t.locator("#allo").click(); await t.locator('[data-o="9-area"]').click(); await expect(t.locator('[data-o="9-area"]')).toHaveAttribute("aria-checked", "true");
  await start(page, "9", "#class"); await page.locator('[name="code"]').fill(code); await page.locator('[name="nick"]').fill("נועה"); await page.getByRole("button", { name: "הצטרפות" }).click(); await expect(page.locator("h1")).toHaveText("ט׳ 2"); await expect(page.locator(".row")).toHaveCount(1);
  await page.goto("/learn.html#"); await expect(page.locator(".row.locked")).toHaveCount(19); await openLesson(page, '[data-l="9-area"]'); await expand(page); await page.getByRole("button", { name: "יציאה מהשיעור" }).click();
  await page.waitForTimeout(500); await t.reload(); await t.locator(".stu summary").click(); await expect(t.locator(".stu")).toContainText("באמצע"); await expect(t.locator(".stu")).toContainText("נועה");
});
test("lessons work without a network, and wiping clears the phone", async ({ page, context }) => {
  await start(page, "9"); await context.setOffline(true); await openLesson(page); await expect(page.locator(".l-q")).toBeVisible(); await context.setOffline(false);
  await page.goto("/learn.html#settings"); await page.locator("#wipe").click(); await page.locator("#wipe").click(); await expect(page.locator(".welcome")).toBeVisible();
});
test("the earned break game runs and returns to the lessons", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", e => errors.push(e.message)); await start(page, "9");
  await page.evaluate(() => dispatchEvent(new CustomEvent("vizy:progress", { detail: { type: "activity", lesson: "9-area", id: "done" } }))); await page.goto("/play.html?return=/learn.html");
  await expect(page.locator("#distance")).not.toHaveText("0 מטר", { timeout: 15_000 }); expect(errors).toEqual([]); await page.locator("#exit-game").click(); await expect(page.locator(".now")).toBeVisible();
});
