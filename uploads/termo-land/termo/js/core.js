/**
 * TERMO HUB v2 — Core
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
  } catch(err) {
    console.error("TERMO: data load error", err);
    TERMO.showToast("Erro ao carregar. Use um servidor local (VS Code Live Server).", 5000);
    return false;
  }
};

/* ── ALGORITHM ────────────────────────────────── */
TERMO.compare = function(guess, secret) {
  const result  = Array(5).fill("absent");
  const secPool = secret.split("");
  const guePool = guess.split("");
  // Pass 1 — Greens
  for (let i = 0; i < 5; i++) {
    if (guePool[i] === secPool[i]) {
      result[i] = "correct";
      secPool[i] = guePool[i] = null;
    }
  }
  // Pass 2 — Yellows
  for (let i = 0; i < 5; i++) {
    if (!guePool[i]) continue;
    const idx = secPool.indexOf(guePool[i]);
    if (idx !== -1) {
      result[i] = "present";
      secPool[idx] = null;
    }
  }
  return result;
};

TERMO.randFrom = function(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
};

/* ── TOAST ────────────────────────────────────── */
TERMO.showToast = function(msg, duration) {
  duration = duration || 2000;
  const c = document.getElementById("toasts");
  if (!c) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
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
    const d = document.createElement("div");
    d.className = "tutorial-rule";
    d.innerHTML =
      "<span class='rule-icon'>" + rule.icon + "</span>" +
      "<div><div class='rule-title'>" + rule.title + "</div>" +
      "<div class='rule-text'>" + rule.text + "</div></div>";
    rulesEl.appendChild(d);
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
      btn.addEventListener("click", function() { onKeyFn(key); });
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
      btn.className = (key.length > 1 ? "key key-wide " : "key ") + next;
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
    tile.dataset.col = c;
    if (guess[c]) {
      tile.textContent = guess[c];
      tile.className   = "tile filled";
    } else {
      tile.textContent = "";
      tile.className   = "tile";
    }
  }
};

TERMO.revealRow = function(gridId, rowIndex, word, colors) {
  for (let c = 0; c < 5; c++) {
    const tile = document.getElementById(gridId + "-tile-" + rowIndex + "-" + c);
    if (!tile) continue;
    tile.dataset.col = c;
    (function(t, letter, color, delay) {
      setTimeout(function() {
        t.textContent = letter;
        t.className   = "tile " + color;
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
  document.body.insertAdjacentHTML("beforeend",
    '<div id="toasts"></div>' +

    '<div class="modal-overlay" id="modal-game">' +
      '<div class="modal-box">' +
        '<h2 id="modal-title"></h2>' +
        '<div class="modal-subtitle" id="modal-subtitle"></div>' +
        '<div class="modal-word" id="modal-word"></div>' +
        '<div class="modal-stats" id="modal-stats" style="display:none;">' +
          '<div class="stat-item"><div class="stat-value" id="stat-score">0</div><div class="stat-label">Pontos</div></div>' +
          '<div class="stat-item"><div class="stat-value" id="stat-combo">0</div><div class="stat-label">Melhor Combo</div></div>' +
          '<div class="stat-item"><div class="stat-value" id="stat-words">0</div><div class="stat-label">Palavras</div></div>' +
        '</div>' +
        '<div class="modal-btn-row">' +
          '<button class="btn btn-primary" id="modal-action-btn" onclick="TERMO.modalAction()">Jogar Novamente</button>' +
          '<a href="index.html" class="btn btn-secondary">Menu</a>' +
        '</div>' +
      '</div>' +
    '</div>' +

    '<div class="modal-overlay" id="modal-tutorial">' +
      '<div class="modal-box" style="max-width:480px;">' +
        '<div style="font-size:36px;margin-bottom:10px;" id="tut-icon">📖</div>' +
        '<h2 id="tut-title">Como Jogar</h2>' +
        '<div style="height:18px;"></div>' +
        '<div class="tutorial-intro" id="tut-intro"></div>' +
        '<div class="tutorial-rules" id="tut-rules"></div>' +
        '<div class="tutorial-tip" id="tut-tip"></div>' +
        '<button class="btn btn-primary" onclick="TERMO.closeTutorial()">Entendi!</button>' +
      '</div>' +
    '</div>'
  );
};

/* ── INJECT FOOTER ────────────────────────────── */
TERMO.injectFooter = function() {
  const f = document.getElementById("site-footer");
  if (!f) return;
  f.innerHTML = '<p>Feito com ♥ por <a href="https://links.johnnick.com.br/" target="_blank" rel="noopener">Johnnick F. Landim</a></p>';
};

/* ── INIT ─────────────────────────────────────── */
TERMO.init = async function(onReady) {
  TERMO.injectSharedHTML();
  TERMO.injectFooter();
  const ok = await TERMO.loadData();
  if (ok && typeof onReady === "function") onReady();
};
