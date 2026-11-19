/* Leaderboards and the Part I gene grid for the BIOT 6900 report.
   Plain DOM elements (no SVG, no libraries): a ranked list with bars, metric buttons, and a clickable grid.
   Bars always show "how good": the longest bar is the best value for that metric.
   The numbers are copied from the module results; sources are named in each caption. */
(() => {
const $ = s => document.querySelector(s);
function h(tag, attrs, kids){
  const e = document.createElement(tag);
  for (const k in (attrs || {})) { if (k === "text") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
  (kids || []).forEach(c => e.appendChild(c));
  return e;
}

/* ranked list: rows [{label, tag, n, v:{metricKey:number}}], metrics [{key,label,fmt,better:"high"|"low",note}] */
function leaderboard(root, o){
  if (!root) return null;
  root.className = "lbx"; root.innerHTML = "";
  let cur = o.start || 0;
  const head = h("div", {class:"lb-head"});
  head.appendChild(h("div", {class:"lb-title", text:o.title}));
  let seg = null;
  if (o.metrics.length > 1){
    seg = h("div", {class:"seg", role:"group", "aria-label":"Rank by"});
    o.metrics.forEach((m, i) => {
      const b = h("button", {type:"button", "aria-pressed": i === cur ? "true" : "false", text:m.label});
      if (i === cur) b.className = "on";
      b.addEventListener("click", () => { cur = i; [...seg.children].forEach((c, j) => { c.classList.toggle("on", j === i); c.setAttribute("aria-pressed", j === i); }); draw(); });
      seg.appendChild(b);
    });
    head.appendChild(seg);
  }
  root.appendChild(head);
  const list = h("ol", {class:"lb"}); root.appendChild(list);
  const note = h("div", {class:"lb-note"}); root.appendChild(note);
  const live = h("div", {class:"sr-only", role:"status", "aria-live":"polite"}); root.appendChild(live);
  let sel = null;
  function draw(){
    const m = o.metrics[cur], low = m.better === "low";
    const rows = o.rows.filter(r => r.v[m.key] != null).sort((a, b) => low ? a.v[m.key] - b.v[m.key] : b.v[m.key] - a.v[m.key]);
    const vals = rows.map(r => r.v[m.key]), lo = m.lo != null ? m.lo : Math.min(...vals), hi = m.hi != null ? m.hi : Math.max(...vals), span = (hi - lo) || 1;
    list.innerHTML = "";
    let rank = 0, prev = null;
    rows.forEach((r, i) => {
      const v = r.v[m.key]; if (v !== prev) rank = i + 1; prev = v;
      const good = Math.max(0, Math.min(1, low ? (hi - v) / span : (v - lo) / span));
      const li = h("li", {class:"lb-row" + (r.hl ? " hl" : "") + (sel === r.label ? " sel" : "")});
      li.appendChild(h("span", {class:"lb-rank", text:String(rank)}));
      const name = h("span", {class:"lb-name"});
      name.appendChild(document.createTextNode(r.label));
      if (r.tag) name.appendChild(h("span", {class:"flag " + (r.tagClass || "f-ok"), text:r.tag}));
      if (r.n != null) name.appendChild(h("small", {text:"n = " + r.n.toLocaleString()}));
      li.appendChild(name);
      const bar = h("span", {class:"lb-bar", "aria-hidden":"true"}); const fill = h("i"); fill.style.width = Math.max(4, good * 100).toFixed(1) + "%"; bar.appendChild(fill);
      li.appendChild(bar);
      li.appendChild(h("span", {class:"lb-val", text:m.fmt(v)}));
      if (o.onSelect){ li.tabIndex = 0; li.setAttribute("role", "button");
        const pick = () => { sel = r.label; o.onSelect(r); draw(); };
        li.addEventListener("click", pick); li.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " "){ e.preventDefault(); pick(); } }); }
      list.appendChild(li);
    });
    note.textContent = (o.descriptive ? "Ranked from highest to lowest. Longest bar = highest value." : (low ? "Lower is better. " : "Higher is better. ") + "Longest bar = best.") + (m.lo != null ? " Bars are drawn on a fixed scale from " + m.fmt(m.lo) + " to " + m.fmt(m.hi) + "." : " Bars are scaled to the values shown, so small gaps look larger.") + (m.note ? " " + m.note : "") + (o.foot ? " " + o.foot : "");
    live.textContent = "Ranked by " + m.label + ": " + rows.slice(0, 3).map(r => r.label).join(", ") + " lead.";
  }
  draw();
  return {draw, select(label){ sel = label; draw(); }};
}

