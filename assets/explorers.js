/* Interactive explorers for Modules 8, 9, 10 and 11 (Deliverables 2 and 3).
   SVG and plain DOM, no libraries. Data: assets/data/m8_explore.json and assets/data/m10_tiles.json,
   exported from the executed notebooks. If a data file cannot load, the static picture stays in place. */
(() => {
const NS = "http://www.w3.org/2000/svg";
const $ = s => document.querySelector(s);
const M = () => !window.BIOT || window.BIOT.motion;
function h(tag, attrs, kids){
  const e = document.createElement(tag);
  for (const k in (attrs || {})){ if (k === "text") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
  (kids || []).forEach(c => e.appendChild(c)); return e;
}
function sv(tag, attrs, parent){
  const e = document.createElementNS(NS, tag);
  for (const k in (attrs || {})) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e); return e;
}
const json = f => fetch("assets/data/" + f).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
const PAL = ["#4e79a7","#f28e2b","#e15759","#76b7b2","#59a14f","#edc948","#b07aa1","#ff9da7","#9c755f","#bab0ac"];
const viridis = k => "color-mix(in oklab, #fde725 " + Math.round(Math.max(0, Math.min(1, k)) * 100) + "%, #440154)";

const tt = document.createElement("div"); tt.className = "tt"; document.body.appendChild(tt);
function tip(html, ev){
  tt.innerHTML = html; tt.style.display = "block";
  const w = tt.offsetWidth, hh = tt.offsetHeight; let x = ev.clientX + 14, y = ev.clientY + 14;
  if (x + w > innerWidth - 8) x = ev.clientX - w - 14; if (y + hh > innerHeight - 8) y = ev.clientY - hh - 14;
  tt.style.left = x + "px"; tt.style.top = y + "px";
}
const untip = () => tt.style.display = "none";

function seg(labels, start, onPick, aria){
  const el = h("div", {class:"seg", role:"group", "aria-label":aria || "Choose"});
  labels.forEach((t, i) => {
    const b = h("button", {type:"button", "aria-pressed": i === start ? "true" : "false", text:t});
    if (i === start) b.className = "on";
    b.addEventListener("click", () => { [...el.children].forEach((c, j) => { c.classList.toggle("on", j === i); c.setAttribute("aria-pressed", j === i); }); onPick(i); });
    el.appendChild(b);
  });
  return el;
}
function select(opts, onPick, aria){
  const s = h("select", {"aria-label":aria, class:"ex-sel"});
  opts.forEach(o => s.appendChild(h("option", {value:o[0], text:o[1]})));
  s.addEventListener("change", () => onPick(s.value)); return s;
}

/* ================= Module 8: UMAP explorer ================= */
function umapExplorer(root, D){
  const n = D.type.length, W = 640, Hh = 400, pad = 12;
  root.innerHTML = "";
  const S = {emb:"unint", color:"type", only:null};
  const bar = h("div", {class:"ex-bar"});
  bar.appendChild(seg(["Unintegrated", "scVI"], 0, i => { S.emb = i ? "scvi" : "unint"; place(); }, "Embedding"));
  const opts = [["type", "Colour: cell type"], ["donor", "Colour: donor"]].concat(Object.keys(D.genes).map(g => ["g:" + g, "Colour: " + g]));
  bar.appendChild(select(opts, v => { S.color = v; S.only = null; paint(); legend(); }, "Colour by"));
  root.appendChild(bar);
  const svg = sv("svg", {viewBox:"0 0 " + W + " " + Hh, class:"chart", role:"img", "aria-label":"Interactive UMAP of " + n.toLocaleString() + " sampled breast cancer cells"});
  root.appendChild(svg);
  const lg = h("div", {class:"chips ex-legend"}); root.appendChild(lg);
  const info = h("div", {class:"lb-note"}); root.appendChild(info);
  const dots = [];
  for (let i = 0; i < n; i++){ const c = sv("circle", {r:2.2, "fill-opacity":0.78}, svg); c._i = i; dots.push(c); }
  const rng = {};
  ["unint", "scvi"].forEach(k => { const a = D["umap_" + k]; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; a.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }); rng[k] = [x0, x1, y0, y1]; });
  function place(){
    const a = D["umap_" + S.emb], [x0, x1, y0, y1] = rng[S.emb];
    const sc = Math.min((W - 2 * pad) / (x1 - x0), (Hh - 2 * pad) / (y1 - y0));
    const ox = (W - sc * (x1 - x0)) / 2, oy = (Hh - sc * (y1 - y0)) / 2;
    dots.forEach((c, i) => { c.setAttribute("cx", (ox + (a[i][0] - x0) * sc).toFixed(1)); c.setAttribute("cy", (Hh - oy - (a[i][1] - y0) * sc).toFixed(1)); });
  }
  const cats = () => S.color === "type" ? D.types : S.color === "donor" ? D.donors : null;
  const catOf = i => S.color === "type" ? D.type[i] : D.donor[i];
  function paint(){
    const gene = S.color.startsWith("g:") ? S.color.slice(2) : null, vals = gene ? D.genes[gene] : null, vmax = gene ? Math.max(...vals, 0.01) : 1;
    dots.forEach((c, i) => {
      let show = true, fill;
      if (gene) fill = viridis(vals[i] / vmax);
      else { const k = catOf(i); fill = PAL[k % PAL.length]; show = S.only === null || S.only === k; }
      c.style.fill = fill; c.style.display = show ? "" : "none";
    });
    const shown = dots.filter(c => c.style.display !== "none").length;
    info.textContent = shown.toLocaleString() + " of " + n.toLocaleString() + " plotted cells shown (all cells of the rarest types plus a random sample of the rest, from " + D.n_total.toLocaleString() + " after quality control)." + (gene ? " Colour shows log-normalised " + gene + " expression." : " Click a name to show only that group; click again to show all.");
  }
  function legend(){
    lg.innerHTML = "";
    const c = cats();
    if (!c){ lg.appendChild(h("span", {class:"ex-scale", text:"low"})); lg.appendChild(h("span", {class:"ex-grad"})); lg.appendChild(h("span", {class:"ex-scale", text:"high expression"})); return; }
    c.forEach((name, k) => {
      const b = h("button", {type:"button", "aria-pressed": S.only === k ? "true" : "false"});
      b.appendChild(h("i", {class:"ex-sw"})); b.firstChild.style.background = PAL[k % PAL.length];
      b.appendChild(document.createTextNode(name)); if (S.only === k) b.classList.add("on");
      b.addEventListener("click", () => { S.only = S.only === k ? null : k; paint(); legend(); });
      lg.appendChild(b);
    });
  }
  svg.addEventListener("mousemove", e => {
    const t = e.target; if (t.tagName !== "circle" || t.style.display === "none") return untip();
    const i = t._i, g = S.color.startsWith("g:") ? S.color.slice(2) : null;
    tip("<b>" + D.types[D.type[i]] + "</b><br>" + D.donors[D.donor[i]] + (g ? "<br>" + g + ": " + D.genes[g][i].toFixed(2) : ""), e);
  });
  svg.addEventListener("mouseleave", untip);
  place(); paint(); legend();
}

