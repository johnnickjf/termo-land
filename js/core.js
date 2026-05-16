/**
 * TERMO LAND — Core
 * Shared utilities, data loader, UI components
 */
"use strict";

const TERMO = {};

/* ── DATA ─────────────────────────────────────── */
TERMO.data = { words: null, themes: null, tutorials: null };

TERMO.loadData = async function() {
  try {
    const [wRes, tRes, tutRes] = await Promise.all([
      fetch("data/words.json"),
      fetch("data/themes.json"),
      fetch("data/tutorials.json")
    ]);
    if (!wRes.ok || !tRes.ok || !tutRes.ok) throw new Error("Fetch failed");
    TERMO.data.words     = await wRes.json();
    TERMO.data.themes    = await tRes.json();
    TERMO.data.tutorials = await tutRes.json();
    return true;
  } catch (err) {
    console.error("TERMO: data load error", err);
    TERMO.showToast("Erro ao carregar. Use um servidor local.", 5000);
    return false;
  }
};

/* ── ALGORITHM (two-pass — DO NOT ALTER) ──────── */
TERMO.compare = function(guess, secret) {
  const result  = Array(5).fill("absent");
  const secPool = secret.split("");
  const guePool = guess.split("");
  // Pass 1: Greens
  for (let i = 0; i < 5; i++) {
    if (guePool[i] === secPool[i]) {
      result[i] = "correct";
      secPool[i] = guePool[i] = null;
    }
  }
  // Pass 2: Yellows
  for (let i = 0; i < 5; i++) {
    if (!guePool[i]) continue;
    const idx = secPool.indexOf(guePool[i]);
    if (idx !== -1) { result[i] = "present"; secPool[idx] = null; }
  }
  return result;
};

TERMO.randFrom = function(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
};

/* ── TOAST ────────────────────────────────────── */
TERMO.showToast = function(msg, duration) {
  duration = duration || 2100;
  const c = document.getElementById("toasts");
  if (!c) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  // Override animation duration if a custom one was requested
  if (duration !== 2100) {
    el.style.animation =
      "toast-in .22s cubic-bezier(.2,.8,.2,1.05) both, " +
      "toast-out .3s ease-in " + (duration / 1000) + "s forwards";
  }
  c.appendChild(el);
  setTimeout(function() { el.remove(); }, duration + 400);
};

/* ── GAME MODAL ───────────────────────────────── */
TERMO._modalCb = null;

TERMO.showGameModal = function(opts) {
  document.getElementById("modal-title").textContent    = opts.title    || "";
  document.getElementById("modal-subtitle").textContent = opts.subtitle || "";
  document.getElementById("modal-word").textContent     = opts.word     || "";
  const statsEl = document.getElementById("modal-stats");
  if (opts.stats) {
    statsEl.style.display = "flex";
    document.getElementById("stat-score").textContent = opts.stats.score;
    document.getElementById("stat-combo").textContent = opts.stats.combo;
    document.getElementById("stat-words").textContent = opts.stats.words;
  } else {
    statsEl.style.display = "none";
  }
  document.getElementById("modal-action-btn").textContent = opts.actionLabel || "Jogar Novamente";
  TERMO._modalCb = opts.onAction || null;
  document.getElementById("modal-game").classList.add("open");
};

TERMO.closeGameModal = function() {
  document.getElementById("modal-game").classList.remove("open");
};

TERMO.modalAction = function() {
  TERMO.closeGameModal();
  if (typeof TERMO._modalCb === "function") TERMO._modalCb();
};

