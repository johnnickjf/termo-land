/**
 * TERMO LAND — Blitz Game Logic
 */
"use strict";

const BLITZ = {
  secret:        "",
  guess:         "",
  guesses:       [],
  keyMap:        {},
  time:          60,
  score:         0,
  combo:         0,
  maxCombo:      0,
  wordsCount:    0,
  running:       false,
  waitStart:     true,
  over:          false,
  intervalId:    null,
  lastDisplayed: -1
};

BLITZ.MAX_TIME     = 90;
BLITZ.KEY_PRIORITY = { correct: 3, present: 2, absent: 1 };
BLITZ.STORAGE_KEY  = "termoland-blitz-best";

BLITZ.init = function() {
  BLITZ.stop();

  const best = parseInt(localStorage.getItem(BLITZ.STORAGE_KEY) || "0", 10);
  document.getElementById("blitz-best").textContent = "🏆 Recorde: " + best + " pts";

  BLITZ.secret        = TERMO.randFrom(TERMO.data.words.all);
  BLITZ.guess         = "";
  BLITZ.guesses       = [];
  BLITZ.keyMap        = {};
  BLITZ.time          = 60;
  BLITZ.score         = 0;
  BLITZ.combo         = 0;
  BLITZ.maxCombo      = 0;
  BLITZ.wordsCount    = 0;
  BLITZ.running       = false;
  BLITZ.waitStart     = true;
  BLITZ.over          = false;
  BLITZ.lastDisplayed = -1;

  BLITZ.updateHUD();
  BLITZ.updateBar();
  document.getElementById("blitz-time").classList.remove("warn");
  document.getElementById("blitz-time-bar").classList.remove("warn");

  TERMO.buildGrid("blitz-grid", 6);
  TERMO.buildKeyboard("keyboard", BLITZ.handleKey);
  TERMO.showToast("Pressione qualquer tecla para começar!", 2500);
};

BLITZ.stop = function() {
  if (BLITZ.intervalId) {
    clearInterval(BLITZ.intervalId);
    BLITZ.intervalId = null;
  }
};

BLITZ.startTimer = function() {
  BLITZ.waitStart = false;
  BLITZ.running   = true;
  BLITZ.intervalId = setInterval(function() {
    BLITZ.time -= 0.1;
    if (BLITZ.time <= 0) {
      BLITZ.time = 0;
      BLITZ.gameOver();
      return;
    }
    BLITZ.updateBar();
    // Bug #7 fix — only touch DOM when displayed integer actually changes
    const ceil = Math.ceil(BLITZ.time);
    if (ceil !== BLITZ.lastDisplayed) {
      BLITZ.lastDisplayed = ceil;
      document.getElementById("blitz-time").textContent = ceil;
    }
    if (BLITZ.time < 15) {
      document.getElementById("blitz-time").classList.add("warn");
      document.getElementById("blitz-time-bar").classList.add("warn");
    }
  }, 100);
};

BLITZ.updateHUD = function() {
  const ceil = Math.ceil(BLITZ.time);
  BLITZ.lastDisplayed = ceil;
  document.getElementById("blitz-time").textContent  = ceil;
  document.getElementById("blitz-score").textContent = BLITZ.score;
  document.getElementById("blitz-combo").textContent = BLITZ.combo;
};

BLITZ.updateBar = function() {
  const pct = Math.min(BLITZ.time / BLITZ.MAX_TIME, 1) * 100;
  document.getElementById("blitz-time-bar").style.width = pct.toFixed(1) + "%";
};

BLITZ.handleKey = function(key) {
  if (BLITZ.over) return;
  if (BLITZ.waitStart && key !== "DEL" && key !== "ENTER") BLITZ.startTimer();
  if (key === "DEL") {
    BLITZ.guess = BLITZ.guess.slice(0, -1);
  } else if (key === "ENTER") {
    BLITZ.submit();
    return;
  } else if (BLITZ.guess.length < 5 && /^[A-Z]$/.test(key)) {
    BLITZ.guess += key;
  }
  TERMO.fillCurrentGuess("blitz-grid", Math.min(BLITZ.guesses.length, 5), BLITZ.guess);
};