/* ================= Module 8: Visium explorer, neighbourhood grid and Moran's I ================= */
function visiumExplorer(root, D){
  root.innerHTML = "";
  const S = {color:"domain", only:null, focus:null};
  const nclu = D.nhood.length;
  const bar = h("div", {class:"ex-bar"});
  const opts = [["domain", "Colour: spatial domain"]].concat(Object.keys(D.genes).map(g => ["g:" + g, "Colour: " + g]));
  const sel = select(opts, v => { S.color = v; paint(); legend(); }, "Colour spots by");
  bar.appendChild(sel); root.appendChild(bar);
  const svg = sv("svg", {viewBox:"0 0 600 600", class:"chart ex-tissue", role:"img", "aria-label":"Interactive Visium breast cancer section"});
  sv("image", {href:"assets/fig/m8_tissue_lowres.jpg", x:0, y:0, width:600, height:600}, svg);
  root.appendChild(svg);
  const lg = h("div", {class:"chips ex-legend"}); root.appendChild(lg);
  const info = h("div", {class:"lb-note"}); root.appendChild(info);
  const r = Math.max(1.6, D.spot_diam / 2 * 0.92), dots = [];
  D.coords.forEach((p, i) => { const c = sv("circle", {cx:p[0], cy:p[1], r:r.toFixed(2)}, svg); c._i = i; dots.push(c); });
  function inFocus(k){ return S.focus === null || S.focus.includes(k); }
  function paint(){
    const gene = S.color.startsWith("g:") ? S.color.slice(2) : null, vals = gene ? D.genes[gene] : null, vmax = gene ? Math.max(...vals, 0.01) : 1;
    dots.forEach((c, i) => {
      const k = D.cluster[i]; let show = S.only === null || S.only === k;
      c.style.fill = gene ? viridis(vals[i] / vmax) : PAL[k % PAL.length];
      c.style.fillOpacity = (inFocus(k) ? 0.85 : 0.12); c.style.display = (gene || show) ? "" : "none";
      if (gene && S.only !== null && S.only !== k) c.style.fillOpacity = 0.12;
    });
    info.textContent = D.n_spots.toLocaleString() + " spots. " + (gene ? "Colour shows log-normalised " + gene + " expression." : "Colour shows the 9 Leiden domains (I did not name them with marker genes).") + " Click a domain to show only it." + (S.focus ? " Highlighting domains " + S.focus.join(" and ") + " from the grid below." : "");
  }
  function legend(){
    lg.innerHTML = "";
    if (S.color !== "domain"){ lg.appendChild(h("span", {class:"ex-scale", text:"low"})); lg.appendChild(h("span", {class:"ex-grad"})); lg.appendChild(h("span", {class:"ex-scale", text:"high expression"}));
      if (S.only !== null) lg.appendChild(h("span", {class:"ex-scale", text:" · domain " + S.only + " only"})); return; }
    for (let k = 0; k < nclu; k++){
      const b = h("button", {type:"button", "aria-pressed": S.only === k ? "true" : "false"});
      b.appendChild(h("i", {class:"ex-sw"})); b.firstChild.style.background = PAL[k % PAL.length]; b.appendChild(document.createTextNode("Domain " + k));
      if (S.only === k) b.classList.add("on");
      b.addEventListener("click", () => { S.only = S.only === k ? null : k; paint(); legend(); }); lg.appendChild(b);
    }
  }
  svg.addEventListener("mousemove", e => {
    const t = e.target; if (t.tagName !== "circle" || t.style.display === "none") return untip();
    const i = t._i, g = S.color.startsWith("g:") ? S.color.slice(2) : null;
    tip("Domain <b>" + D.cluster[i] + "</b>" + (g ? "<br>" + g + ": " + D.genes[g][i].toFixed(2) : ""), e);
  });
  svg.addEventListener("mouseleave", untip);
  paint(); legend();
  return {setGene(g){ if (D.genes[g]){ S.color = "g:" + g; sel.value = "g:" + g; paint(); legend(); } }, focus(f){ S.focus = f; paint(); }};
}

