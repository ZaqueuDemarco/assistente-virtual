  /* =====================================================================
     Aprender com correções: quando o assistente não entende (ou erra), você mostra o que queria
     dizer e ele guarda, só neste aparelho (vai junto no backup). Valem a frase inteira e as
     palavras trocadas ("consertos" = "corretivas") nas próximas perguntas.
     ===================================================================== */
  var teach = null;     // { from } esperando a forma certa (var: say() roda antes desta linha na abertura)
  var sayErr = false;   // a última resposta foi de erro?
  var curInput = "";    // o que a pessoa digitou (antes de qualquer troca aprendida)
  const learnData = () => (state.learn = state.learn || { frases: [], termos: [] });
  const lKey = s => norm(s).replace(/[?!.;,:]+/g, " ").replace(/\s+/g, " ").trim();
  const lToks = s => lKey(s).split(" ").filter(Boolean);
  const NO_REWRITE = /^(nova|novo|criar|cria|adicionar|adiciona|inserir|incluir|renomear)\s+(tarefa|planilha|linha|coluna)|^(apagar|excluir|remover|esquecer|deletar)\b/;
  const NO_TEACH = /^(menu|menu de pedidos|ajuda|help|cancelar|deixa|deixar|deixa pra la|deixar para la|esquecer|o que (voce )?aprendeu|aprendizado)\b/;
  function learnedFor(raw) {
    const L = state.learn; if (!L) return null;
    const k = lKey(raw), f = L.frases.find(x => x.de === k);
    if (f) return { text: f.para, why: `“${f.de}” = “${f.para}”`, termos: [] };
    if (!L.termos.length || NO_REWRITE.test(k)) return null;
    const toks = lToks(raw), st = toks.map(sing), used = [];
    for (const t of L.termos) {
      const a = t.de.split(" ").map(sing);
      for (let i = 0; i + a.length <= st.length; i++) {
        if (a.some((s, j) => st[i + j] !== s)) continue;
        const b = t.para.split(" ");
        toks.splice(i, a.length, ...b); st.splice(i, a.length, ...b.map(sing));
        if (!used.includes(t)) used.push(t);
        i += b.length - 1;
      }
    }
    return used.length ? { text: toks.join(" "), why: used.map(t => `“${t.de}” = “${t.para}”`).join(", "), termos: used } : null;
  }
  function learn(from, to) {
    const L = learnData(), de = lKey(from), para = String(to).trim();
    if (!de || lKey(para) === de) return null;
    L.frases = L.frases.filter(x => x.de !== de); L.frases.push({ de, para, em: Date.now() });
    if (L.frases.length > 300) L.frases.shift();
    // Palavras trocadas: "quantos consertos em outubro" x "quantas corretivas em outubro" -> consertos = corretivas
    const a = lToks(from), b = lToks(para), sa = a.map(sing), sb = b.map(sing);
    let p = 0; while (p < sa.length && p < sb.length && sa[p] === sb[p]) p++;
    let s = 0; while (s < sa.length - p && s < sb.length - p && sa[sa.length - 1 - s] === sb[sb.length - 1 - s]) s++;
    const A = a.slice(p, a.length - s), B = b.slice(p, b.length - s);
    let termo = null;
    const sh = sheet(), unknownA = sh ? qUnknown(sh, A.join(" ")) : A;
    if (p + s > 0 && unknownA.length && A.length >= 1 && A.length <= 3 && B.length >= 1 && B.length <= 4 && A.join(" ").length >= 3 && !A.every(w => Q_STOP.has(w) || w.length < 3)) {
      termo = { de: A.join(" "), para: B.join(" "), em: Date.now() };
      L.termos = L.termos.filter(x => x.de !== termo.de); L.termos.push(termo);
      if (L.termos.length > 300) L.termos.shift();
    }
    save();
    const undo = `<div class="q-acts"><button type="button" class="btn ghost" data-unlearn="${esc(de)}" data-termo="${esc(termo?.de || "")}">Desfazer</button></div>`;
    return termo
      ? `🧠 Aprendi: <b>${esc(termo.de)}</b> = <b>${esc(termo.para)}</b>. Vale para as próximas perguntas.${undo}`
      : `🧠 Aprendi: quando você escrever “${esc(from)}”, vou entender “${esc(para)}”.${undo}`;
  }
  function unlearn(de, termo) {
    const L = learnData();
    L.frases = L.frases.filter(x => x.de !== de);
    if (termo) L.termos = L.termos.filter(x => x.de !== termo);
    save();
  }
  function teachStart(from, msg, err) {
    teach = { from, tries: 0, ph: teach?.ph };
    const sh = sheet(), ex = sh ? qExamples(sh).slice(0, 4) : [];
    say(`${msg || `Não entendi “${esc(from)}”.`} <b>Me ensine:</b> toque na opção certa ou escreva de outro jeito, usando os nomes das colunas e os valores da planilha. Eu guardo para a próxima vez.${ex.length ? `<div class="q-acts">${ex.map(x => `<button type="button" class="btn ghost" data-run="${esc(x)}">${esc(x)}</button>`).join("")}</div>` : ""}<div class="q-acts"><button type="button" class="btn ghost" data-run="menu">Abrir o menu</button><button type="button" class="btn ghost" data-teach-cancel="1">Deixar para lá</button></div>`, "bot", msg && !err ? "" : "err");
    const inp = $("#cmdInput"); if (inp) { if (teach.ph == null) teach.ph = inp.placeholder; inp.placeholder = "Escreva do jeito que eu entendo…"; }
  }
  function teachEnd() { const inp = $("#cmdInput"); if (inp && teach?.ph != null) inp.placeholder = teach.ph; teach = null; }
  // Chamado depois de cada mensagem enquanto espera a forma certa.
  function teachCheck(tc, raw) {
    if (!tc || teach !== tc) return;
    if (NO_TEACH.test(lKey(raw))) { if (/^(cancelar|deixa)/.test(lKey(raw))) teachEnd(); return; }
    if (lKey(raw) === lKey(tc.from)) return;
    if (sayErr) { if (++tc.tries >= 3) teachEnd(); return; }
    const html = learn(tc.from, raw); teachEnd();
    if (html) say(html);
  }
  function learnedList() {
    const L = learnData();
    if (!L.frases.length && !L.termos.length) return say(`Ainda não aprendi nada. Quando eu não entender uma pergunta, mostre o jeito certo e eu guardo.`);
    const row = (a, b, de, termo) => `<tr><td>${esc(a)}</td><td>→ ${esc(b)}</td><td><button type="button" class="btn ghost" data-unlearn="${esc(de)}" data-termo="${esc(termo)}" data-silent="0">Esquecer</button></td></tr>`;
    say(`<b>O que aprendi com você</b> (fica neste aparelho e vai no backup):${L.termos.length ? `<div class="qt-wrap"><table class="qt"><thead><tr><th>Palavra</th><th>Significa</th><th></th></tr></thead><tbody>${L.termos.map(t => row(t.de, t.para, "", t.de)).join("")}</tbody></table></div>` : ""}${L.frases.length ? `<div class="qt-wrap"><table class="qt"><thead><tr><th>Quando você escreve</th><th>Eu entendo</th><th></th></tr></thead><tbody>${L.frases.slice(-30).map(f => row(f.de, f.para, f.de, "")).join("")}</tbody></table></div>` : ""}Para apagar tudo: ${code("esquecer tudo que aprendeu")}.`);
  }
