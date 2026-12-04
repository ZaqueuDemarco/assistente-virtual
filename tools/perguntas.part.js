  /* =====================================================================
     Perguntas sem IA: as perguntas mais comuns sobre os dados são entendidas só com regras,
     sem internet e sem chave: "quantas corretivas a UTI teve em outubro?", "qual setor gastou mais?",
     "quais peças estão abaixo do estoque mínimo?", "quais contratos vencem nos próximos 6 meses?".
     ===================================================================== */
  const Q_START = /^(e )?(quant[oa]s?|qual|quais|quem|onde|em (que|qual|quais)|que |(liste|listar|lista)\s+(?!(as\s+)?tarefas)|me (diga|diz|fala|conta|lista)|tem |teve|houve|existe|existem|ha )/;
  const Q_PERSON = /tecnico|responsavel|atendimento por|atendido por|executante|executor|solicitante|funcionario|colaborador|gestor|operador|mecanico|nome/;
  const Q_PLACE = /setor|local|area|predio|unidade|localizacao|departamento|bloco|ala/;
  const Q_STOP = new Set(["media", "medio", "total", "soma", "mais", "menos", "maior", "menor", "todos", "todas", "todo", "geral", "outros", "outro", "sim", "nao", "mes", "ano", "dia", "com", "sem", "por", "qual", "quais", "quanto", "quantos", "quantas", "teve", "tem"]);
  const qCache = new Map();
  // Palavras que não mudam o sentido da pergunta (verbos comuns, artigos, unidades...)
  const Q_FILLER = new Set(("e o a os as um uma uns umas de do da dos das no na nos nas em por para pra com sem cada que qual quais quem onde quando como quanto quanta quantos quantas me nos voce vc favor diga diz fala conta mostre mostra liste lista listar ver saber " +
    "ter tem teve tiveram tinha tinham ha houve existe existem foi foram sao eh esta estao estava estavam ficou ficaram fica ficam deu deram fez fizeram faz fazem gastou gastaram gastamos gasto gastos gasta gastei custou custaram custa custam trabalhou trabalharam trabalha fizemos tivemos abriu abriram fechou fecharam " +
    "vencem vence vencer vencimento venceram venceu vencido vencida vencidos vencidas atrasado atrasada atrasados atrasadas atraso expirado expirada expirados expiradas prazo passou passaram ultrapassou ultrapassaram excedeu estourou superou abaixo acima superior inferior pelo minimo maximo partir " +
    "maior menor maiores menores mais menos melhor pior piores melhores lider top primeiro primeiros principais entre durante ate desde hoje ontem amanha semana semanas proximo proximos proxima proximas ultimo ultimos ultima ultimas passado passada atual este esta esse essa neste nesta nesse nessa " +
    "dia dias mes meses ano anos mensal total soma somar media medio medios valor valores numero quantidade qtd reais mil hora horas tempo ja ainda so apenas somente tambem aqui geral todos todas todo toda nao sim " +
    "item itens registro registros linha linhas os ordem ordens servico servicos chamado chamados vez vezes caso casos unidade unidades coisa coisas").split(" ").map(w => sing(w)));
  // Palavras da pergunta que eu não sei o que são (nem coluna, nem valor da planilha, nem palavra comum)
  function qKnown(sh) {
    return cached(sh, "qknown", () => {
      const set = new Set();
      const addAll = t => stemPhrase(t).split(" ").forEach(w => w && set.add(w));
      sh.columns.forEach((name, c) => { addAll(name); if (!numericCols(sh).includes(c) && !isDateCol(sh, c)) { const vals = new Set(sh.rows.map(r => String(r[c] ?? "")).filter(Boolean)); if (vals.size <= 3000) vals.forEach(addAll); } });
      addAll(sh.name); MES_FULL.forEach(addAll); MES_NOMES.forEach(addAll);
      return set;
    });
  }
  function qUnknown(sh, text) {
    const known = qKnown(sh);
    const words = norm(text).replace(/[^\w\s]/g, " ").split(/\s+/).filter(Boolean);
    return [...new Set(words.filter(w => {
      if (w.length < 3 || /\d/.test(w)) return false;
      const s = sing(w);
      if (Q_FILLER.has(s) || CHART_WORDS.has(w) || known.has(s)) return false;
      return !(s.length >= 5 && [...known].some(k => k.length >= 5 && (k.startsWith(s) || s.startsWith(k))));
    }))];
  }
  let qSeq = 0;
  const qNum = (s, mil) => { const v = parseNum(String(s).replace(/r\$\s*/, "")); return isNaN(v) ? NaN : mil ? v * 1000 : v; };
  const qNums = sh => numericCols(sh).filter(c => !isIdCol(sh, c));
  const qDates = sh => sh.columns.map((_, c) => c).filter(c => isDateCol(sh, c));
  // Coluna numérica mais provável para "gastou", "horas"...
  function qMoneyCols(sh) { return qNums(sh).filter(c => isMoney(sh, c)); }
  function qTimeCol(sh) { return qNums(sh).find(c => isDur(sh, c)) ?? qNums(sh).find(c => /hora|tempo|duracao/.test(norm(sh.columns[c]))); }

  // Valores das colunas de texto citados na pergunta, sem sobreposição (o valor mais longo ganha).
  // "corretivas" também acha "Manutenção Corretiva": uma palavra que só aparece em poucos valores da coluna.
  function qValues(sh, text, skipCols) {
    const raw = norm(text).replace(/[^\w\s]/g, " ").split(/\s+/).filter(Boolean), st = raw.map(sing);
    const nums = new Set(numericCols(sh)), hits = [];
    const colWords = new Set(sh.columns.flatMap(x => stemPhrase(x).split(" ")));
    sh.columns.forEach((name, c) => {
      if (nums.has(c) || isDateCol(sh, c) || skipCols.has(c)) return;
      const vals = [...new Set(sh.rows.map(r => String(r[c] ?? "").trim()).filter(Boolean))];
      if (vals.length > 3000) return;
      const cat = effType(sh, c) === "categoria", nameSt = stemPhrase(name).split(" ");
      const byWord = new Map();
      vals.forEach(v => {
        const vs = stemPhrase(v).split(" ").filter(Boolean), j = vs.join(" ");
        if (cat && vals.length <= 60 && vs.length > 1) vs.forEach(w => { if (w.length >= 3) (byWord.get(w) || byWord.set(w, new Set()).get(w)).add(v); });
        if (j.length < 3 || (!cat && j.length < 4)) return;
        for (let i = 0; i + vs.length <= st.length; i++) {
          if (vs.some((s, k) => st[i + k] !== s)) continue;
          // "média", "total"... só valem como valor quando vêm depois do nome da coluna ("prioridade média")
          if (vs.length === 1 && Q_STOP.has(raw[i]) && !nameSt.includes(st[i - 1])) continue;
          hits.push({ c, vals: [v], i, len: vs.length + 0.5, neg: /^(nao|sem|exceto|menos)$/.test(raw[i - 1] || "") });
        }
      });
      st.forEach((w, i) => {
        const set = byWord.get(w);
        if (!set || set.size > 3 || set.size === vals.length || Q_STOP.has(raw[i]) || colWords.has(w)) return;
        hits.push({ c, vals: [...set], i, len: 1, neg: /^(nao|sem|exceto|menos)$/.test(raw[i - 1] || "") });
      });
    });
    hits.sort((a, b) => b.len - a.len || effType(sh, b.c).localeCompare(effType(sh, a.c)));
    const used = new Set(), out = [];
    for (const h of hits) {
      const span = Array.from({ length: Math.floor(h.len) }, (_, k) => h.i + k);
      if (span.some(i => used.has(i))) continue;
      span.forEach(i => used.add(i)); out.push(h);
    }
    return { hits: out, used };
  }

  // Lê a pergunta e devolve a consulta: filtros, período, agrupamento e medida.
  function qParse(sh, raw) {
    let n = norm(raw).replace(/[?!.;]+\s*$/, "").replace(/\s+/g, " ").trim();
    const q = { sh, raw, filters: [], range: null, group: null, rank: 0, top: 0, mode: "scalar", agg: "count", vcols: [], notes: [] };
    const nums = qNums(sh), dates = qDates(sh), P = periodInfo(sh);
    const colAt = (txt, pool) => { const f = chartColsIn(sh, txt); return pool ? f.find(c => pool.includes(c)) : f[0]; };
    const cut = re => { n = n.replace(re, " ").replace(/\s+/g, " ").trim(); };

    // 1) Datas relativas: "vencem nos próximos 6 meses", "vencidos", "atrasadas"
    const dateColFor = txt => colAt(txt, dates) ?? dates.find(c => /venc|fim|termino|validade|proxim|programad|prazo|entrega/.test(norm(sh.columns[c]))) ?? (P && isDateCol(sh, P.col) ? P.col : dates[0]);
    let m = n.match(/\b(?:n[oa]s?\s+)?proxim[oa]s?\s+(\d+)?\s*(dias?|semanas?|mes|meses|anos?)\b/);
    if (m && dates.length) {
      const k = +(m[1] || 1), u = m[2], end = new Date(TODAY);
      if (/^dia/.test(u)) end.setDate(end.getDate() + k); else if (/^semana/.test(u)) end.setDate(end.getDate() + 7 * k); else if (/^ano/.test(u)) end.setFullYear(end.getFullYear() + k); else end.setMonth(end.getMonth() + k);
      const c = dateColFor(n);
      q.filters.push({ c, op: "dbetween", v: [new Date(TODAY), end], txt: `${sh.columns[c]} entre ${fmtDMY(TODAY)} e ${fmtDMY(end)}` });
      cut(m[0]);
    }
    // 2) Comparação entre colunas: "abaixo do estoque mínimo", "realizado passou do orçado"
    m = n.match(/\b(?:(abaixo|menor(?:es)?|menos|inferior(?:es)?|acima|maior(?:es)?|superior(?:es)?)\s+(?:a\s+|ao\s+|que\s+(?:[oa]\s+)?|d[oa]s?\s+(?:que\s+)?(?:[oa]\s+)?)|(passou|passaram|ultrapass\w*|exced\w*|estour\w*|super\w*)\s+(?:d?[oa]s?\s+)?)(.+)$/);
    if (m) { const i = m.index; m = [m[0], m[1] || m[2], m[3]]; m.index = i; }
    if (m && !/^r?\$?\s*\d/.test(m[2])) {
      const b = colAt(m[2].split(/\s+/).slice(0, 4).join(" "), nums);
      if (b != null) {
        const before = n.slice(0, m.index);
        const pref = c => /quantidade|qtd|qtde|saldo|atual|realizado|executado|valor|gasto|consumo/.test(norm(sh.columns[c]));
        const a = chartColsIn(sh, before).find(c => nums.includes(c) && c !== b) ?? nums.find(c => c !== b && pref(c)) ?? nums.find(c => c !== b);
        if (a != null) {
          const lt = /^(abaixo|menor|menos|inferior)/.test(m[1]);
          q.filters.push({ c: a, op: lt ? "collt" : "colgt", v: b, txt: `${sh.columns[a]} ${lt ? "<" : ">"} ${sh.columns[b]}` });
          q.cmpCols = [a, b];
          n = (before + " " + m[2].split(/\s+/).slice(4).join(" ")).replace(/\s+(estao|esta|ficou|ficaram|que|com)\s*$/, "").trim();
        }
      }
    }
    // 3) Comparação com número: "custo acima de 1000", "mais de 5 horas", "pelo menos 3"
    const NUMCMP = /\b(acima de|maior(?:es)? (?:que|do que)|mais (?:de|que|do que)|superior(?:es)? a|pelo menos|no minimo|a partir de|abaixo de|menor(?:es)? (?:que|do que)|menos (?:de|que|do que)|inferior(?:es)? a|no maximo|ate)\s+(r\$\s*)?(\d[\d.,]*)\s*(mil\b)?\s*(reais|horas?|h\b|dias?|%|unidades?)?/;
    while ((m = n.match(NUMCMP))) {
      const v = qNum(m[3], m[4]); if (isNaN(v)) break;
      const before = n.slice(0, m.index), unit = m[5] || "";
      let c = chartColsIn(sh, before.split(/\s+/).slice(-4).join(" ")).find(x => nums.includes(x));
      if (c == null) c = m[2] || /reais/.test(unit) ? qMoneyCols(sh)[0] : /^h|hora/.test(unit) ? qTimeCol(sh) : chartColsIn(sh, n).find(x => nums.includes(x)) ?? (nums.length === 1 ? nums[0] : undefined);
      if (c == null) break;
      const ge = /^(acima|maior|mais|superior|pelo menos|no minimo|a partir)/.test(m[1]), strict = /^(acima|maior|mais|superior|abaixo|menor|menos|inferior)/.test(m[1]);
      const op = ge ? (strict ? ">" : ">=") : (strict ? "<" : "<=");
      q.filters.push({ c, op, v, txt: `${sh.columns[c]} ${op.replace(">=", "≥").replace("<=", "≤")} ${fmtCol(sh, c, v)}` });
      n = (before + " " + n.slice(m.index + m[0].length)).replace(/\s+/g, " ").trim();
    }
    // 4) Vencidos / atrasados (quando não for um valor da planilha, como "Vencida" no status)
    const lateWord = /\b(vencid[oa]s?|venceram|venceu|atrasad[oa]s?|em atraso|expirad[oa]s?|fora do prazo)\b/;
    // 5) Meses: "em outubro", "de agosto a outubro", "no último mês"
    const range = monthRangeIn(sh, n);
    if (range) { q.range = range; n = stripMonths(n); }
    else if (n.match(MONTH_RE())) { q.badMonth = n.match(MONTH_RE())[0].trim(); n = stripMonths(n); }
    // 6) Agrupamento
    const firstWords = n.replace(/^(e |me (diga|diz|fala|conta|mostre|mostra|lista)\s+)/, "").replace(/^(qual|quais|que|em que|em qual|em quais|quem|onde)\s+(?:(?:e|eh|foi|foram|sao|seria|o|a|os|as)\s+)?(?:(?:o|a|os|as)\s+)?/, "");
    const lead = (n.match(/^(?:e |me (?:diga|diz|fala|conta|mostre|mostra|lista)\s+)?(qual|quais|que|em que|em qual|em quais|quem|onde)\b/) || [])[1];
    m = n.match(/\b(?:por|para cada|de cada|em cada)\s+(.+)$/);
    if (m && !/^\d/.test(m[1])) {
      if (/^(mes|meses|mensal)/.test(m[1]) && P) q.group = P.col, q.byMonth = true;
      else { const g = colAt(m[1].split(/\s+/).slice(0, 3).join(" ")); if (g != null && !nums.includes(g)) { q.group = g; q.byMonth = isDateCol(sh, g); } }
      if (q.group != null) { q.mode = "group"; n = n.slice(0, m.index).trim(); }
    } else if (/\b(mensal|mes a mes|cada mes)\b/.test(n.replace(/\bvalor(es)? mensa\w*/g, "")) && !sh.columns.some(x => /mensal/.test(norm(x)) && n.includes(norm(x))) && P) { q.group = P.col; q.byMonth = true; q.mode = "group"; }
    if (q.group == null && P && /\b(evolu\w*|tendenc\w*|historico|ao longo d[oa]s? (tempo|meses|ano))\b/.test(n)) { q.group = P.col; q.byMonth = true; q.mode = "group"; q.evol = true; }
    if (q.group == null && lead) {
      let g = null;
      if (lead === "quem") g = sh.columns.findIndex((x, c) => Q_PERSON.test(norm(x)) && !nums.includes(c) && !isDateCol(sh, c));
      else if (lead === "onde") g = sh.columns.findIndex((x, c) => Q_PLACE.test(norm(x)) && !nums.includes(c));
      else if (/^(mes|meses)\b/.test(firstWords) && P) { g = P.col; q.byMonth = true; }
      else g = colAt(firstWords.split(/\s+/).slice(0, 3).join(" "));
      if (g != null && g >= 0 && !nums.includes(g)) { q.group = g; q.byMonth = q.byMonth || isDateCol(sh, g); q.mode = lead === "quais" || lead === "em quais" ? "list?" : "group"; q.lead = lead; }
    }
    const rk = n.match(/\b(mais|menos|maior(?:es)?|menor(?:es)?|pior(?:es)?|melhor(?:es)?|lider|campe[aoã]\w*|recordista|top)\b/);
    if (rk) q.rank = /^(menos|menor|melhor)/.test(rk[1]) ? 1 : -1;
    m = n.match(/\btop\s*(\d+)\b|\b(?:os|as)\s+(\d+)\b|\b(\d+)\s+(?:maiores|menores|mais|primeir|piores|melhores)/);
    if (m) q.top = Math.min(50, +(m[1] || m[2] || m[3]));
    // 7) Valores citados (Corretiva, UTI, Aberta...), sem contar as palavras que nomeiam a coluna agrupada
    const vq = qValues(sh, n, new Set(q.group != null && q.mode !== "list?" ? [q.group] : []));
    const byCol = new Map();
    vq.hits.forEach(h => { const k = h.c + (h.neg ? "!" : ""); const f = byCol.get(k) || byCol.set(k, { c: h.c, neg: h.neg, vals: [] }).get(k); h.vals.forEach(v => { if (!f.vals.includes(v)) f.vals.push(v); }); });
    byCol.forEach(f => q.filters.push({ c: f.c, op: f.neg ? "nin" : "in", v: f.vals, txt: `${sh.columns[f.c]} ${f.neg ? "≠" : "="} ${f.vals.join(" ou ")}` }));
    if (lateWord.test(n) && !vq.hits.some(h => h.vals.some(v => /vencid|atrasad|expirad/.test(norm(v)))) && dates.length) {
      const c = dateColFor(n);
      q.filters.push({ c, op: "dbefore", v: new Date(TODAY), txt: `${sh.columns[c]} antes de hoje (${fmtDMY(TODAY)})` });
      // O que já foi fechado não está atrasado
      const sc = sh.columns.findIndex((x, i) => /situacao|status|estado|etapa/.test(norm(x)) && !q.filters.some(f => f.c === i));
      const done = sc < 0 ? [] : [...new Set(sh.rows.map(r => String(r[sc] ?? "").trim()))].filter(v => /fechad|conclu|finaliz|encerrad|cancelad|executad|realizad|resolvid|atendid/.test(norm(v)));
      if (done.length) q.filters.push({ c: sc, op: "nin", v: done, txt: `${sh.columns[sc]} ≠ ${done.join(", ")}` });
    }
    // "sem fechamento", "sem técnico": coluna vazia
    for (const mm of n.matchAll(/\bsem\s+(?:[oa]s?\s+)?([a-z]\w+(?:\s+\w+)?)/g)) {
      const c = colAt(mm[1]); if (c == null || vq.hits.some(h => h.c === c && h.neg)) continue;
      q.filters.push({ c, op: "empty", v: null, txt: `${sh.columns[c]} vazio` });
    }
    // 8) Medida
    const rest = n.replace(/\b(quant[oa]s?|qual|quais|quem|teve|tem|tiveram|houve|foi|foram|o|a|os|as|de|do|da|dos|das|no|na|nos|nas|em|com|mais|menos|maior|menor)\b/g, " ");
    const used = new Set([...(q.cmpCols || []), ...q.filters.filter(f => /^[<>]/.test(f.op)).map(f => f.c)]);
    let vc = chartColsIn(sh, rest).filter(c => nums.includes(c) && !used.has(c));
    const money = /\b(gast\w*|custo\w*|custou|custaram|valor(es)?|dinheiro|reais|r\$|preco\w*|car[oa]s?|barat[oa]s?|despesa\w*|investi\w*|pag\w*)\b/.test(n);
    const time = /\b(horas?|tempo|demor\w*|duracao|trabalh\w*)\b/.test(n);
    if (!vc.length && /\bquantidade\b/.test(n)) { const qc = nums.find(c => /^(quantidade|qtd|qtde)\b/.test(norm(sh.columns[c])) && !used.has(c)); if (qc != null) vc = [qc]; }
    if (!vc.length && money) { const mc = qMoneyCols(sh).filter(c => !used.has(c)); const pick = mc.filter(c => chartColsIn(sh, n).includes(c)); vc = pick.length ? pick : mc; }
    if (!vc.length && time && qTimeCol(sh) != null) vc = [qTimeCol(sh)];
    const countWord = /\b(quant[oa]s|quantidade de|numero de|contar|qtd)\b/.test(n);
    if (countWord && vc.length) { // "quantas horas" = soma; "quantas O.S. ... custo" = contagem
      const after = (n.match(/\bquant[oa]s\s+(\w+(?:\s+\w+)?)/) || [])[1] || "";
      if (!/quantidade|numero/.test(n) && !chartColsIn(sh, after).some(c => vc.includes(c)) && !money) vc = [];
    }
    if (vc.length > 1 && !vc.every(c => isMoney(sh, c))) vc = [vc[0]];
    q.vcols = vc;
    const avg = /\b(medi[ao]s?|em media)\b/.test(n);
    if (vc.length) q.agg = avg ? "avg" : q.mode === "scalar" && /\b(maior|maximo|mais car[oa])\b/.test(n) ? "max" : q.mode === "scalar" && /\b(menor|minimo|mais barat[oa])\b/.test(n) ? "min" : vc.length === 1 && isAvgCol(sh, vc[0]) ? "avg" : "sum";
    // 9) Lista ou agrupamento? "quais contratos vencem..." lista as linhas; "quais setores têm O.S. abertas" agrupa.
    const listLead = /^(quais|liste|listar|lista|mostre|me (mostre|mostra|lista))\b|^em quais\b/.test(n) || lead === "quais" || lead === "em quais";
    const rowFilter = q.filters.some(f => !/^(in|nin)$/.test(f.op));
    if (q.mode === "list?") {
      const distinct = new Set(sh.rows.map(r => r[q.group])).size;
      q.mode = !q.rank && !q.byMonth && (rowFilter || isIdCol(sh, q.group) || distinct > sh.rows.length * 0.8) ? "list" : "group";
    }
    if (q.mode === "scalar" && listLead && !countWord && !/\b(total|soma|somad\w*|medi[ao]s?|valor total)\b/.test(n)) q.mode = "list";
    if (q.mode === "group" && !q.rank && lead && lead !== "quais" && lead !== "em quais" && q.group != null && !/\bpor\b/.test(norm(raw))) q.rank = -1; // "qual setor gastou?" = o que mais gastou
    q.understood = q.evol || q.filters.length || q.group != null || vc.length || countWord || q.range || q.mode === "list";
    return q;
  }

  function qRows(q) {
    const { sh } = q;
    let rows = filteredRows(sh);
    const dv = (r, c) => parseDate(String(sh.rows[r][c] ?? ""));
    for (const f of q.filters) {
      const c = f.c;
      rows = rows.filter(r => {
        const x = sh.rows[r][c];
        switch (f.op) {
          case "in": return f.v.some(v => norm(v) === norm(x));
          case "nin": return !f.v.some(v => norm(v) === norm(x));
          case "empty": return !String(x ?? "").trim();
          case "dbetween": { const d = dv(r, c); return d && d >= f.v[0] && d <= f.v[1]; }
          case "dbefore": { const d = dv(r, c); return d && d < f.v; }
          case "collt": case "colgt": { const a = cellValue(sh, r, c).v, b = cellValue(sh, r, f.v).v; return typeof a === "number" && typeof b === "number" && (f.op === "collt" ? a < b : a > b); }
          default: { const a = cellValue(sh, r, c).v; if (typeof a !== "number") return false; return f.op === ">" ? a > f.v : f.op === ">=" ? a >= f.v : f.op === "<" ? a < f.v : a <= f.v; }
        }
      });
    }
    if (q.range) { const set = cardPeriodSet(sh, { range: q.range }, filteredRows(sh)); if (set) rows = inSet(sh, rows, set); q.rangeKeys = set; }
    return rows;
  }
  const qMeasure = (q, rows) => q.agg === "count" || !q.vcols.length ? rows.length : q.vcols.reduce((s, c) => s + measure(q.sh, { col: c, agg: q.agg }, rows), 0);
  const qFmt = (q, v) => q.agg === "count" || !q.vcols.length ? nfNum.format(v) : fmtCol(q.sh, q.vcols[0], Math.round(v * 100) / 100);
  const qWhat = q => q.agg === "count" || !q.vcols.length ? countLabel(q.sh) === "O.S." ? "O.S." : "registros" : `${{ sum: "total de", avg: "média de", max: "maior", min: "menor" }[q.agg]} ${q.vcols.map(c => q.sh.columns[c]).join(" + ")}`;
  const qPct = (a, b) => b ? ` (${nfNum.format(Math.round(a / b * 1000) / 10)}%)` : "";
  function qGroupKey(q, r) {
    const { sh } = q, g = q.group;
    if (q.byMonth) { const P = periodInfo(sh); if (P && P.col === g) return P.of[r]?.key ?? "(sem data)"; const d = parseDate(String(sh.rows[r][g] ?? "")); return d ? monthLabel(d) : "(sem data)"; }
    return String(sh.rows[r][g] ?? "").trim() || "(vazio)";
  }
  function qGroups(q, rows) {
    const map = new Map();
    rows.forEach(r => { const k = qGroupKey(q, r); (map.get(k) || map.set(k, []).get(k)).push(r); });
    let list = [...map].map(([k, rr]) => [k, qMeasure(q, rr), rr.length]);
    if (q.byMonth && !q.rank) { const P = periodInfo(q.sh), o = k => P?.keys.find(x => x.key === k)?.order ?? 1e9; list.sort((a, b) => o(a[0]) - o(b[0])); }
    else list.sort((a, b) => q.rank === 1 ? a[1] - b[1] : b[1] - a[1]);
    return list;
  }
  // Colunas mostradas numa lista de linhas
  function qListCols(q) {
    const { sh } = q, nums = numericCols(sh), out = [];
    const add = c => { if (c != null && c >= 0 && !out.includes(c)) out.push(c); };
    const named = sh.columns.findIndex((x, c) => /^(item|equipamento|descricao|nome|contrato|servico|atividade|produto|peca|material|titulo|assunto)/.test(norm(x)) && !nums.includes(c));
    if (q.group != null && !q.byMonth) add(q.group);
    add(named >= 0 ? named : sh.columns.findIndex((_, c) => !nums.includes(c) && !isDateCol(sh, c)));
    q.filters.forEach(f => { if (f.op !== "in") add(f.c); if (/^col/.test(f.op)) add(f.v); });
    if (q.group != null && q.byMonth) add(q.group);
    q.vcols.forEach(add);
    sh.columns.forEach((x, c) => { if (out.length < 5 && !q.filters.some(f => f.op === "in" && f.c === c) && (Q_PLACE.test(norm(x)) || /situacao|status|fornecedor|setor/.test(norm(x)))) add(c); });
    return out.slice(0, 6);
  }
  function qSortList(q, rows) {
    const { sh } = q, f = q.filters.find(x => /^d|^col|^[<>]/.test(x.op));
    if (!f) return rows;
    const key = r => f.op.startsWith("d") ? (parseDate(String(sh.rows[r][f.c] ?? "")) || 0) : f.op.startsWith("col") ? (cellValue(sh, r, f.c).v - cellValue(sh, r, f.v).v) : cellValue(sh, r, f.c).v;
    const s = [...rows].sort((a, b) => key(a) - key(b));
    return f.op === "colgt" || f.op === ">" || f.op === ">=" ? s.reverse() : s;
  }
  const qTable = (head, body, numIdx = []) => `<div class="qt-wrap"><table class="qt"><thead><tr>${head.map((h, i) => `<th${numIdx.includes(i) ? ' class="n"' : ""}>${esc(h)}</th>`).join("")}</tr></thead><tbody>${body.map(r => `<tr>${r.map((v, i) => `<td${numIdx.includes(i) ? ' class="n"' : ""}>${esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  function qRowsTable(q, rows, lim) {
    const { sh } = q, cols = qListCols(q), nums = numericCols(sh);
    const cell = (r, c) => nums.includes(c) ? fmtCol(sh, c, cellValue(sh, r, c).v || 0) : String(sh.rows[r][c] ?? "").slice(0, 60);
    return qTable(cols.map(c => sh.columns[c]), rows.slice(0, lim).map(r => cols.map(c => cell(r, c))), cols.map((c, i) => nums.includes(c) ? i : -1));
  }
  // Filtros que cabem num gráfico ou cartão (só valores; período à parte)
  function qWhere(q) {
    if (q.filters.some(f => f.op !== "in")) return false;
    const w = q.filters.map(f => f.v.length > 1 ? { col: f.c, vals: f.v } : { col: f.c, val: f.v[0] });
    return !w.length ? null : { ...w[0], ...(w.length > 1 ? { more: w.slice(1) } : {}) };
  }
  function qButtons(q, id, rows) {
    const b = [], where = qWhere(q), P = periodInfo(q.sh);
    if (rows.length && q.mode !== "list") b.push(["linhas", `Ver as ${rows.length > 20 ? "primeiras 20 " : ""}linhas`]);
    if (q.mode !== "list" && where !== false && (q.group != null || P) && q.vcols.length <= 2) b.push(["grafico", q.group != null ? "Criar gráfico" : "Gráfico por mês"]);
    if (where !== false && q.mode === "scalar" && q.vcols.length <= 1) b.push(["cartao", "Criar cartão"]);
    if (q.sh.id === state.activeSheet && q.filters.length && q.filters.every(f => f.op === "in" && f.v.length === 1) && q.range !== "last") b.push(["filtrar", "Filtrar o painel"]);
    if (rows.length) b.push(["excel", "Baixar em Excel"]);
    return b.length ? `<div class="q-acts">${b.map(([a, l]) => `<button type="button" class="btn ghost" data-q="${id}" data-qa="${a}">${esc(l)}</button>`).join("")}</div>` : "";
  }
  function qCrit(q) {
    const c = q.filters.map(f => f.txt);
    if (q.range) c.push(q.range === "last" ? `último mês${q.rangeKeys?.[0] ? ` (${q.rangeKeys[0].key})` : ""}` : q.range.from === q.range.to ? `mês ${q.range.from}` : `${q.range.from} a ${q.range.to}`);
    if (filterConds(q.sh).length || state.filter.q) c.push(`filtro do painel: ${[...filterConds(q.sh).map(([k, v]) => `${q.sh.columns[k]}: ${v}`), state.filter.q ? `“${state.filter.q}”` : ""].filter(Boolean).join(" · ")}`);
    if (q.painelPeriod && q.range) c[q.filters.length] += " (período do painel)";
    dictUsed.forEach(t => c.push(`“${t.de}” = ${t.para} (dicionário)`));
    return c;
  }

  function localAsk(raw, sh, pre) {
    if (!sh || !sh.rows.length) return false;
    const q = pre || qParse(sh, raw);
    if (q.badMonth) { const P = periodInfo(sh); say(P ? `Não há dados de <b>${esc(q.badMonth.replace(/^(em|de|do|no|durante|entre|a|ate|e)\s+/, ""))}</b> em <b>${esc(sh.name)}</b>. Meses disponíveis: ${P.keys.map(k => esc(k.key)).join(", ")}.` : `<b>${esc(sh.name)}</b> não tem coluna de data ou de mês.`, "bot", "err"); return true; }
    if (!pre && !q.understood) return false;
    const unk = pre ? [] : qUnknown(sh, raw);
    if (unk.length) {
      const msg = `Não sei o que ${unk.length > 1 ? "são" : "é"} ${unk.map(w => `<b>${esc(w)}</b>`).join(", ")} em <b>${esc(sh.name)}</b>.`;
      const ex = qExamples(sh).slice(0, 3);
      say(`${msg} Se for outro nome para algo que está na planilha, cadastre no dicionário e pergunte de novo.<div class="q-acts"><button type="button" class="btn ghost" data-act="dicio">📖 Abrir o dicionário</button>${ex.map(x => `<button type="button" class="btn ghost" data-run="${esc(x)}">${esc(x)}</button>`).join("")}</div>`, "bot", "err");
      return true;
    }
    lastQ = { sh, q: { ...q, filters: q.filters.map(f => ({ ...f })) }, t: Date.now() }; // para "e em setembro?"
    if (!q.range && painelRange(sh)) { q.range = painelRange(sh); q.painelPeriod = true; }
    const rows = qRows(q), id = "q" + ++qSeq, all = filteredRows(sh).length;
    qCache.set(id, q); q.rows = rows;
    if (qCache.size > 40) qCache.delete(qCache.keys().next().value);
    const crit = qCrit(q), critHtml = crit.length ? `<div class="q-crit">Considerei: ${crit.map(esc).join(" · ")}</div>` : "";
    const cl = countLabel(sh) === "O.S." ? "O.S." : "registros";
    if (!rows.length) { say(`<b>0</b> ${cl}: nenhum registro com esses critérios.${critHtml}`); return true; }

    if (q.mode === "list") {
      const sorted = qSortList(q, rows), lim = 15;
      say(`<b>${nfNum.format(rows.length)}</b> ${rows.length === 1 ? "registro encontrado" : "registros encontrados"}${rows.length > lim ? ` (mostrando ${lim})` : ""}:${qRowsTable(q, sorted, lim)}${critHtml}${qButtons(q, id, rows)}`);
      return true;
    }
    if (q.mode === "group") {
      const list = qGroups(q, rows), total = qMeasure(q, rows), lim = q.top || (q.rank ? 5 : 15), sumLike = q.agg === "count" || q.agg === "sum";
      const head = [q.byMonth ? "Mês" : q.sh.columns[q.group], q.agg === "count" || !q.vcols.length ? cl : q.vcols.length > 1 ? "Total" : q.sh.columns[q.vcols[0]]];
      const body = list.slice(0, lim).map(([k, v]) => [k, qFmt(q, v) + (sumLike && list.length > 1 ? qPct(v, total) : "")]);
      let top = "";
      if (q.rank && list.length) {
        const [k, v] = list[0], ties = list.filter(x => x[1] === v).map(x => x[0]);
        top = `${ties.length > 1 ? `Empate: <b>${ties.slice(0, 5).map(esc).join(", ")}</b>` : `<b>${esc(k)}</b>`}, com <b>${qFmt(q, v)}</b>${q.agg === "count" ? ` ${cl}` : ""}${sumLike ? qPct(v, total) : ""}.`;
      } else top = `${qWhat(q).replace(/^./, s => s.toUpperCase())} por ${q.byMonth ? "mês" : esc(q.sh.columns[q.group].toLowerCase())}${sumLike ? ` · total ${qFmt(q, total)}` : ""}:`;
      if (q.byMonth && !q.rank && list.length >= 3) {
        const P = periodInfo(sh), lastK = list[list.length - 1], prev = list.slice(-4, -1), med = prev.reduce((s, x) => s + x[1], 0) / prev.length;
        const partial = P && P.keys.find(k => k.key === lastK[0])?.order === curOrder();
        const d = med ? Math.round((lastK[1] - med) / med * 1000) / 10 : null;
        top += `<div class="q-crit">Tendência: ${esc(lastK[0])}${partial ? " (mês em andamento)" : ""} com ${qFmt(q, lastK[1])}, contra média de ${qFmt(q, med)} nos ${prev.length} meses anteriores${d != null ? ` (${d > 0 ? "▲" : d < 0 ? "▼" : "="} ${nfNum.format(Math.abs(d))}%)` : ""}.</div>`;
      }
      say(`${top}${qTable(head, body, [1])}${list.length > lim ? `<small>e mais ${list.length - lim}.</small>` : ""}${critHtml}${qButtons(q, id, rows)}`);
      return true;
    }
    // Número único
    const v = qMeasure(q, rows);
    let extra = "";
    if (q.agg === "count" && q.filters.length) extra += ` de ${nfNum.format(all)}${qPct(v, all)}`;
    if (q.agg === "max" || q.agg === "min") {
      const c = q.vcols[0], best = rows.reduce((a, b) => { const x = cellValue(sh, a, c).v, y = cellValue(sh, b, c).v; return (q.agg === "max" ? y > x : y < x) ? b : a; });
      const ctx = qListCols(q).filter(x => x !== c).slice(0, 3).map(x => sh.rows[best][x]).filter(Boolean).join(" · ");
      if (ctx) extra += ` (${esc(ctx)})`;
    }
    // Mês anterior, quando a pergunta é de um mês só
    const P = periodInfo(sh);
    if (P && q.rangeKeys?.length === 1) {
      const i = P.keys.findIndex(k => k.order === q.rangeKeys[0].order), prev = P.keys[i - 1];
      if (prev && P.keys[i].order - prev.order === 1) {
        const pq = { ...q, range: { from: prev.key, to: prev.key } }, pv = qMeasure(q, qRows(pq));
        const d = pv ? Math.round((v - pv) / pv * 1000) / 10 : null;
        extra += `<div class="q-crit">Mês anterior (${esc(prev.key)}): ${qFmt(q, pv)}${d != null ? ` · ${d > 0 ? "▲" : d < 0 ? "▼" : "="} ${nfNum.format(Math.abs(d))}%` : ""}</div>`;
      }
    }
    const what = q.agg === "count" || !q.vcols.length ? ` ${cl}` : "";
    say(`${q.agg === "count" ? "" : `${qWhat(q).replace(/^./, s => s.toUpperCase())}: `}<b>${qFmt(q, v)}</b>${what}${extra}${critHtml}${qButtons(q, id, rows)}`);
    return true;
  }

  function qAction(id, a) {
    const q = qCache.get(id);
    if (!q || !state.sheets.includes(q.sh)) return say("Essa resposta é antiga. Faça a pergunta de novo para eu recalcular.");
    const { sh } = q, rows = qRows(q);
    if (a === "excel") {
      if (!window.XLSX) return say("A biblioteca de Excel não carregou.", "bot", "err");
      const ws = XLSX.utils.aoa_to_sheet([sh.columns, ...qSortList(q, rows).map(r => sh.columns.map((_, c) => cellValue(sh, r, c).v))]);
      ws["!cols"] = sh.columns.map(() => ({ wch: 16 }));
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Consulta");
      return saveFile(`${(sh.name.replace(/[^\w\-À-ú ]/g, "").trim() || "planilha")} - consulta.xlsx`, new Blob([XLSX.write(wb, { type: "array", bookType: "xlsx" })]));
    }
    if (a === "filtrar") {
      clearFilters(); q.filters.forEach(f => setFilter(sh, f.c, sh.rows.map(r => r[f.c]).find(v => norm(v) === norm(f.v[0])) || f.v[0]));
      if (q.range && q.range !== "last") { state.filter.from = q.range.from; state.filter.to = q.range.to; }
      goto(state.view === "planilhas" ? "planilhas" : "painel");
      return say(`Painel filtrado: <b>${esc(filterLabel(sh))}</b> (${nfNum.format(filteredRowsP(sh).length)} linhas). Para tirar: ${code("limpar filtros")}.`);
    }
    if (a === "linhas") return say(`Linhas consideradas (${nfNum.format(rows.length)}):${qRowsTable(q, qSortList(q, rows), 20)}${rows.length > 20 ? `<small>Mostrando 20. Para ver todas, filtre a planilha.</small>` : ""}`);
    const where = qWhere(q) || null, agg = q.agg === "count" || !q.vcols.length ? "count" : q.agg;
    if (a === "grafico") {
      const P = periodInfo(sh), label = q.group ?? P?.col;
      if (label == null) return say("Não há coluna para montar o gráfico.");
      const byTime = q.group == null || q.byMonth;
      const c = { id: uid(), sheetId: sh.id, type: byTime ? "line" : q.rank || qGroups(q, rows).length > 8 ? "rank" : "bar", label, values: agg === "count" ? [-1] : q.vcols.slice(), agg: agg === "count" ? "auto" : agg, top: q.group != null && !byTime ? (q.top || (q.rank ? 10 : 0)) : 0, dateGroup: "mes" };
      if (c.values.length > 1 && c.type === "rank") c.type = "bar";
      if (where) c.where = where;
      if (q.range && q.group != null) c.range = q.range;
      c.title = chartTitle(sh, c);
      state.charts.push(c); state.activeSheet = sh.id; goto("painel");
      return say(`Adicionei <b>${esc(c.title)}</b> ao painel.`);
    }
    if (a === "cartao") {
      const cd = { id: uid(), kind: "data", col: agg === "count" ? -1 : q.vcols[0], agg, where, range: q.range || null, cmp: "auto", title: "" };
      const list = ownCards(sh), ti = list.findIndex(c => c.kind === "tasks");
      list.splice(ti >= 0 ? ti : list.length, 0, cd); state.activeSheet = sh.id; goto("painel");
      return say(`Cartão <b>${esc(cardTitle(sh, cd))}</b> adicionado: ${esc(cardFormat(sh, cd, cardValue(sh, cd, filteredRows(sh))))}.`);
    }
  }

  // Exemplos de perguntas feitos com os dados da planilha (para o menu e para quando eu não entender)
  function qExamples(sh) {
    if (!sh || !sh.rows.length) return [];
    const nums = qNums(sh), P = periodInfo(sh), cl = countLabel(sh) === "O.S." ? "O.S." : "registros", out = [];
    const counts = c => { const m = new Map(); sh.rows.forEach(r => { const v = String(r[c] ?? "").trim(); if (v) m.set(v, (m.get(v) || 0) + 1); }); return [...m].sort((a, b) => b[1] - a[1]); };
    const cats = sh.columns.map((_, c) => c).filter(c => effType(sh, c) === "categoria" && (!P || c !== P.col) && !isIdCol(sh, c) && counts(c).length >= 2);
    const status = cats.find(c => /status|situacao/.test(norm(sh.columns[c])) && counts(c).length <= 10) ?? cats.find(c => /tipo|prioridade/.test(norm(sh.columns[c])) && counts(c).length <= 10) ?? cats.find(c => counts(c).length <= 8);
    const place = cats.find(c => c !== status && Q_PLACE.test(norm(sh.columns[c])) && counts(c).length <= 40) ?? cats.find(c => c !== status && counts(c).length <= 40);
    const lower = s => { s = String(s); return s.length <= 4 && s === s.toUpperCase() ? s : s.toLowerCase(); };
    const lastMonth = P ? P.keys[P.keys.length - 1]?.key : null;
    const mesTxt = lastMonth ? (() => { const mm = MES_NOMES.indexOf(norm(lastMonth).slice(0, 3)); return mm >= 0 ? MES_FULL[mm].replace("marco", "março") : null; })() : null;
    const qt = cl === "O.S." ? "quantas" : "quantos";
    if (status != null) out.push(`${qt} ${cl} ${lower(counts(status)[0][0])}${place != null ? ` em ${lower(counts(place)[0][0])}` : ""}${mesTxt ? ` em ${mesTxt}` : ""}?`);
    if (place != null) out.push(`qual ${lower(sh.columns[place])} tem mais ${cl}${status != null && counts(status)[1] ? ` ${lower(counts(status)[1][0])}` : ""}?`);
    const money = nums.filter(c => isMoney(sh, c));
    if (money.length && place != null) out.push(`qual ${lower(sh.columns[place])} gastou mais?`);
    else if (nums[0] != null && place != null) out.push(`qual a média de ${lower(sh.columns[nums[0]].replace(/\s*\(.*?\)/g, ""))} por ${lower(sh.columns[place])}?`);
    if (nums.length >= 2) {
      const min = nums.find(c => /minim|meta|orcad|previst|limite/.test(norm(sh.columns[c])));
      if (min != null) out.push(/orcad|previst|meta/.test(norm(sh.columns[min])) ? `em quais meses o ${lower(sh.columns[nums.find(c => c !== min)].replace(/\s*\(.*?\)/g, ""))} passou do ${lower(sh.columns[min].replace(/\s*\(.*?\)/g, ""))}?` : `quais estão abaixo do ${lower(sh.columns[min])}?`);
    }
    const venc = qDates(sh).find(c => /venc|fim|termino|validade|proxim/.test(norm(sh.columns[c])));
    if (venc != null) out.push(`quais vencem nos próximos 3 meses?`);
    if (P && status != null) out.push(`quantas ${cl} por mês?`);
    const C = raDetect(sh);
    if (!DEMO && C.tipo != null && C.abertura != null && P) { const ks = P.keys.filter(k => k.order < 1e6); const k = ks.length > 1 && ks[ks.length - 1].order >= TODAY.getFullYear() * 12 + TODAY.getMonth() ? ks[ks.length - 2] : ks[ks.length - 1]; if (k) out.unshift(`indicadores de ${MES_FULL[k.order % 12].replace("marco", "março")}`); }
    if (C.abertura != null && C.fechamento != null && place != null) out.push(`tempo médio de reparo por ${lower(sh.columns[place])}`);
    if (P && P.keys.length >= 2) { const k2 = P.keys.slice(-2).map(k => { const mm = MES_NOMES.indexOf(norm(k.key).slice(0, 3)); return mm >= 0 ? MES_FULL[mm].replace("marco", "março") : k.key; }); if (k2[0] !== k2[1]) out.push(`compare ${k2[0]} com ${k2[1]}`); }
    return [...new Set(out)].slice(0, 7);
  }