function nhoodGrid(root, D, viewer){
  root.innerHTML = "";
  const z = D.nhood, n = z.length, flat = z.flat(), pos = Math.max(...flat), neg = Math.abs(Math.min(...flat));
  const tbl = h("table", {class:"hg nh", "aria-label":"Neighbourhood enrichment z-scores between spatial domains"});
  const hr = h("tr"); hr.appendChild(h("th", {text:""}));
  for (let j = 0; j < n; j++){ const th = h("th", {text:String(j)}); th.style.borderBottom = "3px solid " + PAL[j % PAL.length]; hr.appendChild(th); }
  tbl.appendChild(h("thead", {}, [hr]));
  const tb = h("tbody");
  for (let i = 0; i < n; i++){
    const tr = h("tr"); const th = h("th", {scope:"row", text:"Domain " + i}); th.style.borderLeft = "3px solid " + PAL[i % PAL.length]; tr.appendChild(th);
    for (let j = 0; j < n; j++){
      const v = z[i][j]; const td = h("td", {text:Math.abs(v) >= 10 ? Math.round(v) + "" : v.toFixed(1), tabindex:"0", title:"Domain " + i + " next to domain " + j + ": z = " + v});
      const k = v >= 0 ? Math.sqrt(v / pos) : Math.sqrt(Math.abs(v) / neg);
      td.style.background = v >= 0 ? "color-mix(in srgb, var(--c1) " + Math.round(k * 90) + "%, var(--paper))" : "color-mix(in srgb, var(--c3) " + Math.round(k * 70) + "%, var(--paper))";
      td.style.color = k > 0.55 ? "#fff" : "var(--ink)";
      const pick = () => { const f = i === j ? [i] : [i, j]; viewer.focus(f); tb.querySelectorAll("td").forEach(x => x.classList.remove("sel")); td.classList.add("sel"); };
      td.addEventListener("click", pick); td.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " "){ e.preventDefault(); pick(); } });
      tr.appendChild(td);
    }
    tb.appendChild(tr);
  }
  tbl.appendChild(tb);
  root.appendChild(h("div", {class:"lb-title", text:"Neighbourhood enrichment between domains (z-score)"}));
  root.appendChild(h("div", {class:"hg-wrap"}, [tbl]));
  const reset = h("button", {type:"button", class:"ex-btn", text:"Clear highlight"}); reset.addEventListener("click", () => { viewer.focus(null); tb.querySelectorAll("td").forEach(x => x.classList.remove("sel")); });
  root.appendChild(h("div", {class:"lb-note", text:"Teal means the two domains touch more than chance, red less. The diagonal (a domain next to itself) is large because domains are patches. Click a cell to highlight that pair on the tissue above."}));
  root.appendChild(reset);
}