/* ── TUTORIAL MODAL ───────────────────────────── */
TERMO.showTutorial = function(gameKey) {
  const data = TERMO.data && TERMO.data.tutorials && TERMO.data.tutorials[gameKey];
  if (!data) { TERMO.showToast("Tutorial indisponível."); return; }
  document.getElementById("tut-title").textContent = data.title;
  document.getElementById("tut-icon").textContent  = data.icon;
  document.getElementById("tut-intro").textContent = data.intro;
  const rulesEl = document.getElementById("tut-rules");
  rulesEl.innerHTML = "";
  (data.rules || []).forEach(function(rule) {
    const wrap = document.createElement("div");
    wrap.className = "tutorial-rule";
    const iconEl = document.createElement("span");
    iconEl.className = "rule-icon";
    iconEl.textContent = rule.icon;
    const body = document.createElement("div");
    const t = document.createElement("div");
    t.className = "rule-title";
    t.textContent = rule.title;
    const x = document.createElement("div");
    x.className = "rule-text";
    x.textContent = rule.text;
    body.appendChild(t); body.appendChild(x);
    wrap.appendChild(iconEl); wrap.appendChild(body);
    rulesEl.appendChild(wrap);
  });
  document.getElementById("tut-tip").textContent = data.tip || "";
  document.getElementById("modal-tutorial").classList.add("open");
};

TERMO.closeTutorial = function() {
  document.getElementById("modal-tutorial").classList.remove("open");
};

/* ── KEYBOARD ─────────────────────────────────── */
TERMO.KB_ROWS = [
  ["Q","W","E","R","T","Y","U","I","O","P"],
  ["A","S","D","F","G","H","J","K","L"],
  ["ENTER","Z","X","C","V","B","N","M","DEL"]
];

TERMO.buildKeyboard = function(containerId, onKeyFn) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = "";
  TERMO.KB_ROWS.forEach(function(row) {
    const rowEl = document.createElement("div");
    rowEl.className = "keyboard-row";
    row.forEach(function(key) {
      const btn = document.createElement("button");
      btn.className   = key.length > 1 ? "key key-wide" : "key";
      btn.textContent = key === "DEL" ? "⌫" : key;
      btn.dataset.key = key;
      btn.setAttribute("type", "button");
      btn.setAttribute("aria-label",
        key === "DEL" ? "Apagar" : key === "ENTER" ? "Enviar" : "letra " + key);
      // Prevent mobile scroll-jump on touch + remove 300ms delay
      btn.addEventListener("touchstart", function(e) {
        e.preventDefault();
        onKeyFn(key);
      }, { passive: false });
      btn.addEventListener("click", function(e) {
        // Skip if a touchstart already triggered (avoids double-fire)
        if (e.detail === 0) return;
        onKeyFn(key);
      });
      rowEl.appendChild(btn);
    });
    container.appendChild(rowEl);
  });
};

TERMO.updateKeyboard = function(containerId, statusMap) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const priority = { correct: 3, present: 2, absent: 1 };
  container.querySelectorAll(".key[data-key]").forEach(function(btn) {
    const key = btn.dataset.key;
    if (!key || key.length > 1) return;
    const cur  = btn.dataset.status;
    const next = statusMap[key];
    if (!next) return;
    if (!cur || priority[next] > priority[cur]) {
      btn.className = "key " + next;
      btn.dataset.status = next;
    }
  });
};

/* ── GRID ─────────────────────────────────────── */
TERMO.buildGrid = function(containerId, numRows) {
  numRows = numRows || 6;
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = "";
  container.style.setProperty("--rows", numRows);
  for (let r = 0; r < numRows; r++) {
    const row = document.createElement("div");
    row.className = "grid-row";
    row.id = containerId + "-row-" + r;
    for (let c = 0; c < 5; c++) {
      const tile = document.createElement("div");
      tile.className   = "tile";
      tile.id          = containerId + "-tile-" + r + "-" + c;
      tile.dataset.col = c;
      row.appendChild(tile);
    }
    container.appendChild(row);
  }
};

TERMO.fillCurrentGuess = function(gridId, rowIndex, guess) {
  for (let c = 0; c < 5; c++) {
    const tile = document.getElementById(gridId + "-tile-" + rowIndex + "-" + c);
    if (!tile) continue;
    if (guess[c]) {
      tile.textContent = guess[c];
      tile.className   = "tile filled";
    } else {
      tile.textContent = "";
      tile.className   = "tile";
    }
  }
};

