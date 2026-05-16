/**
 * TERMO HUB - Reverso Game Logic
 */
"use strict";

const REVERSO = {
  secret:     "",
  guesses:    [],
  candidates: [],
  lives:      3,
  points:     0,
  fase:       1,
  over:       false
};

REVERSO.newRound = function() {
  const words = TERMO.data.words.all;

  REVERSO.secret = TERMO.randFrom(words);
  REVERSO.lives  = 3;
  REVERSO.over   = false;

  // Generate 3-5 fake guesses
  const numGuesses = 3 + Math.floor(Math.random() * 3);
  const used = new Set([REVERSO.secret]);
  REVERSO.guesses = [];
  let attempts = 0;
  while (REVERSO.guesses.length < numGuesses && attempts < 200) {
    attempts++;
    const w = TERMO.randFrom(words);
    if (!used.has(w)) { used.add(w); REVERSO.guesses.push(w); }
  }

  // Build candidates: secret + 8 distractors
  REVERSO.candidates = [REVERSO.secret];
  const usedC = new Set([REVERSO.secret]);
  let att2 = 0;
  while (REVERSO.candidates.length < 9 && att2 < 200) {
    att2++;
    const w = TERMO.randFrom(words);
    if (!usedC.has(w)) { usedC.add(w); REVERSO.candidates.push(w); }
  }
  REVERSO.candidates.sort(function() { return Math.random() - 0.5; });

  // Update UI
  document.getElementById("rev-points").textContent = REVERSO.points;
  document.getElementById("rev-fase").textContent   = REVERSO.fase;
  document.getElementById("rev-hint-text").textContent =
    "Analise os padroes de cores e clique na palavra secreta!";

  // Build color-only board
  const board = document.getElementById("reverso-board");
  board.innerHTML = "";
  REVERSO.guesses.forEach(function(g) {
    const colors = TERMO.compare(g, REVERSO.secret);
    const row = document.createElement("div");
    row.className = "grid-row";
    for (let c = 0; c < 5; c++) {
      const tile = document.createElement("div");
      tile.className  = "tile " + colors[c];
      tile.dataset.col = c;
      tile.style.cursor = "default";
      tile.style.fontSize = "0";
      row.appendChild(tile);
    }
    board.appendChild(row);
  });

  // Build lives
  const livesEl = document.getElementById("reverso-lives");
  livesEl.innerHTML = "";
  for (let i = 0; i < 3; i++) {
    const span = document.createElement("span");
    span.className = "life-icon";
    span.id = "life-" + i;
    span.textContent = "❤";
    livesEl.appendChild(span);
  }

  // Build options
  const optsEl = document.getElementById("reverso-opts");
  optsEl.innerHTML = "";
  REVERSO.candidates.forEach(function(w) {
    const btn = document.createElement("button");
    btn.className = "word-opt";
    btn.textContent = w;
    btn.dataset.word = w;
    btn.setAttribute("type", "button");
    btn.addEventListener("click", function() { REVERSO.pick(w, btn); });
    optsEl.appendChild(btn);
  });
};

REVERSO.pick = function(word, btn) {
  if (REVERSO.over) return;

  if (word === REVERSO.secret) {
    btn.classList.add("correct-pick");
    const pts = 10 + REVERSO.lives * 5;
    REVERSO.points += pts;
    REVERSO.fase++;
    document.getElementById("rev-points").textContent = REVERSO.points;
    document.getElementById("rev-hint-text").textContent =
      "Correto! A palavra era " + REVERSO.secret;
    TERMO.showToast("Correto! +" + pts + " pts");
    setTimeout(REVERSO.newRound, 1500);
  } else {
    btn.classList.add("wrong");
    REVERSO.lives--;
    const lifeEl = document.getElementById("life-" + REVERSO.lives);
    if (lifeEl) lifeEl.classList.add("lost");

    if (REVERSO.lives <= 0) {
      REVERSO.over = true;
      // Reveal correct answer
      document.querySelectorAll(".word-opt").forEach(function(b) {
        if (b.dataset.word === REVERSO.secret) b.classList.add("correct-pick");
        else if (!b.classList.contains("wrong")) b.classList.add("disabled");
      });
      document.getElementById("rev-hint-text").textContent =
        "Fim! A palavra era " + REVERSO.secret;
      TERMO.showToast("Sem vidas! Era " + REVERSO.secret, 3000);
      setTimeout(function() {
        TERMO.showGameModal({
          title:    "Fim de Jogo",
          subtitle: "Voce ficou sem vidas. A palavra era:",
          word:     REVERSO.secret,
          onAction: function() {
            REVERSO.points = 0;
            REVERSO.fase   = 1;
            REVERSO.newRound();
          }
        });
      }, 1300);
    } else {
      TERMO.showToast("Errado! " + REVERSO.lives + " vida(s) restante(s)");
    }
  }
};

TERMO.init(function() {
  REVERSO.newRound();
});