/* ================= Module 10: tile viewer ================= */
function tileViewer(root, D){
  root.innerHTML = "";
  const S = {i:0, tagged:false, overlay:1, alpha:0.7};
  const T = D.tag, SZ = T.size, G = D.items[0].clean.plain.gradcam.length, cell = SZ / G;
  const bar = h("div", {class:"ex-bar"});
  const tileSel = select(D.items.map((it, i) => [String(i), (it.kind === "tumour" ? "Tumour" : "Normal") + " test image #" + it.id]), v => { S.i = +v; draw(); }, "Test image");
  bar.appendChild(tileSel);
  bar.appendChild(seg(["Original", "With barcode"], 0, i => { S.tagged = !!i; draw(); }, "Image"));
  bar.appendChild(seg(["No heatmap", "Grad-CAM", "Occlusion"], 1, i => { S.overlay = i; draw(); }, "Heatmap"));
  const lab = h("label", {class:"ex-range"}); lab.appendChild(document.createTextNode("Heatmap strength "));
  const rg = h("input", {type:"range", min:"10", max:"100", step:"5", value:"70", "aria-label":"Heatmap strength"}); lab.appendChild(rg);
  rg.addEventListener("input", () => { S.alpha = rg.value / 100; draw(); });
  bar.appendChild(lab); root.appendChild(bar);
  const panels = h("div", {class:"ex-panels"}); root.appendChild(panels);
  const P = {};
  [["clean", "Clean model (never saw the barcode)"], ["confounded", "Confounded model (trained with the barcode on tumour images)"]].forEach(([k, title]) => {
    const fig = h("figure", {class:"ex-tile"});
    fig.appendChild(h("div", {class:"lb-title", text:title}));
    const svg = sv("svg", {viewBox:"0 0 " + SZ + " " + SZ, role:"img", "aria-label":title}); fig.appendChild(svg);
    const img = sv("image", {x:0, y:0, width:SZ, height:SZ}, svg); img.style.imageRendering = "pixelated";
    const g = sv("g", {}, svg);
    const rects = []; for (let r = 0; r < G; r++) for (let c = 0; c < G; c++){ const q = sv("rect", {x:c * cell, y:r * cell, width:cell, height:cell}, g); rects.push(q); }
    const box = sv("rect", {x:T.cols[0], y:T.rows[0], width:T.cols[1] - T.cols[0], height:T.rows[1] - T.rows[0], fill:"none", "stroke-width":1.2, "stroke-dasharray":"3 2"}, svg);
    box.style.stroke = "var(--c3)";
    const out = h("div", {class:"ex-read"}); fig.appendChild(out); panels.appendChild(fig);
    P[k] = {img, rects, box, out};
  });
  const live = h("div", {class:"sr-only", role:"status", "aria-live":"polite"}); root.appendChild(live);
  root.appendChild(h("div", {class:"lb-note", text:"The dashed box marks where the barcode goes. Pick an image, add the barcode, and switch heatmaps to compare the two models. Maps are shown at 16 by 16 blocks; red means the model leaned on that part. The share is the part of the heatmap's evidence inside the barcode box (the box is 6.4% of the image)."}));
  function draw(){
    const it = D.items[S.i]; const cond = S.tagged ? "tagged" : "plain";
    let summary = [];
    ["clean", "confounded"].forEach(k => {
      const m = it[k][cond], p = P[k];
      p.img.setAttribute("href", "data:image/png;base64," + (S.tagged ? it.img_tag : it.img));
      p.box.style.display = S.tagged ? "" : "none";
      const arr = S.overlay === 1 ? m.gradcam : S.overlay === 2 ? m.occlusion : null;
      const flat = arr ? arr.flat() : [], mx = flat.length ? Math.max(...flat, 1e-6) : 1;
      p.rects.forEach((q, idx) => {
        if (!arr){ q.style.fillOpacity = 0; return; }
        const v = Math.max(0, flat[idx]) / mx; q.style.fill = "var(--c3)"; q.style.fillOpacity = (v * S.alpha).toFixed(3);
      });
      const pr = m.pred === 1 ? "tumour" : "normal";
      p.out.innerHTML = "Call: <b>" + pr + "</b> (P tumour " + m.p_tumour.toFixed(2) + ") · " + (it.kind === "tumour" ? "true: tumour" : "true: normal") + "<br>Evidence in the barcode box: Grad-CAM <b>" + Math.round(m.share_g * 100) + "%</b>, occlusion <b>" + Math.round(m.share_o * 100) + "%</b>";
      summary.push(k + " model calls it " + pr);
    });
    live.textContent = (S.tagged ? "With barcode: " : "Original: ") + summary.join("; ") + ".";
  }
  draw();
}

