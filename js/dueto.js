/**
 * TERMO LAND — Dueto / Quarteto Game Logic
 */
"use strict";

const DUETO = {
  n:        2,
  maxAtt:   7,
  attempt:  0,
  guess:    "",
  secrets:  [],
  solved:   [],
  keyMap:   {},
  over:     false
};

DUETO.KEY_PRIORITY = { correct: 3, present: 2, absent: 1 };

DUETO.setMode = function(n, btn) {
  document.querySelectorAll(".game-toolbar .tab-pill").forEach(function(b) {
    b.classList.remove("active");
  });
  btn.classList.add("active");
  DUETO.init(n);
};

DUETO.init = function(n) {
  const words  = TERMO.data.words.all;
  const maxAtt = n === 2 ? 7 : 9;

  DUETO.n       = n;
  DUETO.maxAtt  = maxAtt;
  DUETO.attempt = 0;
  DUETO.guess   = "";
  DUETO.over    = false;
  DUETO.keyMap  = {};
  DUETO.solved  = Array(n).fill(false);

  // Pick unique secrets
  const used = new Set();
  DUETO.secrets = [];
  while (DUETO.secrets.length < n) {
    const w = TERMO.randFrom(words);
    if (!used.has(w)) { used.add(w); DUETO.secrets.push(w); }
  }

  // Header — Bug #1: use page-scoped title element + document.title, not header-title
  const ttl = document.getElementById("header-title");
  if (ttl) ttl.innerHTML = (n === 2 ? "DUETO" : "QUARTETO") + "<span>.</span>";
  document.title = (n === 2 ? "Dueto" : "Quarteto") + " · TERMO LAND";

  document.getElementById("header-info").textContent = maxAtt + " tentativas";
  document.getElementById("att-cur").textContent  = "0";
  document.getElementById("att-max").textContent  = maxAtt;

  // Build boards
  const boardsEl = document.getElementById("multi-boards");
  boardsEl.className = "multi-boards " + (n === 2 ? "is-dueto" : "is-quarteto");
  boardsEl.innerHTML = "";
  for (let i = 0; i < n; i++) {
    const wrap = document.createElement("div");
    wrap.className = "board-wrapper";

    const lbl = document.createElement("div");
    lbl.className = "board-label";
    lbl.textContent = ["Board A","Board B","Board C","Board D"][i];

    const inner = document.createElement("div");
    inner.className = "board-inner";
    inner.id = "board-inner-" + i;

    const overlay = document.createElement("div");
    overlay.className = "board-solved-overlay";
    overlay.textContent = "✓";

    const gridEl = document.createElement("div");
    gridEl.className = "grid";
    gridEl.id = "grid-" + i;

    inner.appendChild(gridEl);
    inner.appendChild(overlay);
    wrap.appendChild(lbl);
    wrap.appendChild(inner);
    boardsEl.appendChild(wrap);

    TERMO.buildGrid("grid-" + i, maxAtt);
  }

  TERMO.buildKeyboard("keyboard", DUETO.handleKey);
};

DUETO.handleKey = function(key) {
  if (DUETO.over) return;
  if (key === "DEL") {
    DUETO.guess = DUETO.guess.slice(0, -1);
  } else if (key === "ENTER") {
    DUETO.submit();
    return;
  } else if (DUETO.guess.length < 5 && /^[A-Z]$/.test(key)) {
    DUETO.guess += key;
  }
  for (let i = 0; i < DUETO.n; i++) {
    if (!DUETO.solved[i]) {
      TERMO.fillCurrentGuess("grid-" + i, DUETO.attempt, DUETO.guess);
    }
  }
};

DUETO.submit = function() {
  const guess = DUETO.guess;
  if (guess.length !== 5) { TERMO.showToast("5 letras!"); return; }

  const dict = TERMO.data.words.all;
  if (!dict.includes(guess)) {
    for (let i = 0; i < DUETO.n; i++) {
      if (!DUETO.solved[i]) TERMO.shakeRow("grid-" + i, DUETO.attempt);
    }
    TERMO.showToast("Palavra inválida!");
    return;
  }

  for (let i = 0; i < DUETO.n; i++) {
    if (DUETO.solved[i]) continue;
    const colors = TERMO.compare(guess, DUETO.secrets[i]);
    TERMO.revealRow("grid-" + i, DUETO.attempt, guess, colors);

    for (let c = 0; c < 5; c++) {
      const letter = guess[c];
      const st     = colors[c];
      const cur    = DUETO.keyMap[letter];
      if (!cur || DUETO.KEY_PRIORITY[st] > DUETO.KEY_PRIORITY[cur]) {
        DUETO.keyMap[letter] = st;
      }
    }

    if (guess === DUETO.secrets[i]) {
      DUETO.solved[i] = true;
      const idx = i;
      setTimeout(function() {
        const el = document.getElementById("board-inner-" + idx);
        if (el) el.classList.add("solved");
      }, 700);
    }
  }

  DUETO.attempt++;
  document.getElementById("att-cur").textContent = DUETO.attempt;

  setTimeout(function() {
    TERMO.updateKeyboard("keyboard", DUETO.keyMap);
  }, 600);

  DUETO.guess = "";

  if (DUETO.solved.every(Boolean)) {
    DUETO.over = true;
    const label = DUETO.n === 2 ? "as duas palavras" : "todas as " + DUETO.n + " palavras";
    setTimeout(function() {
      TERMO.showGameModal({
        title:    "Incrível!",
        subtitle: "Você acertou " + label + "!",
        word:     DUETO.secrets.join("  ·  "),
        onAction: function() { DUETO.init(DUETO.n); }
      });
    }, 1100);
  } else if (DUETO.attempt >= DUETO.maxAtt) {
    DUETO.over = true;
    setTimeout(function() {
      TERMO.showGameModal({
        title:    "Fim de Jogo",
        subtitle: "As palavras eram:",
        word:     DUETO.secrets.join("  ·  "),
        onAction: function() { DUETO.init(DUETO.n); }
      });
    }, 900);
  }
};

TERMO.init(function() {
  DUETO.init(2);
  TERMO.attachKeyboard(DUETO.handleKey);
});