window.BIOTLB = {leaderboard, h};

const pct = d => v => v.toFixed(d) + "%";
const num = d => v => v.toFixed(d);

/* ---------- Deliverable 2, section 2 (Module 6): risk score AUC by ancestry ---------- */
const GROUPS = ["EUR", "SAS", "EAS", "AMR", "AFR"];
const AUC = {full:[0.672,0.611,0.575,0.555,0.493], noapoe:[0.588,0.582,0.588,0.557,0.580], e4:[0.645,0.605,0.561,0.555,0.491]};
leaderboard($("#lb-auc"), {
  title:"Leaderboard: which ancestry group does the risk score serve best?",
  metrics:[{key:"full", label:"Full score", fmt:num(3), better:"high", lo:0.5, hi:1, note:"The scale starts at chance (0.5)."},
           {key:"noapoe", label:"Without APOE", fmt:num(3), better:"high", lo:0.5, hi:1, note:"The scale starts at chance (0.5)."},
           {key:"e4", label:"APOE e4 alone", fmt:num(3), better:"high", lo:0.5, hi:1, note:"The scale starts at chance (0.5)."}],
  rows:GROUPS.map((g, i) => ({label:g, v:{full:AUC.full[i], noapoe:AUC.noapoe[i], e4:AUC.e4[i]}})),
  foot:"Source: Module 6 (simulated case labels)."
});

/* ---------- Deliverable 2, section 3 (Module 7): the 15 genes ---------- */
const GENES = [
  ["PECAM1",.83,.015,4,.37,1],["APOC1",.73,.010,3,.57,0],["ITGAX",.68,.011,6,.23,1],["HLA-DRB1",.65,.021,2,.08,1],["APOE",.61,.028,11,.79,1],
  ["HLA-DRA",.60,.016,1,.03,0],["APOB",.57,.036,13,.33,0],["GMPR",.52,.006,7,.28,0],["NRXN3",.51,.006,9,.21,0],["MTSS2",.50,.002,5,.40,0],
  ["APLNR",.47,.009,10,.02,1],["SHANK2",.40,.004,12,.17,0],["RPH3A",.36,.002,8,.25,0],["MOG",.33,.002,14,.10,0],["PLEC",.24,.009,15,.10,0]];
leaderboard($("#lb-genes"), {
  title:"Leaderboard: my 15 genes in the knowledge graph",
  metrics:[{key:"fused", label:"Fused rank score", fmt:num(2), better:"high", lo:0, hi:1},
           {key:"pr", label:"PageRank", fmt:num(3), better:"high", lo:0, hi:0.04},
           {key:"m2", label:"Module 2 rank", fmt:v => "#" + v, better:"low", lo:1, hi:15, note:"Rank 1 is the strongest multi-omics evidence."},
           {key:"ot", label:"Open Targets AD", fmt:num(2), better:"high", lo:0, hi:1}],
  rows:GENES.map(g => ({label:g[0], tag:g[5] ? "shortlist" : "", v:{fused:g[1], pr:g[2], m2:g[3], ot:g[4]}})),
  foot:"Source: Module 7 graph export. \"shortlist\" marks my Portfolio 1 genes."
});