/* ================= Module 9: leakage explorer ================= */
function leakageExplorer(root){
  const LB = window.BIOTLB; if (!root || !LB) return;
  root.innerHTML = "";
  const FEAT = ["comfort_care","pressors","renal_replacement","age","intubation","lactate","art_nonadherence","pcp","sex_F","creatinine","lactate_not_clearing","low_cd4"];
  const IMP = {comfort_care:0.070, pressors:0.063, renal_replacement:0.044, age:0.037, intubation:0.030, lactate:0.016, art_nonadherence:0.004, pcp:0.003, sex_F:0.000, creatinine:-0.000, lactate_not_clearing:-0.006, low_cd4:-0.008};
  const HON = {lactate:0.094, age:0.093, art_nonadherence:0.018, creatinine:0.000, pcp:-0.003, sex_F:-0.005};
  const LEAK = ["comfort_care","pressors","intubation","renal_replacement"];
  const SC = [
    {name:"All features", auc:"0.910", sd:"± 0.047", removed:[], note:"Everything the notes gave me."},
    {name:"Declared leakage removed", auc:"0.802", sd:"± 0.095", removed:["comfort_care","pressors","intubation"], note:"My first list. It missed renal replacement."},
    {name:"All leakage removed", auc:"0.712", sd:"", removed:LEAK, note:"The score I would trust. About 48% of the skill above chance was leakage."}];
  let cur = 0;
  const bar = h("div", {class:"ex-bar"});
  bar.appendChild(seg(SC.map(s => s.name), 0, i => { cur = i; draw(); }, "Which features the model may use"));
  root.appendChild(bar);
  const card = h("div", {class:"ex-auc"}); root.appendChild(card);
  const chips = h("div", {class:"chips ex-feats"}); root.appendChild(chips);
  const lbDiv = h("div", {id:"lx-lb"}); root.appendChild(lbDiv);
  const note = h("div", {class:"lb-note"}); root.appendChild(note);
  function draw(){
    const s = SC[cur]; const a = parseFloat(s.auc);
    card.innerHTML = "";
    card.appendChild(h("div", {class:"ex-auc-n", text:s.auc}));
    const meter = h("div", {class:"ex-meter"}); const fill = h("i"); fill.style.width = ((a - 0.5) / 0.5 * 100).toFixed(1) + "%"; meter.appendChild(fill);
    const tick = h("b", {text:"chance 0.5"}); meter.appendChild(tick);
    card.appendChild(h("div", {class:"ex-auc-r"}, [h("div", {text:"AUROC " + s.sd + " (5-fold cross-validated)"}), meter, h("div", {class:"lb-note", text:s.note})]));
    chips.innerHTML = "";
    FEAT.forEach(f => { const gone = s.removed.includes(f); const b = h("span", {class:"ex-chip" + (gone ? " gone" : "") + (LEAK.includes(f) ? " leak" : ""), text:f.replace(/_/g, " ")}); b.title = gone ? "removed from the model" : (LEAK.includes(f) ? "a leakage feature, still in the model" : "kept"); chips.appendChild(b); });
    if (cur === 1){ lbDiv.innerHTML = ""; note.textContent = "Importance was not saved for this step. Features struck through are removed; red ones are leakage."; return; }
    const imp = cur === 0 ? IMP : HON, keys = Object.keys(imp);
    LB.leaderboard(lbDiv, {
      title: cur === 0 ? "Permutation importance, model with everything" : "Permutation importance, model without leakage (top 6)",
      descriptive:true,
      metrics:[{key:"v", label:"Importance", fmt:v => v.toFixed(3), better:"high", lo:-0.01, hi:0.1}],
      rows: keys.map(k => ({label:k.replace(/_/g, " "), tag: LEAK.includes(k) ? "leakage" : "", tagClass:"f-h", v:{v:imp[k]}}))
    });
    note.textContent = cur === 0 ? "The four leakage features top the list: they are things done to patients who are already getting worse." : "Without leakage, lactate and age lead, and my own HIV signals (low CD4, PCP, ART nonadherence) barely matter.";
  }
  draw();
  /* negation card */
  const neg = h("div", {class:"lbx ex-neg"});
  neg.appendChild(h("div", {class:"lb-title", text:"Why the notes need negation handling"}));
  const sent = h("p", {class:"ex-note", text:"Admit note: \"41F admitted to the ICU. Lactate 1.6, creatinine 1.1. No evidence of cd4 count below 200.\""});
  neg.appendChild(sent);
  const out = h("div", {class:"ex-neg-out"});
  neg.appendChild(seg(["Keyword search", "Assertion-aware"], 0, i => show(i), "How the concept is found"));
  neg.appendChild(out);
  function show(i){
    out.innerHTML = i ? "Low CD4 found in <b>90</b> patients. The sentence says CD4 is <i>not</i> below 200, so it is not counted." : "Low CD4 found in <b>156</b> patients. The keyword \"cd4 count below 200\" matches even when it is denied, so 66 patients are counted wrongly.";
  }
  show(0); root.appendChild(neg);
}

