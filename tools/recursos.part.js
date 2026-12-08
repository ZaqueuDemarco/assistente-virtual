  /* =====================================================================
     Mais recursos: meta e cor nos cartões, imprimir o painel, ficha do equipamento,
     resumo da semana e conferência dos dados (na importação e pelo chat).
     ===================================================================== */

  // ---------- Meta nos cartões ----------
  // Custo, tempo, abertas, atrasadas…: quanto menor, melhor. O resto: quanto maior, melhor.
  function cardLowBetter(sh, cd) {
    return (cd.col >= 0 && (/custo|despesa|tempo|duracao|atraso|falha|parada|mttr/.test(norm(sh.columns[cd.col] || "")) || isDur(sh, cd.col)))
      || /abert|atras|pendent|falha|parad|cancel|vencid|devol|reclama|corretiv/.test(norm(whereText(cd.where)));
  }
  // "95%", "no mínimo 90", "até 48 h", "menor que 10", "R$ 50.000" → { v, low }
  function parseGoal(text, sh, cd) {
    const t = norm(text || "").trim();
    if (!t || /^(nenhuma|sem meta|nao|-)$/.test(t)) return null;
    const m = String(text).match(/-?\d[\d.]*(?:,\d+)?/); if (!m) return undefined;
    let v = parseNum(m[0]); if (!Number.isFinite(v)) return undefined;
    if (/\bmil\b/.test(t)) v *= 1000;
    let low;
    if (/\b(ate|no maximo|maximo|max|menor|menos|abaixo|nao passar|limite|teto)\b|</.test(t)) low = true;
    else if (/\b(no minimo|minimo|min|pelo menos|maior|mais|acima|a partir)\b|>/.test(t)) low = false;
    else low = cardLowBetter(sh, cd);
    return { v, low };
  }
  function goalState(v, g) {
    if (!g || !Number.isFinite(v)) return null;
    const ok = g.low ? v <= g.v : v >= g.v;
    const gap = Math.abs(v - g.v) / (Math.abs(g.v) || 1);
    return ok ? "ok" : gap <= 0.1 ? "near" : "bad";
  }
  const GOAL_TXT = { ok: "✅ na meta", near: "⚠️ perto da meta", bad: "❌ fora da meta" };
  function goalLine(sh, cd, v) {
    const g = cd.goal, s = goalState(v, g); if (!s) return "";
    return `<div class="goal goal-${s}"><span>Meta ${g.low ? "≤" : "≥"} ${esc(cardFormat(sh, cd, g.v))}</span><b>${GOAL_TXT[s]}</b></div>`;
  }
  const goalClass = (sh, cd, v) => { const s = goalState(v, cd.goal); return s ? ` goal-${s}` : ""; };
  function goalHint(sh, d) {
    const el = $("#hMeta"); if (!el) return;
    const g = parseGoal(d.goalTxt, sh, d);
    if (g === undefined) { d.goal = null; el.className = "understood warn"; el.innerHTML = "Não entendi a meta. Escreva um número, ex.: 95%, até 48 h, no mínimo 30."; return; }
    d.goal = g;
    if (!g) { el.className = "understood"; el.innerHTML = ""; return; }
    const v = cardValue(sh, d, filteredRows(sh)), s = goalState(v, g);
    el.className = "understood ok";
    el.innerHTML = `Entendi: ${g.low ? "no máximo" : "no mínimo"} <b>${esc(cardFormat(sh, d, g.v))}</b> (${g.low ? "quanto menor, melhor" : "quanto maior, melhor"}). Hoje: ${esc(cardFormat(sh, d, v))} ${GOAL_TXT[s]}. <button type="button" class="linkbtn" data-goalflip>Inverter</button>`;
  }

  // ---------- Imprimir o painel (A4, fundo branco) ----------
  const PRINT_COLORS = ["#2a66d0", "#d0541f", "#12876a", "#ad7200", "#be3f77", "#5b6ee1", "#6b8e23", "#8a5a44"];
  function printChartImg(sh, c, rows) {
    if (!window.Chart) return null;
    const cp = withPeriod(sh, c);
    const { aggs, labels, isPeriod } = chartData(sh, c, cp.where || cp.range ? cardRows(sh, cp, rows) : rows);
    if (!labels.length) return null;
    const round = c.type === "doughnut", line = c.type === "line";
    const horizontal = (c.type === "rank" || c.type === "bar") && !isPeriod && (c.type === "rank" || labels.length > 5 || Math.max(...labels.map(l => String(l).length)) > 10);
    const money = c.values.every(v => v >= 0 && isMoney(sh, v)), dur = c.values.every(v => v >= 0 && isDur(sh, v));
    const fmt = v => money ? nfBRL.format(v) : dur ? fmtDur(v) : nfNum.format(Math.round(v * 100) / 100);
    const vals = round ? [aggs[0]] : aggs, single = vals.length === 1;
    const W = 520, H = horizontal ? Math.max(300, Math.min(620, 50 + labels.length * 26)) : 320;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H; cv.style.width = W + "px"; cv.style.height = H + "px";
    const ink = "#111a25", ink2 = "#364354", grid = "#e5e9ef";
    const bg = { id: "bg", beforeDraw(ch) { const x = ch.ctx; x.save(); x.fillStyle = "#fff"; x.fillRect(0, 0, ch.width, ch.height); x.restore(); } };
    const labelsPlug = { id: "pvl", afterDatasetsDraw(ch) {
      if (round || !single || line || labels.length > 20) return;
      const x = ch.ctx; x.save(); x.font = "600 13px Arial, sans-serif"; x.fillStyle = ink2;
      ch.getDatasetMeta(0).data.forEach((el, i) => { const v = ch.data.datasets[0].data[i]; const s = fmt(v); if (horizontal) { x.textAlign = "left"; x.textBaseline = "middle"; x.fillText(s, el.x + 6, el.y); } else { x.textAlign = "center"; x.textBaseline = "bottom"; x.fillText(s, el.x, el.y - 4); } });
      x.restore();
    } };
    let chart;
    try {
      chart = new Chart(cv, {
        type: round ? "doughnut" : line ? "line" : "bar",
        data: { labels: labels.map(l => String(l).length > 30 ? String(l).slice(0, 29) + "…" : l), datasets: vals.map((a, i) => ({
          label: c.split ? c.split.vals[i] : measureLabel(sh, c.values[i], c.agg),
          data: labels.map(l => a.get(l) || 0),
          backgroundColor: round ? labels.map((_, j) => PRINT_COLORS[j % PRINT_COLORS.length]) : line ? PRINT_COLORS[i] + "22" : PRINT_COLORS[i],
          borderColor: round ? "#fff" : PRINT_COLORS[i], borderWidth: round ? 2 : 2, borderRadius: line || round ? 0 : 4,
          pointRadius: line ? (labels.length > 24 ? 0 : 3) : 0, fill: line && single, tension: 0, maxBarThickness: 40,
        })) },
        plugins: [bg, labelsPlug],
        options: {
          responsive: false, animation: false, devicePixelRatio: 3, indexAxis: horizontal ? "y" : "x",
          layout: { padding: { right: horizontal ? 70 : 10, top: 18, left: 4, bottom: 4 } },
          cutout: round ? "58%" : undefined,
          plugins: { legend: { display: round || !single, position: round ? "right" : "top", labels: { color: ink2, font: { size: 12 }, boxWidth: 10, padding: 8 } }, tooltip: { enabled: false } },
          scales: round ? {} : (() => {
            const cat = { grid: { display: false }, ticks: { color: ink2, font: { size: 12 }, autoSkip: !horizontal, maxRotation: 0, callback(v) { const l = String(this.getLabelForValue(v)); return l.length > 18 ? l.slice(0, 17) + "…" : l; } } };
            const val = { beginAtZero: true, grid: { color: grid }, ticks: { color: "#627083", font: { size: 11 }, maxTicksLimit: 6 } };
            return horizontal ? { x: val, y: cat } : { x: cat, y: val };
          })(),
        },
      });
      // Sem animação o desenho é imediato; a imagem sai já pronta.
      const url = cv.toDataURL("image/png");
      return { url, h: H };
    } catch (e) { console.warn(e); return null; }
    finally { try { chart?.destroy(); } catch {} }
  }
  function painelPrint() {
    const sh = sheet(); if (!sh) return;
    const rows = filteredRows(sh), now = new Date();
    const fl = filterConds(sh).length || state.filter.q || state.filter.from || state.filter.to ? filterLabel(sh) : "";
    const cards = cardsFor(sh).filter(cd => cd.kind !== "tasks").map(cd => withPeriod(sh, cd));
    const cardRowsHtml = cards.map(cd => {
      const v = cardValue(sh, cd, rows), dl = cd.col >= 0 && isPct(sh, cd.col) ? null : cardDelta(sh, cd, rows);
      let var_ = "—";
      if (dl && dl.a) { const p = (dl.b - dl.a) / Math.abs(dl.a) * 100; var_ = `${p >= 0 ? "▲" : "▼"} ${nfNum.format(Math.round(Math.abs(p) * 10) / 10)}% vs ${dl.label.split(" vs ")[1] || ""}`; }
      const s = goalState(v, cd.goal);
      return `<div class="pp-kpi${s ? " " + s : ""}"><span>${esc(cardTitle(sh, cd))}</span><b>${esc(cardFormat(sh, cd, v))}</b><small>${esc(var_)}</small>${s ? `<small class="pp-goal">Meta ${cd.goal.low ? "≤" : "≥"} ${esc(cardFormat(sh, cd, cd.goal.v))} · ${GOAL_TXT[s].replace(/^\S+\s/, "")}</small>` : ""}</div>`;
    }).join("");
    const A = attentionData(sh);
    const att = A ? A.items.map(x => `<div class="pp-kpi${(x.n ?? x.rows.length) ? (x.bad ? " bad" : " near") : " ok"}"><span>${esc(x.t)}</span><b>${nfNum.format(x.n ?? x.rows.length)}</b><small>${esc(x.d)}</small></div>`).join("") : "";
    const charts = state.charts.filter(c => c.sheetId === sh.id).map(c => { if (c.type === "heat") return `<figure class="pp-chart pp-wide"><figcaption>${esc(c.title)}<small>${esc(unitText(sh, c))}</small></figcaption>${heatHtml(sh, c, rows, "#2a66d0")}</figure>`; const img = printChartImg(sh, c, rows); return img ? `<figure class="pp-chart"><figcaption>${esc(c.title)}<small>${esc(unitText(sh, c))}</small></figcaption><img src="${img.url}" alt="${esc(c.title)}"></figure>` : ""; }).join("");
    let box = $("#raPrint"); if (!box) { box = document.createElement("div"); box.id = "raPrint"; document.body.appendChild(box); }
    box.innerHTML = `<div class="pp">
      <h1 class="rp-title">Painel · ${esc(sh.name)}</h1>
      <p class="rp-sub">${esc(now.toLocaleDateString("pt-BR", { dateStyle: "long" }))} · ${nfNum.format(rows.length)} ${countLabel(sh) === "O.S." ? "O.S." : "registros"}${fl ? ` · Filtros: ${esc(fl)}` : ""}</p>
      ${att ? `<h3>Atenção hoje</h3><div class="pp-kpis">${att}</div>` : ""}
      ${gaugePrintHtml(sh)}
      ${cardRowsHtml ? `<h3>Indicadores</h3><div class="pp-kpis">${cardRowsHtml}</div>` : ""}
      ${charts ? `<h3>Gráficos</h3><div class="pp-charts">${charts}</div>` : ""}
      <p class="pp-foot">Gerado pelo Assistente de Gestão em ${esc(now.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }))}.</p>
    </div>`;
    document.body.classList.add("ra-printing");
    setTimeout(() => {
      try { window.print(); toast("Na janela de impressão, escolha Salvar como PDF"); }
      catch { say("A impressão não está disponível aqui. Use <b>Apresentar</b> › Baixar PDF, ou abra o app no navegador.", "bot", "err"); }
    }, 60);
  }

  // ---------- Ficha do equipamento ----------
  function equipSheet() {
    const cur = sheet();
    if (cur) { const C = raDetect(cur); if (C.equip != null || C.nomeEquip != null) return cur; }
    const b = raBestSheet(); if (!b) return null;
    const C = raDetect(b); return C.equip != null || C.nomeEquip != null ? b : null;
  }
  function equipFind(sh, term) {
    const C = raDetect(sh), t = norm(term).replace(/^(n|no|numero|tag|patrimonio|pat)\.?\s*/, "").trim(); if (!t) return { C, list: [] };
    const keyCol = C.equip ?? C.nomeEquip, nameCol = C.nomeEquip ?? C.equip;
    const groups = new Map();
    sh.rows.forEach((r, i) => { const k = String(r[keyCol] ?? "").trim(); if (!k) return; (groups.get(k) || groups.set(k, { k, name: String(r[nameCol] ?? "").trim(), rows: [] }).get(k)).rows.push(i); });
    const all = [...groups.values()];
    const exact = all.filter(g => norm(g.k) === t || norm(g.k).replace(/^0+/, "") === t.replace(/^0+/, ""));
    if (exact.length) return { C, list: exact };
    const words = t.split(/\s+/).filter(Boolean);
    const hit = g => { const s = norm(`${g.k} ${g.name}`); return words.every(w => s.includes(w) || s.includes(sing(w))); };
    return { C, list: all.filter(hit).sort((a, b) => b.rows.length - a.rows.length) };
  }
  function equipCard(term) {
    const sh = equipSheet();
    if (!sh) return say("Para a ficha, preciso de uma planilha de O.S. com a coluna do equipamento (patrimônio, TAG ou nome).", "bot", "err");
    const { C, list } = equipFind(sh, term);
    if (!list.length) return say(`Não achei o equipamento “${esc(term)}” em <b>${esc(sh.name)}</b>. Tente o patrimônio, a TAG ou parte do nome.`, "bot", "err");
    if (list.length > 1 && !(list[0].rows.length && norm(list[0].k) === norm(term))) {
      const top = list.slice(0, 12);
      return say(`Achei ${nfNum.format(list.length)} equipamentos com “${esc(term)}”. Qual deles?<div class="q-acts">${top.map(g => `<button type="button" class="linkbtn" data-run="ficha ${esc(g.k)}">${esc(g.k)}${g.name && g.name !== g.k ? ` · ${esc(g.name.slice(0, 40))}` : ""} (${g.rows.length})</button>`).join("")}</div>${list.length > 12 ? `<small>Mostrando 12. Escreva mais do nome para achar.</small>` : ""}`);
    }
    const g = list[0], val = (i, k) => C[k] == null ? "" : sh.rows[i][C[k]];
    let corrRe; try { corrRe = new RegExp(state.ra?.auto?.palavras?.corr || "corretiv", "i"); } catch { corrRe = /corretiv/i; }
    const O = g.rows.map(i => {
      const sit = norm(val(i, "situacao")), ab = raDate(val(i, "abertura")), fe = raDate(val(i, "fechamento"));
      return { i, ab, fe, tipo: String(val(i, "tipo") || ""), corr: corrRe.test(norm(val(i, "tipo"))), prev: /preventiv/.test(norm(val(i, "tipo"))), cancel: /cancel/.test(sit), closed: !!fe || CLOSED_RE.test(sit) };
    }).filter(o => !o.cancel).sort((a, b) => (b.ab || 0) - (a.ab || 0));
    const corr = O.filter(o => o.corr), open = O.filter(o => !o.closed);
    const downs = corr.filter(o => o.ab && o.fe && o.fe >= o.ab).map(o => (o.fe - o.ab) / 36e5);
    const sum = downs.reduce((a, b) => a + b, 0);
    const cd = corr.filter(o => o.ab).map(o => o.ab).sort((a, b) => a - b);
    const mtbf = cd.length >= 2 ? (cd[cd.length - 1] - cd[0]) / 864e5 / (cd.length - 1) : null;
    const place = sh.columns.findIndex((c, i) => Q_PLACE.test(norm(c)) && !numericCols(sh).includes(i));
    const most = col => { const m = new Map(); g.rows.forEach(i => { const v = String(sh.rows[i][col] ?? "").trim(); if (v) m.set(v, (m.get(v) || 0) + 1); }); return [...m].sort((a, b) => b[1] - a[1])[0]?.[0] || ""; };
    const extra = [["Setor", place], ["Fabricante", sh.columns.findIndex(c => /fabricante|marca/.test(norm(c)))], ["Modelo", sh.columns.findIndex(c => /^modelo/.test(norm(c)))]]
      .filter(([, c]) => c >= 0 && c !== C.nomeEquip && c !== C.equip).map(([l, c]) => [l, most(c)]).filter(x => x[1]);
    const money = sh.columns.findIndex((c, i) => isMoney(sh, i) && /custo|valor|total|gasto|preco/.test(norm(c)));
    const cost = money >= 0 ? g.rows.reduce((s, i) => s + (Number(cellValue(sh, i, money).v) || 0), 0) : null;
    const dates = O.filter(o => o.ab).map(o => o.ab);
    const stats = [
      ["O.S. no total", nfNum.format(O.length)],
      ["Corretivas", nfNum.format(corr.length)],
      ["Preventivas", nfNum.format(O.filter(o => o.prev).length)],
      ["Abertas agora", nfNum.format(open.length)],
      ...(downs.length ? [["Tempo parado (corretivas)", fmtDur(sum)], ["Tempo médio para consertar", fmtDur(sum / downs.length)]] : []),
      ...(mtbf != null ? [["Tempo médio entre falhas", `${nfNum.format(Math.round(mtbf))} dias`]] : []),
      ...(cost != null && cost ? [[`${sh.columns[money]} (soma)`, nfBRL.format(cost)]] : []),
      ...(dates.length ? [["Período", `${fmtDMY(new Date(Math.min(...dates)))} a ${fmtDMY(new Date(Math.max(...dates)))}`]] : []),
    ];
    const desc = sh.columns.findIndex((c, i) => /defeito|problema|descri|servico execut|solucao|ocorrencia/.test(norm(c)) && i !== C.nomeEquip && i !== C.tipo);
    const cols = [C.abertura, C.os, C.tipo, C.situacao, desc >= 0 ? desc : null].filter((c, n, a) => c != null && c >= 0 && a.indexOf(c) === n);
    const id = "q" + ++qSeq;
    qCache.set(id, { sh, fixedRows: O.map(o => o.i), filters: [], vcols: [], agg: "count", mode: "list" });
    openAssist();
    say(`<div class="ficha"><b class="ficha-t">🩺 Ficha · ${esc(g.name && g.name !== g.k ? `${g.name} (${g.k})` : g.k)}</b>${extra.length ? `<div class="q-crit">${extra.map(([l, v]) => `${esc(l)}: <b>${esc(v)}</b>`).join(" · ")}</div>` : ""}
      <dl class="ficha-dl">${stats.map(([l, v]) => `<dt>${esc(l)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
      ${open.length ? `<div class="q-crit">⚠️ ${open.length === 1 ? "1 O.S. aberta" : `${open.length} O.S. abertas`}${open[0].ab ? `, a mais antiga desde ${fmtDMY(open[open.length - 1].ab)}` : ""}.</div>` : ""}
      <b>Últimas O.S.</b>${qTable(cols.map(c => sh.columns[c]), O.slice(0, 10).map(o => cols.map(c => String(sh.rows[o.i][c] ?? "").slice(0, 50))))}${O.length > 10 ? `<small>e mais ${O.length - 10}.</small>` : ""}
      <div class="q-acts"><button type="button" class="linkbtn" data-q="${id}" data-qa="linhas">Ver todas</button><button type="button" class="linkbtn" data-q="${id}" data-qa="excel">Excel</button></div></div>`);
  }
  async function equipAsk() {
    const t = await askText({ title: "Ficha do equipamento", label: "Patrimônio, TAG ou nome", placeholder: "ex.: 10234 ou monitor multiparamétrico", okLabel: "Abrir ficha" });
    if (t) { say(esc(`ficha ${t}`), "user"); equipCard(t); }
  }
  function qFicha(raw) {
    const m = norm(raw).match(/^(?:abrir |ver |mostrar )?(?:a )?(?:ficha|historico|prontuario)(?: completa)?(?: d[oa]s?)?(?: equipamento| patrimonio| tag| ativo| aparelho)?(?:\s+(.+))?$/);
    if (!m) return false;
    if (/^(de |das? |dos? )?(os\b|o s\b|ordens|planilha|dados|indicadores|importac|manutenc|corretiv|preventiv|chamados|servicos|setor|mes|semana)/.test(m[1] || "")) return false;
    if (!m[1]) { equipAsk(); return true; }
    const orig = raw.trim().split(/\s+/), skip = norm(raw).split(/\s+/).length - m[1].split(/\s+/).length;
    const term = orig.slice(skip).join(" ") || m[1];
    // "histórico de…" só vira ficha quando o texto é mesmo um equipamento; senão segue para as outras perguntas.
    if (!/^(?:abrir |ver |mostrar )?(?:a )?ficha/.test(norm(raw))) { const es = equipSheet(); if (!es || !equipFind(es, term).list.length) return false; }
    equipCard(term); return true;
  }

  // ---------- Resumo da semana ----------
  const weekKey = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return fmtDMY(x); };
  function weekData(sh) {
    if (!sh || DEMO) return null;
    const C = raDetect(sh); if (C.abertura == null) return null;
    const val = (r, k) => C[k] == null ? "" : r[C[k]];
    const R = sh.rows.map((r, i) => ({ i, ab: raDate(val(r, "abertura")), fe: raDate(val(r, "fechamento")), sit: norm(val(r, "situacao")), tipo: norm(val(r, "tipo")), eq: String(val(r, "equip") || val(r, "nomeEquip") || "").trim(), eqName: String(val(r, "nomeEquip") || "").trim() })).filter(x => !/cancel/.test(x.sit));
    const last = Math.max(...R.map(x => x.ab ? +x.ab : 0)); if (!last) return null;
    // Termina hoje; se a planilha é antiga, termina no último dia com O.S.
    const end = new Date(Math.min(+TODAY, last)); end.setHours(0, 0, 0, 0);
    const d0 = new Date(end); d0.setDate(d0.getDate() - 6);
    const p0 = new Date(d0); p0.setDate(p0.getDate() - 7);
    const end1 = new Date(end); end1.setDate(end1.getDate() + 1);
    const inW = (d, a, b) => d && d >= a && d < b;
    const opened = R.filter(x => inW(x.ab, d0, end1)), before = R.filter(x => inW(x.ab, p0, d0));
    const closed = C.fechamento != null ? R.filter(x => inW(x.fe, d0, end1)) : null;
    const closedB = C.fechamento != null ? R.filter(x => inW(x.fe, p0, d0)) : null;
    const corr = C.tipo != null ? opened.filter(x => /corretiv/.test(x.tipo)) : null;
    const place = sh.columns.findIndex((c, i) => Q_PLACE.test(norm(c)) && !numericCols(sh).includes(i));
    const top = (list, f) => { const m = new Map(); list.forEach(x => { const k = f(x); if (k) m.set(k, (m.get(k) || 0) + 1); }); return [...m].sort((a, b) => b[1] - a[1])[0] || null; };
    const topPlace = place >= 0 ? top(opened, x => String(sh.rows[x.i][place] ?? "").trim()) : null;
    const topEq = top(corr || opened, x => x.eq);
    const eqName = topEq ? (corr || opened).find(x => x.eq === topEq[0])?.eqName : "";
    const A = attentionData(sh), late = A?.items.find(x => x.k === "atrasadas"), stop = A?.items.find(x => x.k === "paradas");
    const openNow = R.filter(x => !x.fe && !CLOSED_RE.test(x.sit)).length;
    return { sh, C, d0, end, old: end < TODAY, opened, before, closed, closedB, corr, topPlace, placeName: place >= 0 ? sh.columns[place] : "", topEq: topEq && topEq[1] >= 2 ? topEq : null, eqName, late: late?.rows.length ?? null, stop: stop?.rows.length ?? null, openNow };
  }
  const weekVar = (a, b) => !b ? "" : (() => { const p = (a - b) / b * 100; return ` (${p > 0 ? "▲" : p < 0 ? "▼" : "="} ${nfNum.format(Math.round(Math.abs(p)))}% sobre a semana anterior)`; })();
  function weeklyHtml(sh) {
    if (!sh || state.weekSeen === weekKey(TODAY)) return "";
    const W = weekData(sh); if (!W || !W.opened.length && !(W.closed || []).length) return "";
    const bits = [`<b>${nfNum.format(W.opened.length)}</b> O.S. abertas`, W.closed ? `<b>${nfNum.format(W.closed.length)}</b> fechadas` : "", W.late != null ? `<b>${nfNum.format(W.late)}</b> atrasadas` : ""].filter(Boolean);
    return `<div class="weekly" role="note"><span>📅 <b>Resumo da semana</b> (${fmtDMY(W.d0).slice(0, 5)} a ${fmtDMY(W.end).slice(0, 5)}): ${bits.join(", ")}.</span><span class="row nowrap"><button type="button" class="btn" data-week="show">Ver resumo</button><button type="button" class="icon-btn" data-week="hide" aria-label="Fechar o resumo da semana" title="Fechar">${ICONS.x}</button></span></div>`;
  }
  function weeklyShow() {
    const sh = sheet(), W = weekData(sh) || weekData(raBestSheet());
    if (!W) return say("Para o resumo da semana, preciso de uma planilha de O.S. com a data de abertura.", "bot", "err");
    state.weekSeen = weekKey(TODAY); save();
    const L = [];
    L.push(`<b>${nfNum.format(W.opened.length)}</b> O.S. abertas${weekVar(W.opened.length, W.before.length)}${W.corr ? `, sendo <b>${nfNum.format(W.corr.length)}</b> corretivas` : ""}.`);
    if (W.closed) L.push(`<b>${nfNum.format(W.closed.length)}</b> O.S. fechadas${weekVar(W.closed.length, W.closedB.length)}.${W.closed.length > W.opened.length ? " Fechou mais do que abriu 👍" : W.closed.length < W.opened.length ? " Abriu mais do que fechou: a fila cresceu." : ""}`);
    L.push(`Abertas agora: <b>${nfNum.format(W.openNow)}</b>${W.late != null ? `, das quais <b>${nfNum.format(W.late)}</b> atrasadas` : ""}${W.stop ? ` e <b>${nfNum.format(W.stop)}</b> corretivas paradas há mais de ${raNum(state.ra?.auto?.slaHoras) ?? 48} h` : ""}.`);
    if (W.topPlace) L.push(`${esc(W.placeName)} com mais aberturas: <b>${esc(W.topPlace[0])}</b> (${nfNum.format(W.topPlace[1])}).`);
    if (W.topEq) L.push(`Equipamento que mais pediu ${W.corr ? "conserto" : "atendimento"}: <b>${esc(W.eqName && W.eqName !== W.topEq[0] ? `${W.eqName} (${W.topEq[0]})` : W.topEq[0])}</b>: ${nfNum.format(W.topEq[1])} O.S.. <button type="button" class="linkbtn" data-run="ficha ${esc(W.topEq[0])}">Ver ficha</button>`);
    openAssist();
    say(`<b>📅 Resumo da semana</b> · ${fmtDMY(W.d0)} a ${fmtDMY(W.end)} <span class="q-crit">(${esc(W.sh.name)}${W.old ? ", última semana com O.S. na planilha" : ""})</span><ul class="week-list">${L.map(x => `<li>${x}</li>`).join("")}</ul>`);
    render();
  }
  const qSemana = raw => /^(o |ver |mostrar )?(resumo|balanco|fechamento) (da |desta |dessa |de )?semana$|^como foi (a|esta|essa) semana\??$|^semana$/.test(norm(raw)) ? (weeklyShow(), true) : false;

  // ---------- Conferência dos dados ----------
  // Funciona com a planilha já criada ou com a prévia da importação ({ columns, rows }).
  function dataCheck(sh) {
    const C = raDetect(sh), out = [], val = (r, k) => C[k] == null ? "" : r[C[k]];
    const ids = i => C.os != null ? String(sh.rows[i][C.os] ?? "").trim() : `linha ${i + 1}`;
    const add = (k, t, rows, bad) => { if (rows.length) out.push({ k, t, rows, bad, ex: [...new Set(rows.map(ids))].slice(0, 4) }); };
    if (C.os != null) {
      const seen = new Map(); sh.rows.forEach((r, i) => { const v = String(r[C.os] ?? "").trim(); if (v) (seen.get(v) || seen.set(v, []).get(v)).push(i); });
      const rep = [...seen.values()].filter(l => l.length > 1);
      add("osRep", `${nfNum.format(rep.length)} número(s) de O.S. repetido(s) (${nfNum.format(rep.flat().length)} linhas). Pode contar a mesma O.S. duas vezes.`, rep.flat(), true);
    }
    const tomorrow = new Date(TODAY); tomorrow.setDate(tomorrow.getDate() + 1);
    const R = sh.rows.map((r, i) => ({ i, ab: raDate(val(r, "abertura")), fe: raDate(val(r, "fechamento")), sit: norm(val(r, "situacao")), rawAb: String(val(r, "abertura") ?? "").trim() }));
    if (C.abertura != null) {
      add("semAb", `${sh.columns[C.abertura]} vazia ou não reconhecida em ${nfNum.format(R.filter(x => !x.ab).length)} linha(s). Elas ficam fora dos meses e indicadores.`, R.filter(x => !x.ab).map(x => x.i), false);
      add("futuro", `${sh.columns[C.abertura]} no futuro (depois de hoje) em ${nfNum.format(R.filter(x => x.ab && x.ab >= tomorrow).length)} linha(s).`, R.filter(x => x.ab && x.ab >= tomorrow).map(x => x.i), true);
    }
    const oldRows = [];
    sh.columns.forEach((_, c) => { if (![C.abertura, C.fechamento, C.prevista, C.atendimento].includes(c)) return; sh.rows.forEach((r, i) => { const d = raDate(r[c]); if (d && d.getFullYear() < 2000) oldRows.push(i); }); });
    add("antigo", `Data antes de 2000 em ${nfNum.format(new Set(oldRows).size)} linha(s). Pode ser erro de digitação.`, [...new Set(oldRows)], true);
    if (C.abertura != null && C.fechamento != null) {
      const inv = R.filter(x => x.ab && x.fe && x.fe < x.ab - 6e4);
      add("inv", `${sh.columns[C.fechamento]} antes de ${sh.columns[C.abertura]} em ${nfNum.format(inv.length)} linha(s). O tempo de atendimento sai errado.`, inv.map(x => x.i), true);
    }
    if (C.situacao != null && C.fechamento != null) {
      const fechSem = R.filter(x => CLOSED_RE.test(x.sit) && !/cancel/.test(x.sit) && !x.fe);
      add("fechSem", `${nfNum.format(fechSem.length)} O.S. fechada(s) sem ${sh.columns[C.fechamento]}. Ficam fora do tempo de atendimento.`, fechSem.map(x => x.i), false);
      const abComData = R.filter(x => /abert|andamento|pendent|aguard/.test(x.sit) && x.fe);
      add("abComData", `${nfNum.format(abComData.length)} O.S. com situação aberta mas com ${sh.columns[C.fechamento]} preenchida.`, abComData.map(x => x.i), false);
    }
    const money = sh.columns.map((_, c) => c).filter(c => sh.types ? sh.types[c] === "moeda" : false);
    const neg = []; money.forEach(c => sh.rows.forEach((r, i) => { const v = parseNum(r[c]); if (Number.isFinite(v) && v < 0) neg.push(i); }));
    add("neg", `Valor negativo em ${money.map(c => sh.columns[c]).join(", ")} em ${nfNum.format(new Set(neg).size)} linha(s).`, [...new Set(neg)], false);
    const emptyCols = sh.columns.map((c, i) => [c, i]).filter(([, i]) => sh.rows.length && sh.rows.every(r => String(r[i] ?? "").trim() === ""));
    if (emptyCols.length) out.push({ k: "vazias", t: `Coluna(s) sem nenhum valor: ${emptyCols.map(([c]) => c).join(", ")}.`, rows: [], bad: false, ex: [] });
    return { C, items: out };
  }
  function checkHtml(res, prev) {
    const D = dataCheck({ columns: res.columns, rows: (res.pre || res).rows, types: res.types });
    if (prev && prev.rows.length >= 20 && res.rows.length < prev.rows.length * 0.7) D.items.unshift({ k: "menos", t: `A planilha nova tem ${nfNum.format(res.rows.length)} linhas; a atual tem ${nfNum.format(prev.rows.length)}. Confira se exportou o período inteiro.`, rows: [], bad: true, ex: [] });
    if (!D.items.length) return `<div class="chk ok"><b>✅ Conferência</b><span>Nada estranho nas datas, nos números de O.S. e nas situações.</span></div>`;
    const canDedup = D.items.some(x => x.k === "osRep");
    return `<div class="chk"><b>🔎 Conferência: ${D.items.length === 1 ? "1 ponto" : `${D.items.length} pontos`} para olhar</b><ul>${D.items.map(x => `<li class="${x.bad ? "bad" : "warn"}">${esc(x.t)}${x.k === "osRep" && res.dupsOS ? " <b>Corrigido abaixo.</b>" : ""}${x.ex.length ? ` <small>Ex.: ${x.ex.map(esc).join(", ")}</small>` : ""}</li>`).join("")}</ul>
      ${canDedup ? `<label class="chk-opt"><input type="checkbox" id="optDedupOS" ${imp.opts.dedupOS ? "checked" : ""}> Manter só a última linha de cada O.S. repetida</label>` : ""}<small>Os dados entram como estão; é só um aviso para você conferir no sistema.</small></div>`;
  }
  // "Manter só a última de cada O.S.": aplicado na prévia antes de criar a planilha.
  function dedupOS(res) {
    if (!imp.opts.dedupOS) return res;
    const C = raDetect({ columns: res.columns, rows: res.rows }); if (C.os == null) return res;
    const last = new Map(); res.rows.forEach((r, i) => { const v = String(r[C.os] ?? "").trim(); if (v) last.set(v, i); });
    const rows = res.rows.filter((r, i) => { const v = String(r[C.os] ?? "").trim(); return !v || last.get(v) === i; });
    return { ...res, rows, dupsOS: res.rows.length - rows.length, pre: res };
  }
  function qConferir(raw) {
    if (!/^(conferir|verificar|checar|validar|revisar|auditar)( (a|os|as))? ?(planilha|dados|importacao|datas|os|o s)?$|^conferencia( dos dados| da planilha)?$/.test(norm(raw))) return false;
    const sh = sheet(); if (!sh) { say("Importe uma planilha primeiro.", "bot", "err"); return true; }
    const D = dataCheck(sh);
    if (!D.items.length) { say(`✅ Conferi <b>${esc(sh.name)}</b> (${nfNum.format(sh.rows.length)} linhas): nada estranho nas datas, nos números de O.S. e nas situações.`); return true; }
    const acts = D.items.filter(x => x.rows.length).map(x => { const id = "q" + ++qSeq; qCache.set(id, { sh, fixedRows: x.rows, filters: [], vcols: [], agg: "count", mode: "list" }); return [x, id]; });
    say(`🔎 Conferi <b>${esc(sh.name)}</b> (${nfNum.format(sh.rows.length)} linhas). Pontos para olhar:<ul class="week-list">${D.items.map(x => { const a = acts.find(y => y[0] === x); return `<li>${x.bad ? "❗" : "⚠️"} ${esc(x.t)}${a ? ` <button type="button" class="linkbtn" data-q="${a[1]}" data-qa="linhas">Ver</button> <button type="button" class="linkbtn" data-q="${a[1]}" data-qa="excel">Excel</button>` : ""}</li>`; }).join("")}</ul><div class="q-crit">Corrija no sistema e importe de novo; aqui eu só aponto.</div>`);
    return true;
  }

  // ---------- Tema claro / escuro / igual ao aparelho (vale só neste aparelho) ----------
  const TEMA_KEY = "assistente-tema";
  function temaPref() { try { return localStorage.getItem(TEMA_KEY) || "escuro"; } catch { return "escuro"; } }
  const isLight = () => document.documentElement.dataset.theme === "light";
  function updateTemaBtn() {
    document.querySelectorAll(".tema-btn").forEach(b => { const l = isLight(); b.textContent = b.classList.contains("icon-btn") ? (l ? "🌙" : "☀️") : (l ? "🌙 Tema escuro" : "☀️ Tema claro"); b.title = l ? "Usar o tema escuro" : "Usar o tema claro"; });
    document.querySelectorAll("[data-tema]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tema === temaPref())));
  }
  function applyTema(pref) {
    if (pref) try { localStorage.setItem(TEMA_KEY, pref); } catch {}
    const p = pref || temaPref(), l = p === "claro" || (p === "auto" && matchMedia("(prefers-color-scheme: light)").matches);
    const was = document.documentElement.dataset.theme;
    document.documentElement.dataset.theme = l ? "light" : "dark";
    updateTemaBtn();
    if (was !== document.documentElement.dataset.theme && typeof render === "function" && chatReady) render(); // redesenha os gráficos com as cores novas
  }
  try { matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => { if (temaPref() === "auto") applyTema(); }); } catch {}
