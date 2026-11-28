  /* =====================================================================
     Modo apresentação: tela cheia, um slide por vez (capa, cartões, cada gráfico;
     ou, no relatório, resumo e um slide por indicador). Setas, toque ou clique
     para navegar; tema claro para projetor; PDF com um slide por página.
     ===================================================================== */
  let ap = null, presenting = false;
  const AP_TEMA = "assistente-apresentacao-tema";
  function apSlides(kind) {
    const S = [];
    if (kind === "relatorio") {
      const r = raEnsure();
      S.push({ t: "capa", titulo: "Análise crítica dos indicadores", sub: ["Engenharia Clínica", r.periodo, r.unidade].filter(Boolean).join(" · ") });
      S.push({ t: "raResumo" });
      r.ind.forEach(i => { if (raCalc(i).res != null) S.push({ t: "raInd", id: i.id }); });
      if (r.treinos.some(t => t.nome.trim())) S.push({ t: "raTreino" });
      if (raCustoTot(r).t) S.push({ t: "raCusto" });
      return S;
    }
    const sh = sheet(); if (!sh) return S;
    const f = state.filter, rows = filteredRows(sh);
    S.push({ t: "capa", titulo: sh.name, sub: [f.val ? `${sh.columns[f.col]}: ${f.val}` : "", `${nfNum.format(rows.length)} registros`, new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })].filter(Boolean).join(" · ") });
    if (cardsFor(sh).length) S.push({ t: "kpis" });
    state.charts.filter(c => c.sheetId === sh.id).forEach(c => S.push({ t: "chart", id: c.id }));
    return S;
  }
  const apBadge = (ok, txt) => `<span class="ra-badge ${ok ? "ok" : ok === false ? "bad" : "neu"}">${esc(txt)}</span>`;
  function apSlideHtml(s) {
    if (s.t === "capa") return `<div class="ap-capa"><small>Assistente de Gestão</small><h1>${esc(s.titulo)}</h1><p>${esc(s.sub)}</p></div>`;
    if (s.t === "kpis") { const sh = sheet(), rows = filteredRows(sh); return `<h2>Indicadores</h2><div class="kpis ap-kpis">${cardsFor(sh).map((cd, i) => cardHtml(sh, cd, rows, i)).join("")}</div>`; }
    if (s.t === "chart") {
      const sh = sheet(), c = state.charts.find(x => x.id === s.id); if (!c) return "";
      return `<h2>${esc(c.title)}</h2><p class="ap-sub">${esc(unitText(sh, c))}</p><div class="ap-chart ${c.type === "rank" ? "ap-rank" : ""}">${c.type === "rank" ? `<ol class="rank" id="r_${c.id}"></ol>` : `<canvas id="c_${c.id}" role="img" aria-label="${esc(c.title)}"></canvas>`}</div>`;
    }
    const r = state.ra;
    if (s.t === "raResumo") {
      const cs = r.ind.map(i => [i, raCalc(i)]), ok = cs.filter(([, c]) => c.ok).length, n = cs.filter(([, c]) => c.ok != null).length;
      return `<h2>Resumo dos indicadores</h2><p class="ap-sub">${esc(r.periodo)} · ${ok} de ${n} dentro da meta</p><div class="ap-tbl-wrap"><table class="ap-tbl"><thead><tr><th>Indicador</th><th>Meta</th><th>Anterior</th><th>Atual</th><th>Tendência</th><th>Status</th></tr></thead><tbody>
        ${cs.map(([i, c]) => `<tr><td>${esc(i.nome)}</td><td>${i.sentido === "menor" ? "≤ " : ""}${raFmt(c.meta, i.un)}</td><td>${raFmt(c.ant, i.un)}</td><td><b>${raFmt(c.res, i.un)}</b></td><td>${esc(c.tend)}</td><td>${apBadge(c.ok, c.status)}</td></tr>`).join("")}</tbody></table></div>`;
    }
    if (s.t === "raInd") {
      const i = r.ind.find(x => x.id === s.id); if (!i) return ""; const c = raCalc(i);
      return `<h2>${esc(i.nome)}</h2><p class="ap-sub">${esc(RA_GROUPS[i.g] || "")} · ${esc(r.periodo)}</p>
        <div class="ap-ind"><div class="ap-ind-num"><span class="ap-big ${c.ok ? "ok" : c.ok === false ? "bad" : ""}">${raFmt(c.res, i.un)}</span>
          <div class="row">${apBadge(c.ok, c.status)}${apBadge(c.tend === "Favorável" ? true : c.tend === "Desfavorável" ? false : null, c.tend === "—" ? "Sem período anterior" : `Tendência ${c.tend.toLowerCase()}`)}</div>
          <dl><dt>Meta</dt><dd>${i.sentido === "menor" ? "≤ " : "≥ "}${raFmt(c.meta, i.un)}</dd><dt>Período anterior</dt><dd>${raFmt(c.ant, i.un)}</dd><dt>${esc(i.denL)}</dt><dd>${c.den ?? "—"}</dd><dt>${esc(i.numL)}</dt><dd>${c.num ?? "—"}</dd></dl></div>
          <div class="ap-chart"><canvas id="ap_ra_${i.id}" role="img" aria-label="Gráfico de ${esc(i.nome)}"></canvas></div></div>
        ${i.causas.trim() ? `<p class="ap-obs"><b>Observações:</b> ${esc(raSentence(i.causas))}</p>` : ""}`;
    }
    if (s.t === "raTreino") {
      const L = r.treinos.filter(t => t.nome.trim()).map(t => [t, raTreinoCalc(t, r.treinoMeta)]);
      return `<h2>Treinamentos</h2><p class="ap-sub">Meta: participação mínima de ${esc(r.treinoMeta)}%</p><div class="ap-tbl-wrap"><table class="ap-tbl"><thead><tr><th>Treinamento</th><th>Data</th><th>Público</th><th>Previstos</th><th>Presentes</th><th>Faltosos</th><th>Status</th></tr></thead><tbody>
        ${L.map(([t, c]) => `<tr><td>${esc(t.nome)}</td><td>${esc(t.data)}</td><td>${esc(t.publico)}</td><td>${c.prev}</td><td>${c.pres}</td><td>${c.falt} (${nfRa.format(c.pf)}%)</td><td>${apBadge(c.ok, c.status)}</td></tr>`).join("")}</tbody></table></div>`;
    }
    if (s.t === "raCusto") {
      const ct = raCustoTot(r);
      return `<h2>Custos do período</h2><p class="ap-sub">Total: ${raMoney(ct.t)}</p><div class="ap-ind"><div class="ap-ind-num ap-custos">
        ${[["Custos fixos (contratos)", ct.f, ct.pf], ["Serviços pontuais", ct.p, ct.pp], ["Aquisição de peças", ct.q, ct.pq]].map(([l, v, p]) => `<div><small>${l}</small><b>${raMoney(v)}</b><span>${nfRa.format(p)}%</span></div>`).join("")}
        </div><div class="ap-chart"><canvas id="ap_custo" role="img" aria-label="Gráfico de custos"></canvas></div></div>`;
    }
    return "";
  }
  // Desenha os gráficos do slide com as cores do tema da apresentação.
  function apDraw(s, box) {
    const cs = getComputedStyle(box), tok = n => cs.getPropertyValue(n).trim(), series = ["--s1", "--s2", "--s3", "--s4", "--s5"].map(tok);
    Chart.defaults.color = tok("--muted");
    if (s.t === "kpis") {
      const sh = sheet(), rows = filteredRows(sh);
      cardsFor(sh).forEach((cd, i) => {
        const el = box.querySelector("#spark_" + i); if (!el) return;
        const pts = cardSeries(sh, cd, rows);
        if (!pts || pts.size < 2) { el.parentElement.remove(); return; }
        charts.push(new Chart(el, { type: "line", data: { labels: [...pts.keys()], datasets: [{ data: [...pts.values()], borderColor: series[0], borderWidth: 3, pointRadius: 0, fill: true, backgroundColor: series[0] + "22", tension: 0 }] }, options: { responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { display: false }, tooltip: { enabled: false } }, scales: { x: { display: false }, y: { display: false } } } }));
      });
    }
    if (s.t === "chart") { const sh = sheet(), c = state.charts.find(x => x.id === s.id); if (c) drawChart(sh, c, filteredRows(sh), tok, series); }
    if (s.t === "raInd") {
      const i = state.ra.ind.find(x => x.id === s.id), cv = box.querySelector(`#ap_ra_${s.id}`); if (!i || !cv) return;
      const cfg = raChartConfig(i, ap.light); cfg.options.responsive = true; cfg.options.devicePixelRatio = undefined; cfg.options.plugins.title.display = false; cfg.plugins = [];
      cfg.options.scales.x.ticks.font = cfg.options.scales.y.ticks.font = { size: 15 }; cfg.options.plugins.legend.labels.font = { size: 15 };
      charts.push(new Chart(cv, cfg));
    }
    if (s.t === "raCusto") {
      const cv = box.querySelector("#ap_custo"), ct = raCustoTot(state.ra); if (!cv) return;
      charts.push(new Chart(cv, { type: "doughnut", data: { labels: ["Custos fixos", "Serviços pontuais", "Peças"], datasets: [{ data: [ct.f, ct.p, ct.q], backgroundColor: series.slice(0, 3), borderColor: tok("--bg"), borderWidth: 3 }] },
        options: { responsive: true, maintainAspectRatio: false, animation: false, cutout: "60%", plugins: { legend: { position: "bottom", labels: { color: tok("--text-2"), font: { size: 15 }, usePointStyle: true } }, tooltip: { callbacks: { label: x => ` ${x.label}: ${raMoney(x.parsed)}` } } } } }));
    }
  }
  function apShow() {
    const box = $("#apresenta"); if (!box || !ap) return;
    destroyCharts();
    const s = ap.slides[ap.i], stage = box.querySelector(".ap-stage");
    stage.innerHTML = `<div class="ap-slide ap-s-${s.t}">${apSlideHtml(s)}</div>`;
    box.querySelector(".ap-count").textContent = `${ap.i + 1} / ${ap.slides.length}`;
    box.querySelector(".ap-progress i").style.width = `${(ap.i + 1) / ap.slides.length * 100}%`;
    apDraw(s, box);
  }
  function apStart(kind) {
    if (typeof Chart === "undefined") return say("Os gráficos não carregaram (sem internet?). Use a versão offline para apresentar.", "bot", "err");
    const slides = apSlides(kind);
    if (!slides.length) return say("Não há o que apresentar ainda: importe uma planilha ou preencha o relatório.", "bot", "err");
    let light = false; try { light = localStorage.getItem(AP_TEMA) === "claro"; } catch {}
    ap = { kind, slides, i: 0, light }; presenting = true;
    closeAssist?.();
    destroyCharts(); $("#view").innerHTML = "";
    Chart.defaults.font.size = 15;
    const box = document.createElement("div");
    box.id = "apresenta"; box.className = `apresenta ${light ? "light" : ""}`; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Apresentação");
    box.innerHTML = `<div class="ap-progress"><i></i></div><div class="ap-stage"></div>
      <div class="ap-bar"><div class="row"><button type="button" class="btn ghost" data-ap="prev" aria-label="Slide anterior">◀</button><span class="ap-count"></span><button type="button" class="btn ghost" data-ap="next" aria-label="Próximo slide">▶</button></div>
      <div class="row"><button type="button" class="btn ghost" data-ap="tema">${light ? "Tema escuro" : "Tema claro"}</button><button type="button" class="btn ghost" data-ap="full">Tela cheia</button><button type="button" class="btn ghost" data-ap="pdf">Salvar PDF</button><button type="button" class="btn" data-ap="sair">Sair (Esc)</button></div></div>`;
    document.body.appendChild(box);
    box.addEventListener("click", apClick);
    let x0 = null;
    box.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) apGo(dx < 0 ? 1 : -1); }, { passive: true });
    apShow();
  }
  function apGo(d) { if (!ap) return; const n = Math.max(0, Math.min(ap.slides.length - 1, ap.i + d)); if (n !== ap.i) { ap.i = n; apShow(); } }
  function apStop() {
    if (!ap) return;
    destroyCharts(); $("#apresenta")?.remove(); ap = null; presenting = false;
    Chart.defaults.font.size = 12;
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    document.body.classList.remove("ap-printing");
    render();
  }
  function apClick(e) {
    e.stopPropagation(); // os cartões e gráficos não abrem os editores durante a apresentação
    const b = e.target.closest("[data-ap]");
    if (b) {
      const a = b.dataset.ap;
      if (a === "prev") apGo(-1); else if (a === "next") apGo(1); else if (a === "sair") apStop();
      else if (a === "tema") { ap.light = !ap.light; try { localStorage.setItem(AP_TEMA, ap.light ? "claro" : "escuro"); } catch {} $("#apresenta").classList.toggle("light", ap.light); b.textContent = ap.light ? "Tema escuro" : "Tema claro"; apShow(); }
      else if (a === "full") { const el = $("#apresenta"); if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); else (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.catch?.(() => {}); }
      else if (a === "pdf") apPdf();
      return;
    }
    if (e.target.closest(".ap-bar, a, button, input, select, canvas, .ap-tbl-wrap")) return;
    apGo(e.clientX < innerWidth * 0.3 ? -1 : 1);
  }
  // PDF: todos os slides empilhados, um por página (paisagem), e a janela de impressão.
  function apPdf() {
    const box = $("#apresenta"); if (!box) return;
    destroyCharts();
    box.classList.add("ap-all"); document.body.classList.add("ap-printing");
    const stage = box.querySelector(".ap-stage");
    stage.innerHTML = ap.slides.map(s => `<div class="ap-slide ap-s-${s.t}">${apSlideHtml(s)}</div>`).join("");
    [...stage.children].forEach((el, k) => apDraw(ap.slides[k], box));
    const back = () => { removeEventListener("afterprint", back); if (!ap) return; box.classList.remove("ap-all"); document.body.classList.remove("ap-printing"); apShow(); };
    addEventListener("afterprint", back);
    setTimeout(() => { try { window.print(); } catch { back(); } }, 300);
  }
  // Teclado: só a apresentação responde enquanto ela está aberta.
  addEventListener("keydown", e => {
    if (!ap) return;
    const k = e.key;
    if (["ArrowRight", "PageDown", " ", "Enter"].includes(k)) apGo(1);
    else if (["ArrowLeft", "PageUp", "Backspace"].includes(k)) apGo(-1);
    else if (k === "Home") { ap.i = 0; apShow(); }
    else if (k === "End") { ap.i = ap.slides.length - 1; apShow(); }
    else if (k === "Escape") { if (!document.fullscreenElement) apStop(); }
    else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  document.addEventListener("fullscreenchange", () => { if (ap && !document.body.classList.contains("ap-printing")) setTimeout(apShow, 50); });