/* ================= Module 11: fusion explorer ================= */
function fusionExplorer(root){
  const LB = window.BIOTLB; if (!root || !LB) return;
  root.innerHTML = "";
  const ALL = [["Genes alone", 0.674, "one kind of data"], ["Slide images alone", 0.590, "one kind of data"], ["Clinical alone", 0.559, "one kind of data"],
               ["Late fusion", 0.688, "average of three models"], ["Joint fusion", 0.798, "one model, three parts"], ["Early fusion", 0.851, "all data in one model"]];
  const MISS = [["Late fusion, slide left out", 0.665, "average of the other two"], ["Early fusion, slide filled in", 0.744, "typical values filled in"]];
  const SUB = [["Basal", 0.883, "43 test patients"], ["Her2", 0.853, "25 test patients, small"], ["LumA", 0.826, "78 test patients, weakest"], ["LumB", 0.921, "39 test patients"]];
  let mode = 0;
  const bar = h("div", {class:"ex-bar"});
  bar.appendChild(seg(["All three data types", "Slide image missing", "By subtype (early fusion)"], 0, i => { mode = i; draw(); }, "What to show"));
  root.appendChild(bar);
  const box = h("div"); root.appendChild(box);
  const note = h("div", {class:"lb-note"}); root.appendChild(note);
  function draw(){
    const rows = [ALL, MISS, SUB][mode];
    box.innerHTML = "";
    LB.leaderboard(box, {
      title: ["Test score (AUC) for the six approaches", "Test score (AUC) for a patient with no slide image", "Test score (AUC) by breast cancer subtype"][mode],
      descriptive:true,
      metrics:[{key:"v", label:"AUC", fmt:v => v.toFixed(3), better:"high", lo:0.5, hi:1}],
      rows: rows.map(r => ({label:r[0], tag:r[2], v:{v:r[1]}}))
    });
    note.textContent = ["0.5 is the same as guessing. Early fusion lets one model see all the data at once, so it did best.",
      "With the slide it was 0.688 (late) and 0.851 (early). Filling in the missing image still left early fusion ahead.",
      "LumA is the weakest. Her2 has only 25 test patients, so its score could change a lot with other patients."][mode];
  }
  draw();
}

