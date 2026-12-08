  /* =====================================================================
     Atenção hoje, visões salvas e evolução dos indicadores em 12 meses.
     ===================================================================== */

  // ---------- Atenção hoje: o que precisa de ação, calculado pela planilha de O.S. ----------
  const CLOSED_RE = /fechad|conclu|finaliz|encerrad|cancel|realizad|resolvid|executad/;
  function attentionData(sh) {
    if (!sh || DEMO) return null;
    const C = raDetect(sh);
    if (C.abertura == null || (C.situacao == null && C.fechamento == null)) return null;
    const r = state.ra?.auto || {}, slaH = raNum(r.slaHoras) ?? 48, reincD = raNum(r.reincDias) ?? 30;
    let corrRe; try { corrRe = new RegExp(r.palavras?.corr || "corretiv", "i"); } catch { corrRe = /corretiv/i; }
    const now = new Date(), day = new Date(TODAY), in7 = new Date(TODAY); in7.setDate(in7.getDate() + 8);
    const val = (row, k) => C[k] == null ? "" : row[C[k]];
    const rows = filteredRows(sh).map(i => {
      const row = sh.rows[i], sit = norm(val(row, "situacao"));
      return { i, ab: raDate(val(row, "abertura")), prev: raDate(val(row, "prevista")), closed: !!raDate(val(row, "fechamento")) || CLOSED_RE.test(sit), cancel: /cancel/.test(sit), corr: C.tipo != null && corrRe.test(norm(val(row, "tipo"))), eq: String(val(row, "equip") || val(row, "nomeEquip") || "").trim() };
    }).filter(x => !x.cancel);
    const open = rows.filter(x => !x.closed);
    const out = [];
    if (C.prevista != null) {
      out.push({ k: "atrasadas", t: "O.S. atrasadas", d: `${sh.columns[C.prevista]} já passou e não foi fechada`, rows: open.filter(x => x.prev && x.prev < day).sort((a, b) => a.prev - b.prev), date: C.prevista, bad: true });
      out.push({ k: "vencendo", t: "Vencem em 7 dias", d: `${sh.columns[C.prevista]} de hoje até ${fmtDMY(new Date(in7 - 864e5))}`, rows: open.filter(x => x.prev && x.prev >= day && x.prev < in7).sort((a, b) => a.prev - b.prev), date: C.prevista });
    }
    out.push({ k: "paradas", t: C.tipo != null ? `Corretivas abertas há mais de ${slaH} h` : `O.S. abertas há mais de ${slaH} h`, d: `abertas antes de ${fmtDMY(new Date(now - slaH * 36e5))} e ainda sem fechamento`, rows: open.filter(x => (C.tipo == null || x.corr) && x.ab && (now - x.ab) / 36e5 > slaH).sort((a, b) => a.ab - b.ab), date: C.abertura, bad: true });
    if (C.tipo != null && (C.equip != null || C.nomeEquip != null)) {
      const since = new Date(now - reincD * 864e5), byEq = new Map();
      rows.filter(x => x.corr && x.eq && x.ab && x.ab >= since).forEach(x => (byEq.get(x.eq) || byEq.set(x.eq, []).get(x.eq)).push(x));
      const rep = [...byEq.values()].filter(l => l.length >= 2).flat().sort((a, b) => a.eq.localeCompare(b.eq) || a.ab - b.ab);
      out.push({ k: "reinc", t: "Equipamentos com reincidência", d: `2 ou mais corretivas nos últimos ${reincD} dias`, rows: rep, n: new Set(rep.map(x => x.eq)).size, date: C.abertura });
    }
    return { C, items: out };
  }
  let attOpen = true;
  function attentionHtml(sh) {
    const A = attentionData(sh); if (!A) return "";
    const total = A.items.reduce((n, x) => n + x.rows.length, 0);
    return `<section class="att${attOpen ? "" : " closed"}" aria-label="Atenção hoje">
      <div class="att-head"><h2>Atenção hoje</h2><span class="att-sub">${total ? `pela planilha ${esc(sh.name)}${filterConds(sh).length || state.filter.q ? " (com os filtros)" : ""}` : "✅ Nada pendente agora"}</span><button type="button" class="linkbtn att-ficha" data-act="ficha">🔎 Ficha do equipamento</button></div>
      ${total ? `<div class="att-grid">${A.items.map(x => { const n = x.n ?? x.rows.length; return `<button type="button" class="att-item${n ? (x.bad ? " bad" : " warn") : " zero"}" data-att="${x.k}" ${n ? "" : "disabled"} title="${esc(x.d)}"><b>${nfNum.format(n)}</b><span>${esc(x.t)}</span></button>`; }).join("")}</div>` : ""}
    </section>`;
  }
  function attentionShow(k) {
    const sh = sheet(), A = attentionData(sh), x = A?.items.find(y => y.k === k); if (!x) return;
    const C = A.C, place = sh.columns.findIndex((c, i) => Q_PLACE.test(norm(c)) && !numericCols(sh).includes(i));
    const cols = [C.os, C.nomeEquip ?? C.equip, C.equip !== C.nomeEquip ? C.equip : null, place >= 0 ? place : null, C.tipo, x.date, C.situacao].filter((c, n, a) => c != null && c >= 0 && a.indexOf(c) === n).slice(0, 6);
    const list = x.rows.map(y => y.i), id = "q" + ++qSeq;
    qCache.set(id, { sh, fixedRows: list, filters: [], vcols: [], agg: "count", mode: "list" });
    const lim = 25;
    openAssist();
    say(`<b>${esc(x.t)}</b>: ${nfNum.format(x.n ?? list.length)}${x.n != null ? ` equipamento(s), ${nfNum.format(list.length)} O.S.` : ""} <span class="q-crit">(${esc(x.d)})</span>${qTable(cols.map(c => sh.columns[c]), list.slice(0, lim).map(r => cols.map(c => String(sh.rows[r][c] ?? "").slice(0, 50))))}${list.length > lim ? `<small>e mais ${list.length - lim}.</small>` : ""}<div class="q-acts"><button type="button" class="linkbtn" data-q="${id}" data-qa="excel">Excel</button>${x.k === "reinc" ? [...new Set(x.rows.map(y => y.eq))].slice(0, 8).map(e => `<button type="button" class="linkbtn" data-run="ficha ${esc(e)}">Ficha: ${esc(e.slice(0, 30))}</button>`).join("") : ""}</div>`);
  }

  // ---------- Visões salvas: filtros com nome ----------
  const viewsOf = sh => (state.views || []).filter(v => v.sheetId === sh.id);
  const filterSnap = () => JSON.parse(JSON.stringify({ col: state.filter.col, val: state.filter.val, more: state.filter.more || {}, from: state.filter.from || "", to: state.filter.to || "", q: state.filter.q || "" }));
  const sameFilter = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function viewsHtml(sh) {
    const vs = viewsOf(sh); if (!vs.length) return "";
    const cur = filterSnap();
    return `<div class="fviews"><span class="flbl">Visões</span>${vs.map(v => `<span class="fview${sameFilter(v.f, cur) ? " on" : ""}"><button type="button" data-view-apply="${esc(v.id)}">★ ${esc(v.name)}</button><button type="button" class="x" data-view-del="${esc(v.id)}" aria-label="Apagar a visão ${esc(v.name)}">×</button></span>`).join("")}</div>`;
  }
  function askText({ title, label, placeholder = "", value = "", okLabel = "Salvar" }) {
    return new Promise(resolve => {
      let d = $("#passDlg");
      if (!d) { d = document.createElement("dialog"); d.id = "passDlg"; d.className = "imp builder cfg pass-dlg"; document.body.appendChild(d); }
      d.innerHTML = `<form class="pass-form"><div class="imp-head"><h2>${esc(title)}</h2></div><div class="imp-body"><label class="bfield"><span class="flbl">${esc(label)}</span><input class="ctl" id="askTxt" maxlength="40" placeholder="${esc(placeholder)}" value="${esc(value)}" autocomplete="off"></label></div><div class="imp-foot"><button class="btn" type="button" data-pass="cancel">Cancelar</button><span class="grow"></span><button class="btn primary" type="submit">${esc(okLabel)}</button></div></form>`;
      const done = v => { d.onclose = null; try { d.close(); } catch { d.removeAttribute("open"); } resolve(v); };
      d.querySelector("form").onsubmit = e => { e.preventDefault(); const v = $("#askTxt").value.trim(); if (v) done(v); };
      d.querySelector('[data-pass="cancel"]').onclick = () => done(null);
      d.onclose = () => resolve(null);
      try { d.showModal(); } catch { d.setAttribute("open", ""); }
      setTimeout(() => $("#askTxt")?.focus(), 30);
    });
  }
  function saveView(sh, name) {
    if (!filterOn(sh)) return say("Escolha algum filtro antes de salvar a visão.", "bot", "err");
    state.views = (state.views || []).filter(v => !(v.sheetId === sh.id && norm(v.name) === norm(name)));
    state.views.push({ id: uid(), name: name.slice(0, 40), sheetId: sh.id, f: filterSnap() });
    render(); say(`Visão <b>★ ${esc(name)}</b> salva: ${esc(filterLabel(sh))}. Ela aparece na barra de filtros; pelo chat: ${code(`abrir visão ${name.toLowerCase()}`)}.`);
  }
  function applyView(id) {
    const v = (state.views || []).find(x => x.id === id); if (!v) return;
    if (state.activeSheet !== v.sheetId && state.sheets.some(s => s.id === v.sheetId)) state.activeSheet = v.sheetId;
    Object.assign(state.filter, JSON.parse(JSON.stringify(v.f))); fOpenCol = null;
    goto(state.view === "planilhas" ? "planilhas" : "painel");
  }

  // ---------- Evolução dos indicadores (12 meses, calculada pela planilha de O.S.) ----------
  const raMonthShort = ym => { const [y, m] = ym.split("-").map(Number); return `${MESES_CURTOS[m - 1]}/${String(y).slice(2)}`; };
  const MESES_CURTOS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  function raEvolution() {
    if (DEMO || !state.sheets.length) return null;
    const r = raEnsure(), a0 = { ...RA_AUTO_DEFAULT(), ...(r.auto || {}) };
    const sh = state.sheets.find(s => s.id === a0.sheetId) || raBestSheet(); if (!sh) return null;
    const a = a0.sheetId === sh.id && Object.keys(a0.cols || {}).length ? a0 : { ...a0, cols: raDetect(sh) };
    if (a.cols.tipo == null || a.cols.abertura == null) return null;
    let ym = raMonthOf(r);
    if (!ym) { const P = periodInfo(sh), ks = P ? P.keys.filter(k => k.order < 1e6) : []; if (!ks.length) return null; let k = ks[ks.length - 1]; if (k.order >= curOrder() && ks.length > 1) k = ks[ks.length - 2]; ym = ymOfOrder(k.order); }
    const key = "raevo:" + JSON.stringify([ym, a.cols, a.slaHoras, a.reincDias, a.totalEquip, a.palavras, r.ind.map(i => [i.nome, i.meta, i.un, i.sentido])]);
    return cached(sh, key, () => {
      const end = orderOfYm(ym), months = Array.from({ length: 12 }, (_, n) => ymOfOrder(end - 11 + n));
      const comp = months.map(m => raCompute(sh, a, m));
      const rows = r.ind.map(i => [i, raAutoKind(i)]).filter(([, k]) => k).map(([i, k]) => {
        const vals = comp.map(o => { const x = o[k]; if (!x || x.semTotal || !x.den) return null; return raCalc({ ...i, den: String(x.den), num: String(x.num), ant: "" }).res; });
        return { i, k, vals, ok: vals.map(v => v == null ? null : raCalc({ ...i, den: "1", num: String(v / (i.un === "%" ? 100 : 1)), ant: "" }).ok) };
      }).filter(x => x.vals.some(v => v != null));
      return { sh, months, rows };
    });
  }
  function raEvoHtml() {
    const ev = raEvolution(); if (!ev || !ev.rows.length) return "";
    return `<section class="panel"><div class="panel-head"><h2>Evolução dos indicadores</h2><span class="sub">${esc(raMonthShort(ev.months[0]))} a ${esc(raMonthShort(ev.months[11]))}, calculada pela planilha ${esc(ev.sh.name)}</span></div><div class="ra-body"><div class="raevo-grid">
      ${ev.rows.map((x, n) => { const ok = x.ok.filter(v => v != null), last = [...x.vals].reverse().find(v => v != null); return `<div class="raevo"><div class="raevo-h"><b>${esc(x.i.nome)}</b><span>último: ${raFmt(last, x.i.un)} · na meta em ${ok.filter(Boolean).length} de ${ok.length} meses</span></div><div class="raevo-c"><canvas data-raevo="${n}" role="img" aria-label="Evolução de ${esc(x.i.nome)}"></canvas></div></div>`; }).join("")}
    </div></div></section>`;
  }
  function drawRaEvo() {
    const ev = raEvolution(); if (!ev || typeof Chart === "undefined") return;
    const css = getComputedStyle(document.documentElement), col = v => css.getPropertyValue(v).trim();
    document.querySelectorAll("canvas[data-raevo]").forEach(cv => {
      const x = ev.rows[+cv.dataset.raevo]; if (!x) return;
      const meta = raCalc(x.i).meta;
      charts.push(new Chart(cv, { type: "line", data: { labels: ev.months.map(raMonthShort), datasets: [
        { label: "Resultado", data: x.vals, borderColor: col("--s1"), borderWidth: 2, tension: .25, spanGaps: true, pointRadius: 4, pointBackgroundColor: x.ok.map(o => o == null ? col("--muted") : o ? col("--good") : col("--bad")), pointBorderWidth: 0 },
        { label: "Meta", data: ev.months.map(() => meta), borderColor: col("--warn"), borderDash: [5, 4], borderWidth: 1.5, pointRadius: 0 } ] },
        options: { responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => `${c.dataset.label}: ${raFmt(c.raw, x.i.un)}` } } },
          scales: { x: { ticks: { color: col("--muted"), maxRotation: 0, autoSkip: true, font: { size: 10 } }, grid: { display: false } }, y: { suggestedMin: 0, suggestedMax: x.i.un === "%" ? 100 : undefined, ticks: { color: col("--muted"), font: { size: 10 }, callback: v => x.i.un === "%" ? v + "%" : v }, grid: { color: col("--grid") } } } } }));
    });
  }
  // Pelo chat: "evolução dos indicadores"
  function qEvolucaoInd(raw) {
    if (DEMO) return false;
    const n = norm(raw);
    if (!/\b(evolu\w*|historico|tendencia)\b.*\bindicador|\bindicadores\b.*\b(ultimos|12 meses|historico|evolu)/.test(n)) return false;
    const ev = raEvolution();
    if (!ev || !ev.rows.length) { say("Para ver a evolução, importe a planilha de O.S. e confira as colunas em <b>Relatório</b> → Preencher automaticamente.", "bot", "err"); return true; }
    const ms = ev.months.slice(-6), off = 6;
    say(`<b>Evolução dos indicadores</b> (${esc(raMonthShort(ms[0]))} a ${esc(raMonthShort(ms[5]))})${qTable(["Indicador", ...ms.map(raMonthShort)], ev.rows.map(x => [x.i.nome, ...ms.map((_, j) => { const v = x.vals[off + j], o = x.ok[off + j]; return v == null ? "—" : `${raFmt(v, x.i.un)} ${o ? "✅" : "❌"}`; })]), [1, 2, 3, 4, 5, 6])}<div class="q-crit">✅ na meta · ❌ fora da meta · os 12 meses ficam em <b>Relatório</b> → Evolução dos indicadores.</div>`);
    return true;
  }
