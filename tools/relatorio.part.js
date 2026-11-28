  /* =====================================================================
     Relatório de análise crítica (indicadores mensais da engenharia clínica)
     Estrutura: identificação, indicadores e metas, análise crítica de cada
     indicador, treinamentos, custos, tecnovigilância, implantações e projetos.
     Os números são digitados pelo usuário; os textos são gerados a partir deles
     (sem IA) e podem ser melhorados pela IA ligada. Exporta em Word e PDF.
     ===================================================================== */
  const RA_GROUPS = ["Conformidade de Planejamento", "Desempenho Operacional", "Efetividade da Manutenção"];
  // frase: {den} e {num} viram os números digitados.
  const RA_DEFAULTS = [
    { g: 0, nome: "Cumprimento do Plano de Manutenção Preventiva", formula: "(Preventivas realizadas no prazo ÷ Preventivas previstas) × 100", meta: 100, un: "%", sentido: "maior", per: "Anual", denL: "Qtd de OS abertas (previstas)", numL: "Qtd de OS fechadas", frase: "foram programadas {den} manutenções preventivas, das quais {num} foram concluídas", resFrase: "{res} de cumprimento do plano" },
    { g: 0, nome: "Cumprimento do Plano de Calibração", formula: "(Calibrações realizadas no prazo ÷ Calibrações previstas) × 100", meta: 100, un: "%", sentido: "maior", per: "Anual", denL: "Qtd de OS abertas (previstas)", numL: "Qtd de OS fechadas", frase: "foram programadas {den} calibrações, das quais {num} foram concluídas", resFrase: "{res} de cumprimento do plano" },
    { g: 0, nome: "Cumprimento do Plano de Segurança Elétrica", formula: "(Testes realizados no prazo ÷ Testes previstos) × 100", meta: 100, un: "%", sentido: "maior", per: "Anual", denL: "Qtd de OS abertas (previstas)", numL: "Qtd de OS fechadas", frase: "foram programados {den} testes de segurança elétrica, dos quais {num} foram realizados", resFrase: "{res} de cumprimento do plano" },
    { g: 0, nome: "Cumprimento das Qualificações Térmicas", formula: "(Qualificações realizadas no prazo ÷ Qualificações previstas) × 100", meta: 100, un: "%", sentido: "maior", per: "Anual", denL: "Qtd de OS abertas (previstas)", numL: "Qtd de OS fechadas", frase: "foram previstas {den} qualificações térmicas, das quais {num} foram realizadas", resFrase: "{res} de cumprimento do plano" },
    { g: 0, nome: "Cumprimento das Rondas Técnicas", formula: "(Rondas realizadas ÷ Rondas programadas) × 100", meta: 100, un: "%", sentido: "maior", per: "Mensal", denL: "Rondas programadas", numL: "Rondas realizadas", frase: "foram programadas {den} rondas técnicas, das quais {num} foram realizadas", resFrase: "{res} de cumprimento das rondas" },
    { g: 1, nome: "Atendimento de Manutenção Corretiva Interna Dentro do Prazo", formula: "(OS corretivas atendidas no prazo ÷ OS corretivas elegíveis) × 100", meta: 90, un: "%", sentido: "maior", per: "Mensal", denL: "Qtd de OS corretivas concluídas", numL: "Concluídas dentro do SLA", frase: "foram concluídas {den} ordens de serviço de manutenção corretiva interna, das quais {num} dentro do prazo estabelecido (SLA)", resFrase: "{res} de atendimento dentro do prazo" },
    { g: 1, nome: "Disponibilidade do Parque Tecnológico", formula: "(Equipamentos disponíveis ÷ Total de equipamentos) × 100", meta: 90, un: "%", sentido: "maior", per: "Mensal", denL: "Qtd total de EMH", numL: "EMH disponíveis", frase: "o parque tecnológico considerado foi composto por {den} equipamentos médico-hospitalares (EMH), dos quais {num} estavam disponíveis para uso", resFrase: "uma disponibilidade de {res}" },
    { g: 1, nome: "Tempo Médio de Indisponibilidade dos EMH", formula: "Tempo total de indisponibilidade ÷ Nº de equipamentos indisponíveis", meta: 10, un: "dias", sentido: "menor", per: "Mensal", denL: "Qtd de EMH indisponíveis", numL: "Tempo total de indisponibilidade (dias)", frase: "foram registrados {den} equipamentos indisponíveis, somando {num} dias de indisponibilidade", resFrase: "uma média de {res} de indisponibilidade por equipamento" },
    { g: 2, nome: "Índice de Reincidência de Manutenção Corretiva", formula: "(OS reincidentes ÷ OS corretivas consideradas) × 100", meta: 10, un: "%", sentido: "menor", per: "Mensal", denL: "Qtd de OS corretivas", numL: "OS corretivas reincidentes", frase: "foram registradas {den} ordens de serviço de manutenção corretiva, das quais {num} foram reincidentes", resFrase: "um índice de reincidência de {res}" },
  ];
  const RA_TEXTOS = {
    apres: "Este relatório apresenta, de forma objetiva e gerencial, a avaliação do desempenho dos processos de gestão dos equipamentos médico-hospitalares (EMH) da Engenharia Clínica, com base nos indicadores acompanhados pelo setor no período de {periodo}.",
    obj: "Analisar criticamente o desempenho da Engenharia Clínica por meio dos indicadores estabelecidos, avaliando os resultados, o cumprimento das metas, as tendências e os fatores que influenciaram o período.\n\nCom isso, busca-se identificar desvios e oportunidades de melhoria, definir e acompanhar ações corretivas e preventivas e apoiar a tomada de decisão, contribuindo para a disponibilidade, a confiabilidade e a segurança dos equipamentos.",
    disp: "A análise crítica é uma ferramenta de gestão: além dos números, procura entender o que influenciou o desempenho, identificar desvios, tendências e oportunidades de melhoria e acompanhar a efetividade das ações já adotadas.\n\nOs indicadores estão organizados em três grupos: Conformidade de Planejamento (cumprimento das atividades programadas), Desempenho Operacional (capacidade de resposta às demandas) e Efetividade da Manutenção (resultado das intervenções). A leitura conjunta dos grupos dá uma visão integrada do desempenho do setor.",
    campos: "Em cada indicador: Meta é o resultado esperado; Resultado atual é o desempenho alcançado no período; Tendência compara com o período anterior (favorável, estável ou desfavorável); Status indica se o resultado ficou dentro ou fora da meta; e Análise crítica traz a interpretação do resultado, as causas dos desvios, os impactos e as ações adotadas ou propostas.",
    treino: "Os treinamentos orientam os profissionais quanto ao uso correto e seguro dos equipamentos. A meta é a participação mínima de {meta}% do público previsto em cada treinamento; abaixo disso, avaliam-se as causas das ausências e a necessidade de novas turmas.",
    custo: "Os custos da Engenharia Clínica estão divididos em três grupos: custos fixos (contratos contínuos de manutenção, calibração, locação e suporte), serviços pontuais (intervenções fora dos contratos) e aquisição de peças. A divisão mostra onde os recursos são aplicados e ajuda a identificar oportunidades de redução.",
    tecno: "A Tecnovigilância acompanha alertas sanitários e queixas técnicas ou eventos adversos relacionados aos equipamentos, verificando se há equipamentos afetados no parque e conduzindo as tratativas necessárias.",
    proj: "São apresentados os principais projetos, implantações de equipamentos e melhorias de processos conduzidos ou acompanhados pela Engenharia Clínica no período, com status, entregas e próximos passos.",
  };
  const RA_MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const raMonthLabel = d => `${RA_MESES[d.getMonth()][0].toUpperCase()}${RA_MESES[d.getMonth()].slice(1)}/${d.getFullYear()}`;
  function raNextPeriod(p) {
    const m = String(p || "").match(/^([a-zç]+)\/(\d{4})$/i), i = m ? RA_MESES.indexOf(m[1].toLowerCase()) : -1;
    return i < 0 ? p : raMonthLabel(new Date(+m[2], i + 1, 1));
  }
  const raInd = d => ({ id: uid(), ...d, den: "", num: "", ant: "", causas: "", acoes: "", texto: "" });
  function raNew() {
    const now = new Date(), prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return {
      id: uid(), unidade: "", periodo: raMonthLabel(prev), mes: `${prev.getFullYear()}-${pad2(prev.getMonth() + 1)}`, auto: RA_AUTO_DEFAULT(), periodicidade: "Mensal", responsavel: "", data: `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`, fonte: "Software de gestão / controles internos",
      ind: RA_DEFAULTS.map(raInd), treinoMeta: 90, treinos: [], treinoTexto: "", custos: { fixos: [], pontuais: [], pecas: [] }, custoTexto: "", tecno: "", projetos: "",
      abrangencia: "Direção\nCoordenação de Engenharia Clínica\nCoordenação de Enfermagem\nContratos", siglas: "EMH: Equipamento Médico-Hospitalar\nOS: Ordem de Serviço\nSLA: Prazo de atendimento acordado\nANVISA: Agência Nacional de Vigilância Sanitária",
      textos: { ...RA_TEXTOS }, revisoes: [{ versao: "001", data: "", alteracao: "Emissão inicial", elab: "", aprov: "" }],
    };
  }
  const raEnsure = () => { if (!state.ra) state.ra = raNew(); if (!state.raHist) state.raHist = []; return state.ra; };
  const raNum = v => { if (v === "" || v == null) return null; const n = parseNum(v); return Number.isFinite(n) ? n : null; };
  const nfRa = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
  const raFmt = (v, un) => v == null ? "—" : un === "%" ? `${nfRa.format(v)}%` : `${nfRa.format(v)} ${un}`;
  const raMoney = v => `R$ ${(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  function raCalc(i) {
    const num = raNum(i.num), den = raNum(i.den), ant = raNum(i.ant), meta = raNum(i.meta) ?? 0;
    const res = den ? (num ?? 0) / den * (i.un === "%" ? 100 : 1) : null;
    const ok = res == null ? null : i.sentido === "menor" ? res <= meta + 1e-9 : res >= meta - 1e-9;
    let tend = "—", diff = null;
    if (res != null && ant != null) { diff = res - ant; tend = Math.abs(diff) < 0.005 ? "Estável" : (i.sentido === "menor" ? diff < 0 : diff > 0) ? "Favorável" : "Desfavorável"; }
    else if (res == null) tend = "Estável";
    return { num, den, ant, meta, res, ok, tend, diff, status: ok == null ? "Sem atividades previstas" : ok ? "Dentro da meta" : "Fora da meta" };
  }
  const raSentence = s => { s = String(s || "").trim(); return s && !/[.!?]$/.test(s) ? s + "." : s; };
  const raLower = s => s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
  // Texto da análise crítica no estilo do relatório, só com o que foi informado (sem inventar causas).
  function raAutoText(i) {
    const c = raCalc(i), u = i.un === "%" ? "pontos percentuais" : i.un, out = [];
    if (c.res == null) {
      out.push(`No período analisado, não houve atividades previstas para o indicador ${i.nome}. Dessa forma, o indicador permaneceu estável.`);
    } else {
      const fr = (i.frase || `${i.denL}: {den}; ${i.numL}: {num}`).replace("{den}", nfRa.format(c.den)).replace("{num}", nfRa.format(c.num ?? 0));
      out.push(`No período analisado, ${fr}, resultando em ${(i.resFrase || "{res}").replace("{res}", raFmt(c.res, i.un))}. Considerando a meta ${i.sentido === "menor" ? "máxima " : ""}estabelecida de ${raFmt(c.meta, i.un)}, o indicador ficou ${c.ok ? "dentro" : "fora"} da meta.`);
      if (c.ant != null) out.push(Math.abs(c.diff) < 0.005
        ? `Em comparação ao período anterior, que apresentou ${raFmt(c.ant, i.un)}, o indicador manteve-se estável.`
        : `Em comparação ao período anterior, que apresentou ${raFmt(c.ant, i.un)}, observa-se ${c.diff > 0 ? "aumento" : "redução"} de ${nfRa.format(Math.abs(c.diff))} ${u}, caracterizando tendência ${c.tend.toLowerCase()}.${i.sentido === "menor" ? " Para este indicador, quanto menor o resultado, melhor o desempenho." : ""}`);
    }
    if (i.causas.trim()) out.push(i.causas === i._autoCausas ? raSentence(i.causas) : `Fatores que influenciaram o resultado: ${raLower(raSentence(i.causas))}`);
    if (i.acoes.trim()) out.push(`Como plano de ação, ${raLower(raSentence(i.acoes))}`);
    else if (c.ok === false) out.push("Como o indicador ficou fora da meta, as ocorrências deverão ser acompanhadas individualmente, a fim de identificar as causas do desvio e prevenir recorrências.");
    else if (c.ok) out.push("Como medida de manutenção do desempenho, deverá ser mantido o acompanhamento sistemático, com monitoramento dos prazos e das pendências.");
    if (c.ok != null) out.push(`Diante dos resultados apresentados, o desempenho do indicador é considerado ${c.ok ? "satisfatório" : "insatisfatório"}.`);
    return out.join("\n\n");
  }
  function raTreinoCalc(t, meta) {
    const prev = raNum(t.prev) ?? 0, pres = raNum(t.pres) ?? 0, falt = Math.max(0, prev - pres);
    const pf = prev ? falt / prev * 100 : 0, ok = prev ? pres / prev * 100 >= meta - 1e-9 : null;
    return { prev, pres, falt, pf, ok, status: ok == null ? "—" : ok ? "Dentro da meta" : "Fora da meta" };
  }
  const raList = a => a.length <= 1 ? a.join("") : `${a.slice(0, -1).join(", ")} e ${a[a.length - 1]}`;
  function raTreinoText(r) {
    const ts = r.treinos.filter(t => t.nome.trim());
    if (!ts.length) return "No período analisado, não foram realizados treinamentos.";
    const cs = ts.map(t => ({ t, c: raTreinoCalc(t, r.treinoMeta) })), prev = cs.reduce((n, x) => n + x.c.prev, 0), pres = cs.reduce((n, x) => n + x.c.pres, 0);
    const fora = cs.filter(x => x.c.ok === false), out = [];
    out.push(`No período analisado, ${ts.length === 1 ? "foi realizado 1 treinamento" : `foram realizados ${ts.length} treinamentos`} (${raList(ts.map(t => t.nome.trim()))}). Foram previstos ${prev} participantes, dos quais ${pres} estiveram presentes${prev ? ` (${nfRa.format(pres / prev * 100)}% de presença)` : ""}.`);
    if (fora.length) {
      out.push(`Considerando a meta mínima de ${r.treinoMeta}% de participação, ${fora.length === 1 ? "o treinamento" : "os treinamentos"} ${raList(fora.map(x => `${x.t.nome.trim()} (${x.c.falt} faltoso${x.c.falt === 1 ? "" : "s"}, ${nfRa.format(x.c.pf)}%)`))} ${fora.length === 1 ? "ficou" : "ficaram"} fora da meta${fora.length < cs.length ? ", enquanto os demais alcançaram a participação esperada" : ""}.`);
      out.push("Como ação, recomenda-se o alinhamento com as lideranças dos setores envolvidos, a gestão dos faltosos e a programação de nova turma para alcançar o público previsto, principalmente para equipamentos de maior criticidade.");
    } else out.push(`Todos os treinamentos alcançaram a meta mínima de ${r.treinoMeta}% de participação, demonstrando adesão satisfatória.`);
    return out.join("\n\n");
  }
  function raCustoTot(r) {
    const s = k => r.custos[k].reduce((n, x) => n + (raNum(x.valor) || 0), 0);
    const f = s("fixos"), p = s("pontuais"), q = s("pecas"), t = f + p + q;
    return { f, p, q, t, pf: t ? f / t * 100 : 0, pp: t ? p / t * 100 : 0, pq: t ? q / t * 100 : 0 };
  }
  function raCustoText(r) {
    const c = raCustoTot(r);
    if (!c.t) return "No período analisado, não foram registrados custos.";
    const top = k => r.custos[k].filter(x => raNum(x.valor)).sort((a, b) => raNum(b.valor) - raNum(a.valor))[0];
    const tp = top("pontuais"), tq = top("pecas"), out = [];
    out.push(`No período analisado, os custos da Engenharia Clínica com contratos, serviços pontuais e aquisição de peças totalizaram ${raMoney(c.t)}. Desse montante, ${raMoney(c.f)} (${nfRa.format(c.pf)}%) correspondem aos custos fixos com contratos, ${raMoney(c.p)} (${nfRa.format(c.pp)}%) a serviços pontuais e ${raMoney(c.q)} (${nfRa.format(c.pq)}%) à aquisição de peças.`);
    if (tp) out.push(`Entre os serviços pontuais, o maior gasto foi com ${tp.equip || "o equipamento informado"}${tp.motivo ? ` (${raLower(tp.motivo)})` : ""}, no valor de ${raMoney(raNum(tp.valor))}.`);
    if (tq) out.push(`Na aquisição de peças, o maior valor foi ${tq.peca ? `${raLower(tq.peca)} para ${tq.equip || "o equipamento informado"}` : `para ${tq.equip || "o equipamento informado"}`}, no valor de ${raMoney(raNum(tq.valor))}. Os gastos com peças devem ser acompanhados de forma acumulada, principalmente quando houver substituições recorrentes no mesmo equipamento.`);
    out.push(`De forma consolidada, ${nfRa.format(c.pf)}% dos custos do período são fixos e ${nfRa.format(c.pp + c.pq)}% variáveis (serviços pontuais e peças). Os custos variáveis estão ligados às ocorrências do parque tecnológico e devem ser acompanhados mês a mês, avaliando, quando houver aumento recorrente, a revisão do plano de manutenção, a negociação de serviços ou a substituição de equipamentos.`);
    return out.join("\n\n");
  }
  const raTxt = (r, k) => (r.textos[k] || "").replaceAll("{periodo}", r.periodo).replaceAll("{meta}", r.treinoMeta);

  // ---------- Tela ----------
  const raTend = t => `<span class="ra-badge ${t === "Favorável" ? "ok" : t === "Desfavorável" ? "bad" : "neu"}">${t === "—" ? "Sem período anterior" : `Tendência ${t.toLowerCase()}`}</span>`;
  function raStatsHtml(i) {
    const c = raCalc(i);
    return `<span class="ra-res">${raFmt(c.res, i.un)}</span><span class="ra-badge ${c.ok ? "ok" : c.ok === false ? "bad" : "neu"}">${c.status}</span>${raTend(c.tend)}<span class="ra-meta">Meta ${i.sentido === "menor" ? "≤" : "≥"} ${raFmt(c.meta, i.un)}</span>`;
  }
  const raField = (label, attrs, val, type = "text") => `<label class="ra-f"><span>${label}</span><input ${attrs} type="${type}" value="${esc(val)}" ${type === "text" ? 'autocomplete="off"' : ""}></label>`;
  function raIndHtml(i) {
    const a = `data-rai="${i.id}"`;
    return `<div class="ra-ind-wrap"><article class="ra-ind" id="ra-${i.id}">
      <div class="ra-ind-main">
        <div class="ra-ind-head"><h3>${esc(i.nome)}</h3><small>${esc(i.formula)}</small></div>
        <div class="ra-stats" data-rastats="${i.id}">${raStatsHtml(i)}</div>
        <div class="ra-grid">
          ${raField(esc(i.denL), `${a} data-k="den" inputmode="decimal"`, i.den)}
          ${raField(esc(i.numL), `${a} data-k="num" inputmode="decimal"`, i.num)}
          ${raField(`Resultado do período anterior (${i.un})`, `${a} data-k="ant" inputmode="decimal"`, i.ant)}
        </div>
        <label class="ra-f"><span>O que aconteceu no período (causas, equipamentos, pendências)</span><textarea ${a} data-k="causas" rows="2" placeholder="Ex.: 1 preventiva não realizada porque o fornecedor reagendou a visita">${esc(i.causas)}</textarea></label>
        <label class="ra-f"><span>Ações adotadas ou propostas</span><textarea ${a} data-k="acoes" rows="2" placeholder="Ex.: alinhar o cronograma do sistema com a agenda do fornecedor">${esc(i.acoes)}</textarea></label>
        <label class="ra-f"><span>Análise crítica (vai para o relatório)</span><textarea ${a} data-k="texto" rows="6" placeholder="Toque em “Gerar texto” para montar a análise a partir dos números e das anotações acima.">${esc(i.texto)}</textarea></label>
        <div class="row"><button type="button" class="btn" data-ra="gen" data-id="${i.id}">Gerar texto</button><button type="button" class="btn ghost" data-ra="ai" data-id="${i.id}">✨ Melhorar com IA</button>
          <details class="ra-cfg"><summary>Ajustar indicador</summary><div class="ra-grid">
            ${raField("Nome", `${a} data-k="nome" data-redraw`, i.nome)}
            ${raField("Como é medido", `${a} data-k="formula" data-redraw`, i.formula)}
            ${raField(`Meta (${i.un})`, `${a} data-k="meta" inputmode="decimal"`, i.meta)}
            <label class="ra-f"><span>Unidade</span><select ${a} data-k="un" data-redraw><option ${i.un === "%" ? "selected" : ""}>%</option><option ${i.un === "dias" ? "selected" : ""}>dias</option><option ${i.un === "horas" ? "selected" : ""}>horas</option></select></label>
            <label class="ra-f"><span>Melhor quando</span><select ${a} data-k="sentido"><option value="maior" ${i.sentido === "maior" ? "selected" : ""}>maior (atingir a meta)</option><option value="menor" ${i.sentido === "menor" ? "selected" : ""}>menor (não passar da meta)</option></select></label>
            ${raField("Periodicidade", `${a} data-k="per"`, i.per)}
            ${raField("Nome do total (base)", `${a} data-k="denL" data-redraw`, i.denL)}
            ${raField("Nome da parte (resultado)", `${a} data-k="numL" data-redraw`, i.numL)}
          </div><button type="button" class="btn danger" data-ra="delInd" data-id="${i.id}">Remover indicador</button></details>
        </div>
      </div>
      <div class="ra-chart"><canvas data-rachart="${i.id}" aria-label="Gráfico de ${esc(i.nome)}"></canvas></div>
    </article></div>`;
  }
  const raCellIn = (attrs, val, ph = "", mode = "") => `<input ${attrs} value="${esc(val)}" placeholder="${esc(ph)}" ${mode ? `inputmode="${mode}"` : ""} autocomplete="off">`;
  const raTreinoCells = (c, k) => `<td class="ra-calc" data-ratf="${k}">${c.falt} (${nfRa.format(c.pf)}%)</td><td class="ra-calc ${c.ok ? "ok" : c.ok === false ? "bad" : ""}" data-ratst="${k}">${c.status}</td>`;
  function raTreinoHtml(r) {
    return `<div class="ra-tbl-wrap"><table class="ra-tbl"><thead><tr><th>Treinamento</th><th>Data</th><th>Público-alvo</th><th>Previstos</th><th>Presentes</th><th>Faltosos</th><th>Status</th><th></th></tr></thead><tbody>
      ${r.treinos.map((t, k) => { const c = raTreinoCalc(t, r.treinoMeta), a = `data-rat="${k}"`; return `<tr>
        <td>${raCellIn(`${a} data-k="nome"`, t.nome, "Ex.: Uso do desfibrilador")}</td><td>${raCellIn(`${a} data-k="data"`, t.data, "dd/mm")}</td><td>${raCellIn(`${a} data-k="publico"`, t.publico, "Enfermagem")}</td>
        <td>${raCellIn(`${a} data-k="prev"`, t.prev, "0", "numeric")}</td><td>${raCellIn(`${a} data-k="pres"`, t.pres, "0", "numeric")}</td>
        ${raTreinoCells(c, k)}<td><button type="button" class="icon-btn" data-ra="delRow" data-list="treinos" data-k="${k}" aria-label="Remover linha">${ICONS.x}</button></td></tr>`; }).join("")}
      </tbody></table></div>
      <div class="row"><button type="button" class="btn" data-ra="addRow" data-list="treinos">${ICONS.plus}Adicionar treinamento</button><label class="ra-f ra-inline"><span>Meta de participação (%)</span><input data-raf="treinoMeta" value="${esc(r.treinoMeta)}" inputmode="numeric"></label></div>`;
  }
  const RA_COST_COLS = { fixos: [["contrato", "Contrato / serviço", "Ex.: Manutenção de autoclaves"], ["equip", "Equipamento", "Autoclaves"], ["valor", "Valor mensal (R$)", "0,00"]], pontuais: [["equip", "Equipamento", "Ex.: Ventilador pulmonar"], ["servico", "Serviço realizado", "Troca de sensor"], ["motivo", "Motivo da contratação", "Equipamento sem funcionar"], ["valor", "Valor (R$)", "0,00"]], pecas: [["equip", "Equipamento", "Ex.: Monitor multiparâmetro"], ["peca", "Peça / componente", "Cabo de ECG"], ["motivo", "Motivo da substituição", "Desgaste"], ["valor", "Valor (R$)", "0,00"]] };
  const RA_COST_NAME = { fixos: "Custos fixos (contratos)", pontuais: "Serviços pontuais", pecas: "Aquisição de peças" };
  function raCustoHtml(r) {
    const c = raCustoTot(r);
    return Object.entries(RA_COST_COLS).map(([k, cols]) => `<h3 class="ra-h3">${RA_COST_NAME[k]} <small data-rasub="${k}">${raMoney(c[{ fixos: "f", pontuais: "p", pecas: "q" }[k]])}</small></h3>
      <div class="ra-tbl-wrap"><table class="ra-tbl"><thead><tr>${cols.map(x => `<th>${x[1]}</th>`).join("")}<th></th></tr></thead><tbody>
      ${r.custos[k].map((row, n) => `<tr>${cols.map(([f, , ph]) => `<td>${raCellIn(`data-rac="${k}" data-n="${n}" data-k="${f}"`, row[f] || "", ph, f === "valor" ? "decimal" : "")}</td>`).join("")}<td><button type="button" class="icon-btn" data-ra="delRow" data-list="${k}" data-k="${n}" aria-label="Remover linha">${ICONS.x}</button></td></tr>`).join("")}
      </tbody></table></div><button type="button" class="btn" data-ra="addRow" data-list="${k}">${ICONS.plus}Adicionar linha</button>`).join("")
      + `<p class="ra-total" data-ratotal>${raTotalHtml(c)}</p>`;
  }
  const raTotalHtml = c => `Total do período: <b>${raMoney(c.t)}</b> · fixos ${nfRa.format(c.pf)}% · pontuais ${nfRa.format(c.pp)}% · peças ${nfRa.format(c.pq)}%`;
  const raTa = (k, val, rows, ph = "") => `<textarea data-raf="${k}" rows="${rows}" placeholder="${esc(ph)}">${esc(val)}</textarea>`;
  function viewRelatorio() {
    const r = raEnsure(), cs = r.ind.map(raCalc), filled = cs.filter(c => c.ok != null), ok = filled.filter(c => c.ok).length;
    const aiTxt = aiOn() ? "" : ` title="Ligue uma IA em ⚙️ Configurações"`;
    return `<div class="ra">
      <div class="topbar"><div><h1>Relatório de análise crítica</h1><p>${esc(r.periodo)} · ${filled.length ? `${ok} de ${filled.length} indicadores dentro da meta` : "preencha os números dos indicadores"}${state.raHist.length ? ` · ${state.raHist.length} mês(es) anterior(es) guardado(s)` : ""}</p></div>
        <div class="row"><button type="button" class="btn" data-ra="genAll">Gerar todos os textos</button><button type="button" class="btn"${aiTxt} data-ra="aiAll">✨ Melhorar todos com IA</button><button type="button" class="btn primary" data-ra="word">${ICONS.dl}Baixar Word</button><button type="button" class="btn" data-ra="print">Imprimir / PDF</button><button type="button" class="btn" data-act="present">${ICONS.present}Apresentar</button><button type="button" class="btn ghost" data-ra="novoMes">Começar próximo mês</button>${filled.length ? "" : `<button type="button" class="btn ghost" data-ra="exemplo">Preencher com exemplo fictício</button>`}</div></div>
      <p class="ra-status" id="raStatus" role="status"></p>
      <section class="panel"><div class="panel-head"><h2>1. Identificação do relatório</h2></div><div class="ra-body"><div class="ra-grid">
        ${raField("Unidade", `data-raf="unidade" placeholder="Nome da unidade"`, r.unidade)}${raField("Período de análise", `data-raf="periodo"`, r.periodo)}
        ${raField("Periodicidade", `data-raf="periodicidade"`, r.periodicidade)}${raField("Responsável pela análise", `data-raf="responsavel"`, r.responsavel)}
        ${raField("Data da análise", `data-raf="data"`, r.data, "date")}${raField("Fonte dos dados", `data-raf="fonte"`, r.fonte)}
        <label class="ra-f"><span>Formato do Word / PDF</span><select data-raf="formato"><option value="dados" ${(r.formato || "dados") === "dados" ? "selected" : ""}>Só dados e gráficos</option><option value="completo" ${r.formato === "completo" ? "selected" : ""}>Completo (com textos e análises)</option></select></label>
      </div></div></section>
      ${raAutoHtml(r)}
      ${RA_GROUPS.map((g, gi) => `<section class="panel"><div class="panel-head"><h2>${gi + 2}. ${g}</h2><button type="button" class="btn ghost" data-ra="addInd" data-g="${gi}">${ICONS.plus}Indicador</button></div><div class="ra-body">
        ${r.ind.filter(i => i.g === gi).map(raIndHtml).join("") || `<p class="hint">Nenhum indicador neste grupo.</p>`}</div></section>`).join("")}
      <section class="panel"><div class="panel-head"><h2>5. Treinamentos</h2></div><div class="ra-body" data-rasec="treinos">${raTreinoHtml(r)}
        <label class="ra-f"><span>Análise crítica dos treinamentos</span>${raTa("treinoTexto", r.treinoTexto, 5, "Toque em “Gerar texto”.")}</label>
        <div class="row"><button type="button" class="btn" data-ra="genTreino">Gerar texto</button><button type="button" class="btn ghost" data-ra="aiTreino">✨ Melhorar com IA</button></div></div></section>
      <section class="panel"><div class="panel-head"><h2>6. Custos</h2></div><div class="ra-body"><div data-rasec="custos">${raCustoHtml(r)}</div>
        <label class="ra-f"><span>Análise dos custos</span>${raTa("custoTexto", r.custoTexto, 6, "Toque em “Gerar texto”.")}</label>
        <div class="row"><button type="button" class="btn" data-ra="genCusto">Gerar texto</button><button type="button" class="btn ghost" data-ra="aiCusto">✨ Melhorar com IA</button></div></div></section>
      <section class="panel"><div class="panel-head"><h2>7. Tecnovigilância</h2></div><div class="ra-body">${raTa("tecno", r.tecno, 4, "Alertas recebidos, queixas técnicas, eventos adversos e tratativas do período. Se não houve, escreva isso.")}</div></section>
      <section class="panel"><div class="panel-head"><h2>8. Implantações e projetos</h2></div><div class="ra-body">${raTa("projetos", r.projetos, 4, "Equipamentos recebidos, testes, implantações e melhorias de processo do período.")}</div></section>
      <section class="panel"><details class="ra-fixed"><summary class="panel-head"><h2>Textos fixos do relatório</h2><span class="sub">apresentação, objetivo, abrangência, siglas, versões</span></summary><div class="ra-body">
        ${[["apres", "Apresentação"], ["obj", "Objetivo"], ["disp", "Disposições gerais"], ["campos", "Explicação dos campos da análise"], ["treino", "Introdução de treinamentos"], ["custo", "Introdução de custos"], ["tecno", "Introdução de tecnovigilância"], ["proj", "Introdução de implantações e projetos"]].map(([k, l]) => `<label class="ra-f"><span>${l}</span><textarea data-ratx="${k}" rows="3">${esc(r.textos[k])}</textarea></label>`).join("")}
        <label class="ra-f"><span>Abrangência (um por linha)</span>${raTa("abrangencia", r.abrangencia, 4)}</label>
        <label class="ra-f"><span>Siglário (um por linha, “SIGLA: significado”)</span>${raTa("siglas", r.siglas, 4)}</label>
        <div class="ra-tbl-wrap"><table class="ra-tbl"><thead><tr><th>Versão</th><th>Data</th><th>Alteração</th><th>Elaboração</th><th>Aprovação</th><th></th></tr></thead><tbody>
          ${r.revisoes.map((v, n) => `<tr>${["versao", "data", "alteracao", "elab", "aprov"].map(f => `<td>${raCellIn(`data-rav="${n}" data-k="${f}"`, v[f] || "")}</td>`).join("")}<td><button type="button" class="icon-btn" data-ra="delRow" data-list="revisoes" data-k="${n}" aria-label="Remover linha">${ICONS.x}</button></td></tr>`).join("")}
        </tbody></table></div><button type="button" class="btn" data-ra="addRow" data-list="revisoes">${ICONS.plus}Adicionar versão</button>
        <p class="hint">“{periodo}” e “{meta}” são trocados pelo período e pela meta de participação.</p>
      </div></details></section>
    </div>`;
  }
  // Gráfico: meses guardados + mês atual, com a linha da meta.
  function raSeries(i) {
    const hist = (state.raHist || []).slice(-5).map(h => ({ p: h.periodo, v: h.res?.[i.nome] ?? null }));
    const c = raCalc(i);
    if (!hist.length && c.ant != null) hist.push({ p: state.ra.mes && typeof raPrevYm === "function" ? raMonthName(raPrevYm(state.ra.mes)) : "Período anterior", v: c.ant });
    return [...hist, { p: state.ra.periodo, v: c.res, cur: true }];
  }
  function raChartConfig(i, light) {
    const s = raSeries(i), c = raCalc(i), css = getComputedStyle(document.documentElement);
    const col = v => css.getPropertyValue(v).trim();
    const good = light ? "#2e8b57" : col("--good"), bad = light ? "#c0392b" : col("--bad"), old = light ? "#9aa5b1" : col("--border-strong"), txt = light ? "#222" : col("--text-2"), grid = light ? "#e3e6ea" : col("--grid");
    return {
      type: "bar",
      data: { labels: s.map(x => x.p), datasets: [
        { type: "bar", label: "Resultado", data: s.map(x => x.v), backgroundColor: s.map(x => x.cur ? (c.ok === false ? bad : good) : old), borderRadius: 4, maxBarThickness: 56 },
        { type: "line", label: `Meta (${raFmt(c.meta, i.un)})`, data: s.map(() => c.meta), borderColor: light ? "#1f3864" : col("--warn"), borderDash: [6, 4], borderWidth: 2, pointRadius: 0, fill: false },
      ] },
      options: { responsive: !light, maintainAspectRatio: false, animation: false, devicePixelRatio: light ? 2 : undefined,
        plugins: { legend: { labels: { color: txt, boxWidth: 12 } }, title: { display: !!light, text: i.nome, color: txt, font: { size: 15 } }, tooltip: { callbacks: { label: x => `${x.dataset.label}: ${raFmt(x.raw, i.un)}` } } },
        scales: { x: { ticks: { color: txt }, grid: { display: false } }, y: { beginAtZero: true, suggestedMax: i.un === "%" ? 100 : undefined, ticks: { color: txt, callback: v => i.un === "%" ? v + "%" : v }, grid: { color: grid } } } },
      plugins: light ? [{ id: "fundo", beforeDraw: ch => { const x = ch.ctx; x.save(); x.fillStyle = "#fff"; x.fillRect(0, 0, ch.width, ch.height); x.restore(); } }] : [],
    };
  }
  function drawRaCharts() {
    if (typeof Chart === "undefined") return;
    document.querySelectorAll("canvas[data-rachart]").forEach(cv => {
      const i = state.ra.ind.find(x => x.id === cv.dataset.rachart); if (!i) return;
      charts.push(new Chart(cv, raChartConfig(i)));
    });
  }
  function raRedrawChart(id) {
    const cv = document.querySelector(`canvas[data-rachart="${id}"]`); if (!cv || typeof Chart === "undefined") return;
    const old = charts.find(c => c.canvas === cv); if (old) { old.destroy(); charts = charts.filter(c => c !== old); }
    const i = state.ra.ind.find(x => x.id === id); if (i) charts.push(new Chart(cv, raChartConfig(i)));
  }
  function raChartPng(i) {
    if (typeof Chart === "undefined") return null;
    const cv = document.createElement("canvas"); cv.width = 900; cv.height = 420; cv.style.cssText = "position:fixed;left:-9999px;width:900px;height:420px";
    document.body.appendChild(cv);
    const ch = new Chart(cv, raChartConfig(i, true)); const url = ch.toBase64Image("image/png"); ch.destroy(); cv.remove();
    return url;
  }

  // ---------- Edição ----------
  // Digitação: guarda e atualiza só os números calculados (o teclado não fecha).
  function raInput(t) {
    const r = state.ra; if (!r) return false;
    if (raAutoInput(t)) return true;
    if (t.dataset.rai) {
      const i = r.ind.find(x => x.id === t.dataset.rai); if (!i) return true;
      i[t.dataset.k] = t.value;
      const st = document.querySelector(`[data-rastats="${i.id}"]`); if (st) st.innerHTML = raStatsHtml(i);
    } else if (t.dataset.raf) r[t.dataset.raf] = t.dataset.raf === "treinoMeta" ? (raNum(t.value) ?? 90) : t.value;
    else if (t.dataset.ratx) r.textos[t.dataset.ratx] = t.value;
    else if (t.dataset.rat !== undefined) r.treinos[+t.dataset.rat][t.dataset.k] = t.value;
    else if (t.dataset.rac) r.custos[t.dataset.rac][+t.dataset.n][t.dataset.k] = t.value;
    else if (t.dataset.rav !== undefined) r.revisoes[+t.dataset.rav][t.dataset.k] = t.value;
    else return false;
    if (t.dataset.rat !== undefined || t.dataset.raf === "treinoMeta") r.treinos.forEach((x, k) => {
      const c = raTreinoCalc(x, r.treinoMeta), f = document.querySelector(`[data-ratf="${k}"]`), st = document.querySelector(`[data-ratst="${k}"]`);
      if (f) f.textContent = `${c.falt} (${nfRa.format(c.pf)}%)`;
      if (st) { st.textContent = c.status; st.className = `ra-calc ${c.ok ? "ok" : c.ok === false ? "bad" : ""}`; }
    });
    if (t.dataset.rac) {
      const c = raCustoTot(r), tot = document.querySelector("[data-ratotal]"), sub = document.querySelector(`[data-rasub="${t.dataset.rac}"]`);
      if (tot) tot.innerHTML = raTotalHtml(c);
      if (sub) sub.textContent = raMoney(c[{ fixos: "f", pontuais: "p", pecas: "q" }[t.dataset.rac]]);
    }
    save(); return true;
  }
  // Ao sair do campo: redesenha o gráfico do indicador; mudanças de nome/unidade redesenham a tela.
  function raChange(t) {
    if (!state.ra) return false;
    // Adiado: o "change" chega no meio do clique em outro botão, e redesenhar ali quebra a tela.
    if (t.dataset.raauto === "mes") { setTimeout(() => raAutoFill(), 0); return true; }
    if (t.dataset.raauto || t.dataset.racol || t.dataset.rapal) { setTimeout(() => { if (state.ra.auto?.lastRun) raAutoFill(true); else if (t.dataset.raauto === "sheet") render(); }, 0); return true; }
    if (t.dataset.rai) { if (t.dataset.redraw !== undefined) render(); else raRedrawChart(t.dataset.rai); return true; }
    if (t.dataset.raf === "periodo") { document.querySelectorAll("canvas[data-rachart]").forEach(cv => raRedrawChart(cv.dataset.rachart)); return true; }
    return !!(t.dataset.raf || t.dataset.ratx || t.dataset.rav !== undefined || t.dataset.rat !== undefined || t.dataset.rac);
  }
  const raStatus = (msg, err) => { const s = $("#raStatus"); if (s) { s.innerHTML = msg; s.classList.toggle("err", !!err); } };
  const raSetText = (sel, val) => { const el = document.querySelector(sel); if (el) el.value = val; };
  // IA só reescreve: os números e fatos vêm dos dados, e o texto pronto continua editável.
  const RA_AI_RULES = "Você escreve trechos de um relatório mensal de análise crítica de indicadores da Engenharia Clínica (gestão de equipamentos médico-hospitalares), em português do Brasil, tom técnico e gerencial, impessoal. Use SOMENTE os números e fatos fornecidos: não invente causas, equipamentos, datas, valores, fornecedores ou ações. Se não houver causas informadas e o resultado estiver fora da meta, diga que as causas devem ser levantadas e acompanhadas. Estrutura: resultado e meta; comparação com o período anterior e tendência; causas e impactos informados; plano de ação ou manutenção do desempenho; conclusão (satisfatório ou insatisfatório). De 2 a 4 parágrafos curtos, sem títulos, sem listas, sem markdown. Responda só com o texto.";
  async function raAiWrite(prompt) {
    const e = aiEngine();
    if (!e) throw { code: "off" };
    if (e.kind === "sample") {
      const sample = await sampleReady; if (!sample) throw { code: "off" };
      const r = await sample([{ role: "user", content: `${RA_AI_RULES}\n\n${prompt}` }], { modelTier: "default" });
      return String(r.text || "").trim();
    }
    const r = await aiChatRun(e.id, RA_AI_RULES, [{ role: "user", content: prompt }], [], undefined);
    return String(r.text || "").trim();
  }
  const raAiErr = e => e?.code === "off" ? `Para melhorar com IA, ligue uma IA em ⚙️ Configurações. Sem IA, use <b>Gerar texto</b>.` : (aiErrorText(e, aiEngine()?.id) || "A IA não respondeu agora. O texto gerado sem IA continua valendo.");
  function raIndPrompt(i) {
    const c = raCalc(i);
    return `Indicador: ${i.nome}\nComo é medido: ${i.formula}\nMeta: ${i.sentido === "menor" ? "no máximo" : "no mínimo"} ${raFmt(c.meta, i.un)}\n${i.denL}: ${c.den ?? "não informado"}\n${i.numL}: ${c.num ?? "não informado"}\nResultado do período (${state.ra.periodo}): ${raFmt(c.res, i.un)}\nResultado do período anterior: ${raFmt(c.ant, i.un)}\nStatus: ${c.status}\nTendência: ${c.tend}\nO que aconteceu (anotações do responsável): ${i.causas.trim() || "nada informado"}\nAções adotadas ou propostas: ${i.acoes.trim() || "nada informado"}\nRascunho atual: ${i.texto.trim() || raAutoText(i)}`;
  }
  async function raAiInd(i) {
    const t = await raAiWrite(raIndPrompt(i)); if (!t) throw { code: "empty" };
    i.texto = t; raSetText(`textarea[data-rai="${i.id}"][data-k="texto"]`, t); save();
  }
  async function raAiTreino() {
    const r = state.ra, rows = r.treinos.map(t => { const c = raTreinoCalc(t, r.treinoMeta); return `- ${t.nome} (${t.data || "sem data"}, ${t.publico || "público não informado"}): previstos ${c.prev}, presentes ${c.pres}, faltosos ${c.falt} (${nfRa.format(c.pf)}%), ${c.status}`; }).join("\n");
    const t = await raAiWrite(`Trecho: análise crítica dos treinamentos do período ${r.periodo}. Meta: participação mínima de ${r.treinoMeta}% do público previsto. A Engenharia Clínica oferece o treinamento; a gestão dos faltosos é da liderança de cada área.\nTreinamentos:\n${rows || "nenhum"}\nRascunho atual: ${r.treinoTexto.trim() || raTreinoText(r)}`);
    if (t) { r.treinoTexto = t; raSetText('textarea[data-raf="treinoTexto"]', t); save(); }
  }
  async function raAiCusto() {
    const r = state.ra, c = raCustoTot(r), lin = k => r.custos[k].map(x => `- ${Object.values(x).join(" | ")}`).join("\n") || "nenhum";
    const t = await raAiWrite(`Trecho: análise dos custos da Engenharia Clínica no período ${r.periodo}. Total ${raMoney(c.t)}: fixos ${raMoney(c.f)} (${nfRa.format(c.pf)}%), serviços pontuais ${raMoney(c.p)} (${nfRa.format(c.pp)}%), peças ${raMoney(c.q)} (${nfRa.format(c.pq)}%).\nContratos:\n${lin("fixos")}\nServiços pontuais:\n${lin("pontuais")}\nPeças:\n${lin("pecas")}\nRascunho atual: ${r.custoTexto.trim() || raCustoText(r)}`);
    if (t) { r.custoTexto = t; raSetText('textarea[data-raf="custoTexto"]', t); save(); }
  }
  let raBusy = false;
  async function raAction(t) {
    const r = raEnsure(), a = t.dataset.ra, id = t.dataset.id, ind = id && r.ind.find(x => x.id === id);
    if (a === "gen" && ind) { ind.texto = raAutoText(ind); raSetText(`textarea[data-rai="${id}"][data-k="texto"]`, ind.texto); save(); return; }
    if (a === "genTreino") { r.treinoTexto = raTreinoText(r); raSetText('textarea[data-raf="treinoTexto"]', r.treinoTexto); save(); return; }
    if (a === "genCusto") { r.custoTexto = raCustoText(r); raSetText('textarea[data-raf="custoTexto"]', r.custoTexto); save(); return; }
    if (a === "genAll") {
      r.ind.forEach(i => { i.texto = raAutoText(i); });
      r.treinoTexto = raTreinoText(r); r.custoTexto = raCustoText(r); render(); raStatus("Textos gerados a partir dos números e das anotações. Revise e ajuste o que quiser."); return;
    }
    if (/^ai/.test(a)) {
      if (raBusy) return; if (!aiOn()) return raStatus(raAiErr({ code: "off" }), true);
      raBusy = true; t.disabled = true;
      try {
        if (a === "ai" && ind) { raStatus(`Escrevendo a análise de <b>${esc(ind.nome)}</b>…`); await raAiInd(ind); raStatus("Pronto. Revise o texto antes de entregar."); }
        else if (a === "aiTreino") { raStatus("Escrevendo a análise dos treinamentos…"); await raAiTreino(); raStatus("Pronto. Revise o texto antes de entregar."); }
        else if (a === "aiCusto") { raStatus("Escrevendo a análise dos custos…"); await raAiCusto(); raStatus("Pronto. Revise o texto antes de entregar."); }
        else if (a === "aiAll") {
          const list = r.ind.filter(i => raCalc(i).den != null || i.causas.trim());
          for (const [n, i] of list.entries()) { raStatus(`Escrevendo ${n + 1} de ${list.length + 2}: <b>${esc(i.nome)}</b>…`); await raAiInd(i); }
          if (r.treinos.length) { raStatus(`Escrevendo os treinamentos…`); await raAiTreino(); }
          if (raCustoTot(r).t) { raStatus(`Escrevendo os custos…`); await raAiCusto(); }
          raStatus(`Pronto: ${list.length} indicador(es)${r.treinos.length ? ", treinamentos" : ""}${raCustoTot(r).t ? " e custos" : ""}. Revise os textos antes de entregar.`);
        }
      } catch (e) { raStatus(raAiErr(e), true); }
      finally { raBusy = false; t.disabled = false; }
      return;
    }
    if (a === "addRow") {
      const L = t.dataset.list, blank = L === "treinos" ? { nome: "", data: "", publico: "", prev: "", pres: "" } : L === "revisoes" ? { versao: pad2(r.revisoes.length + 1).padStart(3, "0"), data: "", alteracao: "", elab: "", aprov: "" } : Object.fromEntries(RA_COST_COLS[L].map(([f]) => [f, ""]));
      (L === "treinos" ? r.treinos : L === "revisoes" ? r.revisoes : r.custos[L]).push(blank); render(); return;
    }
    if (a === "delRow") { const L = t.dataset.list; (L === "treinos" ? r.treinos : L === "revisoes" ? r.revisoes : r.custos[L]).splice(+t.dataset.k, 1); render(); return; }
    if (a === "addInd") { r.ind.push(raInd({ g: +t.dataset.g, nome: "Novo indicador", formula: "(Parte ÷ Total) × 100", meta: 100, un: "%", sentido: "maior", per: "Mensal", denL: "Total", numL: "Parte", frase: "" })); render(); return; }
    if (a === "delInd" && ind) {
      if (!t.dataset.armed) { t.dataset.armed = "1"; t.textContent = "Confirmar remoção"; setTimeout(() => { if (t.isConnected) { delete t.dataset.armed; t.textContent = "Remover indicador"; } }, 4000); return; }
      r.ind = r.ind.filter(x => x !== ind); render(); return;
    }
    if (a === "novoMes") {
      if (!t.dataset.armed) { t.dataset.armed = "1"; t.textContent = "Confirmar: guardar este mês e começar o próximo"; setTimeout(() => { if (t.isConnected) { delete t.dataset.armed; t.textContent = "Começar próximo mês"; } }, 5000); return; }
      raNovoMes(); return;
    }
    if (a === "exemplo") { raExemplo(); return; }
    if (a === "auto") { raAutoFill(); return; }
    if (a === "word") { await raWord(); return; }
    if (a === "print") { await raPrint(); return; }
  }
  // Exemplo com números inventados, para conhecer o relatório sem digitar tudo.
  function raExemplo() {
    const r = state.ra, v = [[20, 18, "100"], [12, 12, "95"], [80, 79, "100"], ["", "", ""], [10, 10, "80"], [40, 33, "88"], [300, 296, "99,3"], [6, 72, "9"], [25, 3, "4"]];
    r.ind.slice(0, v.length).forEach((i, k) => { [i.den, i.num, i.ant] = v[k].map(String); i.causas = i.acoes = ""; i.texto = ""; });
    r.ind[0].causas = "2 preventivas reagendadas pelo fornecedor para o mês seguinte"; r.ind[0].acoes = "alinhar o cronograma do sistema com a agenda do fornecedor";
    if (r.ind[5]) { r.ind[5].causas = "concentração de chamados no fim do expediente de sexta-feira"; }
    r.unidade = r.unidade || "Unidade Exemplo (fictícia)"; r.responsavel = r.responsavel || "Fulano de Tal";
    r.treinos = [{ nome: "Uso do desfibrilador", data: "08/10", publico: "Enfermagem", prev: "12", pres: "12" }, { nome: "Bomba de infusão", data: "22/10", publico: "Enfermagem", prev: "10", pres: "6" }];
    r.custos = { fixos: [{ contrato: "Manutenção de autoclaves", equip: "Autoclaves", valor: "9.000,00" }, { contrato: "Calibração", equip: "Termohigrômetros", valor: "800,00" }, { contrato: "Software de gestão", equip: "Sistema", valor: "1.200,00" }], pontuais: [{ equip: "Ventilador pulmonar", servico: "Troca de sensor", motivo: "Sensor com defeito", valor: "2.300,00" }], pecas: [{ equip: "Monitor multiparâmetro", peca: "Cabo de ECG", motivo: "Desgaste", valor: "250,00" }] };
    r.tecno = "No período, não houve alertas aplicáveis aos equipamentos da unidade."; r.projetos = "Recebimento e testes de um equipamento em demonstração, com abertura das ordens de serviço de recebimento.";
    r.ind.forEach(i => { i.texto = raAutoText(i); }); r.treinoTexto = raTreinoText(r); r.custoTexto = raCustoText(r);
    render(); raStatus("Preenchi com <b>números inventados</b> para você conhecer o relatório. Para usar de verdade, troque pelos seus números (ou toque em <b>Começar próximo mês</b> depois).");
  }
  // (preenchimento automático: tools/relatorio-auto.part.js)
  // Guarda os resultados do mês (para tendência e gráficos) e começa o próximo com a mesma configuração.
  function raNovoMes() {
    const r = state.ra, res = {};
    r.ind.forEach(i => { res[i.nome] = raCalc(i).res; });
    state.raHist.push({ periodo: r.periodo, res, salvoEm: Date.now(), copia: JSON.parse(JSON.stringify(r)) });
    if (state.raHist.length > 24) state.raHist.shift();
    const n = { ...JSON.parse(JSON.stringify(r)), id: uid(), periodo: raNextPeriod(r.periodo), treinos: [], treinoTexto: "", custoTexto: "", tecno: "", projetos: "" };
    n.ind = r.ind.map(i => ({ ...i, id: uid(), ant: raCalc(i).res == null ? "" : String(Math.round(raCalc(i).res * 100) / 100).replace(".", ","), den: "", num: "", causas: "", acoes: "", texto: "" }));
    n.custos = { fixos: r.custos.fixos.map(x => ({ ...x })), pontuais: [], pecas: [] }; // contratos continuam no mês seguinte
    if (r.mes) { const [y, m] = r.mes.split("-").map(Number), d = new Date(y, m, 1); n.mes = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`; }
    n.auto = { ...(r.auto || RA_AUTO_DEFAULT()), lastRun: null };
    state.ra = n; render();
    if (n.auto.sheetId && state.sheets.some(s => s.id === n.auto.sheetId)) { raAutoFill(true); return; }
    raStatus(`Mês de <b>${esc(r.periodo)}</b> guardado. Comecei <b>${esc(n.periodo)}</b> com os mesmos indicadores e contratos; o resultado anterior de cada indicador já está preenchido.`);
  }

  // ---------- Documento (o mesmo conteúdo vai para o Word e para a impressão/PDF) ----------
  // Formato "dados": só identificação, tabelas, observações (pendências) e gráficos, sem textos explicativos.
  function raDocDados() {
    const r = state.ra, B = [];
    B.push({ t: "title", text: "Relatório de Análise Crítica" }, { t: "subtitle", text: `Engenharia Clínica · ${r.periodo}${r.unidade ? ` · ${r.unidade}` : ""}` });
    B.push({ t: "table", widths: [35, 65], rows: [["Unidade", r.unidade || "—"], ["Período de análise", r.periodo], ["Responsável pela análise", r.responsavel || "—"], ["Data da análise", /^\d{4}-\d\d-\d\d$/.test(r.data) ? r.data.split("-").reverse().join("/") : r.data || "—"], ["Fonte dos dados", r.fonte]].map(([a, b]) => [{ text: a, bold: true, fill: true }, b]) });
    const cs = r.ind.map(i => [i, raCalc(i)]), meta = (i, c) => `${i.sentido === "menor" ? "≤ " : ""}${raFmt(c.meta, i.un)}`, st = c => ({ text: c.status, color: c.ok ? "good" : c.ok === false ? "bad" : "" });
    B.push({ t: "h1", text: "Resumo dos indicadores" }, { t: "table", head: true, widths: [34, 11, 13, 13, 13, 16], rows: [["Indicador", "Meta", "Anterior", "Atual", "Tendência", "Status"], ...cs.map(([i, c]) => [i.nome, meta(i, c), raFmt(c.ant, i.un), { text: raFmt(c.res, i.un), bold: true }, c.tend, st(c)])] });
    RA_GROUPS.forEach((g, gi) => {
      const L = cs.filter(([i]) => i.g === gi); if (!L.length) return;
      B.push({ t: "h1", text: g });
      L.forEach(([i, c]) => {
        B.push({ t: "h3", text: i.nome }, { t: "table", head: true, widths: [12, 20, 20, 14, 16, 18], rows: [["Meta", i.denL, i.numL, "Resultado", "Tendência", "Status"], [meta(i, c), c.den ?? "—", c.num ?? "—", { text: raFmt(c.res, i.un), bold: true }, c.tend, st(c)]] });
        if (i.causas.trim()) B.push({ t: "p", runs: [{ text: "Observações: ", bold: true }, { text: raSentence(i.causas) }] });
        if (c.res != null) { const src = raChartPng(i); if (src) B.push({ t: "img", src, w: 900, h: 420, alt: `Gráfico ${i.nome}` }); }
      });
    });
    const ts = r.treinos.filter(t => t.nome.trim());
    if (ts.length) {
      const L = ts.map(t => [t, raTreinoCalc(t, r.treinoMeta)]), prev = L.reduce((n, [, c]) => n + c.prev, 0), pres = L.reduce((n, [, c]) => n + c.pres, 0);
      B.push({ t: "h1", text: "Treinamentos" }, { t: "table", head: true, widths: [24, 11, 17, 10, 10, 10, 18], rows: [["Treinamento", "Data", "Público-alvo", "Previstos", "Presentes", "% faltosos", `Status (meta ${r.treinoMeta}%)`], ...L.map(([t, c]) => [t.nome, t.data, t.publico, c.prev, c.pres, `${nfRa.format(c.pf)}%`, st(c)]), [{ text: "Total", bold: true }, "", "", { text: prev, bold: true }, { text: pres, bold: true }, { text: prev ? `${nfRa.format((prev - pres) / prev * 100)}%` : "—", bold: true }, ""]] });
    }
    const ct = raCustoTot(r);
    if (ct.t) {
      B.push({ t: "h1", text: "Custos" }, { t: "table", head: true, widths: [50, 30, 20], rows: [["Grupo", "Valor", "%"], ["Custos fixos (contratos)", raMoney(ct.f), `${nfRa.format(ct.pf)}%`], ["Serviços pontuais", raMoney(ct.p), `${nfRa.format(ct.pp)}%`], ["Aquisição de peças", raMoney(ct.q), `${nfRa.format(ct.pq)}%`], [{ text: "Total", bold: true }, { text: raMoney(ct.t), bold: true }, { text: "100%", bold: true }]] });
      const src = raCustoPng(ct); if (src) B.push({ t: "img", src, w: 900, h: 380, alt: "Gráfico de custos" });
      Object.entries(RA_COST_COLS).forEach(([k, cols]) => {
        const rows = r.custos[k].filter(x => Object.values(x).some(v => String(v).trim())); if (!rows.length) return;
        B.push({ t: "h3", text: RA_COST_NAME[k] }, { t: "table", head: true, rows: [cols.map(x => x[1]), ...rows.map(x => cols.map(([f]) => f === "valor" ? raMoney(raNum(x[f])) : x[f] || "—"))] });
      });
    }
    if (r.tecno.trim()) { B.push({ t: "h1", text: "Tecnovigilância" }); String(r.tecno).split(/\n{2,}/).filter(s => s.trim()).forEach(s => B.push({ t: "p", text: s.trim() })); }
    if (r.projetos.trim()) { B.push({ t: "h1", text: "Implantações e projetos" }); String(r.projetos).split(/\n{2,}/).filter(s => s.trim()).forEach(s => B.push({ t: "p", text: s.trim() })); }
    return B;
  }
  function raCustoPng(ct) {
    if (typeof Chart === "undefined") return null;
    const cv = document.createElement("canvas"); cv.width = 900; cv.height = 380; cv.style.cssText = "position:fixed;left:-9999px;width:900px;height:380px"; document.body.appendChild(cv);
    const ch = new Chart(cv, { type: "bar", data: { labels: ["Custos fixos", "Serviços pontuais", "Peças"], datasets: [{ label: "Valor (R$)", data: [ct.f, ct.p, ct.q], backgroundColor: ["#1f3864", "#c98500", "#2e8b57"], borderRadius: 4, maxBarThickness: 90 }] },
      options: { indexAxis: "y", responsive: false, animation: false, devicePixelRatio: 2, plugins: { legend: { display: false }, title: { display: true, text: `Custos do período: ${raMoney(ct.t)}`, color: "#222", font: { size: 15 } }, tooltip: { enabled: false } },
        scales: { x: { beginAtZero: true, ticks: { color: "#222", callback: v => "R$ " + Number(v).toLocaleString("pt-BR") }, grid: { color: "#e3e6ea" } }, y: { ticks: { color: "#222", font: { size: 13 } }, grid: { display: false } } } },
      plugins: [{ id: "fundo", beforeDraw: c => { const x = c.ctx; x.save(); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.restore(); } }, { id: "rotulos", afterDatasetsDraw: c => { const x = c.ctx, m = c.getDatasetMeta(0); x.save(); x.fillStyle = "#222"; x.font = "13px sans-serif"; x.textBaseline = "middle"; m.data.forEach((b, k) => { const v = [ct.f, ct.p, ct.q][k]; x.fillText(`${raMoney(v)} (${nfRa.format(ct.t ? v / ct.t * 100 : 0)}%)`, b.x + 8, b.y); }); x.restore(); } }] });
    const url = ch.toBase64Image("image/png"); ch.destroy(); cv.remove(); return url;
  }
  function raDoc() {
    if ((state.ra.formato || "dados") === "dados") return raDocDados();
    const r = state.ra, B = [], P = text => String(text || "").split(/\n{2,}/).filter(s => s.trim()).forEach(s => B.push({ t: "p", text: s.trim() }));
    B.push({ t: "title", text: "Relatório de Análise Crítica" }, { t: "subtitle", text: `Engenharia Clínica · ${r.periodo}${r.unidade ? ` · ${r.unidade}` : ""}` });
    B.push({ t: "h1", text: "1. Apresentação" }); P(raTxt(r, "apres"));
    B.push({ t: "h1", text: "2. Objetivo" }); P(raTxt(r, "obj"));
    B.push({ t: "h1", text: "3. Abrangência" }, { t: "list", items: r.abrangencia.split("\n").map(s => s.trim()).filter(Boolean) });
    B.push({ t: "h1", text: "4. Siglário" }); r.siglas.split("\n").map(s => s.trim()).filter(Boolean).forEach(s => { const m = s.match(/^([^:]+):\s*(.*)$/); B.push(m ? { t: "p", runs: [{ text: m[1] + ": ", bold: true }, { text: m[2] }] } : { t: "p", text: s }); });
    B.push({ t: "h1", text: "5. Disposições gerais e informações adicionais" }); P(raTxt(r, "disp"));
    B.push({ t: "h2", text: "5.1. Identificação do relatório" }, { t: "table", widths: [35, 65], rows: [["Unidade", r.unidade || "—"], ["Período de análise", r.periodo], ["Periodicidade", r.periodicidade], ["Responsável pela análise", r.responsavel || "—"], ["Data da análise", /^\d{4}-\d\d-\d\d$/.test(r.data) ? r.data.split("-").reverse().join("/") : r.data || "—"], ["Fonte dos dados", r.fonte]].map(([a, b]) => [{ text: a, bold: true, fill: true }, b]) });
    B.push({ t: "h2", text: "5.2. Indicadores e metas estabelecidas" });
    RA_GROUPS.forEach((g, gi) => { const L = r.ind.filter(i => i.g === gi); if (!L.length) return; B.push({ t: "h3", text: g }, { t: "table", head: true, widths: [30, 38, 14, 18], rows: [["Indicador", "Como é medido", "Meta", "Periodicidade"], ...L.map(i => [i.nome, i.formula, `${i.sentido === "menor" ? "≤ " : ""}${raFmt(raNum(i.meta), i.un)}`, i.per])] }); });
    B.push({ t: "h2", text: "5.3. Análise crítica dos grupos" }); P(raTxt(r, "campos"));
    RA_GROUPS.forEach((g, gi) => {
      const L = r.ind.filter(i => i.g === gi); if (!L.length) return;
      B.push({ t: "h3", text: g });
      L.forEach(i => {
        const c = raCalc(i);
        B.push({ t: "h4", text: i.nome }, { t: "table", head: true, widths: [24, 10, 14, 14, 13, 13, 12], rows: [["Indicador", "Meta", i.denL, i.numL, "Resultado atual", "Tendência", "Status"],
          [i.nome, `${i.sentido === "menor" ? "≤ " : ""}${raFmt(c.meta, i.un)}`, c.den ?? "—", c.num ?? "—", raFmt(c.res, i.un), c.tend, { text: c.status, color: c.ok ? "good" : c.ok === false ? "bad" : "" }]] });
        B.push({ t: "p", text: "Análise crítica", bold: true }); P(i.texto || raAutoText(i));
        if (c.res != null) { const src = raChartPng(i); if (src) B.push({ t: "img", src, w: 900, h: 420, alt: `Gráfico ${i.nome}` }); }
      });
    });
    B.push({ t: "h2", text: "5.4. Treinamentos" }); P(raTxt(r, "treino"));
    const ts = r.treinos.filter(t => t.nome.trim());
    if (ts.length) B.push({ t: "table", head: true, widths: [24, 12, 18, 10, 10, 10, 16], rows: [["Treinamento", "Data", "Público-alvo", "Previstos", "Presentes", "% faltosos", "Status"], ...ts.map(t => { const c = raTreinoCalc(t, r.treinoMeta); return [t.nome, t.data, t.publico, c.prev, c.pres, `${nfRa.format(c.pf)}%`, { text: c.status, color: c.ok ? "good" : c.ok === false ? "bad" : "" }]; })] });
    B.push({ t: "p", text: "Análise crítica", bold: true }); P(r.treinoTexto || raTreinoText(r));
    B.push({ t: "h2", text: "5.5. Custos" }); P(raTxt(r, "custo"));
    Object.entries(RA_COST_COLS).forEach(([k, cols]) => {
      const rows = r.custos[k].filter(x => Object.values(x).some(v => String(v).trim())); if (!rows.length) return;
      B.push({ t: "h3", text: RA_COST_NAME[k] }, { t: "table", head: true, rows: [cols.map(x => x[1]), ...rows.map(x => cols.map(([f]) => f === "valor" ? raMoney(raNum(x[f])) : x[f] || "—")), [...cols.slice(0, -1).map((_, n) => n === 0 ? { text: "Total", bold: true } : ""), { text: raMoney(raCustoTot(r)[{ fixos: "f", pontuais: "p", pecas: "q" }[k]]), bold: true }]] });
    });
    B.push({ t: "p", text: "Análise dos custos", bold: true }); P(r.custoTexto || raCustoText(r));
    B.push({ t: "h2", text: "5.6. Tecnovigilância" }); P(raTxt(r, "tecno")); P(r.tecno || "Sem registros no período.");
    B.push({ t: "h2", text: "5.7. Implantações e projetos" }); P(raTxt(r, "proj")); P(r.projetos || "Sem registros no período.");
    B.push({ t: "h1", text: "6. Alterações de versões" }, { t: "table", head: true, widths: [10, 14, 36, 20, 20], rows: [["Versão", "Data", "Alteração", "Elaboração", "Aprovação"], ...r.revisoes.map(v => [v.versao, v.data, v.alteracao, v.elab, v.aprov])] });
    return B;
  }

  // Word (.docx) feito à mão: XML do documento + estilos, compactado com o zip do SheetJS.
  const xe = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
  function raDocx(blocks) {
    const W = 9638, imgs = []; let pid = 1;
    const run = (text, o = {}) => `<w:r><w:rPr>${o.bold ? "<w:b/>" : ""}${o.color ? `<w:color w:val="${o.color}"/>` : ""}${o.sz ? `<w:sz w:val="${o.sz}"/><w:szCs w:val="${o.sz}"/>` : ""}</w:rPr>${String(text).split("\n").map((l, n) => `${n ? "<w:br/>" : ""}<w:t xml:space="preserve">${xe(l)}</w:t>`).join("")}</w:r>`;
    const para = (inner, o = {}) => `<w:p><w:pPr>${o.style ? `<w:pStyle w:val="${o.style}"/>` : ""}${o.num ? `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>` : ""}${o.jc ? `<w:jc w:val="${o.jc}"/>` : ""}${o.keep ? "<w:keepNext/>" : ""}</w:pPr>${inner}</w:p>`;
    const COLOR = { good: "1E7B46", bad: "B42318" };
    const table = b => {
      const n = b.rows[0].length, ws = (b.widths || Array(n).fill(100 / n)).map(w => Math.round(W * w / 100));
      const cell = (c, k, head) => { const o = typeof c === "object" && c ? c : { text: c }; return `<w:tc><w:tcPr><w:tcW w:w="${ws[k]}" w:type="dxa"/>${head || o.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="DCE6F2"/>` : ""}<w:vAlign w:val="center"/></w:tcPr>${para(run(o.text ?? "", { bold: head || o.bold, color: COLOR[o.color], sz: 18 }), { style: "Tabela" })}</w:tc>`; };
      return `<w:tbl><w:tblPr><w:tblW w:w="${W}" w:type="dxa"/><w:tblBorders>${["top", "left", "bottom", "right", "insideH", "insideV"].map(s => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="8EA9C8"/>`).join("")}</w:tblBorders><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${ws.map(w => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>`
        + b.rows.map((row, ri) => `<w:tr>${ri === 0 && b.head ? "<w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>" : "<w:trPr><w:cantSplit/></w:trPr>"}${row.map((c, k) => cell(c, k, ri === 0 && b.head)).join("")}</w:tr>`).join("") + `</w:tbl>${para("")}`;
    };
    const image = b => {
      const n = imgs.length + 1, cx = 5760000, cy = Math.round(cx * b.h / b.w), id = pid++;
      imgs.push(Uint8Array.from(atob(b.src.split(",")[1]), ch => ch.charCodeAt(0)));
      return `<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Grafico ${n}" descr="${xe(b.alt || "")}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="grafico${n}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdImg${n}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
    };
    const body = blocks.map(b => {
      if (b.t === "title") return para(run(b.text), { style: "Title" });
      if (b.t === "subtitle") return para(run(b.text), { style: "Subtitle" });
      if (b.t === "h1") return para(run(b.text), { style: "Heading1" });
      if (b.t === "h2") return para(run(b.text), { style: "Heading2" });
      if (b.t === "h3") return para(run(b.text), { style: "Heading3" });
      if (b.t === "h4") return para(run(b.text), { style: "Heading4" });
      if (b.t === "list") return b.items.map(s => para(run(s), { num: true })).join("");
      if (b.t === "table") return table(b);
      if (b.t === "img") return image(b);
      return para(b.runs ? b.runs.map(x => run(x.text, x)).join("") : run(b.text, { bold: b.bold }), { jc: b.bold ? undefined : "both", keep: b.bold });
    }).join("");
    const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
    const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${body}<w:sectPr><w:footerReference w:type="default" r:id="rIdFooter"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
    const hd = (id, sz, color, before, extra = "") => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${id === "Title" ? "Title" : id === "Subtitle" ? "Subtitle" : "heading " + id.slice(-1)}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="${before}" w:after="120"/>${extra}</w:pPr><w:rPr><w:b/><w:color w:val="${color}"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr></w:style>`;
    const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="pt-BR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>`
      + `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>`
      + hd("Title", 40, "1F3864", 0, '<w:jc w:val="center"/>') + hd("Subtitle", 24, "5A6B7F", 0, '<w:jc w:val="center"/><w:spacing w:before="0" w:after="360"/>')
      + hd("Heading1", 28, "1F3864", 360) + hd("Heading2", 25, "1F3864", 280) + hd("Heading3", 23, "2E5597", 220) + hd("Heading4", 22, "2E5597", 200)
      + `<w:style w:type="paragraph" w:styleId="Tabela"><w:name w:val="Tabela"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="40" w:after="40" w:line="240" w:lineRule="auto"/></w:pPr><w:rPr><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr></w:style>`
      + `<w:style w:type="paragraph" w:styleId="Rodape"><w:name w:val="footer"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="center"/></w:pPr><w:rPr><w:color w:val="7F7F7F"/><w:sz w:val="16"/></w:rPr></w:style></w:styles>`;
    const numbering = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`;
    const footer = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:pPr><w:pStyle w:val="Rodape"/></w:pPr><w:r><w:t xml:space="preserve">Relatório de Análise Crítica · ${xe(state.ra.periodo)} · página </w:t></w:r><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`;
    const R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    const files = {
      "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
      "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
      "docProps/core.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>Relatório de Análise Crítica - ${xe(state.ra.periodo)}</dc:title><dc:language>pt-BR</dc:language><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>`,
      "word/document.xml": doc, "word/styles.xml": styles, "word/numbering.xml": numbering, "word/footer1.xml": footer,
      "word/_rels/document.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="${R}/styles" Target="styles.xml"/><Relationship Id="rIdNum" Type="${R}/numbering" Target="numbering.xml"/><Relationship Id="rIdFooter" Type="${R}/footer" Target="footer1.xml"/>${imgs.map((_, n) => `<Relationship Id="rIdImg${n + 1}" Type="${R}/image" Target="media/grafico${n + 1}.png"/>`).join("")}</Relationships>`,
    };
    const Z = XLSX.CFB, zip = Z.utils.cfb_new(), enc = new TextEncoder();
    Object.entries(files).forEach(([p, s]) => Z.utils.cfb_add(zip, p, enc.encode(s)));
    imgs.forEach((d, n) => Z.utils.cfb_add(zip, `word/media/grafico${n + 1}.png`, d));
    const out = Z.write(zip, { fileType: "zip", type: "array", compression: true });
    return new Blob([out], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
  }
  const raFileName = ext => `Relatorio-analise-critica-${norm(state.ra.periodo).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "periodo"}.${ext}`;
  async function raWord() {
    if (typeof XLSX === "undefined" || !XLSX.CFB) return raStatus("Não consegui montar o Word: a biblioteca de planilhas não carregou. Confira a internet ou use a versão offline.", true);
    raStatus("Montando o Word…");
    try {
      const blob = raDocx(raDoc());
      await saveFile(raFileName("docx"), blob, `Relatório salvo: <b>${esc(raFileName("docx"))}</b>. Abra no Word (ou no app Pages/Google Docs) para revisar antes de entregar.`);
      raStatus(`Word pronto: <b>${esc(raFileName("docx"))}</b>.`);
    } catch (e) { console.warn(e); raStatus("Não consegui montar o Word. Tente de novo ou use Imprimir / PDF.", true); }
  }
  function raHtml(blocks) {
    const cell = (c, tag) => { const o = typeof c === "object" && c ? c : { text: c }; return `<${tag} class="${o.color || ""} ${o.fill ? "fill" : ""}">${o.bold && tag === "td" ? `<b>${esc(o.text ?? "")}</b>` : esc(o.text ?? "")}</${tag}>`; };
    return blocks.map(b => {
      if (b.t === "title") return `<h1 class="rp-title">${esc(b.text)}</h1>`;
      if (b.t === "subtitle") return `<p class="rp-sub">${esc(b.text)}</p>`;
      if (/^h\d$/.test(b.t)) { const n = +b.t[1] + 1; return `<h${n}>${esc(b.text)}</h${n}>`; }
      if (b.t === "list") return `<ul>${b.items.map(s => `<li>${esc(s)}</li>`).join("")}</ul>`;
      if (b.t === "table") return `<table>${b.rows.map((row, ri) => `<tr>${row.map(c => cell(c, ri === 0 && b.head ? "th" : "td")).join("")}</tr>`).join("")}</table>`;
      if (b.t === "img") return `<img src="${b.src}" alt="${esc(b.alt || "")}">`;
      return `<p>${b.runs ? b.runs.map(x => x.bold ? `<b>${esc(x.text)}</b>` : esc(x.text)).join("") : b.bold ? `<b>${esc(b.text)}</b>` : esc(b.text)}</p>`;
    }).join("");
  }
  async function raPrint() {
    let box = $("#raPrint"); if (!box) { box = document.createElement("div"); box.id = "raPrint"; document.body.appendChild(box); }
    box.innerHTML = raHtml(raDoc());
    document.body.classList.add("ra-printing");
    // O conteúdo de impressão fica escondido na tela; só aparece ao imprimir.
    try { window.print(); raStatus("Na janela de impressão, escolha <b>Salvar como PDF</b>. No iPad: Compartilhar › Imprimir e, na prévia, Compartilhar › Salvar em Arquivos."); }
    catch { raStatus("A impressão não está disponível aqui. Use <b>Baixar Word</b> e salve em PDF pelo Word.", true); }
  }