/* ---------- Deliverable 2, section 4 (Module 8) ---------- */
leaderboard($("#lb-int"), {
  title:"Leaderboard: which integration method served the donors best?",
  metrics:[{key:"donor", label:"Donor mixing", fmt:num(3), better:"low", lo:-1, hi:1, note:"Donor silhouette; lower means donors mix better."},
           {key:"ct", label:"Cell types kept", fmt:num(3), better:"high", lo:-1, hi:1, note:"Cell-type silhouette; all three are near zero, so this is a weak ranking."}],
  rows:[{label:"No integration", v:{donor:0.091, ct:-0.010}}, {label:"Harmony", v:{donor:-0.082, ct:0.026}}, {label:"scVI (CPU, 60 epochs)", v:{donor:-0.029, ct:0.012}}],
  foot:"Source: Module 8, silhouette on a 5,000-cell subsample."
});

const TYPES = ["T","Other","Endothelial","Macrophage","Fibroblast","B","Epithelial/Tumor","Monocyte","NK","DC"];
const NCELL = [12121,3125,1466,1260,1118,586,152,73,61,38];
const GENE_CELLS = {
  "APLNR":   {frac:[0.2,1.6,37.9,0.2,3.6,0.3,0.7,0,0,0],        mean:[0.00,0.02,0.61,0.00,0.05,0.00,0.02,0.00,0.00,0.00]},
  "ITGAX":   {frac:[0.3,1.7,1.3,30.8,1.3,1.4,2.0,42.5,4.9,15.8],  mean:[0.01,0.02,0.01,0.60,0.02,0.02,0.01,0.69,0.13,0.26]},
  "PECAM1":  {frac:[2.4,3.7,88.7,33.3,5.5,4.9,3.3,35.6,0,5.3],    mean:[0.03,0.05,2.11,0.58,0.07,0.07,0.05,0.57,0.00,0.07]},
  "HLA-DRB1":{frac:[10.2,3.6,29.1,56.8,6.8,73.2,15.8,93.2,29.5,94.7], mean:[0.18,0.11,0.57,1.73,0.11,2.40,0.28,3.31,0.83,3.88]},
  "APOE":    {frac:[4.8,62.8,7.0,64.4,33.5,5.6,21.7,34.2,3.3,13.2],   mean:[0.09,1.25,0.10,2.33,0.88,0.12,0.51,0.65,0.07,0.24]}
};
(() => {
  const root = $("#hg-m8"); if (!root) return;
  root.innerHTML = "";
  const genes = Object.keys(GENE_CELLS);
  const wrap = h("div", {class:"hg-wrap"});
  const tbl = h("table", {class:"hg", "aria-label":"Share of cells with each Part I gene detected, by cell type"});
  const thead = h("thead"); const hr = h("tr"); hr.appendChild(h("th", {text:"Gene"}));
  TYPES.forEach((t, j) => { const th = h("th", {title:"n = " + NCELL[j].toLocaleString(), text:t}); hr.appendChild(th); });
  thead.appendChild(hr); tbl.appendChild(thead);
  const tb = h("tbody"); const maxMean = 3.9;
  const rowEls = {};
  genes.forEach(g => {
    const tr = h("tr"); const th = h("th", {scope:"row"}); const btn = h("button", {type:"button", text:g}); th.appendChild(btn); tr.appendChild(th);
    GENE_CELLS[g].frac.forEach((f, j) => {
      const td = h("td", {text:f >= 10 ? Math.round(f) + "" : f.toFixed(1), title:g + " in " + TYPES[j] + ": " + f + "% of " + NCELL[j].toLocaleString() + " cells"});
      const k = Math.min(1, GENE_CELLS[g].mean[j] / maxMean);
      td.style.background = "color-mix(in srgb, var(--c1) " + Math.round(k * 85) + "%, var(--paper))";
      td.style.color = k > 0.45 ? "#fff" : "var(--ink)";
      tr.appendChild(td);
    });
    btn.addEventListener("click", () => select(g));
    rowEls[g] = tr; tb.appendChild(tr);
  });
  tbl.appendChild(tb); wrap.appendChild(tbl); root.appendChild(wrap);
  root.appendChild(h("div", {class:"lb-note", text:"Cells show the share of cells (%) with the gene detected; shading shows mean log-normalised expression. Click a gene to rank its cell types below. Hover a column name for the group size."}));
  const lbDiv = h("div", {id:"hg-lb"}); root.appendChild(lbDiv);
  function select(g){
    genes.forEach(x => rowEls[x].classList.toggle("sel", x === g));
    leaderboard(lbDiv, {
      title:"Leaderboard: which cells carry " + g + "?",
      descriptive:true,
      metrics:[{key:"f", label:"Share detected", fmt:pct(1), better:"high", lo:0, hi:100}, {key:"m", label:"Mean expression", fmt:num(2), better:"high", lo:0, hi:4}],
      rows:TYPES.map((t, j) => ({label:t, n:NCELL[j], v:{f:GENE_CELLS[g].frac[j], m:GENE_CELLS[g].mean[j]}})),
      foot:"Groups under 100 cells (Monocyte, NK, DC, Epithelial/Tumor) are small; read them with care. Source: Module 8 sample (my own summary of the saved cells)."
    });
  }
  select("PECAM1");
})();

