(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  function el(tag, attrs = {}, text) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
    if (text !== undefined) e.textContent = String(text);
    return e;
  }
  const colors = {
    lime: "#d9fa78",
    purple: "#a394ff",
    pink: "#ff93c3",
    blue: "#6fd6ff",
    grid: "#30384f",
    text: "#c2cae4",
  };
  function graph(svg, extent = 6) {
    const X = (x) => 210 + x * 20,
      unit = Math.max(1, Math.ceil(extent / 6)),
      scale = 120 / (unit * 6),
      Y = (y) => 160 - y * scale;
    for (let n = -10; n <= 10; n++)
      svg.append(
        el("line", {
          x1: X(n),
          y1: 20,
          x2: X(n),
          y2: 290,
          stroke: colors.grid,
          "stroke-width": 0.6,
        }),
      );
    for (let n = -6; n <= 6; n++)
      svg.append(
        el("line", {
          x1: 10,
          y1: Y(n * unit),
          x2: 410,
          y2: Y(n * unit),
          stroke: colors.grid,
          "stroke-width": 0.6,
        }),
      );
    svg.append(
      el("line", { x1: 10, y1: Y(0), x2: 410, y2: Y(0), stroke: "#69738f" }),
      el("line", { x1: X(0), y1: 10, x2: X(0), y2: 290, stroke: "#69738f" }),
    );
    for (let n = -8; n <= 8; n += 2) {
      if (n)
        svg.append(
          el(
            "text",
            {
              x: X(n),
              y: Y(0) + 17,
              fill: colors.text,
              "font-size": 11,
              "text-anchor": "middle",
            },
            n,
          ),
        );
    }
    for (let n = -4; n <= 6; n += 2)
      if (n)
        svg.append(
          el(
            "text",
            {
              x: 202,
              y: Y(n * unit) + 4,
              fill: colors.text,
              "font-size": 10,
              "text-anchor": "end",
            },
            n * unit,
          ),
        );
    svg.append(
      el("text", { x: 402, y: 153, fill: colors.text, "font-size": 12 }, "x"),
      el("text", { x: 220, y: 20, fill: colors.text, "font-size": 12 }, "y"),
    );
    return { X, Y };
  }
  function curve(svg, f, X, Y, color) {
    let d = "";
    for (let x = -10; x <= 10; x += 0.1) {
      let y = f(x);
      if (!Number.isFinite(y)) {
        d += " ";
        continue;
      }
      y = Math.max(-40, Math.min(40, y));
      d += (d ? "L" : "M") + X(x).toFixed(1) + "," + Y(y).toFixed(1) + " ";
    }
    svg.append(
      el("path", { d, stroke: color, "stroke-width": 3, fill: "none" }),
    );
  }
  function draw(kind, p, id = "model-svg", lang = "he") {
    const svg = el("svg", {
      viewBox: "0 0 420 300",
      role: "img",
      "aria-label":
        lang === "he"
          ? "המחשה מתמטית אינטראקטיבית"
          : "Interactive mathematical model",
      id,
    });
    svg.append(
      el(
        "title",
        {},
        lang === "he"
          ? "המחשה של הנתונים המתמטיים"
          : "Visual model of the mathematical values",
      ),
    );
    if (kind === "triangle") {
      let scale = 205 / Math.max(p.a, p.b, 1),
        ax = 65,
        by = 245,
        bx = ax + p.b * scale,
        ay = by - p.a * scale;
      svg.append(
        el("polygon", {
          points: `${ax},${by} ${bx},${by} ${ax},${ay}`,
          fill: "#a394ff22",
          stroke: colors.purple,
          "stroke-width": 3,
        }),
        el("path", {
          d: `M${ax + 16} ${by}v-16h-16`,
          stroke: colors.text,
          fill: "none",
        }),
        el(
          "text",
          {
            x: ax + (bx - ax) / 2,
            y: by + 25,
            fill: colors.text,
            "font-size": 17,
            "text-anchor": "middle",
          },
          p.b,
        ),
        el(
          "text",
          {
            x: ax - 25,
            y: (by + ay) / 2,
            fill: colors.text,
            "font-size": 17,
            "text-anchor": "middle",
          },
          p.a,
        ),
        el(
          "text",
          {
            x: (ax + bx) / 2 + 24,
            y: (ay + by) / 2 - 12,
            fill: colors.lime,
            "font-size": 20,
          },
          "c = ?",
        ),
      );
      return svg;
    }
    if (kind === "probability") {
      let total = p.red + p.blue;
      for (let i = 0; i < total; i++)
        svg.append(
          el("circle", {
            cx: 70 + (i % 8) * 40,
            cy: 70 + Math.floor(i / 8) * 45,
            r: 14,
            fill: i < p.red ? colors.pink : colors.blue,
          }),
        );
      svg.append(
        el(
          "text",
          {
            x: 210,
            y: 272,
            fill: colors.text,
            "font-size": 16,
            "text-anchor": "middle",
          },
          lang === "he"
            ? `${p.red} ורודים מתוך ${total}`
            : `${p.red} pink out of ${total}`,
        ),
      );
      return svg;
    }
    let extent = 6;
    if (kind === "linear")
      extent = Math.max(
        6,
        Math.abs(p.m * p.x + p.b),
        Math.abs(p.m * (p.x + 1) + p.b),
      );
    if (kind === "quadratic") extent = Math.max(6, Math.abs(p.k));
    if (kind === "intersection") {
      const point = LearningCore.evaluateModel(kind, p).intersection;
      extent = Math.max(6, Math.abs(point?.[1] || 0));
    }
    if (kind === "derivative") {
      const m = LearningCore.evaluateModel(kind, p);
      extent = Math.max(6, Math.abs(m.value), Math.abs(m.value + m.slope));
    }
    const { X, Y } = graph(svg, extent);
    if (kind === "linear") {
      curve(svg, (x) => p.m * x + p.b, X, Y, colors.purple);
      let py = p.m * p.x + p.b;
      svg.append(
        el("path", {
          d: `M${X(p.x)} ${Y(py)}H${X(p.x + 1)}V${Y(py + p.m)}`,
          stroke: colors.lime,
          "stroke-width": 2,
          fill: "none",
          "stroke-dasharray": "4 3",
        }),
        el("circle", { cx: X(p.x), cy: Y(py), r: 7, fill: colors.lime }),
      );
    }
    if (kind === "quadratic") {
      curve(svg, (x) => p.a * (x - p.h) ** 2 + p.k, X, Y, colors.purple);
      svg.append(
        el("circle", { cx: X(p.h), cy: Y(p.k), r: 7, fill: colors.lime }),
        el(
          "text",
          {
            x: X(p.h) + 12,
            y: Y(p.k) - 12,
            fill: colors.lime,
            "font-size": 13,
          },
          `(${p.h}, ${p.k})`,
        ),
      );
    }
    if (kind === "intersection") {
      curve(svg, (x) => p.m * x + p.b, X, Y, colors.purple);
      curve(svg, (x) => p.n * x + p.c, X, Y, colors.pink);
      const m = LearningCore.evaluateModel(kind, p);
      if (m.intersection)
        svg.append(
          el("circle", {
            cx: X(m.intersection[0]),
            cy: Y(m.intersection[1]),
            r: 7,
            fill: colors.lime,
          }),
        );
    }
    if (kind === "derivative") {
      const f = (x) => p.a * x * x + p.b * x + p.c,
        m = LearningCore.evaluateModel(kind, p);
      curve(svg, f, X, Y, colors.purple);
      curve(svg, (x) => m.slope * (x - p.x) + m.value, X, Y, colors.lime);
      svg.append(
        el("circle", { cx: X(p.x), cy: Y(m.value), r: 7, fill: colors.lime }),
      );
    }
    return svg;
  }
  function renderVisual(container, a, p, onChange, lang = "he") {
    const cfg = {
      linear: ["x", -5, 5, 0.5],
      quadratic: ["h", -5, 5, 0.5],
      intersection: ["c", -5, 9, 0.5],
      triangle: ["a", 1, 15, 1],
      probability: ["red", 0, 12, 1],
      derivative: ["x", -4, 4, 0.5],
    }[a.kind];
    if(!cfg){container.textContent=lang==="he"?"אין המחשה זמינה לשאלה הזאת.":"No visual is available for this question.";return;}
    const [key, rawMin, rawMax, step] = cfg;
    const min=a.kind==="probability"&&p.blue===0?Math.max(1,rawMin):Math.min(rawMin,p[key]);
    const max=Math.max(rawMax,p[key]),original=p[key];
    const draggable=["linear","quadratic","derivative"].includes(a.kind);
    const labels={linear:["מיקום הנקודה על הישר","Point on the line"],quadratic:["מיקום קודקוד הפרבולה","Vertex position"],intersection:["גובה ההתחלה של הישר השני","Second line intercept"],triangle:["אורך הניצב האנכי","Vertical leg length"],probability:["מספר הכדורים הוורודים","Number of pink balls"],derivative:["מיקום נקודת המשיק","Tangent point position"]};
    container.replaceChildren();
    const svg = draw(a.kind, p, "model-svg", lang);
    function markPoint(){if(draggable){const dot=svg.querySelector("circle:last-of-type");if(dot){dot.setAttribute("data-model-drag","true");dot.setAttribute("stroke","#fff");dot.setAttribute("stroke-width","2");dot.setAttribute("r","10");}}}
    markPoint();svg.style.touchAction=draggable?"none":"pan-y";
    container.append(svg);
    const controls = document.createElement("div");
    controls.className = "model-controls";
    const label = document.createElement("label");
    label.htmlFor = "model-range";
    const name = document.createElement("span");
    name.textContent = labels[a.kind][lang==="he"?0:1];
    const value = document.createElement("b");
    value.className = "math";
    value.textContent = p[key];
    label.append(name, value);
    const slider = document.createElement("input");
    Object.assign(slider, {
      id: "model-range",
      type: "range",
      min: String(min),
      max: String(max),
      step: String(step),
      value: String(p[key]),
    });
    slider.dir="ltr";
    const status=document.createElement("p");status.className="model-status";status.setAttribute("role","status");
    function updateStatus(){const changed=p[key]!==original;status.textContent=lang==="he"?(changed?"מצב חקירה: הנתון השתנה. התשובה מתייחסת לנתוני השאלה המקוריים.":"נתוני השאלה המקוריים"):(changed?"Exploration: the value changed. Answer using the original values.":"Original question values");status.classList.toggle("is-changed",changed);}
    controls.append(label,slider,status);container.append(controls);updateStatus();
    const change = (v) => {
      p[key] = v;
      const next = draw(a.kind, p, "model-svg", lang);
      svg.replaceChildren(...Array.from(next.childNodes));markPoint();
      value.textContent = v;updateStatus();
      slider.value = String(v);
      onChange?.(p);
    };
    slider.addEventListener("input", () => change(Number(slider.value)));
    if(draggable){
      svg.addEventListener("pointerdown",e=>{if(!e.target.closest("[data-model-drag]"))return;svg.setPointerCapture(e.pointerId);drag(e);});
      svg.addEventListener("pointermove",e=>{if(svg.hasPointerCapture(e.pointerId))drag(e);});
    }
    function drag(e){const matrix=svg.getScreenCTM();if(!matrix)return;const q=svg.createSVGPoint();q.x=e.clientX;q.y=e.clientY;const x=(q.matrixTransform(matrix.inverse()).x-210)/20;change(Math.max(min,Math.min(max,Math.round(x/step)*step)));}
    const cap = document.createElement("div");
    cap.className = "model-caption";
    cap.textContent =
      lang === "he"
        ? (draggable?"גררו את הנקודה המסומנת או הזיזו את המחוון.":"הזיזו את המחוון כדי לשנות את הציור.")
        : (draggable?"Drag the marked point or move the slider.":"Move the slider to change the picture.");
    container.append(cap);
  }
  function avatar(type = "orbit", color = colors.purple) {
    const svg = el("svg", { viewBox: "0 0 64 64", "aria-hidden": true });
    svg.append(el("circle", { cx: 32, cy: 32, r: 29, fill: color }));
    if (type === "bot") {
      svg.append(
        el("rect", {
          x: 15,
          y: 18,
          width: 34,
          height: 29,
          rx: 9,
          fill: "#161e36",
        }),
        el("line", {
          x1: 32,
          y1: 18,
          x2: 32,
          y2: 9,
          stroke: "#161e36",
          "stroke-width": 3,
        }),
        el("circle", { cx: 32, cy: 9, r: 3, fill: colors.lime }),
      );
    } else if (type === "fox") {
      svg.append(
        el("path", {
          d: "M14 17L24 22L32 17L40 22L50 17L44 44L32 51L20 44Z",
          fill: "#161e36",
        }),
      );
    } else
      svg.append(
        el("ellipse", { cx: 32, cy: 31, rx: 22, ry: 16, fill: "#161e36" }),
      );
    svg.append(
      el("circle", { cx: 25, cy: 30, r: 3, fill: "#f5f5ff" }),
      el("circle", { cx: 39, cy: 30, r: 3, fill: "#f5f5ff" }),
      el("path", {
        d: "M25 39Q32 44 39 39",
        stroke: colors.lime,
        "stroke-width": 2,
        fill: "none",
      }),
    );
    return svg;
  }
  function miniature(kind) {
    return draw(
      kind,
      { m: 1, b: 0, x: 2, a: 1, h: 1, k: -2, n: -1, c: 3, red: 3, blue: 5 },
      "",
      "en",
    );
  }
  window.LearningVisuals = { renderVisual, draw, avatar, miniature, el };
})();
