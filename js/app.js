(function () {
  "use strict";

  const STORAGE_KEY = "dojoken3_progress_v1";

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function saveProgress(progress) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }

  let progress = loadProgress();

  function recordAnswer(questionId, isCorrect) {
    const rec = progress[questionId] || { attempts: 0, correct: 0, lastWrong: false };
    rec.attempts += 1;
    if (isCorrect) rec.correct += 1;
    rec.lastWrong = !isCorrect;
    progress[questionId] = rec;
    saveProgress(progress);
  }

  function categoryName(catId) {
    const cat = CATEGORIES.find((c) => c.id === catId);
    return cat ? cat.name : catId;
  }

  function questionsByCategory(catId) {
    if (catId === "all") return QUESTIONS.slice();
    return QUESTIONS.filter((q) => q.cat === catId);
  }

  const questionIdsByCategory = {};
  CATEGORIES.forEach((cat) => {
    questionIdsByCategory[cat.id] = QUESTIONS.filter((q) => q.cat === cat.id).map((q) => q.id);
  });

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* ---------- タブ切り替え ---------- */
  const tabButtons = document.querySelectorAll(".tab-btn");
  const panels = document.querySelectorAll(".panel");

  tabButtons.forEach((btn) => {
    const iconEl = btn.querySelector(".tab-btn__icon");
    if (iconEl) iconEl.innerHTML = NAV_ICONS[btn.dataset.icon] || "";
  });

  function activateTab(tabName) {
    tabButtons.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === tabName);
    });
    panels.forEach((panel) => {
      panel.classList.toggle("is-active", panel.id === "panel-" + tabName);
    });
    if (tabName === "review") renderReviewPanel();
    if (tabName === "dashboard") renderDashboard();
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => activateTab(btn.dataset.tab));
  });

  /* ---------- 学習ノート ---------- */
  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  const keywordPatternCache = new WeakMap();

  function getKeywordPattern(terms) {
    if (keywordPatternCache.has(terms)) return keywordPatternCache.get(terms);
    const sorted = terms.filter((t) => t && t.length > 0).sort((a, b) => b.length - a.length);
    const pattern = sorted.length
      ? new RegExp("(" + sorted.map((t) => escapeRegExp(escapeHtml(t))).join("|") + ")", "g")
      : null;
    keywordPatternCache.set(terms, pattern);
    return pattern;
  }

  function highlightKeywords(text, terms) {
    const escaped = escapeHtml(text);
    if (!terms || terms.length === 0) return escaped;
    const pattern = getKeywordPattern(terms);
    if (!pattern) return escaped;
    return escaped.replace(pattern, '<strong class="key-term">$1</strong>');
  }

  // 本文中の **語句** を手動強調として太字＋背景色に変換し、それ以外の部分には
  // KEY_TERMS の辞書による自動強調をかける。
  function renderPointHtml(text, terms) {
    const manualRe = /\*\*(.+?)\*\*/g;
    let html = "";
    let lastIndex = 0;
    let m;
    while ((m = manualRe.exec(text)) !== null) {
      html += highlightKeywords(text.slice(lastIndex, m.index), terms);
      html += '<strong class="key-term">' + escapeHtml(m[1]) + "</strong>";
      lastIndex = manualRe.lastIndex;
    }
    html += highlightKeywords(text.slice(lastIndex), terms);
    return html;
  }

  function renderStudyNotes() {
    const container = document.getElementById("study-notes");
    container.innerHTML = "";
    CATEGORIES.forEach((cat) => {
      const note = STUDY_NOTES[cat.id];
      if (!note) return;

      const item = document.createElement("div");
      item.className = "accordion-item";

      const header = document.createElement("button");
      header.className = "accordion-item__header";
      header.setAttribute("aria-expanded", "false");
      header.innerHTML =
        '<span class="accordion-item__icon">' + (CATEGORY_ICONS[cat.id] || "") + "</span>" +
        "<span>" + note.title + "</span>" +
        '<span class="accordion-item__chevron">▼</span>';

      const body = document.createElement("div");
      body.className = "accordion-item__body";
      if (note.diagram) {
        const diagramEl = document.createElement("div");
        diagramEl.className = "note-diagram";
        diagramEl.innerHTML = note.diagram;
        body.appendChild(diagramEl);
      }
      const ul = document.createElement("ul");
      note.points.forEach((p) => {
        const li = document.createElement("li");
        li.innerHTML = renderPointHtml(p, KEY_TERMS[cat.id]);
        ul.appendChild(li);
      });
      body.appendChild(ul);

      header.addEventListener("click", () => {
        const isOpen = item.classList.toggle("is-open");
        header.setAttribute("aria-expanded", String(isOpen));
      });

      item.appendChild(header);
      item.appendChild(body);
      container.appendChild(item);
    });
  }

  /* ---------- 演習セットアップ ---------- */
  const categorySelect = document.getElementById("quiz-category");
  CATEGORIES.forEach((cat) => {
    const opt = document.createElement("option");
    opt.value = cat.id;
    opt.textContent = cat.name;
    categorySelect.appendChild(opt);
  });

  const quizSetupEl = document.getElementById("quiz-setup");
  const quizRunnerEl = document.getElementById("quiz-runner");
  const quizResultEl = document.getElementById("quiz-result");

  let quizQueue = [];
  let quizIndex = 0;
  let quizAnswered = false;
  let quizScore = { correct: 0, total: 0 };
  let quizCatBreakdown = {};
  let quizWrongIds = [];

  function startQuiz(catId, count, idsOverride) {
    let pool;
    if (idsOverride) {
      pool = QUESTIONS.filter((q) => idsOverride.includes(q.id));
    } else {
      pool = shuffle(questionsByCategory(catId));
      if (count !== "all") {
        pool = pool.slice(0, Math.min(Number(count), pool.length));
      }
    }
    if (pool.length === 0) {
      alert("出題できる問題がありません。");
      return;
    }
    quizQueue = pool;
    quizIndex = 0;
    quizScore = { correct: 0, total: 0 };
    quizCatBreakdown = {};
    quizWrongIds = [];

    quizSetupEl.classList.add("is-hidden");
    quizResultEl.classList.add("is-hidden");
    quizRunnerEl.classList.remove("is-hidden");
    renderQuizQuestion();
  }

  function renderQuizQuestion() {
    quizAnswered = false;
    const q = quizQueue[quizIndex];

    document.getElementById("quiz-progress-label").textContent =
      (quizIndex + 1) + " / " + quizQueue.length;
    document.getElementById("quiz-cat-icon").innerHTML = CATEGORY_ICONS[q.cat] || "";
    document.getElementById("quiz-progress-fill").style.width =
      Math.round(((quizIndex) / quizQueue.length) * 100) + "%";
    document.getElementById("quiz-cat-text").textContent = categoryName(q.cat);
    document.getElementById("quiz-question").textContent = q.q;

    const choicesEl = document.getElementById("quiz-choices");
    choicesEl.innerHTML = "";
    q.choices.forEach((choiceText, idx) => {
      const btn = document.createElement("button");
      btn.className = "choice-btn";
      btn.textContent = choiceText;
      btn.addEventListener("click", () => onChoiceSelected(idx));
      choicesEl.appendChild(btn);
    });

    document.getElementById("quiz-feedback").classList.add("is-hidden");
  }

  function onChoiceSelected(selectedIdx) {
    if (quizAnswered) return;
    quizAnswered = true;

    const q = quizQueue[quizIndex];
    const isCorrect = selectedIdx === q.a;

    recordAnswer(q.id, isCorrect);

    quizScore.total += 1;
    if (isCorrect) quizScore.correct += 1;
    else quizWrongIds.push(q.id);

    if (!quizCatBreakdown[q.cat]) quizCatBreakdown[q.cat] = { correct: 0, total: 0 };
    quizCatBreakdown[q.cat].total += 1;
    if (isCorrect) quizCatBreakdown[q.cat].correct += 1;

    const buttons = document.querySelectorAll("#quiz-choices .choice-btn");
    buttons.forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === q.a) btn.classList.add("is-correct");
      if (idx === selectedIdx && selectedIdx !== q.a) btn.classList.add("is-wrong");
    });

    const feedbackEl = document.getElementById("quiz-feedback");
    feedbackEl.classList.remove("is-hidden");
    const feedbackTextEl = document.getElementById("quiz-feedback-text");
    feedbackTextEl.textContent = isCorrect
      ? "正解です"
      : "不正解です。正解は「" + q.choices[q.a] + "」です。";
    feedbackTextEl.classList.toggle("is-correct", isCorrect);
    feedbackTextEl.classList.toggle("is-wrong", !isCorrect);
    document.getElementById("quiz-exp-text").textContent = q.exp;

    const nextBtn = document.getElementById("quiz-next-btn");
    nextBtn.textContent = quizIndex === quizQueue.length - 1 ? "結果を見る" : "次の問題へ";
  }

  document.getElementById("quiz-next-btn").addEventListener("click", () => {
    quizIndex += 1;
    if (quizIndex >= quizQueue.length) {
      showQuizResult();
    } else {
      renderQuizQuestion();
    }
  });

  function showQuizResult() {
    document.getElementById("quiz-progress-fill").style.width = "100%";
    quizRunnerEl.classList.add("is-hidden");
    quizResultEl.classList.remove("is-hidden");

    const pct = Math.round((quizScore.correct / quizScore.total) * 100);
    document.getElementById("quiz-result-score").innerHTML =
      "正答数 <span class=\"num\">" + quizScore.correct + " / " + quizScore.total +
      "</span>（<span class=\"num\">" + pct + "%</span>）";

    const breakdownEl = document.getElementById("quiz-result-breakdown");
    breakdownEl.innerHTML = "";
    Object.keys(quizCatBreakdown).forEach((catId) => {
      const b = quizCatBreakdown[catId];
      const row = document.createElement("div");
      row.className = "breakdown-row";
      row.innerHTML =
        '<span class="breakdown-row__icon">' + (CATEGORY_ICONS[catId] || "") + "</span>" +
        "<span class=\"breakdown-row__name\">" + categoryName(catId) + "</span>" +
        "<span class=\"num\">" + b.correct + " / " + b.total + "</span>";
      breakdownEl.appendChild(row);
    });

    const retryBtn = document.getElementById("quiz-retry-wrong-btn");
    if (quizWrongIds.length > 0) {
      retryBtn.classList.remove("is-hidden");
      retryBtn.onclick = () => {
        startQuiz(null, null, quizWrongIds);
      };
    } else {
      retryBtn.classList.add("is-hidden");
    }
  }

  document.getElementById("quiz-start-btn").addEventListener("click", () => {
    const catId = categorySelect.value;
    const count = document.getElementById("quiz-count").value;
    startQuiz(catId, count);
  });

  document.getElementById("quiz-back-btn").addEventListener("click", () => {
    quizResultEl.classList.add("is-hidden");
    quizSetupEl.classList.remove("is-hidden");
  });

  /* ---------- 復習パネル ---------- */
  function getWrongQuestionIds() {
    return Object.keys(progress).filter((id) => progress[id].lastWrong);
  }

  function renderReviewPanel() {
    const wrongIds = getWrongQuestionIds();
    const emptyEl = document.getElementById("review-empty");
    const countEl = document.getElementById("review-count");
    const startBtn = document.getElementById("review-start-btn");

    if (wrongIds.length === 0) {
      emptyEl.classList.remove("is-hidden");
      countEl.textContent = "";
      startBtn.classList.add("is-hidden");
    } else {
      emptyEl.classList.add("is-hidden");
      countEl.textContent = "現在、直近で間違えたままの問題が " + wrongIds.length + " 問あります。";
      startBtn.classList.remove("is-hidden");
      startBtn.onclick = () => {
        activateTab("quiz");
        startQuiz(null, null, wrongIds);
      };
    }
  }

  /* ---------- 成績ダッシュボード ---------- */
  function renderDashboard() {
    const summaryEl = document.getElementById("dashboard-summary");
    const chartEl = document.getElementById("dashboard-chart");
    const adviceEl = document.getElementById("dashboard-advice");

    const ids = Object.keys(progress);
    let totalAttempts = 0;
    let totalCorrect = 0;
    ids.forEach((id) => {
      totalAttempts += progress[id].attempts;
      totalCorrect += progress[id].correct;
    });
    const uniqueAnswered = ids.length;
    const overallRate = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

    summaryEl.innerHTML =
      statBox(uniqueAnswered, "挑戦した問題数") +
      statBox(totalAttempts, "延べ解答数") +
      statBox(overallRate + "%", "全体の正答率");

    const catStats = CATEGORIES.map((cat) => {
      const catQuestionIds = questionIdsByCategory[cat.id];
      let attempts = 0;
      let correct = 0;
      catQuestionIds.forEach((id) => {
        if (progress[id]) {
          attempts += progress[id].attempts;
          correct += progress[id].correct;
        }
      });
      const rate = attempts > 0 ? Math.round((correct / attempts) * 100) : null;
      return { cat, attempts, correct, rate };
    });

    chartEl.innerHTML = "";
    catStats.forEach((s) => {
      const row = document.createElement("div");
      row.className = "chart-row";
      const rateLabel = s.rate === null ? "未挑戦" : '<span class="num">' + s.rate + "%</span>";
      const barClass = s.rate === null ? "" : s.rate < 60 ? "is-low" : s.rate < 80 ? "is-mid" : "is-high";
      row.innerHTML =
        '<div class="chart-row__label">' +
        '<span class="chart-row__icon">' + (CATEGORY_ICONS[s.cat.id] || "") + "</span>" +
        "<span class=\"chart-row__name\">" + s.cat.name + "</span>" +
        '<span class="chart-row__rate">' + rateLabel + "</span></div>" +
        '<div class="chart-row__bar-bg"><div class="chart-row__bar-fill ' + barClass + '" style="width:' + (s.rate || 0) + '%"></div></div>';
      chartEl.appendChild(row);
    });

    renderAdvice(adviceEl, catStats);
  }

  function statBox(value, label) {
    return '<div class="stat-box"><div class="stat-box__value num">' + value + '</div><div class="stat-box__label">' + label + "</div></div>";
  }

  function renderAdvice(adviceEl, catStats) {
    const attempted = catStats.filter((s) => s.attempts > 0);
    if (attempted.length === 0) {
      adviceEl.innerHTML = "<p>まだ演習の記録がありません。「演習」タブから問題を解いてみましょう。</p>";
      return;
    }

    const sorted = attempted.slice().sort((a, b) => a.rate - b.rate);
    const weak = sorted.filter((s) => s.rate < 70).slice(0, 3);
    const unattempted = catStats.filter((s) => s.attempts === 0);

    let html = "";
    if (weak.length > 0) {
      html += "<p>正答率が低い分野を優先的に復習しましょう。</p><ul>";
      weak.forEach((s) => {
        html += "<li>" + s.cat.name + "（正答率<span class=\"num\">" + s.rate + "%</span>） — 学習ノートで要点を再確認し、分野別演習で重点的に解き直すのがおすすめです。</li>";
      });
      html += "</ul>";
    } else {
      html += "<p>挑戦した分野はいずれも正答率70%以上です。良い調子です。苦手な問題は「復習」タブからいつでも解き直せます。</p>";
    }

    if (unattempted.length > 0) {
      html += "<p>まだ挑戦していない分野: " + unattempted.map((s) => s.cat.name).join("、") + "</p>";
    }

    adviceEl.innerHTML = html;
  }

  document.getElementById("reset-progress-btn").addEventListener("click", () => {
    if (confirm("学習記録（正答率・間違えた問題の履歴）をすべて削除します。よろしいですか？")) {
      progress = {};
      saveProgress(progress);
      renderDashboard();
      renderReviewPanel();
    }
  });

  /* ---------- 初期化 ---------- */
  renderStudyNotes();
})();
