  /* =====================================================================
     Mais coisas sem IA: continuar a pergunta anterior ("e em setembro?"), comparar meses,
     indicadores da engenharia clínica, tempo médio entre datas (reparo, atendimento),
     preencher o relatório pelo chat. Tudo por regras, sem internet.
     ===================================================================== */
  let lastQ = null;   // última pergunta respondida (para "e em setembro?")
  let lastSaid = "";  // o que a pessoa escreveu, antes das trocas do dicionário
  const Q_MORE_WORDS = "tempo medio mediana reparo atendimento resposta conserto solucao resolver resolvido leva levam levou demora demorou demoram mttr mtta mtbf evolucao tendencia historico comparar compare compara comparacao comparativo versus contra indicador indicadores taxa cumprimento aderencia sla reincidencia disponibilidade indisponibilidade relatorio preencher preencha agora";
  Q_MORE_WORDS.split(" ").forEach(w => Q_FILLER.add(sing(w)));
  const ymOfOrder = o => `${Math.floor(o / 12)}-${pad2(o % 12 + 1)}`;
  const orderOfYm = ym => { const [y, m] = ym.split("-").map(Number); return y * 12 + m - 1; };
  const curOrder = () => TODAY.getFullYear() * 12 + TODAY.getMonth();
  // "outubro", "outubro de 2026", "out/26", "10/2026" -> "2026-10" (sem ano: o mais recente que já passou)
  function ymIn(n, sh) {
    let m = n.match(new RegExp(`\\b(${MES_FULL.join("|")}|${MES_NOMES.join("|")})\\b(?:\\s*(?:de|\\/)\\s*(\\d{2,4}))?`));
    let mi, y;
    if (m) { mi = MES_FULL.indexOf(m[1]); if (mi < 0) mi = MES_NOMES.indexOf(m[1]); y = m[2] ? +m[2] : null; }
    else if ((m = n.match(/\b(\d{1,2})\/(\d{4})\b/))) { mi = +m[1] - 1; y = +m[2]; }
    else if (/\b(mes passado|ultimo mes)\b/.test(n)) { const d = new Date(TODAY.getFullYear(), TODAY.getMonth() - 1, 1); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`; }
    else if (/\b(este mes|mes atual|neste mes)\b/.test(n)) return `${TODAY.getFullYear()}-${pad2(TODAY.getMonth() + 1)}`;
    else return null;
    if (mi < 0 || mi > 11) return null;
    if (y != null && y < 100) y += 2000;
    if (y == null) {
      const P = sh && periodInfo(sh), ks = P ? P.keys.filter(k => k.order < 1e6 && k.order % 12 === mi) : [];
      y = ks.length ? Math.floor(ks[ks.length - 1].order / 12) : (mi <= TODAY.getMonth() ? TODAY.getFullYear() : TODAY.getFullYear() - 1);
    }
    return `${y}-${pad2(mi + 1)}`;
  }

  // ---------- "e em setembro?", "e na UTI?", "e as preventivas?", "e por setor?" ----------
  function qFollow(raw, sh) {
    if (!lastQ || lastQ.sh !== sh || Date.now() - lastQ.t > 30 * 60e3) return false;
    const n = norm(raw).replace(/[?!.]+\s*$/, "").trim();
    const m = n.match(/^(?:e|agora|mas|so que|e se for|e quanto a[os]?|e sobre|e para|e pra)\s+(.+)$/); if (!m) return false;
    const rest = m[1];
    if (qUnknown(sh, rest).length) return false;
    const p = qParse(sh, rest), b = lastQ.q;
    if (p.badMonth) return localAsk(raw, sh, { ...b, badMonth: p.badMonth });
    const q = { ...b, filters: b.filters.map(f => ({ ...f })), raw: rest, rangeKeys: null, painelPeriod: false };
    let changed = false;
    if (p.range) { q.range = p.range; changed = true; }
    if (/\b(todo o periodo|todos os meses|no total|no geral|tudo)\b/.test(rest)) { q.range = null; changed = true; }
    for (const f of p.filters) { q.filters = q.filters.filter(x => x.c !== f.c); q.filters.push(f); changed = true; }
    if (p.group != null && p.mode === "group") { q.group = p.group; q.byMonth = p.byMonth; q.mode = "group"; q.rank = p.rank; q.filters = q.filters.filter(f => f.c !== p.group); changed = true; }
    if (p.vcols.length) { q.vcols = p.vcols; q.agg = p.agg; changed = true; }
    if (!changed) return false;
    return localAsk(raw, sh, q);
  }

  // ---------- "compare setembro com outubro", "outubro x setembro por setor" ----------
  function qCompare(raw, sh) {
    const n = norm(raw).replace(/[?!.]+\s*$/, "");
    if (!/\b(compar\w*|versus|vs|contra)\b|\sx\s/.test(n)) return false;
    const P = periodInfo(sh); if (!P) return false;
    const found = (n.match(MONTH_RE()) || []).map(s => monthsIn(sh, norm(s).replace(/^(em|de|do|no|durante|entre|a|ate|e|com)\s+/, ""))).filter(r => r && typeof r === "object");
    const keys = [...new Map(found.map(r => [r.from, r])).values()];
    if (keys.length < 2) return false;
    const o = k => P.keys.find(x => x.key === k).order;
    const [A, B] = keys.slice(0, 2).sort((a, b) => o(a.from) - o(b.from));
    const text = stripMonths(n).replace(/\b(compar\w*|versus|vs|contra|com|e)\b|\sx\s/g, " ").replace(/\s+/g, " ").trim();
    const q = text ? qParse(sh, text) : { sh, filters: [], range: null, group: null, mode: "scalar", agg: "count", vcols: [] };
    if (text && qUnknown(sh, text).length) return false;
    q.sh = sh;
    if (q.group == null) { const fc = filterCols(sh).filter(c => !q.filters.some(f => f.c === c)), nm = c => norm(sh.columns[c]); const g = fc.find(c => /tipo/.test(nm(c))) ?? fc.find(c => /setor|local|area/.test(nm(c))) ?? fc[0]; if (g != null) { q.group = g; q.byMonth = false; } }
    const run = r => qRows({ ...q, range: r });
    const ra = run(A), rb = run(B), va = qMeasure(q, ra), vb = qMeasure(q, rb);
    const delta = (a, b) => a ? `${b > a ? "▲" : b < a ? "▼" : "="} ${nfNum.format(Math.abs(Math.round((b - a) / a * 1000) / 10))}%` : b ? "novo" : "—";
    const cl = countLabel(sh) === "O.S." ? "O.S." : "registros";
    const what = q.agg === "count" || !q.vcols.length ? cl : qWhat(q);
    let table = "";
    if (q.group != null) {
      const ga = new Map(qGroups({ ...q, rank: 0, byMonth: false }, ra).map(x => [x[0], x[1]])), gb = new Map(qGroups({ ...q, rank: 0, byMonth: false }, rb).map(x => [x[0], x[1]]));
      const ks = [...new Set([...ga.keys(), ...gb.keys()])].sort((x, y) => (gb.get(y) || 0) - (gb.get(x) || 0)).slice(0, 15);
      table = qTable([sh.columns[q.group], A.from, B.from, "Variação"], ks.map(k => [k, qFmt(q, ga.get(k) || 0), qFmt(q, gb.get(k) || 0), delta(ga.get(k) || 0, gb.get(k) || 0)]), [1, 2, 3]);
    }
    const crit = q.filters.map(f => f.txt);
    say(`<b>${esc(A.from)} → ${esc(B.from)}</b>: ${qFmt(q, va)} → <b>${qFmt(q, vb)}</b> ${esc(what)} (${delta(va, vb)}).${table}${crit.length ? `<div class="q-crit">Considerei: ${crit.map(esc).join(" · ")}</div>` : ""}`);
    return true;
  }

  // ---------- Tempo médio entre datas: "tempo médio de reparo por setor", "tempo de atendimento das corretivas" ----------
  const fmtHoras = h => h < 48 ? `${nfNum.format(Math.round(h * 10) / 10)} h` : `${nfNum.format(Math.round(h / 24 * 10) / 10)} dias`;
  function qTempo(raw, sh) {
    const said = norm(lastSaid || raw), n = norm(raw).replace(/[?!.]+\s*$/, "");
    if (!/\b(tempo|mttr|mtta|demor\w*|quanto tempo|leva[m]? (quanto|para)|levou)\b/.test(said)) return false;
    const C = raDetect(sh); if (C.abertura == null) return false;
    const toAt = /\b(atendimento|resposta|mtta|chegada|atender|primeiro atendimento)\b/.test(said);
    const end = toAt ? (C.atendimento ?? null) : (C.fechamento ?? null);
    // Sem as duas datas, uma coluna numérica de horas ("Horas") responde melhor pela pergunta comum
    if (end == null) return false;
    if (!/\b(reparo|atendimento|resposta|fechamento|conserto|solucao|resolver|mttr|mtta|fechar|concluir|corretiv)\w*/.test(said) && qTimeCol(sh) != null) return false;
    const text = n.replace(/\b(qual|quais|o|a|e|eh|foi|tempo|medio|media|de|do|da|das|dos|mttr|mtta|reparo|atendimento|resposta|fechamento|conserto|solucao|quanto|demora\w*|leva\w*|para|pra|fechar|resolver|concluir|atender)\b/g, " ").replace(/\s+/g, " ").trim();
    if (text && qUnknown(sh, text).length) return false;
    const q = text ? qParse(sh, text) : { sh, filters: [], range: null, group: null, mode: "scalar", agg: "count", vcols: [] };
    q.sh = sh;
    if (!q.range && painelRange(sh)) q.range = painelRange(sh);
    const rows = qRows(q), dur = r => { const a = raDate(sh.rows[r][C.abertura]), b = raDate(sh.rows[r][end]); return a && b && b >= a ? (b - a) / 36e5 : null; };
    const pairs = rows.map(r => [r, dur(r)]).filter(x => x[1] != null);
    const what = `Tempo médio de ${toAt ? "atendimento" : "reparo"} (${sh.columns[C.abertura]} → ${sh.columns[end]})`;
    const crit = [...q.filters.map(f => f.txt), ...(q.range ? [q.range === "last" ? "último mês" : q.range.from === q.range.to ? `mês ${q.range.from}` : `${q.range.from} a ${q.range.to}`] : [])];
    const critHtml = crit.length ? `<div class="q-crit">Considerei: ${crit.map(esc).join(" · ")}</div>` : "";
    if (!pairs.length) { say(`${esc(what)}: nenhuma O.S. com as duas datas preenchidas nesses critérios.${critHtml}`); return true; }
    const avg = xs => xs.reduce((s, x) => s + x, 0) / xs.length, med = xs => { const s = [...xs].sort((a, b) => a - b), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
    const hs = pairs.map(x => x[1]);
    let body = `${esc(what)}: <b>${fmtHoras(avg(hs))}</b> em ${nfNum.format(hs.length)} O.S. · mediana ${fmtHoras(med(hs))} · maior ${fmtHoras(Math.max(...hs))}`;
    if (q.group != null) {
      const g = new Map(); pairs.forEach(([r, h]) => { const k = qGroupKey(q, r); (g.get(k) || g.set(k, []).get(k)).push(h); });
      const list = [...g].map(([k, xs]) => [k, avg(xs), xs.length]).sort((a, b) => q.byMonth ? 0 : b[1] - a[1]);
      body += qTable([q.byMonth ? "Mês" : sh.columns[q.group], "Tempo médio", "O.S."], list.slice(0, 15).map(([k, v, c]) => [k, fmtHoras(v), nfNum.format(c)]), [1, 2]);
    } else {
      const slow = pairs.sort((a, b) => b[1] - a[1]).slice(0, 5), cols = qListCols({ ...q, vcols: [] }).slice(0, 3);
      body += `<div class="q-crit">Mais demorados:</div>` + qTable([...cols.map(c => sh.columns[c]), "Tempo"], slow.map(([r, h]) => [...cols.map(c => String(sh.rows[r][c] ?? "").slice(0, 40)), fmtHoras(h)]), [cols.length]);
    }
    say(body + critHtml);
    return true;
  }

  // ---------- Indicadores da engenharia clínica (os mesmos do relatório), pelo chat ----------
  const IND_WORDS = [["prev", /preventiv/], ["cal", /calibra/], ["tse", /seguranca|eletric|\btse\b/], ["qt", /qualifica|termic/], ["ronda", /ronda/], ["sla", /\bsla\b|prazo|no tempo/], ["indisp", /indisponib/], ["disp", /\bdisponib/], ["reinc", /reincid/]];
  function qIndicadores(raw, sh) {
    if (DEMO) return false;
    const n = norm(raw).replace(/[?!.]+\s*$/, "");
    const asksAll = /\bindicador(es)?\b/.test(n), kinds = IND_WORDS.filter(([, re]) => re.test(n)).map(([k]) => k);
    const asksOne = /\b(taxa|cumprimento|aderencia|indice|percentual|\bsla\b|reincidencia|disponibilidade|indisponibilidade)\b/.test(n) && kinds.length;
    if (!asksAll && !asksOne) return false;
    const r = raEnsure(), a0 = { ...RA_AUTO_DEFAULT(), ...(r.auto || {}) };
    const osSheet = raDetect(sh).tipo != null && raDetect(sh).abertura != null ? sh : raBestSheet();
    if (!osSheet) { say("Para calcular os indicadores, importe a planilha de ordens de serviço exportada do sistema.", "bot", "err"); return true; }
    const a = a0.sheetId === osSheet.id && Object.keys(a0.cols || {}).length ? a0 : { ...a0, cols: raDetect(osSheet) };
    if (a.cols.tipo == null || a.cols.abertura == null) { say(`Não identifiquei as colunas de tipo e de abertura em <b>${esc(osSheet.name)}</b>. Ajuste em <b>Relatório</b> → Colunas identificadas.`, "bot", "err"); return true; }
    let ym = ymIn(n, osSheet), note = "";
    if (!ym) { const P = periodInfo(osSheet), ks = P ? P.keys.filter(k => k.order < 1e6) : []; let k = ks[ks.length - 1]; if (k && k.order >= curOrder() && ks.length > 1) { k = ks[ks.length - 2]; note = " (último mês completo)"; } ym = k ? ymOfOrder(k.order) : ymOfOrder(curOrder() - 1); }
    const cur = raCompute(osSheet, a, ym), ant = raCompute(osSheet, a, raPrevYm(ym));
    const list = r.ind.map(i => [i, raAutoKind(i)]).filter(([, k]) => k && (!kinds.length || asksAll && !asksOne || kinds.includes(k)));
    const rows = [], det = [];
    for (const [i, k] of list) {
      const o = cur[k], p = ant[k];
      if (!o) { rows.push([i.nome, "sem dados", "", "", "—"]); continue; }
      if (o.semTotal) { rows.push([i.nome, "falta o total de equipamentos", "", "", "—"]); continue; }
      const pa = p && !p.semTotal && p.den ? raCalc({ ...i, den: String(p.den), num: String(p.num) }).res : null;
      const c = raCalc({ ...i, den: String(o.den), num: String(o.num), ant: pa == null ? "" : String(pa) });
      rows.push([i.nome, `${raFmt(c.res, i.un)} (${nfRa.format(o.num)}/${nfRa.format(o.den)})`, raFmt(c.meta, i.un), pa == null ? "—" : raFmt(pa, i.un), c.ok == null ? "—" : c.ok ? "✅ na meta" : "❌ fora"]);
      if (list.length <= 2) { const L = o.pend || o.late || o.lista; if (L?.length) det.push(`<div class="q-crit">${esc(i.nome)}: ${esc((k === "indisp" ? L.slice(0, 8).map(([x, d]) => `${x} (${nfRa.format(Math.round(d * 10) / 10)} d)`) : L.slice(0, 8)).join("; "))}${L.length > 8 ? ` e mais ${L.length - 8}` : ""}</div>`); }
    }
    if (!rows.length) { say("Não encontrei esse indicador no relatório.", "bot", "err"); return true; }
    say(`<b>Indicadores de ${esc(raMonthName(ym))}</b>${note} · planilha ${esc(osSheet.name)}${qTable(["Indicador", "Resultado", "Meta", "Mês anterior", ""], rows, [1, 2, 3])}${det.join("")}<div class="q-crit">Mesmas regras do relatório (prazo da corretiva ${esc(String(a.slaHoras))} h, reincidência em ${esc(String(a.reincDias))} dias).</div><div class="q-acts"><button type="button" class="btn ghost" data-run="preencher relatório de ${esc(raMonthName(ym))}">Preencher o relatório de ${esc(raMonthName(ym))}</button></div>`);
    return true;
  }

  // ---------- "preencher relatório de outubro" ----------
  function qRelatorio(raw) {
    if (DEMO) return false;
    const n = norm(raw).replace(/[?!.]+\s*$/, "");
    const m = n.match(/^(?:preencher|preencha|gerar|gere|fazer|faca|montar|monte|calcular|calcule)\s+(?:o\s+)?relatorio(?:\s+de analise critica)?\s+(?:de|do mes de|do|da|referente a|para)\s+(.+)$/);
    if (!m) return false;
    const ym = ymIn(m[1], raBestSheet());
    if (!ym) { say(`Não entendi o mês. Exemplo: ${code("preencher relatório de outubro de 2026")}.`, "bot", "err"); return true; }
    const r = raEnsure(); r.mes = ym; r.periodo = raMonthName(ym);
    goto("relatorio"); raAutoFill();
    const st = $("#raStatus");
    say(st && st.innerHTML.trim() ? st.innerHTML : `Abri o relatório de <b>${esc(r.periodo)}</b>.`);
    return true;
  }
