/**
 * TERMO HUB - Tematico Game Logic
 */
"use strict";

const TEMATICO = {
  theme:     "animais",
  secret:    "",
  guess:     "",
  guesses:   [],
  keyMap:    {},
  maxAtt:    6,
  hintUsed:  false,
  over:      false
};

TEMATICO.KEY_PRIORITY = { correct: 3, present: 2, absent: 1 };

TEMATICO.setTheme = function(theme, btn) {
  document.querySelectorAll(".theme-btn").forEach(function(b) { b.classList.remove("active"); });
  btn.classList.add("active");
  TEMATICO.init(theme);
};

TEMATICO.init = function(theme) {
  TEMATICO.theme    = theme;
  TEMATICO.guess    = "";
  TEMATICO.guesses  = [];
  TEMATICO.keyMap   = {};
  TEMATICO.hintUsed = false;
  TEMATICO.over     = false;

  const themeData = TERMO.data.themes[theme];
  TEMATICO.secret = TERMO.randFrom(themeData.words);

  document.getElementById("att-cur").textContent = "0";

  const hintBtn = document.getElementById("hint-btn");
  hintBtn.disabled = false;

  const hintBox = document.getElementById("hint-display");
  hintBox.style.display = "none";
  hintBox.textContent   = "";

  TERMO.buildGrid("tema-grid", TEMATICO.maxAtt);
  TERMO.buildKeyboard("keyboard", TEMATICO.handleKey);
};

TEMATICO.useHint = function() {
  if (TEMATICO.hintUsed || TEMATICO.over) return;
  TEMATICO.hintUsed = true;
  document.getElementById("hint-btn").disabled = true;

  const themeData = TERMO.data.themes[TEMATICO.theme];
  const hint = (themeData.hints && themeData.hints[TEMATICO.secret])
    ? themeData.hints[TEMATICO.secret]
    : "Uma palavra do tema " + themeData.label;

  const hintBox = document.getElementById("hint-display");
  hintBox.textContent = "Dica: " + hint + " (-1 tentativa usada)";
  hintBox.style.display = "block";

  // Consume 1 attempt
  TEMATICO.guesses.push("_HINT_");
  document.getElementById("att-cur").textContent = TEMATICO.guesses.length;
};

TEMATICO.handleKey = function(key) {
  if (TEMATICO.over) return;
  if (key === "DEL") {
    TEMATICO.guess = TEMATICO.guess.slice(0, -1);
  } else if (key === "ENTER") {
    TEMATICO.submit();
    return;
  } else if (TEMATICO.guess.length < 5 && /^[A-Z]$/.test(key)) {
    TEMATICO.guess += key;
  }
  const displayRow = TEMATICO.guesses.length;
  if (displayRow < TEMATICO.maxAtt) {
    TERMO.fillCurrentGuess("tema-grid", displayRow, TEMATICO.guess);
  }
};

TEMATICO.submit = function() {
  const guess = TEMATICO.guess;
  if (guess.length !== 5) { TERMO.showToast("5 letras!"); return; }

  const themeWords = TERMO.data.themes[TEMATICO.theme].words;
  if (!themeWords.includes(guess)) {
    TERMO.shakeRow("tema-grid", TEMATICO.guesses.length);
    TERMO.showToast("Palavra fora do tema!");
    return;
  }

  const colors = TERMO.compare(guess, TEMATICO.secret);
  TERMO.revealRow("tema-grid", TEMATICO.guesses.length, guess, colors);
  TEMATICO.guesses.push(guess);
  document.getElementById("att-cur").textContent = TEMATICO.guesses.length;

  // Update key map
  for (let c = 0; c < 5; c++) {
    const letter = guess[c];
    const st     = colors[c];
    const cur    = TEMATICO.keyMap[letter];
    if (!cur || TEMATICO.KEY_PRIORITY[st] > TEMATICO.KEY_PRIORITY[cur]) {
      TEMATICO.keyMap[letter] = st;
    }
  }
  setTimeout(function() { TERMO.updateKeyboard("keyboard", TEMATICO.keyMap); }, 380);
  TEMATICO.guess = "";

  if (guess === TEMATICO.secret) {
    TEMATICO.over = true;
    setTimeout(function() {
      TERMO.showGameModal({
        title:    "Acertou!",
        subtitle: "Voce descobriu a palavra tematica!",
        word:     TEMATICO.secret,
        onAction: function() { TEMATICO.init(TEMATICO.theme); }
      });
    }, 750);
  } else if (TEMATICO.guesses.length >= TEMATICO.maxAtt) {
    TEMATICO.over = true;
    setTimeout(function() {
      TERMO.showGameModal({
        title:    "Fim de Jogo!",
        subtitle: "A palavra era:",
        word:     TEMATICO.secret,
        onAction: function() { TEMATICO.init(TEMATICO.theme); }
      });
    }, 600);
  }
};

TERMO.init(function() {
  TEMATICO.init("animais");
  TERMO.attachKeyboard(TEMATICO.handleKey);
});
