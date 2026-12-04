// Fills the repeated editor chrome (header + left icon nav + right style panel) so each
// mockup page only writes the parts that differ.
const ICONS = {
  ai: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" fill="#fff"/><path d="M18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" fill="#fff"/></svg>',
  add: '<svg viewBox="0 0 14 14"><path d="M13 8H8v5a1 1 0 11-2 0V8H1a1 1 0 110-2h5V1a1 1 0 112 0v5h5a1 1 0 110 2z" fill="#fff"/></svg>',
  style: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 20c2.5 0 4-1.2 4-3.5a2.5 2.5 0 015 0C13 19 10 21 6.5 21 5 21 4 20.5 4 20zM12 14l8-10" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
  layers: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>',
};

function navHTML(active, opts = {}) {
  const b = (k) =>
    `<div class="ib ${k === "ai" ? "ai" : ""} ${active === k ? "active" : ""}">${ICONS[k]}${
      k === "ai" && opts.dot ? '<span class="dot"></span>' : ""
    }</div>`;
  return `${b("ai")}${b("add")}${b("style")}${b("layers")}<div class="grow"></div><div class="initials">YA</div>`;
}

function headerHTML(name = "Welcome email") {
  return `<div class="left"><div class="logo"><i></i>drawberry</div><div class="home">‹ ⌂</div></div>
  <div class="mid">${name}<span class="cloud">☁︎</span></div>
  <div class="right"><div class="undo">↶ ↷</div><button class="hbtn">◉ Preview</button><button class="hbtn outline">Share</button><button class="hbtn export">⇪ Export</button></div>`;
}

function panelHTML(empty) {
  if (empty) return `<div class="empty">⬚<br>You can select an element on the canvas to reveal the edit options on this panel.</div>`;
  return `<div class="ptabs"><span class="on">Style</span><span>Settings</span></div>
  <div class="grp"><h5>Typography</h5><div class="row"><div class="fld">Fraunces</div></div><div class="row"><div class="fld">26px</div><div class="fld">Bold</div></div></div>
  <div class="grp"><h5>Colors</h5><div class="row"><div class="fld"><span class="sw" style="background:#2b211b"></span>#2B211B</div></div><div class="row"><div class="fld"><span class="sw" style="background:#f3e9dc"></span>#F3E9DC</div></div></div>
  <div class="grp"><h5>Spacing</h5><div class="row"><div class="fld">↑ 20</div><div class="fld">↓ 8</div></div></div>`;
}

document.querySelectorAll(".editor").forEach((ed) => {
  const h = ed.querySelector(".editor-header");
  if (h && !h.innerHTML.trim()) h.innerHTML = headerHTML(ed.dataset.name);
  const n = ed.querySelector(".nav");
  if (n && !n.innerHTML.trim()) n.innerHTML = navHTML(n.dataset.active ?? "ai", { dot: n.dataset.dot === "1" });
  const p = ed.querySelector(".panel");
  if (p && !p.innerHTML.trim()) p.innerHTML = panelHTML(p.dataset.empty === "1");
});

// The finished Bean & Brew email used on most canvases.
const EMAIL = `
<div class="sec"><div class="hdr"><div class="brand">Bean &amp; Brew</div><div class="links"><span>Shop</span><span>Subscriptions</span><span>Journal</span></div></div></div>
<div class="sec" data-label="Hero"><div class="hero"><div class="img"></div><h1>Your first bag ships Monday.</h1><p>Welcome to the club. Every month we roast something small-batch and send it your way, before it hits the shop.</p></div></div>
<div class="sec" data-label="CTA"><div class="cta"><span class="btn">Pick your first roast</span></div></div>
<div class="sec" data-label="Products"><div class="grid3"><div></div><div></div><div></div></div></div>
<div class="sec"><div class="ftr">Bean &amp; Brew · 12 Roastery Lane · Unsubscribe</div></div>`;
document.querySelectorAll(".email[data-fill]").forEach((e) => {
  e.innerHTML = EMAIL;
  const sel = e.dataset.select;
  if (sel) e.querySelector(`[data-label="${sel}"]`)?.classList.add("sel");
});

// Extra canvas states, set with data attributes on a filled .email:
//   data-gap="Hero"        purple "insert here" line after that Section (data-gap-ghost="1" for hover style)
//   data-gap-label="…"     text on the gap pill
//   data-seltoolbar="1"    floating toolbar on the selected Section, with "✦ Ask"
//   data-tools="1"         Section toolbar with "★ Save" highlighted
//   data-working="Hero"    that Section is being written by the Assistant
document.querySelectorAll(".email[data-fill]").forEach((e) => {
  const d = e.dataset;
  const sec = (l) => e.querySelector(`[data-label="${l}"]`);
  if (d.gap && sec(d.gap)) {
    const g = document.createElement("div");
    g.className = "gap-insert" + (d.gapGhost === "1" ? " ghost" : "");
    g.innerHTML = `<div class="line"></div><div class="pill">${d.gapLabel || "✦ Insert a section here"}</div>`;
    sec(d.gap).after(g);
  }
  if (d.seltoolbar === "1" && d.select) {
    sec(d.select).insertAdjacentHTML("beforeend", `<div class="sel-toolbar"><span class="ai">✦ Ask</span><span>⧉</span><span>↑</span><span>↓</span><span>🗑</span></div>`);
  }
  if (d.tools === "1" && d.select) {
    sec(d.select).insertAdjacentHTML("beforeend", `<div class="sec-tools"><span>↑</span><span>↓</span><span>⧉</span><span class="hl">★ Save</span><span>🗑</span></div>`);
  }
  if (d.working && sec(d.working)) sec(d.working).classList.add("working");
});
