  /* =====================================================================
     Dicionário: outros nomes para o que está na planilha ("conserto" = corretiva, "CTI" = UTI).
     Já vem com termos de engenharia clínica; você vê, desliga e acrescenta os seus numa tela própria.
     Uma palavra só é trocada quando (1) a planilha não a usa e (2) o significado existe na planilha.
     Fica neste aparelho e vai no backup.
     ===================================================================== */
  const DICIO_PADRAO = [
    // Tipo de serviço
    ["conserto", "corretiva"], ["reparo", "corretiva"], ["quebra", "corretiva"], ["quebrado", "corretiva"], ["defeito", "corretiva"], ["falha", "corretiva"], ["pane", "corretiva"], ["avaria", "corretiva"], ["mc", "corretiva"],
    ["revisao", "preventiva"], ["mp", "preventiva"],
    ["afericao", "calibracao"], ["calibragem", "calibracao"], ["calibrado", "calibracao"],
    ["tse", "seguranca eletrica"], ["inspecao", "ronda"], ["vistoria", "ronda"], ["validacao termica", "qualificacao termica"],
    // Setores
    ["cti", "uti"], ["terapia intensiva", "uti"], ["bloco cirurgico", "centro cirurgico"], ["cc", "centro cirurgico"],
    ["pronto socorro", "emergencia"], ["ps", "emergencia"], ["pronto atendimento", "emergencia"], ["urgencia", "emergencia"],
    ["esterilizacao", "cme"], ["central de material", "cme"], ["internacao", "enfermaria"], ["consultorio", "ambulatorio"],
    // Situação
    ["concluida", "fechada"], ["finalizada", "fechada"], ["encerrada", "fechada"], ["resolvida", "fechada"], ["terminada", "fechada"], ["em aberto", "aberta"],
    ["esperando peca", "aguardando peca"], ["falta de peca", "aguardando peca"], ["em execucao", "em andamento"], ["em atendimento", "em andamento"],
    // Quem atendeu
    ["terceiro", "externo"], ["terceirizado", "externo"], ["terceirizada", "externo"], ["empresa externa", "externo"], ["equipe propria", "interno"], ["equipe interna", "interno"],
    // Equipamentos
    ["respirador", "ventilador pulmonar"], ["dea", "desfibrilador"], ["ecg", "eletrocardiografo"], ["eletro", "eletrocardiografo"],
    ["aparelho de pressao", "esfigmomanometro"], ["geladeira de vacina", "refrigerador de vacinas"], ["geladeira", "refrigerador"],
  ].map(([de, para]) => ({ de, para }));
  const dicioData = () => (state.dicio = state.dicio || { meus: [], desligados: [] });
  const dicioKey = s => norm(s).replace(/[^\w\s]/g, " ").replace(/\s+/g, " ").trim();
  const dicioAll = () => { const d = dicioData(), mine = d.meus.map(x => ({ ...x, meu: true })), mk = new Set(mine.map(x => x.de)); return [...mine, ...DICIO_PADRAO.filter(x => !mk.has(x.de) && !d.desligados.includes(x.de))]; };
  // Conhecido na planilha: nome de coluna, valor ou nome da planilha
  const sheetKnows = (sh, phrase) => { const k = qKnown(sh); return stemPhrase(phrase).split(" ").filter(Boolean).every(w => k.has(w)); };
  let dictUsed = [];
  function dicioRewrite(raw, sh) {
    if (!sh || NO_REWRITE.test(dicioKey(raw))) return null;
    const toks = dicioKey(raw).split(" ").filter(Boolean), st = toks.map(sing), used = [];
    const list = dicioAll().map(x => ({ ...x, a: dicioKey(x.de).split(" ").map(sing) })).sort((x, y) => y.a.length - x.a.length);
    for (const t of list) {
      if (sheetKnows(sh, t.de) || !sheetKnows(sh, t.para)) continue; // a planilha já usa a palavra, ou não tem o significado
      for (let i = 0; i + t.a.length <= st.length; i++) {
        if (t.a.some((s, j) => st[i + j] !== s)) continue;
        const b = dicioKey(t.para).split(" ");
        toks.splice(i, t.a.length, ...b); st.splice(i, t.a.length, ...b.map(() => "\u0000")); // não troca de novo
        if (!used.includes(t)) used.push(t);
        i += b.length - 1;
      }
    }
    return used.length ? { text: toks.join(" "), used } : null;
  }
  const NO_REWRITE = /^(nova|novo|criar|cria|adicionar|adiciona|inserir|incluir|renomear)\s+(tarefa|planilha|linha|coluna)|^(apagar|excluir|remover|deletar)\b|^(dicionario|ajuda|menu)\b/;

  // Tela do dicionário
  let dicioBusca = "";
  document.addEventListener("input", e => {
    if (e.target.id !== "dicBusca") return;
    dicioBusca = e.target.value; const pos = e.target.selectionStart; renderDicio();
    const i = $("#dicBusca"); i.focus(); try { i.setSelectionRange(pos, pos); } catch {}
  });
  document.addEventListener("keydown", e => { if (e.key === "Enter" && (e.target.id === "dicPara" || e.target.id === "dicDe")) { e.preventDefault(); const b = document.querySelector('[data-dic="add"]'); if (b) dicioAction(b); } });
  function openDicio() {
    renderDicio();
    const d = $("#dicioDlg"); try { d.showModal(); } catch { d.setAttribute("open", ""); }
  }
  function renderDicio(msg = "") {
    const sh = sheet(), d = dicioData(), b = dicioKey(dicioBusca);
    const rows = [...d.meus.map(x => ({ ...x, meu: true })), ...DICIO_PADRAO.filter(x => !d.meus.some(m => m.de === x.de))]
      .filter(x => !b || x.de.includes(b) || dicioKey(x.para).includes(b));
    const vale = x => !sh ? "" : sheetKnows(sh, x.de) ? `<span class="dic-no" title="A planilha já usa essa palavra">a planilha já usa</span>` : sheetKnows(sh, x.para) ? `<span class="dic-ok">vale nesta planilha</span>` : `<span class="dic-no">não está nesta planilha</span>`;
    const vals = !sh ? [] : [...new Set(sh.columns.flatMap((c, i) => numericCols(sh).includes(i) || isDateCol(sh, i) || effType(sh, i) !== "categoria" ? [] : sh.rows.map(r => String(r[i] ?? "").trim()).filter(Boolean)))].slice(0, 200);
    $("#dicioBody").innerHTML = `
      <p class="cfg-note">Outros nomes para o que está na planilha. Quando você usa uma palavra da esquerda, eu entendo a da direita, mas só se a planilha <b>não</b> usar a palavra da esquerda e <b>tiver</b> a da direita. Assim, nada é trocado por engano.</p>
      <div class="bfield"><label>Acrescentar</label>
        <div class="dic-add"><input class="ctl" id="dicDe" placeholder="Palavra que você usa (ex.: conserto)" autocomplete="off" autocapitalize="off"><span>=</span><input class="ctl" id="dicPara" list="dicVals" placeholder="Como está na planilha (ex.: corretiva)" autocomplete="off" autocapitalize="off"><button type="button" class="btn primary" data-dic="add">Acrescentar</button></div>
        <datalist id="dicVals">${vals.map(v => `<option value="${esc(v)}">`).join("")}</datalist>
        <small class="cfg-status ${/^Erro/.test(msg) ? "err" : "ok"}" id="dicMsg">${esc(msg.replace(/^Erro: /, ""))}</small></div>
      <div class="bfield"><label for="dicBusca">Lista (${rows.length})</label><input class="ctl" id="dicBusca" placeholder="Procurar palavra" value="${esc(dicioBusca)}" autocomplete="off">
        <div class="qt-wrap dic-list"><table class="qt"><thead><tr><th>Palavra</th><th>Significa</th><th>${sh ? esc(sh.name) : ""}</th><th></th></tr></thead><tbody>
        ${rows.map(x => { const off = !x.meu && d.desligados.includes(x.de); return `<tr class="${off ? "off" : ""}"><td>${esc(x.de)}</td><td>${esc(x.para)}</td><td>${off ? `<span class="dic-no">desligada</span>` : vale(x)}</td><td>${x.meu ? `<button type="button" class="btn ghost" data-dic="del" data-de="${esc(x.de)}">Remover</button>` : `<button type="button" class="btn ghost" data-dic="${off ? "on" : "off"}" data-de="${esc(x.de)}">${off ? "Ligar" : "Desligar"}</button>`}</td></tr>`; }).join("")}
        </tbody></table></div></div>
      <p class="cfg-note">Suas palavras aparecem primeiro. As que vêm prontas podem ser desligadas. O dicionário fica neste aparelho e vai junto no backup.</p>`;
  }
  function dicioAction(t) {
    const d = dicioData(), a = t.dataset.dic, de = t.dataset.de;
    if (a === "close") { const dlg = $("#dicioDlg"); try { dlg.close(); } catch { dlg.removeAttribute("open"); } return; }
    if (a === "add") {
      const k = dicioKey($("#dicDe").value), p = dicioKey($("#dicPara").value);
      if (!k || !p) return renderDicio("Erro: preencha as duas palavras.");
      if (k === p) return renderDicio("Erro: as duas palavras são iguais.");
      d.meus = d.meus.filter(x => x.de !== k); d.meus.unshift({ de: k, para: p, em: Date.now() });
      save(); dicioBusca = ""; return renderDicio(`Acrescentei: ${k} = ${p}.`);
    }
    if (a === "del") d.meus = d.meus.filter(x => x.de !== de);
    if (a === "off" && !d.desligados.includes(de)) d.desligados.push(de);
    if (a === "on") d.desligados = d.desligados.filter(x => x !== de);
    save(); renderDicio();
  }
