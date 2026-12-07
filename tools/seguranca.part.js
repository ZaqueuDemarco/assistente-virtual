  /* =====================================================================
     Segurança: senha (ou PIN) com os dados criptografados no aparelho (AES-GCM, chave derivada
     da senha por PBKDF2), bloqueio automático, backup com senha e aviso antes de usar uma IA.
     A senha nunca é guardada; sem ela não há como abrir os dados (só apagar e restaurar um backup).
     ===================================================================== */
  const LOCK_KEY = "assistente-bloqueio";
  var lockCfg = { on: false, min: 10, pin: false };
  try { Object.assign(lockCfg, JSON.parse(localStorage.getItem(LOCK_KEY) || "{}")); } catch {}
  const saveLockCfg = () => { try { localStorage.setItem(LOCK_KEY, JSON.stringify(lockCfg)); } catch {} };
  var protKey = null, protSalt = null; // só na memória, enquanto o assistente está aberto
  const cryptoOk = () => !!(window.crypto?.subtle && window.isSecureContext !== false);
  const toB64 = buf => { const u = buf instanceof Uint8Array ? buf : new Uint8Array(buf); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const fromB64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0));
  const KDF_IT = 310000;
  async function deriveKey(pass, salt, it = KDF_IT) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: it, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function encryptObj(obj, key, salt) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(obj)));
    return { enc: 1, v: 1, kdf: "PBKDF2-SHA256", it: KDF_IT, salt: toB64(salt), iv: toB64(iv), ct: toB64(ct), savedAt: obj?.savedAt || Date.now() };
  }
  async function decryptObj(env, keyOrPass) {
    const salt = fromB64(env.salt), key = typeof keyOrPass === "string" ? await deriveKey(keyOrPass, salt, env.it || KDF_IT) : keyOrPass;
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(env.iv) }, key, fromB64(env.ct)); // senha errada: lança erro
    return { obj: JSON.parse(new TextDecoder().decode(pt)), key, salt };
  }
  const isEnv = x => !!(x && x.enc === 1 && x.ct && x.salt);
  // O que vai para o armazenamento: criptografado quando há senha
  const sealState = async () => protKey ? encryptObj(state, protKey, protSalt) : state;

  // ---------- Janela de senha (reaproveitada para proteger, mudar, backup e restaurar) ----------
  function askPass({ title, text = "", confirm = false, okLabel = "Continuar", altLabel = "", numeric = false, min = 4, cancel = true }) {
    return new Promise(resolve => {
      let d = $("#passDlg");
      if (!d) { d = document.createElement("dialog"); d.id = "passDlg"; d.className = "imp builder cfg pass-dlg"; document.body.appendChild(d); }
      d.innerHTML = `<form method="dialog" class="pass-form">
        <div class="imp-head"><h2>${esc(title)}</h2></div>
        <div class="imp-body">${text ? `<p class="cfg-note">${text}</p>` : ""}
          <label class="bfield"><span class="flbl">Senha</span><input class="ctl" type="password" id="passA" autocomplete="new-password" ${numeric ? 'inputmode="numeric"' : ""}></label>
          ${confirm ? `<label class="bfield"><span class="flbl">Repita a senha</span><input class="ctl" type="password" id="passB" autocomplete="new-password" ${numeric ? 'inputmode="numeric"' : ""}></label>` : ""}
          <p class="cfg-status err" id="passErr" role="alert"></p></div>
        <div class="imp-foot">${cancel ? `<button class="btn" type="button" data-pass="cancel">Cancelar</button>` : ""}<span class="grow"></span>${altLabel ? `<button class="btn" type="button" data-pass="alt">${esc(altLabel)}</button>` : ""}<button class="btn primary" type="submit">${esc(okLabel)}</button></div></form>`;
      const done = v => { d.onclose = null; try { d.close(); } catch { d.removeAttribute("open"); } resolve(v); };
      d.querySelector("form").onsubmit = e => {
        e.preventDefault();
        const a = $("#passA").value, b = confirm ? $("#passB").value : a, err = $("#passErr");
        if (a.length < min) { err.textContent = `Use pelo menos ${min} caracteres.`; return; }
        if (a !== b) { err.textContent = "As duas senhas não são iguais."; return; }
        done({ pass: a });
      };
      d.querySelector('[data-pass="cancel"]')?.addEventListener("click", () => done(null));
      d.querySelector('[data-pass="alt"]')?.addEventListener("click", () => done({ alt: true }));
      d.onclose = () => resolve(null);
      d.oncancel = e => { if (!cancel) e.preventDefault(); };
      try { d.showModal(); } catch { d.setAttribute("open", ""); }
      setTimeout(() => $("#passA")?.focus(), 30);
    });
  }
  // Pergunta simples com dois botões
  function askConfirm({ title, html, okLabel = "Continuar", noLabel = "Cancelar" }) {
    return new Promise(resolve => {
      let d = $("#passDlg");
      if (!d) { d = document.createElement("dialog"); d.id = "passDlg"; d.className = "imp builder cfg pass-dlg"; document.body.appendChild(d); }
      d.innerHTML = `<div class="imp-head"><h2>${esc(title)}</h2></div><div class="imp-body"><div class="cfg-note">${html}</div></div><div class="imp-foot"><span class="grow"></span><button class="btn" type="button" data-ok="0">${esc(noLabel)}</button><button class="btn primary" type="button" data-ok="1">${esc(okLabel)}</button></div>`;
      const done = v => { d.onclose = null; try { d.close(); } catch { d.removeAttribute("open"); } resolve(v); };
      d.querySelectorAll("[data-ok]").forEach(b => b.addEventListener("click", () => done(b.dataset.ok === "1")));
      d.onclose = () => resolve(false);
      try { d.showModal(); } catch { d.setAttribute("open", ""); }
    });
  }

  // ---------- Tela de bloqueio (ao abrir, quando os dados estão criptografados) ----------
  function unlockScreen(env) {
    return new Promise(resolve => {
      const el = document.createElement("div");
      el.className = "lockscr"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "lockTitle");
      el.innerHTML = `<form class="lock-in" autocomplete="off">
        <span class="cover-mark">AG</span>
        <h1 id="lockTitle">Assistente de Gestão</h1>
        <p>🔒 Seus dados estão protegidos. Digite ${lockCfg.pin ? "o PIN" : "a senha"} para abrir.</p>
        <input class="ctl" type="password" id="lockPass" ${lockCfg.pin ? 'inputmode="numeric"' : ""} aria-label="${lockCfg.pin ? "PIN" : "Senha"}" autocomplete="current-password">
        <button class="btn primary" type="submit">Abrir</button>
        <p class="lock-err" id="lockErr" role="alert"></p>
        <button type="button" class="linkbtn lock-forgot" data-lock="forgot">Esqueci ${lockCfg.pin ? "o PIN" : "a senha"}</button>
      </form>`;
      document.body.appendChild(el);
      const inp = el.querySelector("#lockPass"), err = el.querySelector("#lockErr"), btn = el.querySelector('button[type="submit"]');
      setTimeout(() => inp.focus(), 50);
      let tries = 0;
      el.querySelector("form").onsubmit = async e => {
        e.preventDefault();
        const pass = inp.value; if (!pass) return;
        btn.disabled = true; err.textContent = "Abrindo…";
        try { const r = await decryptObj(env, pass); el.remove(); resolve({ ...r, pass }); }
        catch { tries++; err.textContent = `${lockCfg.pin ? "PIN" : "Senha"} incorreta.`; inp.select(); await new Promise(r => setTimeout(r, Math.min(4000, 400 * tries))); btn.disabled = false; }
      };
      el.querySelector('[data-lock="forgot"]').onclick = async () => {
        const ok = await askConfirm({ title: "Esqueci a senha", html: `Sem a senha não existe jeito de abrir os dados guardados neste aparelho: eles estão criptografados. Você pode <b>apagar tudo e começar de novo</b> e depois restaurar um backup (se o backup tiver senha, vai precisar dela).`, okLabel: "Apagar tudo e começar de novo", noLabel: "Voltar" });
        if (!ok) return inp.focus();
        await wipeAllStorage(); location.reload();
      };
    });
  }
  async function wipeAllStorage() {
    try { if (idb) await idbReq("readwrite", st => st.delete("state")); } catch {}
    try { localStorage.removeItem(KEY); } catch {}
    lockCfg = { on: false, min: lockCfg.min || 10, pin: false }; saveLockCfg();
    try { const db = await withTimeout(dbReady, 4000); if (db) { const m = await db.doc("nuvem/meta").get(); const n = m.exists ? m.data().n || 0 : 0; for (let i = 0; i < n; i++) await db.doc(`nuvem/parte${i}`).delete().catch(() => {}); await db.doc("nuvem/meta").delete().catch(() => {}); } } catch {}
  }

  // ---------- Bloqueio automático ----------
  let lastAct = Date.now();
  ["pointerdown", "keydown", "wheel", "touchstart"].forEach(ev => addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
  async function lockNow() {
    if (!protKey) return;
    clearTimeout(saveTimer); saveNow();
    try { await saveChain; } catch {}
    try { if (cloudDb) await cloudSave(); } catch {}
    location.reload(); // tira os dados da memória e volta para a tela de senha
  }
  const idleTooLong = () => protKey && lockCfg.min > 0 && Date.now() - lastAct > lockCfg.min * 60e3;
  setInterval(() => { if (idleTooLong()) lockNow(); }, 20000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && idleTooLong()) lockNow(); });
  function updateLockBtn() { document.querySelectorAll('[data-act="lock"]').forEach(b => { b.hidden = !protKey; }); }

  // ---------- Ligar, mudar e tirar a senha ----------
  async function protectOn(pass, pin) {
    protSalt = crypto.getRandomValues(new Uint8Array(16)); protKey = await deriveKey(pass, protSalt);
    lockCfg.on = true; lockCfg.pin = !!pin; saveLockCfg();
    state.secretKeys = { ...cfg.keys }; saveCfg(); // chaves de IA passam a ficar só dentro dos dados criptografados
    saveNow(); await saveChain; if (cloudDb) cloudSave();
    updateLockBtn();
  }
  async function checkPass(pass) { try { const k = await deriveKey(pass, protSalt); const probe = await encryptObj({ t: 1 }, protKey, protSalt); await decryptObj(probe, k); return true; } catch { return false; } }
  async function protectOff() {
    protKey = null; protSalt = null; lockCfg.on = false; saveLockCfg();
    delete state.secretKeys; saveCfg(); saveNow(); await saveChain; if (cloudDb) cloudSave();
    updateLockBtn();
  }
  let secMsg = null;
  const secSay = (t, ok = true) => { if (!$("#cfgDlg").open) return say(t, "bot", ok ? "" : "err"); secMsg = { t, ok }; renderCfg(); };
  async function secAction(a) {
    if (a === "on") {
      if (!cryptoOk()) return secSay("Este navegador não permite criptografia aqui. Use o link do GitHub ou um navegador atualizado.", false);
      const pin = $("#secPin")?.checked;
      const r = await askPass({ title: pin ? "Criar PIN" : "Criar senha", text: `Os dados deste aparelho passam a ficar criptografados e o assistente pede ${pin ? "o PIN" : "a senha"} ao abrir. <b>Anote em lugar seguro:</b> se esquecer, não há como recuperar (só apagando tudo e restaurando um backup).`, confirm: true, okLabel: "Proteger", numeric: pin, min: pin ? 4 : 6 });
      if (!r?.pass) return;
      await protectOn(r.pass, pin); secSay(`🔒 Pronto: dados protegidos. Bloqueia sozinho depois de ${lockCfg.min} min parado.`);
      say(`🔒 <b>Dados protegidos com ${pin ? "PIN" : "senha"}.</b> Ficam criptografados neste aparelho${cloudDb ? " e na cópia da nuvem" : ""}. O assistente bloqueia depois de ${lockCfg.min} minutos parado; para bloquear na hora, digite ${code("bloquear")}.`);
    }
    if (a === "lock") return lockNow();
    if (a === "change") {
      const old = await askPass({ title: "Mudar senha", text: "Digite a senha atual.", okLabel: "Continuar", numeric: lockCfg.pin, min: 1 });
      if (!old?.pass) return;
      if (!(await checkPass(old.pass))) return secSay("Senha atual incorreta.", false);
      const pin = $("#secPin")?.checked ?? lockCfg.pin;
      const r = await askPass({ title: pin ? "Novo PIN" : "Nova senha", confirm: true, okLabel: "Salvar", numeric: pin, min: pin ? 4 : 6 });
      if (!r?.pass) return;
      await protectOn(r.pass, pin); secSay("Senha trocada.");
    }
    if (a === "off") {
      const old = await askPass({ title: "Tirar a senha", text: "Os dados voltam a ficar sem criptografia neste aparelho. Digite a senha atual para confirmar.", okLabel: "Tirar a senha", numeric: lockCfg.pin, min: 1 });
      if (!old?.pass) return;
      if (!(await checkPass(old.pass))) return secSay("Senha incorreta.", false);
      await protectOff(); secSay("A senha foi retirada. Os dados não estão mais criptografados.");
    }
  }
  function securityHtml() {
    if (DEMO) return "";
    const m = secMsg; secMsg = null;
    const msg = m ? `<p class="cfg-status ${m.ok ? "ok" : "err"}" role="status">${m.t}</p>` : "";
    if (!cryptoOk()) return `<div class="bfield"><label>Segurança</label><p class="cfg-note">Este navegador não permite criptografia nesta página. Use o link do GitHub ou um navegador atualizado para proteger os dados com senha.</p></div>`;
    return `<div class="bfield"><label>Segurança</label>${protKey ? `
      <p class="cfg-note">🔒 <b>Protegido com ${lockCfg.pin ? "PIN" : "senha"}.</b> Planilhas, relatório, conversa e chaves de IA ficam criptografados neste aparelho${cloudDb ? " e na cópia da nuvem" : ""}.</p>
      <div class="cfg-row"><span class="flbl" style="margin:0">Bloquear depois de</span><select class="ctl" id="secMin" style="width:auto;flex:0 0 auto">${[[5, "5 min"], [10, "10 min"], [15, "15 min"], [30, "30 min"], [60, "1 hora"], [0, "nunca"]].map(([v, l]) => `<option value="${v}" ${+lockCfg.min === v ? "selected" : ""}>${l}</option>`).join("")}</select><span class="flbl" style="margin:0">parado</span></div>
      <div class="cfg-row"><button type="button" class="btn" data-sec="lock">🔒 Bloquear agora</button><button type="button" class="btn ghost" data-sec="change">Mudar senha</button><button type="button" class="btn ghost" data-sec="off">Tirar a senha</button></div>` : `
      <p class="cfg-note">Hoje os dados ficam neste navegador <b>sem senha</b>: quem usar este computador consegue abrir. Com senha, ficam criptografados e o assistente bloqueia sozinho quando fica parado.</p>
      <div class="cfg-row"><button type="button" class="btn primary" data-sec="on">🔒 Proteger com senha</button><label class="flbl" style="margin:0;display:flex;gap:6px;align-items:center"><input type="checkbox" id="secPin"> usar PIN de números</label></div>`}
      ${msg}
      ${window.claude?.use ? `<label class="cfg-row" style="gap:8px"><input type="checkbox" id="cfgCloud" ${cfg.cloud !== false ? "checked" : ""}> Guardar uma cópia na nuvem do Claude (para abrir em outro aparelho)${protKey ? ", criptografada" : ""}</label>` : ""}
    </div>`;
  }

  // ---------- Backup com senha ----------
  async function sealBackup(payload) {
    const r = await askPass({ title: "Proteger o backup", text: "O arquivo de backup tem todas as suas planilhas. Com senha, ele fica criptografado: só abre com ela (inclusive para restaurar). <b>Sem a senha não há como recuperar.</b>", confirm: true, okLabel: "Baixar com senha", altLabel: "Baixar sem senha", min: 6 });
    if (!r) return null;
    if (r.alt || !cryptoOk()) return payload;
    const salt = crypto.getRandomValues(new Uint8Array(16)), key = await deriveKey(r.pass, salt), env = await encryptObj(payload.state, key, salt);
    return { app: payload.app, backupVersion: payload.backupVersion, createdAt: payload.createdAt, protegido: true, ...env };
  }
  async function openBackup(data) {
    if (!isEnv(data)) return data;
    if (!cryptoOk()) { say("Esse backup tem senha, e este navegador não permite abrir arquivos criptografados aqui.", "bot", "err"); return null; }
    for (let i = 0; i < 3; i++) {
      const r = await askPass({ title: "Backup com senha", text: i ? "Senha incorreta. Tente de novo." : "Esse backup está protegido. Digite a senha usada ao criar o backup.", okLabel: "Abrir", min: 1 });
      if (!r?.pass) return null;
      try { const { obj } = await decryptObj(data, r.pass); return { app: data.app, backupVersion: data.backupVersion, createdAt: data.createdAt, state: obj }; } catch {}
    }
    say("Não consegui abrir o backup: senha incorreta.", "bot", "err");
    return null;
  }

  // ---------- Aviso antes de mandar dados para uma IA ----------
  let aiDeclined = false;
  async function aiConsent(engine) {
    if (!engine) return false;
    const id = engine.kind === "sample" ? "claude-link" : engine.id;
    if (cfg.aiAck?.[id]) return true;
    if (aiDeclined) return false;
    const who = engine.kind === "sample" ? "Claude (Anthropic), pela sua conta" : AI_PROVIDERS[engine.id].name;
    const ok = await askConfirm({ title: "Antes de usar a IA", html: `Para responder, a IA recebe <b>os nomes das colunas e os resultados das consultas</b> da planilha, que são enviados para <b>${esc(who)}</b>.${engine.id === "gemini" ? " No plano grátis do Gemini, o Google pode usar esse conteúdo para melhorar os produtos dele." : ""}<br><br>Nunca use com dados de pacientes. Com dados reais do hospital, confirme antes se a instituição permite, ou use o <b>modo offline</b> (sem IA).`, okLabel: "Entendi, usar a IA", noLabel: "Agora não" });
    if (ok) { cfg.aiAck = { ...(cfg.aiAck || {}), [id]: true }; saveCfg(); } else aiDeclined = true;
    return ok;
  }

  // ---------- Mascarar ou tirar colunas na importação ----------
  const PRIV_REMOVE = /paciente|prontuario|\bcpf\b|\brg\b|\bcns\b|cartao (do )?sus|nascimento|telefone|celular|e-?mail|endereco|\bcep\b/;
  const PRIV_MASK = /solicitante|requisitante|requerente|contato|^nome\b|nome do (usuario|solicitante|cliente)/;
  const privDefault = name => { const n = norm(name); return PRIV_REMOVE.test(n) ? "remove" : PRIV_MASK.test(n) ? "mask" : "keep"; };
  // Apelido estável para o mesmo valor (ex.: "Solicitante 7K2Q"), sem guardar a lista de nomes reais
  const pseud = (label, v) => { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; const s = norm(v); for (let i = 0; i < s.length; i++) { const ch = s.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); return `${label} ${((h1 >>> 0) % 1679616).toString(36).toUpperCase().padStart(4, "0")}`; };
  // priv: { nome normalizado da coluna: "mask" | "remove" }
  function applyPrivacy(res, priv) {
    if (!priv || !Object.keys(priv).length) return res;
    const label = name => name.replace(/\s*\(.*?\)/g, "").trim() || "Pessoa";
    res.columns.forEach((name, c) => { if (priv[norm(name)] === "mask") res.rows.forEach(r => { if (String(r[c] ?? "").trim()) r[c] = pseud(label(name), r[c]); }); });
    const drop = res.columns.map((name, c) => priv[norm(name)] === "remove" ? c : -1).filter(c => c >= 0);
    if (drop.length) {
      const keep = res.columns.map((_, c) => c).filter(c => !drop.includes(c));
      if (res.periodCol != null) res.periodCol = drop.includes(res.periodCol) ? null : keep.indexOf(res.periodCol);
      res.columns = keep.map(c => res.columns[c]); res.types = keep.map(c => res.types[c]); res.rows = res.rows.map(r => keep.map(c => r[c]));
    }
    return res;
  }