/* ================= wiring ================= */
function swap(sel, fn){ const r = $(sel); if (r) { try { fn(r); } catch (e) { /* the static picture stays */ } } }
json("m8_explore.json").then(D => {
  swap("#ex-umap", r => umapExplorer(r, D.sc));
  let viewer = null;
  swap("#ex-visium", r => { viewer = visiumExplorer(r, D.sp); });
  swap("#ex-nhood", r => viewer && nhoodGrid(r, D.sp, viewer));
  swap("#ex-moran", r => {
    const LB = window.BIOTLB; if (!LB || !viewer) return;
    LB.leaderboard(r, {title:"Leaderboard: the most spatially patterned genes (Moran's I)", descriptive:true,
      metrics:[{key:"i", label:"Moran's I", fmt:v => v.toFixed(3), better:"high", lo:0, hi:1}],
      rows:D.sp.moran.map(m => ({label:m[0], tag: D.sp.genes[m[0]] ? "map" : "", v:{i:m[1]}})),
      onSelect:row => viewer.setGene(row.label),
      foot:"Click a gene marked \"map\" to colour the tissue above by it. Highly variable genes only, 100 permutations."});
  });
}).catch(() => {});
json("m10_tiles.json").then(D => swap("#ex-tiles", r => tileViewer(r, D))).catch(() => {});
swap("#ex-leak", r => leakageExplorer(r));
swap("#ex-fusion", r => fusionExplorer(r));
})();
