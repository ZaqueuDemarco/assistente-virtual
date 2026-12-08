  /* =====================================================================
     Painel mais visual: velocímetros de meta (nos cartões e nos indicadores do mês)
     e mapa de calor (categoria x mês).
     ===================================================================== */

  // ---------- Velocímetro (SVG, sem biblioteca: fica nítido e sai na impressão) ----------
  function niceMax(x) {
    if (!(x > 0)) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(x))), n = x / p;
    return (n <= 1 ? 1 : n <= 1.5 ? 1.5 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 3 ? 3 : n <= 4 ? 4 : n <= 5 ? 5 : n <= 6 ? 6 : n <= 8 ? 8 : 10) * p;
  }
  const GAUGE_PAL = { good: "var(--good)", warn: "var(--warn)", bad: "var(--bad)", track: "var(--grid)", ink: "var(--text)", muted: "var(--muted)" };
  const GAUGE_PRINT = { good: "#1e7b46", warn: "#c98a00", bad: "#c0392b", track: "#e5e9ef", ink: "#111a25", muted: "#627083" };
  // v = valor, max = fim da escala, goal = meta, low = quanto menor melhor; txt = valor escrito.
  function gaugeSvg({ v, max, goal, low, txt, minTxt = "0", maxTxt = "", pal = GAUGE_PAL, label = "" }) {
    const cx = 100, cy = 96, R = 76, sw = 15, clamp = f => Math.min(1, Math.max(0, f));
    const pt = (f, r = R) => { const a = Math.PI * (1 - clamp(f)); return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; };
    const arc = (f0, f1, color, op = 1) => { f0 = clamp(f0); f1 = clamp(f1); if (f1 - f0 < 0.002) return ""; const [x0, y0] = pt(f0), [x1, y1] = pt(f1); return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${R} ${R} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${color}" stroke-opacity="${op}" stroke-width="${sw}" fill="none"/>`; };
    const g = goal != null && max ? goal / max : null, f = max ? v / max : 0;
    const zones = g == null ? [[0, 1, pal.track, 1]]
      : low ? [[0, g, pal.good, .9], [g, g * 1.1, pal.warn, .9], [g * 1.1, 1, pal.bad, .9]]
      : [[0, g * 0.9, pal.bad, .9], [g * 0.9, g, pal.warn, .9], [g, 1, pal.good, .9]];
    const [nx, ny] = pt(f, R - sw / 2 - 5);
    const tick = g == null ? "" : (() => { const [a, b] = pt(g, R + sw / 2 + 4), [c, d] = pt(g, R - sw / 2 - 2); return `<line x1="${a.toFixed(1)}" y1="${b.toFixed(1)}" x2="${c.toFixed(1)}" y2="${d.toFixed(1)}" stroke="${pal.ink}" stroke-width="2.5" stroke-linecap="round"/>`; })();
    return `<svg class="gauge" viewBox="0 0 200 134" role="img" aria-label="${esc(label || txt)}">
      ${arc(0, 1, pal.track, 1)}${zones.map(z => arc(...z)).join("")}${tick}
      <line x1="${cx}" y1="${cy}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="${pal.ink}" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="${cx}" cy="${cy}" r="7" fill="${pal.ink}"/>
      <text x="${cx - R}" y="${cy + 17}" text-anchor="middle" font-size="10" fill="${pal.muted}">${esc(minTxt)}</text>
      <text x="${cx + R}" y="${cy + 17}" text-anchor="middle" font-size="10" fill="${pal.muted}">${esc(maxTxt)}</text>
      <text x="${cx}" y="${cy + 33}" text-anchor="middle" font-size="23" font-weight="700" fill="${pal.ink}">${esc(txt)}</text>
    </svg>`;
  }
  // Escala do velocímetro de um cartão: percentual vai de 0 a 100; o resto, até um pouco acima da meta/valor.
  function cardGaugeMax(sh, cd, v) {
    const pct = cd.col >= 0 && cd.agg !== "count" && isPct(sh, cd.col);
    if (pct && v <= 100 && (cd.goal?.v ?? 0) <= 100) return 100;
    return niceMax(Math.max(Math.abs(v), cd.goal?.v || 0) * 1.25);
  }
  function cardGaugeHtml(sh, cd, v, pal) {
    const max = cardGaugeMax(sh, cd, v);
    return gaugeSvg({ v: Math.max(0, v), max, goal: cd.goal?.v, low: cd.goal?.low, txt: cardFormat(sh, cd, v), maxTxt: cardFormat(sh, cd, max), pal, label: cardTitle(sh, cd) });
  }

  // ---------- Indicadores do mês em velocímetros (os mesmos do Relatório) ----------
  function gaugeData(sh) {
    if (!sh || DEMO || state.gaugeHide?.[sh.id]) return null;
    let ev; try { ev = raEvolution(); } catch { return null; }
    if (!ev || ev.sh.id !== sh.id || !ev.rows.length) return null;
    let mi = 11; while (mi >= 0 && !ev.rows.some(x => x.vals[mi] != null)) mi--;
    if (mi < 0) return null;
    const items = ev.rows.filter(x => x.vals[mi] != null).map(x => {
      const v = x.vals[mi], meta = raNum(raCalc(x.i).meta), low = x.i.sentido === "menor", pct = x.i.un === "%";
      const max = pct && v <= 100 ? 100 : niceMax(Math.max(v, meta || 0) * 1.3);
      const prev = mi > 0 ? x.vals[mi - 1] : null;
      return { x, v, meta, low, max, ok: x.ok[mi], prev };
    });
    return { ev, mi, month: ev.months[mi], items };
  }
  function gaugeStripHtml(sh, bare) {
    const G = gaugeData(sh); if (!G || !G.items.length) return "";
    const okN = G.items.filter(y => y.ok).length;
    const grid = `<div class="gstrip-grid">${G.items.map(y => gaugeCardHtml(G, y)).join("")}</div>`;
    if (bare) return grid;
    return `<section class="gstrip" aria-label="Indicadores do mês">
      <div class="gstrip-head"><h2>Indicadores de ${esc(raMonthShort(G.month))}</h2><span class="gstrip-sub">${okN} de ${G.items.length} na meta · os mesmos do Relatório, pela planilha inteira</span>
        <span class="grow"></span><button type="button" class="linkbtn" data-view="relatorio">Ver no relatório</button><button type="button" class="icon-btn" data-gauge="hide" aria-label="Esconder os velocímetros" title="Esconder (pelo chat: mostrar velocímetros)">${ICONS.x}</button></div>
      ${grid}
    </section>`;
  }
  function gaugeCardHtml(G, y) {
        const tr = y.prev == null ? "" : y.v === y.prev ? "=" : (y.v > y.prev) === !y.low ? "▲" : "▼";
        const trCls = tr === "=" || !tr ? "" : (y.v > y.prev) === !y.low ? "up" : "down";
        return `<div class="gcard ${y.ok ? "ok" : y.ok === false ? "bad" : ""}" title="${esc(y.x.i.nome)}">
          <div class="gname">${esc(y.x.i.nome)}</div>
          ${gaugeSvg({ v: y.v, max: y.max, goal: y.meta, low: y.low, txt: raFmt(y.v, y.x.i.un), maxTxt: raFmt(y.max, y.x.i.un), label: y.x.i.nome })}
          <div class="gmeta"><span>Meta ${y.low ? "≤" : "≥"} ${raFmt(y.meta, y.x.i.un)}</span>${tr ? `<span class="${trCls}">${tr} ${raMonthShort(G.ev.months[G.mi - 1])}: ${raFmt(y.prev, y.x.i.un)}</span>` : ""}</div>
        </div>`;
  }
  function gaugePrintHtml(sh) {
    const G = gaugeData(sh); if (!G || !G.items.length) return "";
    return `<h3>Indicadores de ${esc(raMonthShort(G.month))}</h3><div class="pp-gauges">${G.items.map(y => `<div class="pp-gauge"><span>${esc(y.x.i.nome)}</span>${gaugeSvg({ v: y.v, max: y.max, goal: y.meta, low: y.low, txt: raFmt(y.v, y.x.i.un), maxTxt: raFmt(y.max, y.x.i.un), pal: GAUGE_PRINT })}<small>Meta ${y.low ? "≤" : "≥"} ${raFmt(y.meta, y.x.i.un)} · ${y.ok ? "na meta" : "fora da meta"}</small></div>`).join("")}</div>`;
  }

  // ---------- Mapa de calor: linhas = categoria (ex.: Setor), colunas = meses ----------
  function heatData(sh, c, rows) {
    const P = periodInfo(sh);
    if (!P) return { err: "Para o mapa de calor a planilha precisa de uma coluna de data ou de mês." };
    const lc = c.label;
    if (lc == null || lc >= sh.columns.length || isDateCol(sh, lc) || lc === P.col) return { err: "Escolha uma categoria em “Agrupar por” (ex.: Setor). Os meses viram as colunas." };
    const cp = withPeriod(sh, c);
    rows = cp.where || cp.range ? cardRows(sh, cp, rows) : rows;
    const vc = c.values[0] ?? -1, avg = vc >= 0 && useAvg(sh, vc, c.agg);
    const cells = new Map(), months = new Map(), tot = new Map();
    rows.forEach(r => {
      const p = P.of[r]; if (!p || p.order >= 1e6 && P.keys.length > 24) return;
      const cat = String(sh.rows[r][lc] ?? "").trim() || "(vazio)";
      const v = vc < 0 ? 1 : cellValue(sh, r, vc).v; if (typeof v !== "number") return;
      months.set(p.key, p.order);
      const k = cat + "\u0001" + p.key, o = cells.get(k) || { s: 0, n: 0 }; o.s += v; o.n++; cells.set(k, o);
      const t = tot.get(cat) || { s: 0, n: 0 }; t.s += v; t.n++; tot.set(cat, t);
    });
    const cols = [...months].sort((a, b) => a[1] - b[1]).map(x => x[0]).slice(-12);
    if (!cols.length) return { err: "Não há linhas com data para montar o mapa." };
    const get = (cat, col) => { const o = cells.get(cat + "\u0001" + col); return o ? (avg ? o.s / o.n : o.s) : null; };
    const total = cat => { const t = tot.get(cat); return t ? (avg ? t.s / t.n : t.s) : 0; };
    let cats = [...tot.keys()].sort((a, b) => total(b) - total(a));
    const limit = c.top || 12; let other = null;
    if (cats.length > limit) {
      const rest = cats.slice(limit - 1); cats = cats.slice(0, limit - 1);
      if (!avg) { other = { name: `Outros (${rest.length})`, vals: cols.map(col => rest.reduce((s, x) => s + (get(x, col) || 0), 0)), tot: rest.reduce((s, x) => s + total(x), 0) }; }
    }
    const lines = cats.map(cat => ({ name: cat, vals: cols.map(col => get(cat, col)), tot: total(cat) }));
    if (other) lines.push(other);
    const colTot = cols.map((_, j) => avg ? null : lines.reduce((s, l) => s + (l.vals[j] || 0), 0));
    const max = Math.max(...lines.flatMap(l => l.vals.filter(v => v != null)), 0);
    const money = vc >= 0 && isMoney(sh, vc), dur = vc >= 0 && isDur(sh, vc);
    const fmt = v => v == null ? "" : money ? nfBRLCompact.format(v) : dur ? fmtDur(v) : nfNum.format(Math.round(v * 10) / 10);
    return { cols, lines, colTot, max, fmt, avg, catName: sh.columns[lc] };
  }
  function hexRgb(h) { const m = String(h).trim().match(/^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i); return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [57, 135, 229]; }
  function heatHtml(sh, c, rows, base) {
    const H = heatData(sh, c, rows);
    if (H.err) return `<div class="heat-err">${esc(H.err)}</div>`;
    const [r, g, b] = hexRgb(base || getComputedStyle(document.documentElement).getPropertyValue("--accent"));
    const cell = v => {
      if (v == null || v === 0) return `<td class="hz">·</td>`;
      const f = H.max ? v / H.max : 0, a = 0.1 + 0.85 * f;
      return `<td style="background:rgba(${r},${g},${b},${a.toFixed(2)})${a > 0.55 ? ";color:#fff" : ""}" title="${esc(H.fmt(v))}">${esc(H.fmt(v))}</td>`;
    };
    return `<div class="heat-wrap"><table class="heat"><thead><tr><th>${esc(H.catName)}</th>${H.cols.map(k => `<th>${esc(k)}</th>`).join("")}${H.avg ? "" : "<th>Total</th>"}</tr></thead>
      <tbody>${H.lines.map(l => `<tr><th title="${esc(l.name)}">${esc(l.name)}</th>${l.vals.map(cell).join("")}${H.avg ? "" : `<td class="htot">${esc(H.fmt(l.tot))}</td>`}</tr>`).join("")}</tbody>
      ${H.avg ? "" : `<tfoot><tr><th>Total</th>${H.colTot.map(v => `<td class="htot">${esc(H.fmt(v))}</td>`).join("")}<td class="htot">${esc(H.fmt(H.lines.reduce((s, l) => s + l.tot, 0)))}</td></tr></tfoot>`}</table></div>
      <div class="heat-legend"><span>menos</span><i style="background:linear-gradient(90deg, rgba(${r},${g},${b},.1), rgba(${r},${g},${b},.95))"></i><span>mais</span></div>`;
  }
  // Cria o mapa de calor pelo chat: "mapa de calor de O.S. por setor"
  function heatChartFrom(sh, req) {
    if (req.label != null && (isDateCol(sh, req.label) || req.label === periodInfo(sh)?.col)) {
      const place = sh.columns.findIndex((col, i) => Q_PLACE.test(norm(col)) && effType(sh, i) === "categoria");
      const cat = place >= 0 ? place : sh.columns.findIndex((_, i) => effType(sh, i) === "categoria" && !isDateCol(sh, i) && i !== periodCol(sh));
      if (cat < 0) return false;
      req.label = cat;
    }
    req.type = "heat"; req.split = null; if (req.values.length > 1) req.values = [req.values[0]];
    return true;
  }
