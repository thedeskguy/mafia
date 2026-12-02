// Shared helpers for thedeskguy party games (pass-the-phone, one screen).
const $ = s => document.querySelector(s);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const buzz = p => { try { navigator.vibrate?.(p); } catch {} };
const AV = ["🦁","🐯","🐼","🦊","🐸","🐵","🐨","🐧","🦄","🐙","🦉","🐶","🐱","🐰","🐻","🐲"];
const COL = ["#ffd23f","#ff8c42","#2ee6c5","#7cc6ff","#ff8fb1","#c3a6ff","#a5e86b","#ffb3a1"];
const paintAv = (node, i) => { node.textContent = AV[i % AV.length]; node.style.setProperty("--c", COL[i % COL.length]); return node; };
const avatar = (i, cls = "") => paintAv(el("span", "av " + cls), i);
const fmt = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

// Settings that survive reloads. Mutate the returned object, then call save().
function store(key, defaults) {
  let s = { ...defaults };
  try { s = { ...defaults, ...JSON.parse(localStorage.getItem(key) || "{}") }; } catch {}
  return [s, () => { try { localStorage.setItem(key, JSON.stringify(s)); } catch {} }];
}

function show(id) { document.querySelectorAll("main > section").forEach(s => s.hidden = s.id !== id); window.scrollTo(0, 0); }

let wakeLock;
function keepAwake(on) {
  try {
    if (on) navigator.wakeLock?.request("screen").then(w => wakeLock = w).catch(() => {});
    else { wakeLock?.release().catch(() => {}); wakeLock = null; }
  } catch {}
}

function confetti() {
  const box = el("div", "confetti");
  for (let k = 0; k < 70; k++) {
    const c = el("i");
    c.style.left = Math.random() * 100 + "vw";
    c.style.background = COL[k % COL.length];
    c.style.animationDuration = 1.6 + Math.random() * 1.6 + "s";
    c.style.animationDelay = Math.random() * .4 + "s";
    box.append(c);
  }
  document.body.append(box); setTimeout(() => box.remove(), 4000);
}

// Timer ring: <div class="ring"><div class="in"></div></div>. Returns a stop function.
function countdown(ring, secs, onEnd) {
  const clock = ring.querySelector(".in"), total = secs * 1000, end = Date.now() + total;
  const upd = () => {
    const left = end - Date.now();
    clock.textContent = fmt(left);
    ring.style.setProperty("--p", Math.max(0, left / total));
    ring.classList.toggle("low", left < 10000);
    if (left <= 0) { clearInterval(t); buzz([300, 100, 300]); onEnd(); }
  };
  const t = setInterval(upd, 250); upd();
  return () => clearInterval(t);
}

// Player (or team) avatars + "Add" chip. Tap one to rename/remove. onChange runs after every edit.
function playerChips(box, players, onChange, max = 16, noun = "player") {
  box.replaceChildren();
  players.forEach((name, i) => {
    const b = el("button", "chip"); b.style.animationDelay = i * 30 + "ms";
    b.append(avatar(i), el("span", "nm", name)); b.setAttribute("aria-label", `Edit ${name}`);
    b.onclick = () => editPlayer(players, i, onChange, noun); box.append(b);
  });
  if (players.length < max) {
    const add = el("button", "chip add"); add.append(el("span", "av", "+"), el("span", "nm", "Add"));
    add.setAttribute("aria-label", `Add ${noun}`); add.onclick = () => editPlayer(players, -1, onChange, noun); box.append(add);
  }
}
let playerDialog;
function editPlayer(players, i, onChange, noun = "player") {
  if (!playerDialog) {
    playerDialog = el("dialog");
    playerDialog.innerHTML = '<h3></h3><input class="field" maxlength="16" autocomplete="off" aria-label="Name"><div class="row2"><button class="btn ghost" data-rm>Remove</button><button class="btn" data-ok>Save</button></div>';
    document.body.append(playerDialog);
  }
  const d = playerDialog, inp = d.querySelector("input"), rm = d.querySelector("[data-rm]");
  d.querySelector("h3").textContent = `${i < 0 ? "New" : "Edit"} ${noun}`;
  inp.value = i < 0 ? "" : players[i];
  inp.placeholder = `${noun[0].toUpperCase() + noun.slice(1)} ${i < 0 ? players.length + 1 : i + 1}`;
  rm.hidden = i < 0;
  const save = () => {
    const base = inp.value.trim().slice(0, 16) || inp.placeholder;
    let name = base, k = 2;
    while (players.some((p, j) => p === name && j !== i)) name = `${base} ${k++}`;
    if (i < 0) players.push(name); else players[i] = name;
    d.close(); onChange();
  };
  d.querySelector("[data-ok]").onclick = save;
  inp.onkeydown = e => { if (e.key === "Enter") save(); };
  rm.onclick = () => { players.splice(i, 1); d.close(); onChange(); };
  d.showModal(); inp.focus();
}

// Grid of avatar buttons to pick one player. Returns a getter for the picked index.
function pickGrid(box, names, ids, { disabled = [], note = {}, onPick } = {}) {
  let sel = null;
  box.replaceChildren(...ids.map(i => {
    const b = el("button", "pick"); b.append(avatar(i), el("span", "nm", names[i]));
    if (note[i]) b.append(el("span", "why", note[i]));
    b.disabled = disabled.includes(i); b.setAttribute("aria-label", names[i]);
    b.onclick = () => { sel = i; box.querySelectorAll(".pick").forEach(x => x.classList.toggle("sel", x === b)); buzz(15); onPick?.(i); };
    return b;
  }));
  return () => sel;
}

// Styled yes/no pop-up in place of the browser's confirm box. Resolves true on "yes"; Esc counts as no.
// Acts on the button taps directly rather than the dialog's close event, which doesn't always fire.
let askDialog;
function ask(title, msg, yes = "Quit", no = "Keep playing", icon = "🚪") {
  if (!askDialog) {
    askDialog = el("dialog", "ask");
    askDialog.innerHTML = '<div class="ask-icon"></div><h3></h3><p></p><div class="row2"><button class="btn ghost" data-a="no"></button><button class="btn hot" data-a="yes"></button></div>';
    document.body.append(askDialog);
  }
  const d = askDialog, q = s => d.querySelector(s);
  q(".ask-icon").textContent = icon; q("h3").textContent = title; q("p").textContent = msg;
  q("[data-a=no]").textContent = no; q("[data-a=yes]").textContent = yes;
  return new Promise(res => {
    const done = v => { d.close(); res(v); };
    q("[data-a=no]").onclick = () => done(false);
    q("[data-a=yes]").onclick = () => done(true);
    d.oncancel = e => { e.preventDefault(); done(false); };
    d.showModal(); q("[data-a=no]").focus();
  });
}
function onQuit(fn) {
  document.querySelectorAll("[data-quit]").forEach(b => b.onclick = async () => {
    if (await ask("Quit this game?", "You'll go back to the menu and this game will end.")) fn();
  });
}

// <button data-open="dialogId"> opens a dialog; <button data-close> closes its dialog.
document.addEventListener("click", e => {
  const o = e.target.closest("[data-open]"); if (o) document.getElementById(o.dataset.open)?.showModal();
  const c = e.target.closest("[data-close]"); if (c) c.closest("dialog")?.close();
});
