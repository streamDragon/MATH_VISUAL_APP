import { test, expect } from "@playwright/test";

/* Every lesson step must be answerable, must draw, and must fit a small phone. */
test("every step of every lesson is valid and solvable", async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = []; page.on("pageerror", e => errors.push(e.message));
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/learn.html#lesson/9-area");
  const bad = await page.evaluate(async () => {
    const w = window as any, out: string[] = [], { lessons, units } = w.VzContent, ids = new Set(lessons.map((l: any) => l.id));
    const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
    if (ids.size !== lessons.length) out.push("duplicate id");
    for (const p of w.VzTools.PHRASES) for (const id of p.l) if (!ids.has(id)) out.push("phrase " + p.t + " -> " + id);
    const range = (d: any) => { const a = []; for (let v = d.min; v <= d.max + 1e-9; v += d.step || 1) a.push(Math.round(v * 1e6) / 1e6); return a; };
    const solvable = (st: any) => {
      const s = st.s, p: any = {}; for (const k in s.params || {}) p[k] = s.params[k].v; Object.assign(p, structuredClone(s.state || {}));
      if (s.read) s.read(p); if (st.goal(p)) return "starts solved";
      const ks = Object.keys(s.params || {}), hs = s.drag || [], [x0, x1, y0, y1] = s.view;
      const pts: any[] = []; for (let x = Math.ceil(x0 * 4) / 4; x <= x1; x += .25) for (let y = Math.ceil(y0 * 4) / 4; y <= y1; y += .5) pts.push([x, y]);
      const rec = (i: number, h: number): boolean => { if (i < ks.length) return range(s.params[ks[i]]).some(v => { p[ks[i]] = v; return rec(i + 1, h); }); if (h < hs.length) return pts.some(q => { hs[h].move(q[0], q[1], p); return rec(i, h + 1); }); s.draw(p); if (s.read) w.VzText.fmt(s.read(p)); return !!st.goal(p); };
      return rec(0, 0) ? "" : "goal unreachable";
    };
    for (const l of lessons) {
      if (!units[l.unit]) out.push(l.id + " unit");
      if (!l.card?.w || !l.card?.a || !l.card?.s || !l.s || !l.hook) out.push(l.id + " card");
      const texts: string[] = [l.hook, l.t, l.card.w, l.card.a];
      for (const [i, st] of l.steps.entries()) {
        const at = l.id + "#" + (i + 1); texts.push(st.q ?? "", st.given || "", st.n || "", st.done || "", st.hint || "", st.why || "");
        if (st.k === "pick") { if (st.o.filter((o: any) => o[1]).length !== 1) out.push(at + " needs one answer"); for (const o of st.o) { if (!o[1] && !o[2]) out.push(at + " no feedback"); texts.push(typeof o[0] === "string" ? o[0] : "", o[2] || ""); } }
        else if (st.k === "do") { const r = solvable(st); if (r) out.push(at + " " + r); }
        else if (st.k === "tap") { if (!st.spots.some((s: any) => s.ok)) out.push(at + " no spot"); }
        else if (st.k === "words") { if (!st.w.some((x: any) => x[1] === (st.target || "g"))) out.push(at + " no phrase"); st.w.forEach((x: any) => texts.push(x[0], x[2] || "")); }
        else if (st.k === "match") { if (st.p.length < 2) out.push(at + " pairs"); st.p.flat().forEach((x: any) => texts.push(typeof x === "string" ? x : "")); }
        else if (st.k === "verdict") st.c.forEach((c: any) => { if (!["must", "maybe", "no"].includes(c[1])) out.push(at + " verdict"); texts.push(c[0], c[2]); });
        else if (st.k === "way") { const walk = (x: any) => { if (typeof x === "string") return; for (const v of Object.values(x || {})) walk(v); }; walk(st);
          texts.push(...(st.beats.flatMap((b: any) => [b.q, b.tip || "", b.say || "", b.miss || "", ...Object.values(b.f || {}), ...(b.pick || []).flatMap((o: any) => [o[0], o[2] || ""])]) as string[]));
          for (const [j, b] of st.beats.entries()) { if (b.pick && b.pick.filter((o: any) => o[1]).length !== 1) out.push(at + "." + j + " needs one answer"); if (b.pick?.some((o: any) => !o[1] && !o[2])) out.push(at + "." + j + " no feedback"); if (!b.pick && !b.tap && !b.both) out.push(at + "." + j + " nothing to do"); } }
        else out.push(at + " kind");
      }
      for (const t of texts) { if (typeof t !== "string") { out.push(l.id + " missing text"); continue; } if (t.split("$").length % 2 === 0) out.push(l.id + " unbalanced $: " + t); if (w.VzText.fmt(t).includes("katex-error")) out.push(l.id + " tex: " + t); }
    }
    /* draw and measure each step in the real player */
    const box = document.createElement("div"); box.style.cssText = "position:fixed;inset:0;background:#fff;z-index:99"; document.body.append(box);
    for (const l of lessons) for (let i = 0; i < l.steps.length; i++) {
      const host = document.createElement("div"); box.replaceChildren(host);
      const pl = w.VzLesson.play(host, l, { resume: i, noIntro: true, step() { }, finish() { }, exit() { }, open() { } }); await wait(45);
      const b = host.querySelector(".l-body") as HTMLElement, at = l.id + "#" + (i + 1);
      if (b.scrollHeight > b.clientHeight + 2) out.push(at + " scrolls by " + (b.scrollHeight - b.clientHeight));
      if (b.scrollWidth > b.clientWidth + 1) out.push(at + " wide");
      host.querySelectorAll(".opt,.l-q,.given,.claim,.stage-read").forEach(e => { if (e.scrollWidth > (e as HTMLElement).clientWidth + 3) out.push(at + " text cut: " + e.className); });
      host.querySelectorAll("svg path[d*=NaN],svg line[x1=NaN]").forEach(() => out.push(at + " NaN"));
      if (l.steps[i].k === "way") {
        const boxOf = (e: Element) => e.getBoundingClientRect();
        await pl.auto((n: number) => { const board = host.querySelector(".w-board")!, end = boxOf(board).bottom, first = host.querySelector(".w-tray .opt, .w-long");
          if (first && end > boxOf(first).top + 1) out.push(at + "." + n + " board covers an answer");
          host.querySelectorAll(".w-row:not([hidden])").forEach(r => r.querySelectorAll(".mfrac").forEach(f => { if (boxOf(f).bottom > boxOf(r).bottom + 3 || boxOf(f).top < boxOf(r).top - 3) out.push(at + "." + n + " fraction leaves its row"); }));
          host.querySelectorAll(".opt").forEach(e => { if (e.scrollWidth > e.clientWidth + 3) out.push(at + "." + n + " text cut"); }); });
        await wait(60); { const L = host.querySelector(".w-long"); if (L && boxOf(host.querySelector(".w-board")!).bottom > boxOf(L).top + 1) out.push(at + " board covers the long way"); if (boxOf(host.querySelector(".w-board")!).bottom > boxOf(b).bottom + 1) out.push(at + " board leaves the screen"); }
        if (!host.classList.contains("solved")) out.push(at + " way does not finish"); if (b.scrollHeight > b.clientHeight + 2) out.push(at + " way scrolls by " + (b.scrollHeight - b.clientHeight)); host.querySelectorAll(".w-line").forEach(e => { if (e.scrollWidth > (e.parentElement as HTMLElement).clientWidth + 1) out.push(at + " row too wide"); }); if (host.querySelector(".katex-error")) out.push(at + " way tex"); if (l.steps[i].exam && !l.steps[i].given && !["9-diff", "9-trinom", "9-frac"].includes(l.id)) out.push(at + " exam without its question"); }
      if (l.steps[i].after && !l.steps[i].why && !l.steps[i].n) out.push(at + " picture without words");
      if (l.steps[i].after) { pl.solve(); await wait(45); const c = host.querySelector(".l-canvas") as HTMLElement; if (!c || c.clientHeight < 90) out.push(at + " answer picture too small"); if (b.scrollHeight > b.clientHeight + 2) out.push(at + " answer scrolls"); host.querySelectorAll("svg path[d*=NaN],svg line[x1=NaN]").forEach(() => out.push(at + " answer NaN")); }
      pl.destroy();
    }
    box.remove(); return out;
  });
  expect(bad).toEqual([]); expect(errors).toEqual([]);
});