const DONORS = [["HTAPP-313",71.5,4.582,1600],["HTAPP-516",60.3,0.806,983],["HTAPP-889",49.6,0.601,361],["HTAPP-211",32.1,0.419,477],["pal_Patient 0176",29.9,1.103,1356],
  ["HTAPP-997",28.8,0.296,1181],["HTAPP-806",10.9,0.111,1528],["QianBRCA_BC_5",7.4,0.172,972],["pal_Patient 0056",5.0,0.052,1985],["pal_Patient 0178",4.8,0.050,1678]];
leaderboard($("#lb-epcam"), {
  title:"Leaderboard: EPCAM in T cells, donor by donor",
  descriptive:true,
  metrics:[{key:"f", label:"Share detected", fmt:pct(1), better:"high", lo:0, hi:100}, {key:"c", label:"Mean counts", fmt:num(2), better:"high", lo:0, hi:5}],
  rows:DONORS.map(d => ({label:d[0], n:d[3], hl:d[0] === "QianBRCA_BC_5", v:{f:d[1], c:d[2]}})),
  foot:"EPCAM should mark epithelial cells, not T cells, so a high value here points to the donor or the assay, not biology. QianBRCA_BC_5 is the donor with all 152 tumour cells."
});

/* ---------- Deliverable 3 ---------- */
leaderboard($("#lb-m9"), {
  title:"Leaderboard: the HIV model, by how much leakage is left in it",
  metrics:[{key:"a", label:"AUROC", fmt:num(3), better:"high", lo:0.5, hi:1, note:"The lowest score is the one to trust: it has the leakage removed."}],
  rows:[{label:"All features", v:{a:0.910}}, {label:"Declared leakage removed", v:{a:0.802}}, {label:"All leakage removed", v:{a:0.712}}],
  foot:"Source: Module 9, 5-fold cross-validated."
});
leaderboard($("#lb-m10"), {
  title:"Leaderboard: which pathology model is more robust to the barcode?",
  metrics:[{key:"rec", label:"Recall without barcode", fmt:pct(1), better:"high", lo:0, hi:100},
           {key:"flip", label:"Normal images flipped", fmt:pct(1), better:"low", lo:0, hi:100},
           {key:"gc", label:"Grad-CAM on barcode", fmt:pct(0), better:"low", lo:0, hi:100},
           {key:"occ", label:"Occlusion on barcode", fmt:pct(0), better:"low", lo:0, hi:100}],
  rows:[{label:"Clean control", v:{rec:93.7, flip:23.0, gc:2, occ:10}}, {label:"Confounded model", v:{rec:37.0, flip:96.7, gc:16, occ:63}}],
  foot:"Source: Module 10, 300 tumour and 300 normal test images; evidence shares are means over 8 tagged tumour images."
});
})();
