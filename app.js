/* FOUNDRY-BUILT · Bulk Image Resizer — Foundry Tools (web surface).
   Native Canvas API only. Resize one or many images, lock aspect ratio, pick output
   format + quality, download each or all. Images never leave the browser. */
(function () {
  "use strict";
  const { el, dropzone, download, bytes, readFile } = RW;
  const app = document.getElementById("app");
  let items = []; // {name, img, w, h}

  function render() {
    const dz = el("div.rw-drop", null, "Drop images here, or click to choose. ",
      el("div.rw-note", { style: { marginTop: ".3rem" } }, "Processed locally — never uploaded."));
    dropzone(dz, addFiles, { accept: "image/*", multiple: true });
    app.replaceChildren(el("div.rw-card", null, dz,
      el("div.rw-grid.cols-2", { style: { marginTop: "1rem" } },
        el("div.rw-field", { style: { margin: 0 } }, el("label.rw-label", null, "Width (px)"),
          el("input", { id: "w", type: "number", min: "1", placeholder: "auto", oninput: () => syncAspect("w") })),
        el("div.rw-field", { style: { margin: 0 } }, el("label.rw-label", null, "Height (px)"),
          el("input", { id: "h", type: "number", min: "1", placeholder: "auto", oninput: () => syncAspect("h") }))),
      el("div.rw-row", { style: { marginTop: ".5rem" } },
        el("label", { style: { display: "flex", gap: ".4rem", alignItems: "center", fontWeight: "600", fontSize: ".9rem" } },
          el("input", { id: "lock", type: "checkbox", checked: "" }), "Lock aspect ratio"),
        el("label.rw-label", { style: { margin: "0 0 0 1rem" } }, "Format:"),
        fmtSelect(),
        el("label.rw-label", { style: { margin: 0 } }, "Quality:"),
        el("input", { id: "q", type: "range", min: "10", max: "100", value: "90", style: { width: "120px" } })),
      el("div.rw-row", { style: { marginTop: ".8rem" } },
        el("button.rw-btn", { onclick: processAll }, "Resize & download all"),
        el("button.rw-btn.ghost", { onclick: () => { items = []; renderList(); } }, "Clear"))),
      el("div.rw-card", { id: "list" }));
    document.getElementById("rw-year").textContent = new Date().getFullYear();
    renderList();
  }

  function fmtSelect() {
    const s = el("select", { id: "fmt", style: { maxWidth: "150px" } });
    [["keep", "Keep original"], ["image/png", "PNG"], ["image/jpeg", "JPEG"], ["image/webp", "WebP"]]
      .forEach(([v, t]) => s.append(el("option", { value: v }, t)));
    return s;
  }

  async function addFiles(files) {
    for (const f of files) {
      if (!f.type.startsWith("image/")) continue;
      const url = await readFile(f, "url");
      const img = new Image();
      await new Promise(r => { img.onload = r; img.src = url; });
      items.push({ name: f.name, img, w: img.naturalWidth, h: img.naturalHeight, size: f.size });
    }
    if (items.length && !document.getElementById("w").value) {
      document.getElementById("w").value = items[0].w;
      document.getElementById("h").value = items[0].h;
    }
    renderList();
  }

  function aspect() { return items.length ? items[0].w / items[0].h : 1; }
  function syncAspect(changed) {
    if (!document.getElementById("lock").checked || !items.length) return;
    const w = document.getElementById("w"), h = document.getElementById("h");
    if (changed === "w" && w.value) h.value = Math.round(+w.value / aspect());
    else if (changed === "h" && h.value) w.value = Math.round(+h.value * aspect());
  }

  function renderList() {
    const list = document.getElementById("list");
    if (!items.length) { list.replaceChildren(el("p.rw-note", null, "No images yet.")); return; }
    list.replaceChildren(...items.map((it, i) =>
      el("div.rw-row", { style: { justifyContent: "space-between", padding: ".5rem 0", borderTop: i ? "1px solid var(--rw-line)" : "none" } },
        el("div.rw-row", null,
          el("img", { src: it.img.src, style: { width: "44px", height: "44px", objectFit: "cover", borderRadius: "6px", border: "1px solid var(--rw-line)" } }),
          el("div", null, el("b", null, it.name), el("div.rw-note", null, `${it.w}×${it.h} · ${bytes(it.size)}`))),
        el("div.rw-row", null,
          el("button.rw-btn.ghost", { onclick: () => processOne(it) }, "Download"),
          el("button.rw-btn.ghost", { onclick: () => { items.splice(i, 1); renderList(); } }, "✕")))));
  }

  function targetSize(it) {
    const lock = document.getElementById("lock").checked;
    let w = +document.getElementById("w").value || 0, h = +document.getElementById("h").value || 0;
    if (!w && !h) return { w: it.w, h: it.h };
    if (lock) { if (w && !h) h = Math.round(w / (it.w / it.h)); else if (h && !w) w = Math.round(h * (it.w / it.h)); }
    else { w = w || it.w; h = h || it.h; }
    return { w, h };
  }

  function render1(it) {
    const { w, h } = targetSize(it);
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const ctx = cv.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(it.img, 0, 0, w, h);
    const fmtSel = document.getElementById("fmt").value;
    let mime = fmtSel === "keep" ? (it.name.match(/\.png$/i) ? "image/png" : it.name.match(/\.webp$/i) ? "image/webp" : "image/jpeg") : fmtSel;
    const q = +document.getElementById("q").value / 100;
    const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
    const base = it.name.replace(/\.[^.]+$/, "");
    return new Promise(res => cv.toBlob(b => res({ blob: b, name: `${base}-${w}x${h}.${ext}` }), mime, q));
  }

  async function processOne(it) { const r = await render1(it); download(r.blob, r.name); }
  async function processAll() { for (const it of items) { const r = await render1(it); download(r.blob, r.name); } }

  render();
})();