BLITZ.submit = function() {
  const guess = BLITZ.guess;
  if (guess.length !== 5) { TERMO.showToast("5 letras!"); return; }

  const dict = TERMO.data.words.all;
  if (!dict.includes(guess)) {
    TERMO.shakeRow("blitz-grid", BLITZ.guesses.length);
    TERMO.showToast("Palavra inválida!");
    return;
  }

  const colors = TERMO.compare(guess, BLITZ.secret);
  TERMO.revealRow("blitz-grid", BLITZ.guesses.length, guess, colors);
  BLITZ.guesses.push(guess);

  for (let c = 0; c < 5; c++) {
    const letter = guess[c];
    const st     = colors[c];
    const cur    = BLITZ.keyMap[letter];
    if (!cur || BLITZ.KEY_PRIORITY[st] > BLITZ.KEY_PRIORITY[cur]) {
      BLITZ.keyMap[letter] = st;
    }
  }
  setTimeout(function() { TERMO.updateKeyboard("keyboard", BLITZ.keyMap); }, 600);

  if (guess === BLITZ.secret) {
    BLITZ.combo++;
    BLITZ.maxCombo = Math.max(BLITZ.maxCombo, BLITZ.combo);
    const bonus = 10 + BLITZ.combo * 2;
    BLITZ.time  = Math.min(BLITZ.time + bonus, BLITZ.MAX_TIME);
    BLITZ.score += 100 + BLITZ.combo * 10;
    BLITZ.wordsCount++;

    TERMO.showToast("+" + bonus + "s · Combo " + BLITZ.combo + "×");
    BLITZ.updateHUD();
    BLITZ.updateBar();
    document.getElementById("blitz-time").classList.remove("warn");
    document.getElementById("blitz-time-bar").classList.remove("warn");

    if (BLITZ.combo >= 3) {
      const popup = document.createElement("div");
      popup.className = "combo-popup";
      popup.textContent = BLITZ.combo + "× COMBO!";
      document.body.appendChild(popup);
      setTimeout(function() { popup.remove(); }, 750);
    }

    setTimeout(function() {
      BLITZ.secret  = TERMO.randFrom(TERMO.data.words.all);
      BLITZ.guess   = "";
      BLITZ.guesses = [];
      BLITZ.keyMap  = {};
      TERMO.buildGrid("blitz-grid", 6);
      TERMO.buildKeyboard("keyboard", BLITZ.handleKey);
    }, 650);
  } else {
    BLITZ.combo = 0;
    BLITZ.guess = "";
    document.getElementById("blitz-combo").textContent = 0;

    if (BLITZ.guesses.length >= 6) {
      TERMO.showToast("A palavra era " + BLITZ.secret, 2000);
      setTimeout(function() {
        BLITZ.secret  = TERMO.randFrom(TERMO.data.words.all);
        BLITZ.guess   = "";
        BLITZ.guesses = [];
        BLITZ.keyMap  = {};
        TERMO.buildGrid("blitz-grid", 6);
        TERMO.buildKeyboard("keyboard", BLITZ.handleKey);
      }, 800);
    } else {
      TERMO.fillCurrentGuess("blitz-grid", BLITZ.guesses.length, "");
    }
  }
};

BLITZ.gameOver = function() {
  BLITZ.stop();
  BLITZ.running = false;
  BLITZ.over    = true;

  const prev  = parseInt(localStorage.getItem(BLITZ.STORAGE_KEY) || "0", 10);
  const isNew = BLITZ.score > prev;
  if (isNew) localStorage.setItem(BLITZ.STORAGE_KEY, String(BLITZ.score));

  document.getElementById("blitz-best").textContent =
    "🏆 Recorde: " + Math.max(BLITZ.score, prev) + " pts";

  setTimeout(function() {
    TERMO.showGameModal({
      title:    isNew ? "Novo Recorde! 🏆" : "Tempo Esgotado!",
      subtitle: isNew ? "Incrível! Você bateu seu recorde!" : "Tente superar seu recorde!",
      word:     BLITZ.score + " pontos",
      stats: {
        score: BLITZ.score,
        combo: BLITZ.maxCombo,
        words: BLITZ.wordsCount
      },
      actionLabel: "Jogar Novamente",
      onAction:    function() { BLITZ.init(); }
    });
  }, 400);
};

TERMO.init(function() {
  BLITZ.init();
  TERMO.attachKeyboard(BLITZ.handleKey);
});
