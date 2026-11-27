  // ---------- Preenchimento automático pela planilha de O.S. ----------
  // Escolhido o mês, identifica as colunas da planilha exportada do sistema (tipo, datas, situação,
  // equipamento) e calcula os indicadores do mês e do mês anterior. As colunas e regras podem ser corrigidas.
  const RA_ROLES = [
    ["tipo", "Tipo de serviço / O.S.", true], ["abertura", "Data de abertura", true], ["prevista", "Data prevista / programada", false],
    ["atendimento", "Data de atendimento (início)", false], ["fechamento", "Data de fechamento / conclusão", true], ["situacao", "Situação / status", false],
    ["equip", "Equipamento (tag, patrimônio ou série)", false], ["nomeEquip", "Nome do equipamento", false], ["os", "Número da O.S.", false],
    ["prazo", "Prazo / SLA em horas (coluna)", false], ["origem", "Interno / externo", false],
  ];
  const RA_AUTO_DEFAULT = () => ({ sheetId: null, cols: {}, slaHoras: 48, reincDias: 30, totalEquip: "", palavras: { prev: "preventiv", cal: "calibra", tse: "seguran|eletric|\\btse\\b", qt: "qualifica", ronda: "ronda", corr: "corretiv" } });
  // Qual cálculo cada indicador usa (pelo nome, para servir também a indicadores renomeados).
  const raAutoKind = i => { const n = norm(i.nome); return /preventiv/.test(n) ? "prev" : /calibra/.test(n) ? "cal" : /seguranca eletric/.test(n) ? "tse" : /qualifica/.test(n) ? "qt" : /ronda/.test(n) ? "ronda" : /corretiva/.test(n) && /prazo|sla/.test(n) ? "sla" : /indisponibilidade/.test(n) ? "indisp" : /disponibilidade/.test(n) ? "disp" : /reincid/.test(n) ? "reinc" : null; };
  const raMonthOf = r => r.mes || (() => { const m = String(r.periodo || "").match(/^([a-zç]+)\/(\d{4})$/i), i = m ? RA_MESES.indexOf(m[1].toLowerCase()) : -1; return i < 0 ? "" : `${m[2]}-${pad2(i + 1)}`; })();
  const raMonthRange = ym => { const [y, m] = ym.split("-").map(Number); return [new Date(y, m - 1, 1), new Date(y, m, 0, 23, 59, 59, 999)]; };
  const raPrevYm = ym => { const [y, m] = ym.split("-").map(Number), d = new Date(y, m - 2, 1); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`; };
  const raMonthName = ym => { const [y, m] = ym.split("-").map(Number); return raMonthLabel(new Date(y, m - 1, 1)); };
  function raDate(v) {
    if (v instanceof Date) return isNaN(v) ? null : v;
    if (typeof v === "number" && v > 20000 && v < 80000) return new Date(Math.round((v - 25569) * 864e5) + new Date().getTimezoneOffset() * 6e4);
    const s = String(v ?? "").trim(); if (!s) return null;
    return parseDate(s) || parseDate(s.replace(/\s+\d{1,2}:\d{2}(:\d{2})?$/, ""));
  }
  // Identifica cada coluna pelo nome e pelo conteúdo.
  function raDetect(sh) {
    const cols = {}, used = new Set(), N = sh.columns.map(c => norm(c)), sample = sh.rows.slice(0, 400);
    const share = (c, test) => { let n = 0, ok = 0; for (const r of sample) { const v = r[c]; if (v === "" || v == null) continue; n++; if (test(v)) ok++; } return n ? ok / n : 0; };
    const dateCols = sh.columns.map((_, c) => c).filter(c => share(c, v => !!raDate(v)) >= 0.6);
    const pick = (role, nameRe, filter = () => true) => { if (cols[role] != null) return; const c = N.findIndex((n, k) => !used.has(k) && nameRe.test(n) && filter(k)); if (c >= 0) { cols[role] = c; used.add(c); } };
    const isD = k => dateCols.includes(k);
    pick("fechamento", /fecha|conclu|encerr|finaliz|termino|baixa|realizad|execucao/, isD);
    pick("prevista", /previst|program|agend|planejad|vencimento|data limite|prazo/, isD);
    pick("atendimento", /atendimento|inicio|chegada|primeira resposta|resposta/, isD);
    pick("abertura", /abert|criad|solicit|emissao|registro|entrada|^data( da)? (os|o s|ordem)|^data$/, isD);
    if (cols.abertura == null) { const c = dateCols.find(k => !used.has(k)); if (c != null) { cols.abertura = c; used.add(c); } }
    // Tipo: a coluna cujo conteúdo mais tem preventiva/corretiva/calibração.
    const tipoRe = /preventiv|corretiv|calibra|seguranca|qualifica|ronda|instala|inspec/;
    const tc = sh.columns.map((_, c) => c).filter(c => !used.has(c)).map(c => [c, share(c, v => tipoRe.test(norm(v)))]).sort((a, b) => b[1] - a[1])[0];
    if (tc && tc[1] >= 0.3) { cols.tipo = tc[0]; used.add(tc[0]); } else pick("tipo", /^tipo|tipo de (os|o s|servico|manut)|natureza|modalidade|classifica/);
    const sc = sh.columns.map((_, c) => c).filter(c => !used.has(c)).map(c => [c, share(c, v => /abert|fechad|conclu|cancel|andamento|pendente|finaliz|encerrad|aguard/.test(norm(v)))]).sort((a, b) => b[1] - a[1])[0];
    if (sc && sc[1] >= 0.5) { cols.situacao = sc[0]; used.add(sc[0]); } else pick("situacao", /situa|status|estado|etapa/);
    const oc = sh.columns.map((_, c) => c).filter(c => !used.has(c)).map(c => [c, share(c, v => /^(interno|interna|externo|externa)/.test(norm(v)))]).sort((a, b) => b[1] - a[1])[0];
    if (oc && oc[1] >= 0.5) { cols.origem = oc[0]; used.add(oc[0]); }
    pick("equip", /\btag\b|patrimonio|n.? ?de serie|numero de serie|\bserie\b|identifica|codigo do equip/);
    pick("nomeEquip", /equipamento|^ativo|descricao do equip|^bem$|modelo/);
    if (cols.equip == null && cols.nomeEquip != null) cols.equip = cols.nomeEquip;
    pick("os", /^(n.?|numero|no|nº|cod|codigo)?\s*(da\s*)?(os|o s|ordem)\b|^os$|^ordem/);
    pick("prazo", /sla|prazo.*hora|horas.*prazo/, k => share(k, v => Number.isFinite(parseNum(v))) >= 0.6);
    return cols;
  }
  // Escolhe a planilha mais parecida com uma lista de O.S.
  function raBestSheet() {
    let best = null, bs = -1;
    for (const sh of state.sheets) { const c = raDetect(sh), s = ["tipo", "abertura", "fechamento", "situacao", "equip"].filter(k => c[k] != null).length * 1000 + sh.rows.length; if (s > bs) { bs = s; best = sh; } }
    return best;
  }
  // Calcula os números de cada indicador para um mês.
  function raCompute(sh, a, ym) {
    const C = a.cols, [ini, fim] = raMonthRange(ym), val = (r, k) => C[k] == null ? "" : r[C[k]];
    const slaH = raNum(a.slaHoras) ?? 48, reincD = raNum(a.reincDias) ?? 30;
    const rx = k => { try { return new RegExp(a.palavras[k] || "^$", "i"); } catch { return /^$/; } };
    const rows = sh.rows.map(r => {
      const tipo = norm(val(r, "tipo")), sit = norm(val(r, "situacao"));
      const fech = raDate(val(r, "fechamento")), closedBySit = /fechad|conclu|finaliz|encerrad|realizad/.test(sit);
      return { r, tipo, sit, ab: raDate(val(r, "abertura")), prev: raDate(val(r, "prevista")), at: raDate(val(r, "atendimento")), fech, closed: !!fech || (C.fechamento == null && closedBySit),
        cancel: /cancel/.test(sit), eq: String(val(r, "equip") || "").trim(), nome: String(val(r, "nomeEquip") || val(r, "equip") || "").trim(), os: String(val(r, "os") || "").trim(), prazoH: C.prazo == null ? null : raNum(val(r, "prazo")), ext: /^extern/.test(norm(val(r, "origem"))) };
    }).filter(x => !x.cancel);
    const lbl = x => [x.nome && x.eq && x.nome !== x.eq ? `${x.nome} ${x.eq}` : x.nome || x.eq, x.os && (/^o\.?\s?s\b/i.test(x.os) ? x.os : `O.S. ${x.os}`)].filter(Boolean).join(", ") || "sem identificação";
    const inMonth = d => d && d >= ini && d <= fim;
    const out = {};
    const plan = k => {
      const re = rx(k), T = rows.filter(x => re.test(x.tipo)), sched = x => x.prev || x.ab;
      const prev = T.filter(x => inMonth(sched(x))), done = prev.filter(x => x.closed && (!x.fech || x.fech <= fim)), pend = prev.filter(x => !done.includes(x));
      const atrasadas = T.filter(x => sched(x) && sched(x) < ini && inMonth(x.fech));
      if (!T.length) return null;
      return { den: prev.length, num: done.length, pend: pend.map(lbl), extra: atrasadas.length };
    };
    for (const k of ["prev", "cal", "tse", "qt", "ronda"]) out[k] = plan(k);
    const corr = rows.filter(x => rx("corr").test(x.tipo));
    if (corr.length) {
      // Corretiva interna concluída no mês: no prazo pela coluna de SLA, pela data prevista ou pelo prazo padrão.
      const fin = corr.filter(x => !x.ext && inMonth(x.fech) && x.ab);
      const lim = x => x.prazoH != null ? x.prazoH : slaH;
      const ok = x => C.prazo == null && x.prev ? (x.at || x.fech) <= new Date(x.prev.getFullYear(), x.prev.getMonth(), x.prev.getDate(), 23, 59) : ((x.at || x.fech) - x.ab) / 36e5 <= lim(x) + 1e-9;
      const late = fin.filter(x => !ok(x));
      out.sla = { den: fin.length, num: fin.length - late.length, late: late.map(lbl) };
      // Indisponibilidade: corretivas abertas em algum momento do mês, contadas até o fechamento ou o fim do mês.
      const down = corr.filter(x => x.ab && x.ab <= fim && (!x.fech || x.fech >= ini));
      const dias = x => Math.max(0, ((x.fech && x.fech <= fim ? x.fech : fim) - x.ab) / 864e5);
      const tot = down.reduce((n, x) => n + dias(x), 0);
      out.indisp = { den: down.length, num: Math.round(tot * 10) / 10, lista: down.map(x => [lbl(x), dias(x)]).sort((p, q) => q[1] - p[1]) };
      // Reincidência: corretiva aberta no mês em equipamento que teve outra corretiva nos N dias anteriores.
      const mes = corr.filter(x => inMonth(x.ab)), reinc = mes.filter(x => x.eq && corr.some(y => y !== x && y.eq === x.eq && y.ab && y.ab < x.ab && (x.ab - y.ab) / 864e5 <= reincD));
      out.reinc = { den: mes.length, num: reinc.length, lista: reinc.map(lbl) };
      // Disponibilidade: total do parque menos equipamentos com corretiva aberta no fim do mês.
      const total = raNum(a.totalEquip);
      const parados = [...new Set(corr.filter(x => x.ab && x.ab <= fim && !(x.fech && x.fech <= fim) && !(C.fechamento == null && x.closed)).map(x => x.nome && x.eq && x.nome !== x.eq ? `${x.nome} ${x.eq}` : x.eq || lbl(x)))];
      out.disp = total ? { den: total, num: Math.max(0, total - parados.length), lista: parados } : { semTotal: true, parados: parados.length };
    }
    return out;
  }
  const raNotaPrev = (o, nm) => [o.pend.length ? `${o.pend.length} ${o.pend.length === 1 ? "atividade não realizada" : "atividades não realizadas"} no período: ${o.pend.slice(0, 8).join("; ")}${o.pend.length > 8 ? "; entre outras" : ""}.` : "", o.extra ? `Além das atividades do mês, ${o.extra === 1 ? "foi fechada 1 ordem de serviço pendente" : `foram fechadas ${o.extra} ordens de serviço pendentes`} de meses anteriores.` : ""].filter(Boolean).join(" ");
  function raNota(kind, o, i) {
    if (["prev", "cal", "tse", "qt", "ronda"].includes(kind)) return raNotaPrev(o);
    if (kind === "sla") return o.late.length ? `${o.late.length} ${o.late.length === 1 ? "ordem de serviço concluída" : "ordens de serviço concluídas"} fora do prazo: ${o.late.slice(0, 8).join("; ")}${o.late.length > 8 ? "; entre outras" : ""}.` : "";
    if (kind === "indisp") { const L = o.lista.filter(x => x[1] > (raNum(i.meta) ?? 10)); return L.length ? `Equipamentos acima de ${nfRa.format(raNum(i.meta) ?? 10)} dias de indisponibilidade: ${L.slice(0, 8).map(([n, d]) => `${n} (${nfRa.format(Math.round(d))} dias)`).join("; ")}.` : ""; }
    if (kind === "reinc") return o.lista.length ? `Reincidências: ${o.lista.slice(0, 8).join("; ")}.` : "";
    if (kind === "disp") return o.lista?.length ? `Equipamentos indisponíveis no fim do mês: ${o.lista.slice(0, 8).join("; ")}.` : "";
    return "";
  }
  const raSet = (i, k, v) => { i[k] = v == null ? "" : String(v).replace(".", ","); };
  // Preenche: números do mês, resultado do mês anterior (se a planilha tiver), anotações e texto.
  function raAutoFill(silent) {
    const r = raEnsure(); r.auto = { ...RA_AUTO_DEFAULT(), ...(r.auto || {}) }; const a = r.auto;
    const ym = raMonthOf(r); if (!ym) return raStatus("Escolha o mês e o ano da análise.", true);
    let sh = state.sheets.find(s => s.id === a.sheetId);
    if (!sh) { sh = raBestSheet(); if (!sh) return raStatus("Importe primeiro a planilha de ordens de serviço exportada do sistema (<b>Importar dados</b>) e volte aqui.", true); a.sheetId = sh.id; a.cols = raDetect(sh); }
    if (!Object.keys(a.cols || {}).length) a.cols = raDetect(sh);
    const miss = ["tipo", "abertura"].filter(k => a.cols[k] == null);
    if (miss.length) { render(); return raStatus(`Não identifiquei ${miss.map(k => RA_ROLES.find(x => x[0] === k)[1].toLowerCase()).join(" e ")} em <b>${esc(sh.name)}</b>. Abra <b>Colunas identificadas</b> e escolha a coluna certa.`, true); }
    const cur = raCompute(sh, a, ym), ant = raCompute(sh, a, raPrevYm(ym)), feitos = [], faltam = [];
    r.periodo = raMonthName(ym);
    for (const i of r.ind) {
      const k = raAutoKind(i); if (!k) continue;
      const o = cur[k], p = ant[k];
      if (!o || o.semTotal) { faltam.push(`${i.nome}${o?.semTotal ? " (falta o total de equipamentos do parque)" : !cur.sla && ["sla", "indisp", "reinc", "disp"].includes(k) ? " (não achei O.S. corretivas)" : " (não achei O.S. desse tipo)"}`); continue; }
      raSet(i, "den", o.den); raSet(i, "num", o.num);
      if (p && !p.semTotal && p.den) { const c = raCalc({ ...i, den: String(p.den), num: String(p.num) }); if (c.res != null) raSet(i, "ant", Math.round(c.res * 100) / 100); }
      const nota = raNota(k, o, i);
      if (!i.causas.trim() || i.causas === i._autoCausas) { i.causas = nota; i._autoCausas = nota; }
      if (!i.texto.trim() || i.texto === i._autoTexto) { i.texto = raAutoText(i); i._autoTexto = i.texto; }
      feitos.push(i.nome);
    }
    a.lastRun = Date.now(); render();
    if (!silent || feitos.length) raStatus(`${feitos.length ? `✅ Preenchi <b>${feitos.length}</b> indicador(es) de <b>${esc(r.periodo)}</b> pela planilha <b>${esc(sh.name)}</b> (e o resultado de ${esc(raMonthName(raPrevYm(ym)))} como período anterior, quando havia dados).` : `Não consegui preencher nenhum indicador de <b>${esc(r.periodo)}</b> com a planilha <b>${esc(sh.name)}</b>.`}${faltam.length ? `<br>Ficaram para preencher à mão: ${faltam.map(esc).join("; ")}.` : ""} Confira os números e as colunas usadas antes de entregar.`, !feitos.length);
  }
  function raAutoHtml(r) {
    const a = r.auto = { ...RA_AUTO_DEFAULT(), ...(r.auto || {}) }, ym = raMonthOf(r);
    const sh = state.sheets.find(s => s.id === a.sheetId) || null;
    const opt = (c, sel) => `<option value="${c}" ${sel ? "selected" : ""}>${esc(sh.columns[c])}</option>`;
    const tipos = sh && a.cols.tipo != null ? [...new Set(sh.rows.map(x => String(x[a.cols.tipo] ?? "").trim()).filter(Boolean))].slice(0, 25) : [];
    return `<section class="panel"><div class="panel-head"><h2>Preencher automaticamente</h2><span class="sub">pela planilha de O.S. exportada do sistema</span></div><div class="ra-body">
      <div class="ra-grid">
        <label class="ra-f"><span>Mês e ano da análise</span><input type="month" data-raauto="mes" value="${esc(ym)}" placeholder="aaaa-mm"></label>
        <label class="ra-f"><span>Planilha de ordens de serviço</span><select data-raauto="sheet">${state.sheets.length ? `<option value="">Escolher sozinho</option>${state.sheets.map(s => `<option value="${s.id}" ${s.id === a.sheetId ? "selected" : ""}>${esc(s.name)} (${nfNum.format(s.rows.length)})</option>`).join("")}` : `<option value="">Nenhuma planilha importada</option>`}</select></label>
        <label class="ra-f"><span>Total de equipamentos do parque</span><input data-raauto="totalEquip" value="${esc(a.totalEquip)}" inputmode="numeric" placeholder="Para a disponibilidade"></label>
      </div>
      <div class="row"><button type="button" class="btn primary" data-ra="auto">Identificar e preencher</button>${state.sheets.length ? "" : `<button type="button" class="btn" data-act="import">${ICONS.up}Importar planilha de O.S.</button>`}<span class="hint" style="margin:0">Ao trocar o mês, preencho de novo sozinho.</span></div>
      ${sh ? `<details class="ra-cfg"><summary>Colunas identificadas em ${esc(sh.name)}</summary><div class="ra-grid">
        ${RA_ROLES.map(([k, l, req]) => `<label class="ra-f"><span>${l}${req ? " *" : ""}</span><select data-racol="${k}"><option value="">(não tem)</option>${sh.columns.map((_, c) => opt(c, a.cols[k] === c)).join("")}</select></label>`).join("")}
      </div>${tipos.length ? `<p class="hint">Tipos encontrados: ${tipos.map(esc).join(" · ")}</p>` : ""}</details>
      <details class="ra-cfg"><summary>Regras do cálculo</summary><div class="ra-grid">
        ${raField("Prazo da corretiva (horas), se não houver coluna de prazo", `data-raauto="slaHoras" inputmode="numeric"`, a.slaHoras)}
        ${raField("Reincidência: nova corretiva em até (dias)", `data-raauto="reincDias" inputmode="numeric"`, a.reincDias)}
        ${[["prev", "Preventiva"], ["cal", "Calibração"], ["tse", "Segurança elétrica"], ["qt", "Qualificação térmica"], ["ronda", "Ronda técnica"], ["corr", "Corretiva"]].map(([k, l]) => raField(`Palavra no tipo: ${l}`, `data-rapal="${k}"`, a.palavras[k])).join("")}
      </div><p class="hint">Previstas = O.S. do tipo com data prevista (ou de abertura) no mês; realizadas = as fechadas até o fim do mês. Canceladas não contam. Corretiva no prazo: atendimento (ou fechamento) dentro do prazo. Indisponibilidade: dias de cada corretiva aberta no mês, até o fechamento ou o fim do mês.</p></details>` : ""}
    </div></section>`;
  }
  function raAutoInput(t) {
    const r = raEnsure(); r.auto = { ...RA_AUTO_DEFAULT(), ...(r.auto || {}) }; const a = r.auto;
    if (t.dataset.raauto === "mes") { if (/^\d{4}-\d\d$/.test(t.value)) { r.mes = t.value; r.periodo = raMonthName(t.value); } }
    else if (t.dataset.raauto === "sheet") { a.sheetId = t.value || null; const sh = state.sheets.find(s => s.id === a.sheetId); a.cols = sh ? raDetect(sh) : {}; }
    else if (t.dataset.raauto) a[t.dataset.raauto] = t.value;
    else if (t.dataset.racol) { if (t.value === "") delete a.cols[t.dataset.racol]; else a.cols[t.dataset.racol] = +t.value; }
    else if (t.dataset.rapal) a.palavras[t.dataset.rapal] = t.value;
    else return false;
    save(); return true;
  }