/* Flip-reveal: text/color swap happens at -90deg, not on flat. (Bugs 6 + 9 fixed) */
TERMO.revealRow = function(gridId, rowIndex, word, colors) {
  for (let c = 0; c < 5; c++) {
    const tile = document.getElementById(gridId + "-tile-" + rowIndex + "-" + c);
    if (!tile) continue;
    tile.dataset.col = c;                  // set ONCE, before timeouts
    (function(t, letter, color, delay) {
      setTimeout(function() {
        t.style.transform = "rotateX(-90deg)";
        setTimeout(function() {
          t.textContent = letter;
          t.className   = "tile " + color;
          t.style.transform = "rotateX(0deg)";
          // Clean up will-change after animation settles
          setTimeout(function() { t.style.transform = ""; }, 260);
        }, 240);
      }, delay);
    })(tile, word[c], colors[c], c * 80);
  }
};

TERMO.shakeRow = function(gridId, rowIndex) {
  const row = document.getElementById(gridId + "-row-" + rowIndex);
  if (!row) return;
  row.classList.add("shake");
  setTimeout(function() { row.classList.remove("shake"); }, 500);
};

/* ── PHYSICAL KEYBOARD ────────────────────────── */
TERMO.attachKeyboard = function(handlerFn) {
  document.addEventListener("keydown", function(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // Ignore when typing inside an input (none currently, but defensive)
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
    let key = "";
    if      (e.key === "Backspace") key = "DEL";
    else if (e.key === "Enter")     key = "ENTER";
    else if (e.key.length === 1) {
      const upper = e.key.toUpperCase();
      if (/^[A-Z]$/.test(upper)) key = upper;
    }
    if (key) handlerFn(key);
  });
};

/* ── INJECT HTML ──────────────────────────────── */
TERMO.injectSharedHTML = function() {
  const html =
    '<div id="toasts" role="status" aria-live="polite"></div>' +
    '<div class="modal-overlay" id="modal-game" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
      '<div class="modal-box">' +
        '<h2 id="modal-title"></h2>' +
        '<p class="modal-subtitle" id="modal-subtitle"></p>' +
        '<div class="modal-word" id="modal-word"></div>' +
        '<div class="modal-stats" id="modal-stats" style="display:none;">' +
          '<div class="stat-item"><div class="stat-value" id="stat-score">0</div><div class="stat-label">Pontos</div></div>' +
          '<div class="stat-item"><div class="stat-value" id="stat-combo">0</div><div class="stat-label">Melhor Combo</div></div>' +
          '<div class="stat-item"><div class="stat-value" id="stat-words">0</div><div class="stat-label">Palavras</div></div>' +
        '</div>' +
        '<div class="modal-btn-row">' +
          '<button class="btn btn-primary" id="modal-action-btn" type="button" onclick="TERMO.modalAction()">Jogar Novamente</button>' +
          '<a href="index.html" class="btn btn-secondary">Menu</a>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="modal-overlay" id="modal-tutorial" role="dialog" aria-modal="true" aria-labelledby="tut-title">' +
      '<div class="modal-box">' +
        '<div style="font-size:36px;line-height:1;margin-bottom:10px;" id="tut-icon">📖</div>' +
        '<h2 id="tut-title">Como Jogar</h2>' +
        '<p class="tutorial-intro" id="tut-intro"></p>' +
        '<div class="tutorial-rules" id="tut-rules"></div>' +
        '<p class="tutorial-tip" id="tut-tip"></p>' +
        '<button class="btn btn-primary" type="button" onclick="TERMO.closeTutorial()">Entendi!</button>' +
      '</div>' +
    '</div>';
  document.body.insertAdjacentHTML("beforeend", html);
};

/* ── INJECT FOOTER ────────────────────────────── */
TERMO.injectFooter = function() {
  const f = document.getElementById("site-footer");
  if (!f) return;
  f.innerHTML =
    '<p>Feito com <span aria-label="amor" style="color:#ff4e6a;">♥</span> por ' +
    '<a href="https://links.johnnick.com.br/" target="_blank" rel="noopener">Johnnick F. Landim</a></p>';
};

/* ── INIT ─────────────────────────────────────── */
TERMO.init = async function(onReady) {
  TERMO.injectSharedHTML();
  TERMO.injectFooter();
  const ok = await TERMO.loadData();
  if (ok && typeof onReady === "function") onReady();
};
