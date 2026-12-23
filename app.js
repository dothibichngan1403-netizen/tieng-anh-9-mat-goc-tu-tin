(function () {
  "use strict";

  const DATA = window.EN9_DATA || { foundation: {}, units: [], exams: [] };
  const STORAGE_KEY = "en9_matgoc_tutin_v1";

  /* ==================== SAFE HELPERS ==================== */
  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escAttr(str) {
    return escHtml(str).replace(/`/g, "&#96;");
  }

  function stripMarkup(text) {
    return String(text || "").replace(/\[\[([^|\]]+)\|([^|\]]+)\|([^|\]]+)\]\]/g, "$1");
  }

  function renderRichKeywords(text) {
    const escaped = escHtml(text);
    return escaped.replace(/\[\[([^|\]]+)\|([^|\]]+)\|([^|\]]+)\]\]/g, function (_, word, meaning, ipa) {
      return `<button type="button" class="kw-btn" data-action="show-kw" data-word="${escAttr(word)}" data-meaning="${escAttr(meaning)}" data-ipa="${escAttr(ipa)}">${word}</button>`;
    });
  }

  /* Wrap English words in <span class="tts-word" data-wstart data-wend> matching clean TTS utterance offsets */
  function wrapWordsHtml(rawSegment, baseOffset) {
    const wordRe = /[A-Za-z0-9'\u2019-]+/g;
    let out = "";
    let last = 0;
    let m;
    while ((m = wordRe.exec(rawSegment)) !== null) {
      if (m.index > last) {
        out += escHtml(rawSegment.slice(last, m.index));
      }
      const wStart = baseOffset + m.index;
      const wEnd = wStart + m[0].length;
      out += `<span class="tts-word" data-wstart="${wStart}" data-wend="${wEnd}">${escHtml(m[0])}</span>`;
      last = m.index + m[0].length;
    }
    if (last < rawSegment.length) {
      out += escHtml(rawSegment.slice(last));
    }
    return out;
  }

  function renderSpeakableText(text) {
    const clean = stripMarkup(text).replace(/[↗↘]/g, "");
    return wrapWordsHtml(clean, 0);
  }

  function renderRichKeywordsSpeakable(text) {
    const raw = String(text || "");
    const kwRe = /\[\[([^|\]]+)\|([^|\]]+)\|([^|\]]+)\]\]/g;
    let out = "";
    let last = 0;
    let plainOffset = 0;
    let m;
    while ((m = kwRe.exec(raw)) !== null) {
      const before = raw.slice(last, m.index);
      out += wrapWordsHtml(before, plainOffset);
      plainOffset += before.length;

      const word = m[1];
      const meaning = m[2];
      const ipa = m[3];
      const inner = wrapWordsHtml(word, plainOffset);
      out += `<button type="button" class="kw-btn" data-action="show-kw" data-word="${escAttr(word)}" data-meaning="${escAttr(meaning)}" data-ipa="${escAttr(ipa)}">${inner}</button>`;
      plainOffset += word.length;
      last = m.index + m[0].length;
    }
    if (last < raw.length) {
      out += wrapWordsHtml(raw.slice(last), plainOffset);
    }
    return out;
  }

  /* Highlight key terms inside single quotes ('why + to-V', 'since', ...) safely without touching contractions */
  function highlightKeyTerms(str) {
    const escaped = escHtml(str);
    return escaped.replace(/(^|[\s(,;:])&#39;([^&#][^']*?)&#39;(?=[\s).,;:!?→]|$)/g, function (full, pre, term) {
      if (term.length > 48 || /^(?:s|t|re|ve|ll|d|m)$/i.test(term)) return full;
      return `${pre}<span class="key-term">${term}</span>`;
    });
  }

  const CONTRACTIONS = [
    [/\bdon't\b/g, "do not"],
    [/\bdoesn't\b/g, "does not"],
    [/\bdidn't\b/g, "did not"],
    [/\bwon't\b/g, "will not"],
    [/\bcan't\b/g, "cannot"],
    [/\bcan not\b/g, "cannot"],
    [/\bisn't\b/g, "is not"],
    [/\baren't\b/g, "are not"],
    [/\bwasn't\b/g, "was not"],
    [/\bweren't\b/g, "were not"],
    [/\bhaven't\b/g, "have not"],
    [/\bhasn't\b/g, "has not"],
    [/\bhadn't\b/g, "had not"],
    [/\bshouldn't\b/g, "should not"],
    [/\bwouldn't\b/g, "would not"],
    [/\bcouldn't\b/g, "could not"],
    [/\bmustn't\b/g, "must not"],
    [/\bi'm\b/g, "i am"],
    [/\byou're\b/g, "you are"],
    [/\bwe're\b/g, "we are"],
    [/\bthey're\b/g, "they are"],
    [/\bhe's\b/g, "he is"],
    [/\bshe's\b/g, "she is"],
    [/\bit's\b/g, "it is"],
    [/\blet's\b/g, "let us"]
  ];

  function normalizeAnswer(raw) {
    let s = String(raw || "")
      .toLowerCase()
      .replace(/[’‘]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/\s+/g, " ")
      .trim();
    s = s.replace(/[.?!,;:]+$/g, "").trim();
    for (const [re, rep] of CONTRACTIONS) {
      s = s.replace(re, rep);
    }
    s = s.replace(/\s*,\s*/g, ", ").replace(/\s+/g, " ").trim();
    return s;
  }

  function isAcceptedAnswer(userInput, acceptedList, starter) {
    const normUser = normalizeAnswer(userInput);
    if (!normUser) return false;
    const candidates = (acceptedList || []).map(normalizeAnswer);
    if (candidates.includes(normUser)) return true;
    if (starter) {
      const combined = normalizeAnswer(starter + " " + userInput);
      if (candidates.includes(combined)) return true;
      const normStarter = normalizeAnswer(starter);
      for (const c of candidates) {
        if (c === normUser) return true;
        if (c.startsWith(normStarter + " ") && c.slice(normStarter.length + 1).trim() === normUser) return true;
      }
    }
    return false;
  }

  /* ==================== PERSISTENT STATE ==================== */
  function defaultState() {
    return {
      theme: "light",
      fontPair: "editorial",
      fontSize: 17,
      voice: "en-US",
      vocabStatus: {},       // { u1_v01: "known" | "review" }
      unitCompletedTabs: {}, // { 1: [1,2,...] }
      lookingBackRes: {},    // { 1: { score, total, answers, checked } }
      workbookRes: {},       // { 1: { score, total, state } }
      examScores: {},        // { midterm_1: { score10, correct, total, date, skillStats } }
      mistakes: [],          // [{ id, source, q, correctAnswer, userAnswer, explain, unitId }]
      studyStreak: 1,
      lastPage: "overview"
    };
  }

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed);
    } catch (e) {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Ignore quota errors gracefully
    }
    updateSidebarProgress();
  }

  /* ==================== UI SESSION STATE ==================== */
  const ui = {
    page: "overview",       // overview | foundation | unit | exams | exam_run | notebook
    foundationTab: "tenses",
    verbQuery: "",
    verbGroup: "all",
    unitId: 1,
    unitTab: 1,             // 1..7
    vocabMode: "flashcard", // flashcard | table | quiz
    vocabFilter: "all",     // all | known | review | unmarked
    fcIndex: 0,
    fcFlipped: false,
    vqItems: [],
    vqAnswers: {},
    vqChecked: false,
    showDialogueVi: true,
    showReadingVi: {},      // { idx: bool }
    readingAnswers: {},     // { u1_r1: idx }
    readingChecked: false,
    listenSpeed: 0.85,
    showTranscript: false,
    listenA: {},            // { u1_la1: text }
    listenB: {},            // { u1_lb1: idx }
    listenChecked: false,
    hintsOpen: {},          // { qid: bool }
    lbDraft: {},            // { u1: { qid: val } }
    lbChecked: {},          // { u1: bool }
    wbDraft: {},            // { u1: { qid: val } }
    wbChecked: {},          // { u1: bool }
    activeExamId: null,
    examPhase: "intro",     // intro | running | result
    examAnswers: {},
    examTimeLeft: 0,
    examTimerHandle: null,
    examResult: null,
    isSpeakingSeq: false,
    speakingTag: "",
    activeDialogueIdx: -1
  };

  /* ==================== SPEECH (WEB SPEECH API + WORD HIGHLIGHT) ==================== */
  let ttsTimer = null;
  let wordFallbackTimer = null;
  let speechSessionId = 0;

  function clearReadingHighlights() {
    if (wordFallbackTimer) { clearTimeout(wordFallbackTimer); wordFallbackTimer = null; }
    document.querySelectorAll(".is-reading-word").forEach((el) => el.classList.remove("is-reading-word"));
    document.querySelectorAll(".is-reading-btn").forEach((el) => el.classList.remove("is-reading-btn"));
    document.querySelectorAll(".dialogue-line.speaking-now, .listen-line.speaking-now").forEach((el) => el.classList.remove("speaking-now"));
  }

  function stopSpeech() {
    speechSessionId += 1;
    if ("speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    if (ttsTimer) { clearTimeout(ttsTimer); ttsTimer = null; }
    ui.isSpeakingSeq = false;
    ui.speakingTag = "";
    ui.activeDialogueIdx = -1;
    clearReadingHighlights();
    document.querySelectorAll(".waveform.playing").forEach((el) => el.classList.remove("playing"));
  }

  function pickVoice(langCode) {
    if (!("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    const exact = voices.find((v) => v.lang && v.lang.toLowerCase() === langCode.toLowerCase());
    if (exact) return exact;
    const pref = langCode.slice(0, 2).toLowerCase();
    return voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(pref)) || null;
  }

  function bindWordHighlighter(utter, cleanText, rate, targetEl, sessionId) {
    if (!targetEl) return { stop: function () {} };
    const wordSpans = Array.from(targetEl.querySelectorAll(".tts-word"));
    if (!wordSpans.length) {
      const cls = targetEl.classList.contains("speak-btn") ? "is-reading-btn" : "is-reading-word";
      targetEl.classList.add(cls);
      return {
        stop: function () { targetEl.classList.remove(cls); }
      };
    }

    let currentIdx = -1;
    let nativeBoundary = false;
    let fallbackStarted = false;
    let cancelled = false;

    function setWord(idx) {
      if (cancelled || sessionId !== speechSessionId) return;
      if (idx < 0 || idx >= wordSpans.length) return;
      if (currentIdx === idx) return;
      if (currentIdx >= 0 && wordSpans[currentIdx]) {
        wordSpans[currentIdx].classList.remove("is-reading-word");
      }
      currentIdx = idx;
      const sp = wordSpans[idx];
      sp.classList.add("is-reading-word");
      const rect = sp.getBoundingClientRect();
      if (rect.top < 76 || rect.bottom > window.innerHeight - 24) {
        try { sp.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (e) {}
      }
    }

    function stepFallback(idx) {
      if (cancelled || nativeBoundary || sessionId !== speechSessionId) return;
      if (idx >= wordSpans.length) return;
      setWord(idx);
      const sp = wordSpans[idx];
      const wEnd = Number(sp.getAttribute("data-wend") || 0);
      const wLen = Math.max(2, (sp.textContent || "").length);
      const nextChar = cleanText.charAt(wEnd);
      const pause = /[.!?]/.test(nextChar) ? 260 : /[,;:]/.test(nextChar) ? 140 : 0;
      const dur = Math.max(170, (125 + wLen * 36) / (rate || 1.0)) + pause;
      wordFallbackTimer = setTimeout(function () { stepFallback(idx + 1); }, dur);
    }

    // Light first word immediately so users always get instant visual feedback
    setWord(0);

    // Fallback stepper for mobile browsers / voices that do not emit onboundary events
    wordFallbackTimer = setTimeout(function () {
      if (!nativeBoundary && !cancelled && sessionId === speechSessionId) {
        fallbackStarted = true;
        stepFallback(Math.max(0, currentIdx));
      }
    }, 340);

    utter.onboundary = function (ev) {
      if (cancelled || sessionId !== speechSessionId) return;
      if (ev.name && ev.name !== "word") return;
      nativeBoundary = true;
      if (wordFallbackTimer) { clearTimeout(wordFallbackTimer); wordFallbackTimer = null; }
      const ci = ev.charIndex || 0;
      let hit = -1;
      for (let i = 0; i < wordSpans.length; i++) {
        const ws = Number(wordSpans[i].getAttribute("data-wstart"));
        const we = Number(wordSpans[i].getAttribute("data-wend"));
        if (ci >= ws && ci < we) { hit = i; break; }
        if (ws > ci) { hit = i > 0 ? i - 1 : 0; break; }
      }
      if (hit < 0 && wordSpans.length) hit = wordSpans.length - 1;
      if (hit >= 0) setWord(hit);
    };

    return {
      stop: function () {
        cancelled = true;
        if (fallbackStarted && wordFallbackTimer) { clearTimeout(wordFallbackTimer); wordFallbackTimer = null; }
        if (wordFallbackTimer) { clearTimeout(wordFallbackTimer); wordFallbackTimer = null; }
        wordSpans.forEach((s) => s.classList.remove("is-reading-word"));
      }
    };
  }

  function speakText(text, rate, onEnd, targetEl) {
    stopSpeech();
    if (!("speechSynthesis" in window)) {
      showToast("owl", "Thông báo", "Trình duyệt này chưa hỗ trợ đọc giọng nói TTS. Hãy mở bằng Chrome hoặc Edge nhé.");
      return;
    }
    const clean = stripMarkup(text).replace(/[↗↘]/g, "").trim();
    if (!clean) return;
    const mySession = speechSessionId;
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = state.voice;
    utter.rate = rate || 1.0;
    const v = pickVoice(state.voice);
    if (v) utter.voice = v;
    const hl = bindWordHighlighter(utter, clean, utter.rate, targetEl || null, mySession);
    utter.onend = function () {
      hl.stop();
      if (onEnd && mySession === speechSessionId) onEnd();
    };
    utter.onerror = function () {
      hl.stop();
      if (onEnd && mySession === speechSessionId) onEnd();
    };
    window.speechSynthesis.speak(utter);
  }

  function speakSequence(items, rate, onLine, onDone, tag, targetEls) {
    stopSpeech();
    if (!("speechSynthesis" in window) || !items.length) return;
    const mySession = speechSessionId;
    ui.isSpeakingSeq = true;
    ui.speakingTag = tag || "";
    if (tag === "listening") {
      document.querySelectorAll(".waveform").forEach((el) => el.classList.add("playing"));
    }
    let idx = 0;
    function next() {
      if (!ui.isSpeakingSeq || mySession !== speechSessionId || idx >= items.length) {
        stopSpeech();
        if (onDone && mySession === speechSessionId) onDone();
        return;
      }
      clearReadingHighlights();
      const targetEl = Array.isArray(targetEls) ? targetEls[idx] : (typeof onLine === "function" ? onLine(idx) : null);
      if (Array.isArray(targetEls) && typeof onLine === "function") onLine(idx);
      const clean = stripMarkup(items[idx]).replace(/[↗↘]/g, "").trim();
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = state.voice;
      utter.rate = rate || 1.0;
      const v = pickVoice(state.voice);
      if (v) utter.voice = v;
      const hl = bindWordHighlighter(utter, clean, utter.rate, targetEl || null, mySession);
      utter.onend = function () {
        hl.stop();
        if (mySession !== speechSessionId) return;
        idx += 1;
        ttsTimer = setTimeout(next, 260);
      };
      utter.onerror = function () {
        hl.stop();
        if (mySession !== speechSessionId) return;
        idx += 1;
        ttsTimer = setTimeout(next, 140);
      };
      window.speechSynthesis.speak(utter);
    }
    next();
  }

  /* ==================== TOAST & POPOVER ==================== */
  let toastHandle = null;

  function showToast(mascot, title, msg) {
    const el = document.getElementById("mascot-toast");
    if (!el) return;
    document.getElementById("mascot-toast-art").innerHTML = window.getMascotSvg ? window.getMascotSvg(mascot, "") : "";
    document.getElementById("mascot-toast-title").textContent = title;
    document.getElementById("mascot-toast-msg").textContent = msg;
    el.hidden = false;
    if (toastHandle) clearTimeout(toastHandle);
    toastHandle = setTimeout(() => { el.hidden = true; }, 3800);
  }

  function randomPraise() {
    const arr = window.EN9_MASCOT_PRAISES || ["Làm tốt lắm!"];
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function openKwPopover(btn) {
    const pop = document.getElementById("kw-popover");
    const word = btn.getAttribute("data-word") || "";
    const meaning = btn.getAttribute("data-meaning") || "";
    const ipa = btn.getAttribute("data-ipa") || "";
    document.getElementById("kw-pop-word").textContent = word;
    document.getElementById("kw-pop-ipa").textContent = ipa ? " " + ipa : "";
    document.getElementById("kw-pop-meaning").textContent = meaning;
    document.getElementById("kw-pop-speak").setAttribute("data-speak", word);
    pop.hidden = false;
    const rect = btn.getBoundingClientRect();
    const popW = 280;
    let left = Math.min(Math.max(12, rect.left), window.innerWidth - popW - 12);
    let top = rect.bottom + 8;
    if (top + 150 > window.innerHeight) {
      top = Math.max(12, rect.top - 140);
    }
    pop.style.left = left + "px";
    pop.style.top = top + "px";
  }

  function closeKwPopover() {
    const pop = document.getElementById("kw-popover");
    if (pop) pop.hidden = true;
  }

  /* ==================== MISTAKE NOTEBOOK ==================== */
  function recordMistake(entry) {
    const idx = state.mistakes.findIndex((m) => m.id === entry.id);
    if (idx >= 0) {
      state.mistakes[idx] = entry;
    } else {
      state.mistakes.unshift(entry);
    }
    if (state.mistakes.length > 200) state.mistakes.length = 200;
  }

  function clearMistake(id) {
    state.mistakes = state.mistakes.filter((m) => m.id !== id);
  }

  function markTabVisited(unitId, tabNum) {
    if (!state.unitCompletedTabs[unitId]) state.unitCompletedTabs[unitId] = [];
    if (!state.unitCompletedTabs[unitId].includes(tabNum)) {
      state.unitCompletedTabs[unitId].push(tabNum);
      saveState();
    }
  }

  /* ==================== PREFERENCES APPLY ==================== */
  function applyPrefs() {
    document.documentElement.setAttribute("data-theme", state.theme);
    document.documentElement.setAttribute("data-font-pair", state.fontPair);
    document.documentElement.style.setProperty("--base-size", state.fontSize + "px");
    const vl = document.getElementById("voice-label");
    if (vl) vl.textContent = state.voice === "en-GB" ? "UK" : "US";
    const fl = document.getElementById("font-label");
    if (fl) fl.textContent = state.fontPair === "classic" ? "Playfair + Be Vietnam" : "Prata + Manrope";
    const tb = document.getElementById("btn-theme");
    if (tb) tb.textContent = state.theme === "dark" ? "☀" : "◐";
  }

  /* ==================== SIDEBAR & PROGRESS ==================== */
  function getTotals() {
    const totalVocab = DATA.units.reduce((sum, u) => sum + (u.vocab ? u.vocab.length : 0), 0);
    const knownCount = Object.values(state.vocabStatus).filter((v) => v === "known").length;
    const reviewCount = Object.values(state.vocabStatus).filter((v) => v === "review").length;
    const doneUnits = DATA.units.filter((u) => state.lookingBackRes[u.id] || state.workbookRes[u.id]).length;
    const doneExams = Object.keys(state.examScores).length;
    const pct = Math.min(100, Math.round(((knownCount / Math.max(1, totalVocab)) * 45) + ((doneUnits / 12) * 35) + ((doneExams / 4) * 20)));
    return { totalVocab, knownCount, reviewCount, doneUnits, doneExams, pct };
  }

  function updateSidebarProgress() {
    const t = getTotals();
    const bar = document.getElementById("sidebar-progress-bar");
    const pctEl = document.getElementById("sidebar-progress-pct");
    const metaEl = document.getElementById("sidebar-progress-meta");
    if (bar) bar.style.width = t.pct + "%";
    if (pctEl) pctEl.textContent = t.pct + "%";
    if (metaEl) metaEl.textContent = `${t.knownCount}/${t.totalVocab} từ • ${t.doneUnits}/12 Unit`;
    renderSidebarNav();
  }

  function renderSidebarNav() {
    const nav = document.getElementById("sidebar-nav");
    if (!nav) return;
    const nbCount = state.mistakes.length + Object.values(state.vocabStatus).filter((v) => v === "review").length;
    const themes = [
      { label: "HK1 • Chủ điểm 1: Our Communities", ids: [1, 2, 3] },
      { label: "HK1 • Chủ điểm 2: Our Heritage", ids: [4, 5, 6] },
      { label: "HK2 • Chủ điểm 3: Our World", ids: [7, 8, 9] },
      { label: "HK2 • Chủ điểm 4: Visions of the Future", ids: [10, 11, 12] }
    ];

    let html = `
      <button type="button" class="nav-item ${ui.page === "overview" ? "active" : ""}" data-action="nav" data-page="overview">
        <span>Tổng quan & Lộ trình</span>
      </button>
      <button type="button" class="nav-item ${ui.page === "foundation" ? "active" : ""}" data-action="nav" data-page="foundation">
        <span>Phần 0: Lấy lại gốc</span>
        <span class="badge badge-mint" style="font-size:0.65rem;padding:1px 6px;">Nền</span>
      </button>
    `;

    for (const th of themes) {
      html += `<div class="nav-section-label">${escHtml(th.label)}</div>`;
      for (const id of th.ids) {
        const u = DATA.units.find((x) => x.id === id);
        if (!u) continue;
        const active = ui.page === "unit" && ui.unitId === id;
        const done = Boolean(state.lookingBackRes[id] && state.workbookRes[id]);
        html += `
          <button type="button" class="nav-item ${active ? "active" : ""}" data-action="open-unit" data-unit="${id}">
            <span style="display:flex;align-items:center;gap:6px;min-width:0;">
              <span class="nav-unit-num">U${id}</span>
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtml(u.title)}</span>
            </span>
            ${done ? `<span class="nav-done">✓</span>` : ""}
          </button>
        `;
      }
    }

    html += `
      <div class="nav-section-label">Kiểm tra & Ôn tập</div>
      <button type="button" class="nav-item ${ui.page === "exams" || ui.page === "exam_run" ? "active" : ""}" data-action="nav" data-page="exams">
        <span>Phòng Luyện Thi (4 Đề)</span>
      </button>
      <button type="button" class="nav-item ${ui.page === "notebook" ? "active" : ""}" data-action="nav" data-page="notebook">
        <span>Sổ tay ôn lại</span>
        ${nbCount > 0 ? `<span class="nav-badge">${nbCount}</span>` : ""}
      </button>
    `;
    nav.innerHTML = html;
  }

  /* ==================== GLOBAL SEARCH ==================== */
  function handleSearch(query) {
    const box = document.getElementById("search-results");
    if (!box) return;
    const q = String(query || "").trim().toLowerCase();
    if (q.length < 2) {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }
    const hits = [];

    for (const u of DATA.units) {
      if (u.title.toLowerCase().includes(q) || u.titleVi.toLowerCase().includes(q) || ("unit " + u.id).includes(q)) {
        hits.push({ kind: "Unit", title: `Unit ${u.id}: ${u.title}`, sub: u.titleVi, action: "open-unit", unit: u.id, tab: 1 });
      }
      for (const v of (u.vocab || [])) {
        if (v.word.toLowerCase().includes(q) || v.meaning.toLowerCase().includes(q)) {
          hits.push({ kind: "Từ vựng", title: v.word, sub: `${v.meaning} • Unit ${u.id}`, action: "open-unit", unit: u.id, tab: 1 });
        }
      }
      for (const wf of (u.wordFamilies || [])) {
        const joined = `${wf.root} ${wf.noun} ${wf.verb} ${wf.adj} ${wf.adv}`.toLowerCase();
        if (joined.includes(q)) {
          hits.push({ kind: "Gia đình từ", title: wf.root, sub: `N: ${wf.noun} • Unit ${u.id}`, action: "open-unit", unit: u.id, tab: 1 });
        }
      }
    }

    for (const iv of (DATA.foundation.irregularVerbs || [])) {
      if (iv.v1.toLowerCase().includes(q) || iv.v2.toLowerCase().includes(q) || iv.v3.toLowerCase().includes(q) || iv.meaning.toLowerCase().includes(q)) {
        hits.push({ kind: "ĐT BQT", title: `${iv.v1} – ${iv.v2} – ${iv.v3}`, sub: iv.meaning, action: "open-foundation", ftab: "verbs", q: iv.v1 });
      }
    }

    const shown = hits.slice(0, 12);
    if (!shown.length) {
      box.innerHTML = `<div style="padding:14px;font-size:0.86rem;color:var(--text-muted);text-align:center;">Không tìm thấy kết quả cho "${escHtml(query)}".</div>`;
      box.hidden = false;
      return;
    }

    box.innerHTML = shown.map((h) => {
      if (h.action === "open-unit") {
        return `<button type="button" class="search-hit" data-action="search-go-unit" data-unit="${h.unit}" data-tab="${h.tab}">
          <div><strong>${escHtml(h.title)}</strong><div style="font-size:0.78rem;color:var(--text-muted);">${escHtml(h.sub)}</div></div>
          <span class="search-hit-kind">${escHtml(h.kind)}</span>
        </button>`;
      }
      return `<button type="button" class="search-hit" data-action="search-go-verb" data-verb="${escAttr(h.q)}">
        <div><strong>${escHtml(h.title)}</strong><div style="font-size:0.78rem;color:var(--text-muted);">${escHtml(h.sub)}</div></div>
        <span class="search-hit-kind">${escHtml(h.kind)}</span>
      </button>`;
    }).join("");
    box.hidden = false;
  }

  /* ==================== RENDER ROUTER ==================== */
  function render() {
    closeKwPopover();
    const main = document.getElementById("app-main");
    if (!main) return;
    if (ui.page === "overview") main.innerHTML = renderOverview();
    else if (ui.page === "foundation") main.innerHTML = renderFoundation();
    else if (ui.page === "unit") main.innerHTML = renderUnit(ui.unitId);
    else if (ui.page === "exams") main.innerHTML = renderExamsHub();
    else if (ui.page === "exam_run") main.innerHTML = renderExamRunner();
    else if (ui.page === "notebook") main.innerHTML = renderNotebook();
    renderSidebarNav();
    const activeTab = main.querySelector(".unit-tabs-bar .tab-btn.active");
    if (activeTab && activeTab.scrollIntoView) {
      try { activeTab.scrollIntoView({ inline: "center", block: "nearest", behavior: "auto" }); } catch (e) {}
    }
  }

  function gotoPage(page) {
    stopSpeech();
    if (ui.examTimerHandle && page !== "exam_run") {
      clearInterval(ui.examTimerHandle);
      ui.examTimerHandle = null;
    }
    ui.page = page;
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
    closeSidebar();
  }

  function openUnit(unitId, tabNum) {
    stopSpeech();
    if (ui.examTimerHandle) {
      clearInterval(ui.examTimerHandle);
      ui.examTimerHandle = null;
    }
    ui.page = "unit";
    ui.unitId = Number(unitId);
    ui.unitTab = Number(tabNum || 1);
    ui.fcIndex = 0;
    ui.fcFlipped = false;
    ui.vqItems = [];
    ui.vqAnswers = {};
    ui.vqChecked = false;
    ui.readingAnswers = {};
    ui.readingChecked = false;
    ui.listenA = {};
    ui.listenB = {};
    ui.listenChecked = false;
    ui.showTranscript = false;
    markTabVisited(ui.unitId, ui.unitTab);
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
    closeSidebar();
  }

  function openSidebar() {
    document.getElementById("sidebar")?.classList.add("open");
    document.getElementById("sidebar-backdrop")?.classList.add("open");
  }

  function closeSidebar() {
    document.getElementById("sidebar")?.classList.remove("open");
    document.getElementById("sidebar-backdrop")?.classList.remove("open");
  }

  /* ==================== PAGE: OVERVIEW ==================== */
  function renderOverview() {
    const t = getTotals();
    const totalQuestions = DATA.units.reduce((acc, u) => {
      const rq = (u.reading?.questions || []).length;
      const lq = (u.listening?.partA || []).length + (u.listening?.partB || []).length;
      const lbq = (u.lookingBack?.questions || []).length;
      const wb = u.workbook || {};
      const wbq = (wb.partA || []).length + (wb.partB_wordForm || []).length + (wb.partB_errorId || []).length + (wb.partC_speaking || []).length + ((wb.partD_cloze?.blanks) || []).length + (wb.partE_writing || []).length;
      return acc + rq + lq + lbq + wbq;
    }, 0) + DATA.exams.reduce((s, e) => s + (e.questions || []).length, 0);

    const groups = [
      { title: "Học kỳ 1 • Chủ điểm 1: Our Communities", sub: "Cộng đồng quanh ta (Unit 1 – 3)", ids: [1, 2, 3], color: "badge-sky" },
      { title: "Học kỳ 1 • Chủ điểm 2: Our Heritage", sub: "Di sản của chúng ta (Unit 4 – 6)", ids: [4, 5, 6], color: "badge-gold" },
      { title: "Học kỳ 2 • Chủ điểm 3: Our World", sub: "Thế giới quanh ta (Unit 7 – 9)", ids: [7, 8, 9], color: "badge-mint" },
      { title: "Học kỳ 2 • Chủ điểm 4: Visions of the Future", sub: "Tầm nhìn tương lai (Unit 10 – 12)", ids: [10, 11, 12], color: "badge-lavender" }
    ];

    return `
      <section class="hero-card">
        <div class="hero-copy">
          <span class="eyebrow">Global Success 9 • Offline-First Edition</span>
          <h1>Tiếng Anh 9 — Mất Gốc Tự Tin</h1>
          <p>Học chậm mà chắc như có gia sư kèm 1-1 ngay tại nhà. Trọn bộ <strong>Phần 0 Lấy lại gốc</strong>, <strong>12 Unit chuyên sâu 7 Tab</strong> bám sát cả Sách Học Sinh lẫn Sách Bài Tập A–E và <strong>4 Đề thi học kỳ</strong>.</p>
          <div class="hero-actions">
            <button type="button" class="btn-primary" data-action="nav" data-page="foundation">Bắt đầu từ Phần 0 (Lấy gốc)</button>
            <button type="button" class="btn-secondary" data-action="open-unit" data-unit="1">Mở Unit 1: Local Community</button>
            <button type="button" class="btn-secondary" data-action="nav" data-page="exams">Phòng Luyện Thi</button>
          </div>
        </div>
        ${window.getMascotSvg("owl", "mascot-hero")}
      </section>

      <section class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Từ vựng đã thuộc</div>
          <div class="stat-value">${t.knownCount}<span style="font-size:1rem;color:var(--text-subtle);">/${t.totalVocab}</span></div>
          <div class="stat-sub">${t.reviewCount} từ đánh dấu cần ôn</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Unit đã thực hành</div>
          <div class="stat-value">${t.doneUnits}<span style="font-size:1rem;color:var(--text-subtle);">/12</span></div>
          <div class="stat-sub">Đủ 7 Tab / Unit</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Đề thi đã nộp</div>
          <div class="stat-value">${t.doneExams}<span style="font-size:1rem;color:var(--text-subtle);">/4</span></div>
          <div class="stat-sub">Chấm tự động thang điểm 10</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Kho câu hỏi</div>
          <div class="stat-value">${totalQuestions}+</div>
          <div class="stat-sub">Sổ tay hiện lưu ${state.mistakes.length} câu cần ôn</div>
        </div>
      </section>

      <section class="pastel-box pastel-butter">
        <div class="pastel-title">Lộ trình tự học nhẹ nhàng 30 phút mỗi ngày</div>
        <div class="grid-3" style="margin-top:8px;">
          <div><strong>5 phút khởi động:</strong> Lật 5–8 thẻ Flashcard 3D hoặc nghe lại 5 động từ bất quy tắc.</div>
          <div><strong>15 phút học sâu:</strong> Đọc ô <em>Hiểu nhanh 10 giây</em>, 2 bài Gia sư chữa mẫu và làm 1 bài Đọc/Nghe.</div>
          <div><strong>10 phút chốt bài:</strong> Làm nhanh <em>Looking Back / SBT A–E</em> rồi rà lại <em>Sổ tay ôn lại</em>.</div>
        </div>
      </section>

      ${groups.map((g) => `
        <div class="section-heading">
          <div>
            <span class="badge ${g.color}">${escHtml(g.sub)}</span>
            <h2 style="margin-top:6px;">${escHtml(g.title)}</h2>
          </div>
        </div>
        <div class="units-grid">
          ${g.ids.map((id) => {
            const u = DATA.units.find((x) => x.id === id);
            if (!u) return "";
            const knownInU = (u.vocab || []).filter((v) => state.vocabStatus[v.id] === "known").length;
            const lb = state.lookingBackRes[id];
            const wb = state.workbookRes[id];
            return `
              <button type="button" class="unit-card" data-action="open-unit" data-unit="${id}">
                <div style="display:flex;justify-content:space-between;align-items:center;width:100%;">
                  <span class="eyebrow">Unit ${id} • HK${u.semester}</span>
                  ${(lb && wb) ? `<span class="badge badge-mint">Hoàn thành</span>` : `<span class="num-font" style="font-size:0.75rem;color:var(--text-subtle);">${knownInU}/${u.vocab.length} từ</span>`}
                </div>
                <h3>${escHtml(u.title)}</h3>
                <p><strong style="color:var(--text);">${escHtml(u.titleVi)}</strong> — ${escHtml(u.summary)}</p>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  ${lb ? `<span class="badge badge-sky num-font">LB: ${lb.score}/${lb.total}</span>` : ""}
                  ${wb ? `<span class="badge badge-lavender num-font">SBT: ${wb.score}/${wb.total}</span>` : ""}
                </div>
              </button>
            `;
          }).join("")}
        </div>
      `).join("")}

      <div class="section-heading">
        <div>
          <span class="eyebrow">Tổng hợp kiến thức</span>
          <h2>Phòng Luyện Thi 4 Đề Học Kỳ</h2>
        </div>
        <button type="button" class="btn-secondary btn-sm" data-action="nav" data-page="exams">Xem tất cả →</button>
      </div>
      <div class="grid-2">
        ${DATA.exams.map((ex) => {
          const res = state.examScores[ex.id];
          return `
            <div class="card" style="margin-bottom:0;display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;">
              <div>
                <span class="eyebrow">${escHtml(ex.scope)}</span>
                <h3 style="margin:4px 0 6px;">${escHtml(ex.title)}</h3>
                <div class="num-font" style="font-size:0.84rem;color:var(--text-muted);">${ex.questions.length} câu • ${ex.durationMinutes} phút</div>
                ${res ? `<span class="badge badge-mint num-font" style="margin-top:6px;">Điểm cao nhất: ${res.score10}/10</span>` : ""}
              </div>
              <button type="button" class="btn-primary btn-sm" data-action="start-exam-intro" data-exam="${ex.id}">Vào phòng thi</button>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  /* ==================== PAGE: FOUNDATION (PHẦN 0) ==================== */
  function renderFoundation() {
    const f = DATA.foundation;
    const tab = ui.foundationTab;
    let body = "";

    if (tab === "tenses") {
      body = (f.tenses || []).map((t) => `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
            <div>
              <span class="eyebrow">${escHtml(t.enName)}</span>
              <h2 style="font-size:1.35rem;margin-top:4px;">${escHtml(t.name)}</h2>
            </div>
            <span class="badge badge-sky">Thì cốt lõi</span>
          </div>
          <div class="pastel-box pastel-sky" style="margin-top:12px;">
            <div class="pastel-title">Hiểu nhanh trong 10 giây</div>
            <p style="margin:0;">${highlightKeyTerms(t.quick10s)}</p>
          </div>
          <div class="formula-box">
            <div>(+) ${escHtml(t.formula.aff)}</div>
            <div>(–) ${escHtml(t.formula.neg)}</div>
            <div>(?) ${escHtml(t.formula.q)}</div>
          </div>
          <p style="margin:0 0 10px;"><strong>Dấu hiệu nhận biết:</strong> ${(t.signals || []).map((s) => `<span class="badge badge-gold" style="margin:2px;">${escHtml(s)}</span>`).join(" ")}</p>
          <div style="margin-top:12px;">
            <strong>Ví dụ song ngữ:</strong>
            ${(t.examples || []).map((ex) => `
              <div class="card-soft" data-speak-scope style="margin-top:8px;display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap;">
                <div style="flex:1;min-width:200px;">
                  <div><strong>${renderSpeakableText(ex.en)}</strong></div>
                  <div style="font-size:0.88rem;color:var(--text-muted);">${escHtml(ex.vi)}</div>
                  <div style="font-size:0.82rem;color:var(--gold-deep);margin-top:2px;">↳ ${highlightKeyTerms(ex.note)}</div>
                </div>
                <button type="button" class="speak-btn" data-action="speak" data-speak="${escAttr(ex.en)}">🔊 Nghe</button>
              </div>
            `).join("")}
          </div>
          <div class="pastel-box pastel-rose" style="margin-top:14px;margin-bottom:0;">
            <div class="pastel-title">Mẹo tránh bẫy đề thi</div>
            <p style="margin:0;">${highlightKeyTerms(t.trap)}</p>
          </div>
        </div>
      `).join("");
    } else if (tab === "wordclasses") {
      const g = f.goldenOrder;
      body = `
        <div class="card">
          <span class="eyebrow">Cấu trúc nền tảng</span>
          <h2 style="font-size:1.4rem;margin:6px 0 10px;">Trật Tự Câu Vàng (S + V + O + Place + Time)</h2>
          <div class="formula-box">${escHtml(g.formula)}</div>
          <div class="pastel-box pastel-butter"><div class="pastel-title">Mẹo nhớ nhanh</div><p style="margin:0;">${escHtml(g.tip)}</p></div>
          ${g.examples.map((ex) => {
            const full = `${ex.s} ${ex.v} ${ex.o} ${ex.p} ${ex.t}`;
            return `
              <div class="card-soft" data-speak-scope style="margin-top:10px;">
                <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start;flex-wrap:wrap;">
                  <div class="order-blocks">
                    <span class="order-chip order-s">S: ${renderSpeakableText(ex.s)}</span>
                    <span class="order-chip order-v">V: ${renderSpeakableText(ex.v)}</span>
                    <span class="order-chip order-o">O: ${renderSpeakableText(ex.o)}</span>
                    <span class="order-chip order-p">Place: ${renderSpeakableText(ex.p)}</span>
                    <span class="order-chip order-t">Time: ${renderSpeakableText(ex.t)}</span>
                  </div>
                  <button type="button" class="speak-btn" data-action="speak" data-speak="${escAttr(full)}">🔊 Nghe câu</button>
                </div>
                <div style="font-size:0.86rem;color:var(--text-muted);margin-top:4px;">${escHtml(ex.vi)}</div>
              </div>
            `;
          }).join("")}
        </div>
        <div class="grid-2">
          ${(f.wordClasses || []).map((w) => `
            <div class="card" style="margin-bottom:0;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <h3 style="font-size:1.18rem;">${escHtml(w.name)}</h3>
                <span class="badge badge-lavender">${escHtml(w.code)}</span>
              </div>
              <p style="font-size:0.9rem;color:var(--text-muted);margin:8px 0;">${escHtml(w.role)}</p>
              <p style="font-size:0.86rem;margin:6px 0;"><strong>Đuôi nhận diện:</strong> ${w.suffixes.map((x) => `<span class="badge badge-butter" style="margin:2px;">${escHtml(x)}</span>`).join(" ")}</p>
              <ul style="margin:8px 0 10px 18px;font-size:0.86rem;color:var(--text-muted);padding:0;">
                ${w.positions.map((p) => `<li>${escHtml(p)}</li>`).join("")}
              </ul>
              ${w.examples.map((ex) => `
                <div class="card-soft" data-speak-scope style="padding:10px 12px;margin-top:6px;display:flex;justify-content:space-between;gap:8px;align-items:flex-start;">
                  <div style="font-size:0.86rem;"><strong>${renderSpeakableText(ex.en)}</strong><br><span style="color:var(--text-muted);">${escHtml(ex.vi)}</span></div>
                  <button type="button" class="speak-btn" data-action="speak" data-speak="${escAttr(ex.en)}">🔊</button>
                </div>
              `).join("")}
            </div>
          `).join("")}
        </div>
      `;
    } else if (tab === "verbs") {
      const q = ui.verbQuery.trim().toLowerCase();
      const grp = ui.verbGroup;
      const groups = Array.from(new Set((f.irregularVerbs || []).map((v) => v.group)));
      const rows = (f.irregularVerbs || []).filter((v) => {
        if (grp !== "all" && v.group !== grp) return false;
        if (!q) return true;
        return v.v1.toLowerCase().includes(q) || v.v2.toLowerCase().includes(q) || v.v3.toLowerCase().includes(q) || v.meaning.toLowerCase().includes(q);
      });
      body = `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
            <div>
              <h2 style="font-size:1.35rem;">Bảng 60 Động Từ Bất Quy Tắc Hay Gặp Lớp 9</h2>
              <p style="margin:2px 0 0;font-size:0.86rem;color:var(--text-muted);">Tìm nhanh theo V1/V2/V3/nghĩa tiếng Việt và bấm nghe liền 3 cột.</p>
            </div>
            <span class="badge badge-gold num-font">Đang hiện: ${rows.length}/${f.irregularVerbs.length}</span>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
            <input id="verb-search-input" class="fill-input" style="max-width:290px;" type="search" value="${escAttr(ui.verbQuery)}" placeholder="Gõ tìm: begin, went, viết..." />
            <select id="verb-group-select" class="fill-input" style="max-width:220px;">
              <option value="all" ${grp === "all" ? "selected" : ""}>Tất cả nhóm quy luật</option>
              ${groups.map((g) => `<option value="${escAttr(g)}" ${grp === g ? "selected" : ""}>${escHtml(g)}</option>`).join("")}
            </select>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>V1 (Nguyên thể)</th><th>V2 (Quá khứ)</th><th>V3 (Phân từ 2)</th><th>Nghĩa tiếng Việt</th><th>Nhóm</th><th>Nghe 3 cột</th></tr>
              </thead>
              <tbody>
                ${rows.map((v) => {
                  const v1 = v.v1;
                  const v2 = v.v2.replace("/", ", or ");
                  const v3 = v.v3.replace("/", ", or ");
                  return `<tr data-verb-row>
                    <td class="verb-c1"><strong class="vocab-key">${escHtml(v.v1)}</strong></td>
                    <td class="verb-c2"><strong>${escHtml(v.v2)}</strong></td>
                    <td class="verb-c3"><strong>${escHtml(v.v3)}</strong></td>
                    <td>${escHtml(v.meaning)}</td>
                    <td><span class="badge badge-sky" style="font-size:0.68rem;">${escHtml(v.group)}</span></td>
                    <td><button type="button" class="speak-btn" data-action="speak-verb" data-v1="${escAttr(v1)}" data-v2="${escAttr(v2)}" data-v3="${escAttr(v3)}">🔊 V1-V2-V3</button></td>
                  </tr>`;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else {
      const pr = f.pronunciationRules;
      body = `
        ${[pr.ses, pr.ed].map((block) => `
          <div class="card">
            <h2 style="font-size:1.3rem;">${escHtml(block.title)}</h2>
            <div class="pastel-box pastel-butter" style="margin:12px 0;">
              <div class="pastel-title">Câu thần chú dễ nhớ</div>
              <p style="margin:0;">${escHtml(block.mantra)}</p>
            </div>
            <div class="grid-3">
              ${block.groups.map((gr) => `
                <div class="card-soft">
                  <span class="badge badge-gold">${escHtml(gr.sound)}</span>
                  <p style="font-size:0.84rem;color:var(--text-muted);margin:8px 0;">${escHtml(gr.when)}</p>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    ${gr.words.map((w) => `<button type="button" class="speak-btn" data-action="speak" data-speak="${escAttr(w)}" data-rate="0.85">🔊 ${escHtml(w)}</button>`).join("")}
                  </div>
                </div>
              `).join("")}
            </div>
          </div>
        `).join("")}
        <div class="card">
          <h2 style="font-size:1.3rem;margin-bottom:12px;">${escHtml(pr.stress.title)}</h2>
          <div class="grid-2">
            ${pr.stress.rules.map((r) => `
              <div class="card-soft">
                <span class="eyebrow">Quy tắc ${r.num}</span>
                <h3 style="font-size:1.05rem;margin:4px 0;">${escHtml(r.title)}</h3>
                <p style="font-size:0.88rem;color:var(--text-muted);margin:0 0 8px;">${escHtml(r.rule)}</p>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  ${r.examples.map((w) => `<button type="button" class="speak-btn" data-action="speak" data-speak="${escAttr(w)}" data-rate="0.85">🔊 ${escHtml(w)}</button>`).join("")}
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      `;
    }

    return `
      <section class="hero-card" style="padding:24px 28px;">
        <div class="hero-copy">
          <span class="eyebrow">Nền tảng bắt buộc trước khi vào Unit</span>
          <h1 style="font-size:clamp(1.5rem,2.6vw,2rem);">${escHtml(f.title)}</h1>
          <p style="margin-bottom:0;">${escHtml(f.subtitle)}</p>
        </div>
        ${window.getMascotSvg("panda", "mascot-hero")}
      </section>

      <div class="unit-tabs-bar">
        <button type="button" class="tab-btn ${tab === "tenses" ? "active" : ""}" data-action="ftab" data-ftab="tenses">1. 5 Thì cốt lõi</button>
        <button type="button" class="tab-btn ${tab === "wordclasses" ? "active" : ""}" data-action="ftab" data-ftab="wordclasses">2. 4 Từ loại & Trật tự câu</button>
        <button type="button" class="tab-btn ${tab === "verbs" ? "active" : ""}" data-action="ftab" data-ftab="verbs">3. 60 Động từ bất quy tắc</button>
        <button type="button" class="tab-btn ${tab === "pron" ? "active" : ""}" data-action="ftab" data-ftab="pron">4. Đuôi -s/-es, -ed & Trọng âm</button>
      </div>
      ${body}
    `;
  }

  /* ==================== PAGE: UNIT (7 TABS) ==================== */
  function getCurrentUnit() {
    return DATA.units.find((u) => u.id === ui.unitId) || DATA.units[0];
  }

  function renderUnit(unitId) {
    const u = DATA.units.find((x) => x.id === unitId) || DATA.units[0];
    const tabMascots = { 1: "fox", 2: "bunny", 3: "cat", 4: "cat", 5: "cat", 6: "puppy", 7: "puppy" };
    const tabs = [
      { id: 1, label: "1. Từ vựng & Gia đình từ" },
      { id: 2, label: "2. Phát âm & Ngữ pháp" },
      { id: 3, label: "3. Hội thoại" },
      { id: 4, label: "4. Đọc hiểu" },
      { id: 5, label: "5. Nghe & Viết" },
      { id: 6, label: "6. Looking Back" },
      { id: 7, label: "7. Sách Bài Tập A–E" }
    ];

    let tabHtml = "";
    if (ui.unitTab === 1) tabHtml = renderTabVocab(u);
    else if (ui.unitTab === 2) tabHtml = renderTabGrammar(u);
    else if (ui.unitTab === 3) tabHtml = renderTabDialogue(u);
    else if (ui.unitTab === 4) tabHtml = renderTabReading(u);
    else if (ui.unitTab === 5) tabHtml = renderTabListeningWriting(u);
    else if (ui.unitTab === 6) tabHtml = renderTabLookingBack(u);
    else if (ui.unitTab === 7) tabHtml = renderTabWorkbook(u);

    const prevId = u.id > 1 ? u.id - 1 : null;
    const nextId = u.id < 12 ? u.id + 1 : null;

    return `
      <section class="unit-header-card">
        <div>
          <span class="eyebrow">Học kỳ ${u.semester} • ${escHtml(u.theme)} (${escHtml(u.themeVi)})</span>
          <h1>Unit ${u.id}: ${escHtml(u.title)}</h1>
          <p style="margin:0;color:var(--text-muted);"><strong>${escHtml(u.titleVi)}</strong> — ${escHtml(u.summary)}</p>
        </div>
        ${window.getMascotSvg(tabMascots[ui.unitTab] || "owl", "mascot-md")}
      </section>

      <div class="unit-tabs-bar" role="tablist">
        ${tabs.map((t) => `<button type="button" role="tab" aria-selected="${ui.unitTab === t.id}" class="tab-btn ${ui.unitTab === t.id ? "active" : ""}" data-action="unit-tab" data-tab="${t.id}">${escHtml(t.label)}</button>`).join("")}
      </div>

      ${tabHtml}

      <div style="display:flex;justify-content:space-between;gap:12px;margin-top:26px;flex-wrap:wrap;">
        ${prevId ? `<button type="button" class="btn-secondary" data-action="open-unit" data-unit="${prevId}">← Unit ${prevId}</button>` : `<span></span>`}
        ${nextId ? `<button type="button" class="btn-primary" data-action="open-unit" data-unit="${nextId}">Chuyển sang Unit ${nextId} →</button>` : `<button type="button" class="btn-gold" data-action="nav" data-page="exams">Hoàn tất 12 Unit — Vào luyện thi →</button>`}
      </div>
    `;
  }

  /* ---------- TAB 1: VOCAB & WORD FAMILY ---------- */
  function getFilteredVocab(u) {
    const all = u.vocab || [];
    if (ui.vocabFilter === "all") return all;
    if (ui.vocabFilter === "unmarked") return all.filter((v) => !state.vocabStatus[v.id]);
    return all.filter((v) => state.vocabStatus[v.id] === ui.vocabFilter);
  }

  function renderTabVocab(u) {
    const list = getFilteredVocab(u);
    const knownN = (u.vocab || []).filter((v) => state.vocabStatus[v.id] === "known").length;
    const revN = (u.vocab || []).filter((v) => state.vocabStatus[v.id] === "review").length;

    let inner = "";
    if (ui.vocabMode === "flashcard") {
      if (!list.length) {
        inner = `<div class="card empty-state"><p>Chưa có từ nào trong bộ lọc này. Hãy đổi sang <strong>Tất cả</strong> nhé!</p></div>`;
      } else {
        if (ui.fcIndex >= list.length) ui.fcIndex = 0;
        const v = list[ui.fcIndex];
        const st = state.vocabStatus[v.id] || "";
        inner = `
          <div style="text-align:center;font-size:0.84rem;color:var(--text-muted);" class="num-font">
            Thẻ ${ui.fcIndex + 1} / ${list.length} • Phím tắt: <strong>Space</strong> lật thẻ • <strong>← / →</strong> đổi thẻ
          </div>
          <div class="flashcard-stage">
            <div class="flashcard-inner ${ui.fcFlipped ? "flipped" : ""}" data-action="flip-card" role="button" tabindex="0" aria-label="Lật thẻ Flashcard">
              <div class="flashcard-face">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span class="badge badge-sky">${escHtml(v.pos)}</span>
                  ${st === "known" ? `<span class="badge badge-mint">✓ Đã thuộc</span>` : st === "review" ? `<span class="badge badge-rose">! Cần ôn</span>` : `<span class="eyebrow">Chạm để lật mặt sau</span>`}
                </div>
                <div class="fc-front-target" data-speak-scope="fc-front">
                  <div class="fc-word">${renderSpeakableText(v.word)}</div>
                  <div class="fc-ipa">${escHtml(v.ipa)}</div>
                </div>
                <div class="fc-controls">
                  <button type="button" class="speak-btn" data-action="speak" data-speak-target=".fc-front-target" data-speak="${escAttr(v.word)}" data-rate="0.75">🐢 Chậm (0.75x)</button>
                  <button type="button" class="speak-btn" data-action="speak" data-speak-target=".fc-front-target" data-speak="${escAttr(v.word)}" data-rate="1.0">🔊 Chuẩn (1.0x)</button>
                </div>
              </div>
              <div class="flashcard-face flashcard-back">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span class="eyebrow">Nghĩa & Ví dụ</span>
                  <button type="button" class="speak-btn" data-action="speak" data-speak-target=".fc-back-example" data-speak="${escAttr(v.exampleEn)}" data-rate="0.9">🔊 Nghe ví dụ</button>
                </div>
                <div>
                  <div class="fc-meaning">${escHtml(v.meaning)}</div>
                  <p class="fc-back-example" style="margin:6px 0 4px;text-align:center;font-weight:700;">${renderSpeakableText(v.exampleEn)}</p>
                  <p style="margin:0;text-align:center;font-size:0.86rem;color:var(--text-muted);">${escHtml(v.exampleVi)}</p>
                </div>
                <div class="pastel-box pastel-butter" style="margin:0;padding:8px 12px;font-size:0.84rem;">
                  <strong>Mẹo nhớ:</strong> ${highlightKeyTerms(v.tip)}
                </div>
              </div>
            </div>
          </div>
          <div class="fc-controls" style="margin-bottom:16px;">
            <button type="button" class="btn-secondary btn-sm" data-action="fc-prev">← Thẻ trước</button>
            <button type="button" class="btn-secondary btn-sm" style="border-color:var(--rose-ink);color:var(--rose-ink);" data-action="fc-mark" data-vid="${v.id}" data-status="review">Cần ôn lại</button>
            <button type="button" class="btn-gold btn-sm" data-action="fc-mark" data-vid="${v.id}" data-status="known">✓ Đã thuộc</button>
            <button type="button" class="btn-secondary btn-sm" data-action="fc-next">Thẻ tiếp →</button>
          </div>
        `;
      }
    } else if (ui.vocabMode === "table") {
      inner = `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Từ vựng</th><th>Loại & IPA</th><th>Nghĩa tiếng Việt</th><th>Ví dụ & Mẹo nhớ</th><th>Nghe</th><th>Đánh dấu</th></tr></thead>
            <tbody>
              ${list.map((v) => {
                const st = state.vocabStatus[v.id] || "";
                return `<tr data-speak-scope>
                  <td><strong class="vocab-key">${renderSpeakableText(v.word)}</strong></td>
                  <td><span class="badge badge-sky">${escHtml(v.pos)}</span><div class="ipa-text">${escHtml(v.ipa)}</div></td>
                  <td><strong>${escHtml(v.meaning)}</strong></td>
                  <td style="font-size:0.86rem;">${escHtml(v.exampleEn)}<div style="color:var(--text-muted);">${escHtml(v.exampleVi)}</div><div style="color:var(--butter-ink);font-size:0.8rem;">💡 ${highlightKeyTerms(v.tip)}</div></td>
                  <td><div style="display:flex;flex-direction:column;gap:4px;">
                    <button type="button" class="speak-btn" data-action="speak" data-speak="${escAttr(v.word)}" data-rate="0.75">🐢 0.75x</button>
                    <button type="button" class="speak-btn" data-action="speak" data-speak="${escAttr(v.word)}" data-rate="1.0">🔊 1.0x</button>
                  </div></td>
                  <td><button type="button" class="btn-secondary btn-sm" data-action="toggle-known" data-vid="${v.id}">${st === "known" ? "✓ Đã thuộc" : st === "review" ? "! Cần ôn" : "Đánh dấu"}</button></td>
                </tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      `;
    } else {
      if (!ui.vqItems.length) buildVocabQuiz(u);
      inner = `
        <div class="card-soft" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <strong>Kiểm tra nhanh 5 từ vựng ngẫu nhiên (Unit ${u.id})</strong>
          <button type="button" class="btn-secondary btn-sm" data-action="new-vocab-quiz">↻ Đổi 5 từ khác</button>
        </div>
        ${ui.vqItems.map((it, idx) => {
          const picked = ui.vqAnswers[it.id];
          const checked = ui.vqChecked;
          const isOk = checked && picked === it.ans;
          return `
            <div class="q-card ${checked ? (isOk ? "correct" : "wrong") : ""}">
              <p class="q-stem"><span class="num-font">Câu ${idx + 1}:</span> Từ <strong>"${escHtml(it.word)}"</strong> (${escHtml(it.ipa)}) có nghĩa là gì? <button type="button" class="speak-btn" data-action="speak" data-speak="${escAttr(it.word)}">🔊</button></p>
              <div class="opt-list">
                ${it.options.map((op, oi) => {
                  let cls = "";
                  if (checked) {
                    if (oi === it.ans) cls = "is-correct";
                    else if (picked === oi) cls = "is-wrong";
                  } else if (picked === oi) cls = "selected";
                  return `<button type="button" class="opt-btn ${cls}" data-action="pick-vq" data-qid="${it.id}" data-oi="${oi}"><span class="opt-letter">${String.fromCharCode(65 + oi)}.</span><span>${escHtml(op)}</span></button>`;
                }).join("")}
              </div>
            </div>
          `;
        }).join("")}
        <button type="button" class="btn-primary" data-action="check-vocab-quiz">Chấm bài kiểm tra nhanh</button>
      `;
    }

    return `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
          <div class="sub-tab-row" style="margin-bottom:0;">
            <button type="button" class="btn-secondary btn-sm ${ui.vocabMode === "flashcard" ? "btn-primary" : ""}" data-action="vmode" data-mode="flashcard">Flashcard 3D</button>
            <button type="button" class="btn-secondary btn-sm ${ui.vocabMode === "table" ? "btn-primary" : ""}" data-action="vmode" data-mode="table">Bảng từ (${u.vocab.length})</button>
            <button type="button" class="btn-secondary btn-sm ${ui.vocabMode === "quiz" ? "btn-primary" : ""}" data-action="vmode" data-mode="quiz">Kiểm tra nhanh 5 từ</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <span class="badge badge-mint num-font">Thuộc: ${knownN}</span>
            <span class="badge badge-rose num-font">Cần ôn: ${revN}</span>
          </div>
        </div>
        ${ui.vocabMode !== "quiz" ? `
          <div class="sub-tab-row">
            <button type="button" class="tool-pill ${ui.vocabFilter === "all" ? "active" : ""}" style="${ui.vocabFilter === "all" ? "border-color:var(--gold);background:var(--gold-soft);" : ""}" data-action="vfilter" data-filter="all">Tất cả (${u.vocab.length})</button>
            <button type="button" class="tool-pill" style="${ui.vocabFilter === "review" ? "border-color:var(--gold);background:var(--rose);" : ""}" data-action="vfilter" data-filter="review">Cần ôn (${revN})</button>
            <button type="button" class="tool-pill" style="${ui.vocabFilter === "known" ? "border-color:var(--gold);background:var(--mint);" : ""}" data-action="vfilter" data-filter="known">Đã thuộc (${knownN})</button>
            <button type="button" class="tool-pill" style="${ui.vocabFilter === "unmarked" ? "border-color:var(--gold);background:var(--sky);" : ""}" data-action="vfilter" data-filter="unmarked">Chưa học</button>
          </div>
        ` : ""}
        ${inner}
      </div>

      <div class="card">
        <span class="eyebrow">Luyện bài Word Form (Sách Bài Tập)</span>
        <h2 style="font-size:1.3rem;margin:4px 0 12px;">Gia đình từ (Word Family) — Unit ${u.id}</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Gốc từ</th><th>Danh từ (N)</th><th>Động từ (V)</th><th>Tính từ (Adj)</th><th>Trạng từ (Adv)</th><th>Ví dụ áp dụng</th></tr></thead>
            <tbody>
              ${(u.wordFamilies || []).map((wf) => `
                <tr data-speak-scope>
                  <td><strong class="vocab-key">${escHtml(wf.root)}</strong></td>
                  <td>${escHtml(wf.noun)}</td>
                  <td>${escHtml(wf.verb)}</td>
                  <td>${escHtml(wf.adj)}</td>
                  <td>${escHtml(wf.adv)}</td>
                  <td style="font-size:0.86rem;"><strong>${renderSpeakableText(wf.exampleEn)}</strong><div style="color:var(--text-muted);">${escHtml(wf.exampleVi)}</div><button type="button" class="speak-btn" style="margin-top:4px;" data-action="speak" data-speak="${escAttr(wf.exampleEn)}">🔊 Nghe</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function buildVocabQuiz(u) {
    const pool = [...(u.vocab || [])].sort(() => Math.random() - 0.5).slice(0, 5);
    ui.vqItems = pool.map((v) => {
      const wrongs = (u.vocab || []).filter((x) => x.id !== v.id).sort(() => Math.random() - 0.5).slice(0, 3).map((x) => x.meaning);
      const options = [...wrongs, v.meaning].sort(() => Math.random() - 0.5);
      return { id: "vq_" + v.id, word: v.word, ipa: v.ipa, options, ans: options.indexOf(v.meaning) };
    });
    ui.vqAnswers = {};
    ui.vqChecked = false;
  }

  /* ---------- TAB 2: PRONUNCIATION & DEEP GRAMMAR ---------- */
  function renderTabGrammar(u) {
    const p = u.pronunciation;
    const gr = u.grammar;
    return `
      <div class="card">
        <span class="eyebrow">Trọng tâm Phát âm / Trọng âm / Ngữ điệu</span>
        <h2 style="font-size:1.35rem;margin:4px 0 8px;">${escHtml(p.title)}</h2>
        <p style="margin:0 0 14px;color:var(--text-muted);">${escHtml(p.summary)}</p>
        <div class="${(p.groups || []).length === 3 ? "grid-3" : "grid-2"}">
          ${(p.groups || []).map((g) => `
            <div class="card-soft">
              <span class="badge badge-gold">${escHtml(g.symbol)}</span>
              <p style="font-size:0.88rem;margin:8px 0 4px;">${escHtml(g.rule)}</p>
              <p style="font-size:0.82rem;color:var(--butter-ink);margin:0 0 10px;">💡 ${escHtml(g.tip)}</p>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${(g.words || []).map((w) => `<button type="button" class="speak-btn" data-action="speak" data-speak="${escAttr(w.word)}" data-rate="0.82" title="${escAttr(w.ipa + ' — ' + w.meaning)}">🔊 <strong>${escHtml(w.word)}</strong></button>`).join("")}
              </div>
            </div>
          `).join("")}
        </div>
        <div style="margin-top:14px;">
          <strong>Câu luyện đọc mẫu:</strong>
          ${(p.practiceSentences || []).map((s) => `
            <div class="card-soft" data-speak-scope style="margin-top:8px;display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
              <div style="flex:1;min-width:200px;">
                <div style="font-weight:700;font-size:1.02rem;">${renderSpeakableText(s.en)}</div>
                <div style="font-size:0.86rem;color:var(--text-muted);">${escHtml(s.vi)}</div>
                <div style="font-size:0.82rem;color:var(--sky-ink);margin-top:2px;">↳ ${highlightKeyTerms(s.focus)}</div>
              </div>
              <button type="button" class="speak-btn" data-action="speak" data-speak="${escAttr(s.en)}" data-rate="0.85">🔊 Nghe</button>
            </div>
          `).join("")}
        </div>
      </div>

      ${(gr.topics || []).map((tp) => `
        <div class="card">
          <h2 style="font-size:1.35rem;margin-bottom:14px;">${escHtml(tp.title)}</h2>
          <div class="pastel-box pastel-sky">
            <div class="pastel-title">1. Hiểu nhanh trong 10 giây</div>
            <p style="margin:0;">${highlightKeyTerms(tp.quick10s)}</p>
          </div>
          <div class="pastel-box pastel-butter">
            <div class="pastel-title">2. Công thức vàng đóng khung</div>
            <p style="margin:0;font-weight:800;color:var(--focus-amber);">${escHtml(tp.formula)}</p>
          </div>
          <div class="pastel-box pastel-mint">
            <div class="pastel-title">3. Ví dụ phân tích từng thành phần</div>
            ${(tp.examples || []).map((ex) => `
              <div data-speak-scope style="background:var(--surface);border-radius:10px;padding:10px 12px;margin-top:8px;display:flex;justify-content:space-between;gap:10px;align-items:flex-start;flex-wrap:wrap;">
                <div style="flex:1;min-width:200px;">
                  <div><strong>${renderSpeakableText(ex.en)}</strong></div>
                  <div style="font-size:0.86rem;color:var(--text-muted);">${escHtml(ex.vi)}</div>
                  <div style="font-size:0.82rem;color:var(--mint-ink);">↳ ${highlightKeyTerms(ex.breakdown)}</div>
                </div>
                <button type="button" class="speak-btn" data-action="speak" data-speak="${escAttr(ex.en)}">🔊</button>
              </div>
            `).join("")}
          </div>
          <div class="pastel-box pastel-rose" style="margin-bottom:0;">
            <div class="pastel-title">4. Bẫy hay mất điểm trong đề thi</div>
            <p style="margin:0;">${highlightKeyTerms(tp.trap)}</p>
          </div>
        </div>
      `).join("")}

      ${gr.comparisonTable ? `
        <div class="card">
          <h2 style="font-size:1.25rem;margin-bottom:12px;">${escHtml(gr.comparisonTable.title)}</h2>
          <div class="table-wrap">
            <table>
              <thead><tr>${gr.comparisonTable.headers.map((h) => `<th>${escHtml(h)}</th>`).join("")}</tr></thead>
              <tbody>${gr.comparisonTable.rows.map((r) => `<tr>${r.map((c, ci) => `<td>${ci === 0 ? `<strong>${escHtml(c)}</strong>` : escHtml(c)}</td>`).join("")}</tr>`).join("")}</tbody>
            </table>
          </div>
        </div>
      ` : ""}

      <div class="card">
        <span class="eyebrow">Gia sư kèm 1-1</span>
        <h2 style="font-size:1.3rem;margin:4px 0 14px;">Gia sư chữa mẫu từng bước</h2>
        ${(gr.tutorWalkthroughs || []).map((w, wi) => `
          <div class="card-soft" style="margin-bottom:12px;">
            <div style="font-weight:700;margin-bottom:8px;">Bài mẫu ${wi + 1}: ${escHtml(w.question)}</div>
            <ul style="margin:0 0 10px 18px;padding:0;font-size:0.9rem;">
              ${w.steps.map((st) => `<li style="margin-bottom:4px;">${escHtml(st)}</li>`).join("")}
            </ul>
            <div class="pastel-box pastel-mint" style="margin:0;padding:10px 14px;">
              <strong>Kết quả chuẩn:</strong> ${escHtml(w.result)}
            </div>
          </div>
        `).join("")}
      </div>
    `;
  }

  /* ---------- TAB 3: DIALOGUE ---------- */
  function renderTabDialogue(u) {
    const d = u.dialogue;
    return `
      <div class="card">
        <span class="eyebrow">Giao tiếp thực tế • Unit ${u.id}</span>
        <h2 style="font-size:1.35rem;margin:4px 0 6px;">${escHtml(d.title)}</h2>
        <p style="margin:0 0 14px;color:var(--text-muted);">${escHtml(d.contextVi)}</p>
        <div class="sub-tab-row">
          <button type="button" class="btn-primary btn-sm" data-action="play-dialogue">▶ Nghe cả đoạn</button>
          <button type="button" class="btn-secondary btn-sm" data-action="stop-speech">■ Dừng</button>
          <button type="button" class="btn-secondary btn-sm" data-action="toggle-dialogue-vi">${ui.showDialogueVi ? "Ẩn bản dịch" : "Hiện bản dịch"}</button>
        </div>
        <div id="dialogue-list">
          ${(d.lines || []).map((ln, idx) => `
            <div class="dialogue-line" data-dline="${idx}" data-speak-scope>
              <div class="dialogue-row">
                <div style="flex:1;min-width:0;">
                  <span class="speaker-tag">${escHtml(ln.speaker)}</span>
                  <div class="dialogue-en">${renderSpeakableText(ln.en)}</div>
                  ${ui.showDialogueVi ? `<div style="font-size:0.88rem;color:var(--text-muted);margin-top:3px;">${escHtml(ln.vi)}</div>` : ""}
                </div>
                <button type="button" class="speak-btn" data-action="speak" data-speak="${escAttr(ln.en)}" data-rate="0.92">🔊 Nghe câu</button>
              </div>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="grid-2">
        <div class="card" style="margin-bottom:0;">
          <h3 style="font-size:1.15rem;margin-bottom:10px;">Mẫu câu giao tiếp cần nhớ</h3>
          ${(d.usefulExpressions || []).map((e) => `
            <div class="card-soft" data-speak-scope style="margin-bottom:8px;padding:12px;">
              <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;flex-wrap:wrap;">
                <div style="flex:1;min-width:180px;"><strong class="vocab-key">${renderSpeakableText(e.en)}</strong> — ${escHtml(e.vi)}<div style="font-size:0.84rem;color:var(--text-muted);">${escHtml(e.usage)}</div></div>
                <button type="button" class="speak-btn" data-action="speak" data-speak="${escAttr(e.en)}">🔊</button>
              </div>
            </div>
          `).join("")}
        </div>
        <div class="pastel-box pastel-butter" style="margin-bottom:0;display:flex;flex-direction:column;justify-content:center;">
          <div class="pastel-title">Lưu ý ngữ dụng tự nhiên</div>
          <p style="margin:0;">${escHtml(d.pragmaticNote)}</p>
        </div>
      </div>
    `;
  }

  /* ---------- TAB 4: READING ---------- */
  function renderTabReading(u) {
    const r = u.reading;
    const checked = ui.readingChecked;
    return `
      <div class="card">
        <span class="eyebrow">Đọc hiểu có từ khóa tương tác</span>
        <h2 style="font-size:1.4rem;margin:4px 0 6px;">${escHtml(r.title)}</h2>
        <p style="margin:0 0 12px;color:var(--text-muted);">${escHtml(r.subtitleVi)} <em>(Chạm vào từ in đậm vàng để xem nghĩa & nghe phát âm!)</em></p>
        <div class="sub-tab-row">
          <button type="button" class="btn-primary btn-sm" data-action="play-reading">▶ Nghe cả bài đọc</button>
          <button type="button" class="btn-secondary btn-sm" data-action="stop-speech">■ Dừng</button>
        </div>
        ${(r.paragraphs || []).map((para, pi) => {
          const openVi = Boolean(ui.showReadingVi[pi]);
          return `
            <div class="reading-para" data-rpara="${pi}" data-speak-scope>
              <div class="reading-para-en">${renderRichKeywordsSpeakable(para.en)}</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
                <button type="button" class="speak-btn" data-action="speak" data-speak="${escAttr(stripMarkup(para.en))}" data-rate="0.9">🔊 Nghe đoạn ${pi + 1}</button>
                <button type="button" class="btn-secondary btn-sm" data-action="toggle-rvi" data-pi="${pi}">${openVi ? "Ẩn dịch đoạn " + (pi + 1) : "Xem dịch đoạn " + (pi + 1)}</button>
              </div>
              ${openVi ? `<div class="vi-trans">${escHtml(para.vi)}</div>` : ""}
            </div>
          `;
        }).join("")}
      </div>

      <div class="card">
        <h2 style="font-size:1.3rem;margin-bottom:14px;">Câu hỏi Đọc hiểu (${r.questions.length} câu)</h2>
        ${(r.questions || []).map((q, qi) => {
          const picked = ui.readingAnswers[q.id];
          const ok = checked && picked === q.ans;
          return `
            <div class="q-card ${checked ? (ok ? "correct" : "wrong") : ""}">
              <p class="q-stem"><span class="num-font">Câu ${qi + 1}:</span> ${escHtml(q.q)}</p>
              <div class="opt-list">
                ${q.options.map((op, oi) => {
                  let cls = "";
                  if (checked) {
                    if (oi === q.ans) cls = "is-correct";
                    else if (picked === oi) cls = "is-wrong";
                  } else if (picked === oi) cls = "selected";
                  return `<button type="button" class="opt-btn ${cls}" data-action="pick-read" data-qid="${q.id}" data-oi="${oi}"><span class="opt-letter">${String.fromCharCode(65 + oi)}.</span><span>${escHtml(op)}</span></button>`;
                }).join("")}
              </div>
              ${checked ? `<div class="q-feedback"><strong>${ok ? "✓ Chính xác!" : "✕ Chưa đúng."}</strong> ${escHtml(q.explain)}<div style="margin-top:4px;color:var(--sky-ink);font-size:0.84rem;"><em>Dẫn chứng nguyên văn:</em> "${escHtml(q.evidence)}"</div></div>` : ""}
            </div>
          `;
        }).join("")}
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button type="button" class="btn-primary" data-action="check-reading">Chấm bài Đọc hiểu</button>
          ${checked ? `<button type="button" class="btn-secondary" data-action="reset-reading">Làm lại</button>` : ""}
        </div>
      </div>
    `;
  }

  /* ---------- TAB 5: LISTENING & WRITING ---------- */
  function renderTabListeningWriting(u) {
    const l = u.listening;
    const w = u.writing;
    const checked = ui.listenChecked;
    return `
      <div class="card">
        <span class="eyebrow">Luyện Nghe • Web Speech API</span>
        <h2 style="font-size:1.35rem;margin:4px 0 6px;">${escHtml(l.title)}</h2>
        <p style="margin:0 0 14px;color:var(--text-muted);">${escHtml(l.introVi)}</p>
        <div class="card-soft" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn-primary btn-sm" data-action="play-listening">▶ Phát bài nghe</button>
            <button type="button" class="btn-secondary btn-sm" data-action="stop-speech">■ Dừng</button>
            <div class="waveform" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span style="font-size:0.78rem;color:var(--text-muted);">Tốc độ:</span>
            ${[0.7, 0.85, 1.0].map((sp) => `<button type="button" class="tool-pill compact" style="${ui.listenSpeed === sp ? "border-color:var(--gold);background:var(--gold-soft);" : ""}" data-action="set-speed" data-speed="${sp}">${sp}x</button>`).join("")}
            <button type="button" class="btn-secondary btn-sm" data-action="toggle-transcript">${ui.showTranscript ? "Ẩn lời thoại" : "Hiện lời thoại"}</button>
          </div>
        </div>

        ${ui.showTranscript ? `
          <div class="pastel-box pastel-sky" style="margin-bottom:16px;">
            <div class="pastel-title">Lời thoại song ngữ (Transcript — tô đậm từng từ khi nghe)</div>
            ${l.transcript.map((ln, li) => `<div class="listen-line" data-lline="${li}" data-speak-scope><p style="margin:0;font-size:0.94rem;"><strong>${escHtml(ln.speaker)}:</strong> <span style="font-weight:600;">${renderSpeakableText(ln.en)}</span><br><span style="color:var(--text-muted);font-size:0.86rem;">${escHtml(ln.vi)}</span></p></div>`).join("")}
          </div>
        ` : ""}

        <h3 style="font-size:1.1rem;margin:14px 0 8px;">Phần A — Điền 1 từ còn thiếu (4 câu)</h3>
        ${(l.partA || []).map((q, qi) => {
          const val = ui.listenA[q.id] || "";
          const ok = checked && isAcceptedAnswer(val, q.answers);
          const showH = Boolean(ui.hintsOpen[q.id]);
          return `
            <div class="q-card ${checked ? (ok ? "correct" : "wrong") : ""}">
              <div class="q-stem"><span class="num-font">${qi + 1}.</span> ${escHtml(q.before)} <input type="text" class="inline-input" data-listen-a="${q.id}" value="${escAttr(val)}" placeholder="Nhập từ..." /> ${escHtml(q.after)}</div>
              <button type="button" class="btn-secondary btn-sm" data-action="toggle-hint" data-qid="${q.id}">💡 Gợi ý</button>
              ${showH ? `<div class="q-hint">${escHtml(q.hint)}</div>` : ""}
              ${checked ? `<div class="q-feedback"><strong>${ok ? "✓ Đúng!" : "✕ Đáp án: " + escHtml(q.displayAnswer)}</strong> — ${escHtml(q.explain)}</div>` : ""}
            </div>
          `;
        }).join("")}

        <h3 style="font-size:1.1rem;margin:16px 0 8px;">Phần B — Trắc nghiệm nghe hiểu (3 câu)</h3>
        ${(l.partB || []).map((q, qi) => {
          const picked = ui.listenB[q.id];
          const ok = checked && picked === q.ans;
          return `
            <div class="q-card ${checked ? (ok ? "correct" : "wrong") : ""}">
              <p class="q-stem"><span class="num-font">${qi + 1}.</span> ${escHtml(q.q)}</p>
              <div class="opt-list">
                ${q.options.map((op, oi) => {
                  let cls = "";
                  if (checked) {
                    if (oi === q.ans) cls = "is-correct";
                    else if (picked === oi) cls = "is-wrong";
                  } else if (picked === oi) cls = "selected";
                  return `<button type="button" class="opt-btn ${cls}" data-action="pick-lb" data-qid="${q.id}" data-oi="${oi}"><span class="opt-letter">${String.fromCharCode(65 + oi)}.</span><span>${escHtml(op)}</span></button>`;
                }).join("")}
              </div>
              ${checked ? `<div class="q-feedback"><strong>${ok ? "✓ Chính xác!" : "✕ Chưa đúng."}</strong> ${escHtml(q.explain)}</div>` : ""}
            </div>
          `;
        }).join("")}
        <button type="button" class="btn-primary" data-action="check-listening">Chấm bài Nghe</button>
      </div>

      <div class="card">
        <span class="eyebrow">Luyện Viết từng bước</span>
        <h2 style="font-size:1.35rem;margin:4px 0 6px;">${escHtml(w.taskTitle)}</h2>
        <p style="margin:0 0 14px;color:var(--text-muted);">${escHtml(w.taskPromptVi)}</p>
        <div class="grid-2" style="margin-bottom:14px;">
          <div class="pastel-box pastel-lavender" style="margin-bottom:0;">
            <div class="pastel-title">Dàn ý gợi ý</div>
            <ol style="margin:0 0 0 18px;padding:0;font-size:0.9rem;">
              ${(w.outline || []).map((o) => `<li style="margin-bottom:4px;">${escHtml(o)}</li>`).join("")}
            </ol>
          </div>
          <div class="pastel-box pastel-butter" style="margin-bottom:0;">
            <div class="pastel-title">Khung câu lắp ghép (cho bạn mất gốc)</div>
            ${(w.sentenceFrames || []).map((sf) => `<div style="margin-bottom:6px;font-size:0.86rem;"><strong>${escHtml(sf.frame)}</strong><br><span style="color:var(--text-muted);">${escHtml(sf.vi)}</span></div>`).join("")}
          </div>
        </div>
        <div class="pastel-box pastel-mint" data-speak-scope style="margin-bottom:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
            <div class="pastel-title" style="margin:0;">${escHtml(w.modelTitle)}</div>
            <button type="button" class="speak-btn" data-action="speak" data-speak="${escAttr(w.modelEn)}" data-rate="0.9">🔊 Nghe bài mẫu</button>
          </div>
          <p class="model-essay-en" style="margin:0 0 8px;font-weight:600;line-height:1.85;">${renderSpeakableText(w.modelEn)}</p>
          <p style="margin:0;font-size:0.88rem;color:var(--text-muted);"><em>Dịch:</em> ${escHtml(w.modelVi)}</p>
        </div>
      </div>
    `;
  }

  /* ---------- TAB 6: LOOKING BACK ---------- */
  function renderTabLookingBack(u) {
    const lb = u.lookingBack;
    const draft = ui.lbDraft[u.id] || {};
    const checked = Boolean(ui.lbChecked[u.id]);
    const savedRes = state.lookingBackRes[u.id];

    return `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:12px;">
          <div>
            <span class="eyebrow">Bài tập tổng hợp Sách Học Sinh</span>
            <h2 style="font-size:1.35rem;margin-top:4px;">Looking Back — Unit ${u.id} (${lb.questions.length} câu)</h2>
          </div>
          ${savedRes ? `<span class="badge badge-mint num-font">Điểm gần nhất: ${savedRes.score}/${savedRes.total}</span>` : ""}
        </div>

        ${(lb.questions || []).map((q, qi) => {
          const val = draft[q.id];
          let ok = false;
          if (checked) {
            ok = q.type === "mcq" ? val === q.ans : isAcceptedAnswer(val, q.answers, q.starter);
          }
          const showH = Boolean(ui.hintsOpen[q.id]);
          const qHead = q.stemHtml
            ? `<p class="q-stem"><span class="num-font">Câu ${qi + 1}:</span> ${escHtml(q.q)}<br><span style="display:inline-block;margin-top:4px;font-weight:500;">${q.stemHtml}</span></p>`
            : `<p class="q-stem"><span class="num-font">Câu ${qi + 1}:</span> ${escHtml(q.q)}</p>`;

          let inputHtml = "";
          if (q.type === "mcq") {
            inputHtml = `<div class="opt-list">
              ${q.options.map((op, oi) => {
                let cls = "";
                if (checked) {
                  if (oi === q.ans) cls = "is-correct";
                  else if (val === oi) cls = "is-wrong";
                } else if (val === oi) cls = "selected";
                return `<button type="button" class="opt-btn ${cls}" data-action="pick-lbk" data-qid="${q.id}" data-oi="${oi}"><span class="opt-letter">${String.fromCharCode(65 + oi)}.</span><span>${escHtml(op)}</span></button>`;
              }).join("")}
            </div>`;
          } else if (q.type === "fill") {
            inputHtml = `<input type="text" class="fill-input" data-lbk-text="${q.id}" value="${escAttr(val || "")}" placeholder="Gõ đáp án của em..." />`;
          } else {
            inputHtml = `
              <div class="card-soft" style="margin-bottom:8px;padding:10px 12px;font-size:0.9rem;"><em>Câu gốc:</em> ${escHtml(q.original)}</div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span style="font-weight:700;">→ ${escHtml(q.starter)}</span>
                <input type="text" class="fill-input" style="max-width:460px;" data-lbk-text="${q.id}" value="${escAttr(val || "")}" placeholder="Viết tiếp phần còn lại (hoặc gõ cả câu)..." />
              </div>
            `;
          }

          return `
            <div class="q-card ${checked ? (ok ? "correct" : "wrong") : ""}">
              ${qHead}
              ${inputHtml}
              <div style="margin-top:8px;">
                <button type="button" class="btn-secondary btn-sm" data-action="toggle-hint" data-qid="${q.id}">💡 Gợi ý trước khi làm</button>
              </div>
              ${showH ? `<div class="q-hint">${escHtml(q.hint)}</div>` : ""}
              ${checked ? `<div class="q-feedback"><strong>${ok ? "✓ Tuyệt vời!" : "✕ Đáp án chuẩn: " + escHtml(q.displayAnswer || q.options[q.ans])}</strong><br>${escHtml(q.explain)}</div>` : ""}
            </div>
          `;
        }).join("")}

        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button type="button" class="btn-primary" data-action="check-lbk">Chấm điểm Looking Back</button>
          ${checked ? `<button type="button" class="btn-secondary" data-action="reset-lbk">Làm lại</button>` : ""}
        </div>
      </div>

      <div class="pastel-box pastel-lavender">
        <div class="pastel-title">${escHtml(lb.miniProject.title)}</div>
        <p style="margin:0 0 8px;">${escHtml(lb.miniProject.goalVi)}</p>
        <ol style="margin:0 0 10px 18px;padding:0;font-size:0.9rem;">
          ${lb.miniProject.steps.map((st) => `<li>${escHtml(st)}</li>`).join("")}
        </ol>
        <div class="card-soft" data-speak-scope style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start;flex-wrap:wrap;">
          <div style="flex:1;min-width:200px;">
            <strong>Bài nói mẫu:</strong> <span style="font-weight:600;">${renderSpeakableText(lb.miniProject.sampleSpeechEn)}</span>
            <div style="font-size:0.86rem;color:var(--text-muted);margin-top:4px;"><em>Dịch:</em> ${escHtml(lb.miniProject.sampleSpeechVi)}</div>
          </div>
          <button type="button" class="speak-btn" data-action="speak" data-speak="${escAttr(lb.miniProject.sampleSpeechEn)}" data-rate="0.9">🔊 Nghe</button>
        </div>
      </div>
    `;
  }

  /* ---------- TAB 7: WORKBOOK (SÁCH BÀI TẬP A–E) ---------- */
  function renderTabWorkbook(u) {
    const wb = u.workbook;
    const draft = ui.wbDraft[u.id] || {};
    const checked = Boolean(ui.wbChecked[u.id]);
    const savedRes = state.workbookRes[u.id];

    const renderMcq = (q, label) => {
      const val = draft[q.id];
      const ok = checked && val === q.ans;
      return `
        <div class="q-card ${checked ? (ok ? "correct" : "wrong") : ""}">
          <p class="q-stem"><span class="num-font">${escHtml(label)}:</span> ${escHtml(q.q)}${q.stemHtml ? `<br><span style="display:inline-block;margin-top:4px;font-weight:500;">${q.stemHtml}</span>` : ""}</p>
          <div class="opt-list">
            ${q.options.map((op, oi) => {
              let cls = "";
              if (checked) {
                if (oi === q.ans) cls = "is-correct";
                else if (val === oi) cls = "is-wrong";
              } else if (val === oi) cls = "selected";
              return `<button type="button" class="opt-btn ${cls}" data-action="pick-wb" data-qid="${q.id}" data-oi="${oi}"><span class="opt-letter">${String.fromCharCode(65 + oi)}.</span><span>${escHtml(op)}</span></button>`;
            }).join("")}
          </div>
          ${q.hint ? `<button type="button" class="btn-secondary btn-sm" style="margin-top:8px;" data-action="toggle-hint" data-qid="${q.id}">💡 Gợi ý</button>` : ""}
          ${ui.hintsOpen[q.id] ? `<div class="q-hint">${escHtml(q.hint)}</div>` : ""}
          ${checked ? `<div class="q-feedback"><strong>${ok ? "✓ Đúng!" : "✕ Đáp án: " + escHtml(q.options[q.ans])}</strong> — ${escHtml(q.explain)}</div>` : ""}
        </div>
      `;
    };

    const clozeHtml = escHtml(wb.partD_cloze.text).replace(/\{\{(\d+)\}\}/g, (_, numStr) => {
      const num = Number(numStr);
      const qid = `u${u.id}_wd${num}`;
      const b = wb.partD_cloze.blanks.find((x) => x.num === num);
      const cur = draft[qid];
      return `<select class="inline-input" style="width:auto;min-width:120px;" data-wb-cloze="${qid}" aria-label="Chỗ trống ${num}">
        <option value="">(${num}) Chọn...</option>
        ${(b.options || []).map((op, oi) => `<option value="${oi}" ${String(cur) === String(oi) ? "selected" : ""}>${escHtml(op)}</option>`).join("")}
      </select>`;
    });

    return `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
          <div>
            <span class="badge badge-lavender">Chuẩn 5 phần A–E • Global Success</span>
            <h2 style="font-size:1.4rem;margin-top:6px;">Sách Bài Tập Chuyên Sâu — Unit ${u.id} (17 bài tập)</h2>
          </div>
          ${savedRes ? `<span class="badge badge-mint num-font">Điểm gần nhất: ${savedRes.score}/${savedRes.total}</span>` : ""}
        </div>

        <h3 style="font-size:1.15rem;margin:14px 0 8px;">Phần A. Pronunciation / Stress / Intonation (3 câu)</h3>
        ${wb.partA.map((q, i) => renderMcq(q, `A${i + 1}`)).join("")}

        <h3 style="font-size:1.15rem;margin:18px 0 8px;">Phần B. Vocabulary & Grammar (2 Word Form + 2 Tìm lỗi sai)</h3>
        ${wb.partB_wordForm.map((q, i) => {
          const val = draft[q.id] || "";
          const ok = checked && isAcceptedAnswer(val, q.answers);
          return `
            <div class="q-card ${checked ? (ok ? "correct" : "wrong") : ""}">
              <p class="q-stem"><span class="num-font">B${i + 1} (Word Form):</span> ${escHtml(q.sentenceBefore)} <input type="text" class="inline-input" data-wb-text="${q.id}" value="${escAttr(val)}" placeholder="Dạng từ..." /> ${escHtml(q.sentenceAfter)} <span class="badge badge-butter">${escHtml(q.rootWord)}</span></p>
              <button type="button" class="btn-secondary btn-sm" data-action="toggle-hint" data-qid="${q.id}">💡 Gợi ý</button>
              ${ui.hintsOpen[q.id] ? `<div class="q-hint">${escHtml(q.hint)}</div>` : ""}
              ${checked ? `<div class="q-feedback"><strong>${ok ? "✓ Chuẩn xác!" : "✕ Đáp án: " + escHtml(q.displayAnswer)}</strong> — ${escHtml(q.explain)}</div>` : ""}
            </div>
          `;
        }).join("")}
        ${wb.partB_errorId.map((q, i) => {
          const val = draft[q.id];
          const ok = checked && val === q.ans;
          return `
            <div class="q-card ${checked ? (ok ? "correct" : "wrong") : ""}">
              <p class="q-stem"><span class="num-font">B${i + 3} (Tìm lỗi sai):</span> ${q.sentenceHtml}</p>
              <div class="opt-list">
                ${q.options.map((op, oi) => {
                  let cls = "";
                  if (checked) {
                    if (oi === q.ans) cls = "is-correct";
                    else if (val === oi) cls = "is-wrong";
                  } else if (val === oi) cls = "selected";
                  return `<button type="button" class="opt-btn ${cls}" data-action="pick-wb" data-qid="${q.id}" data-oi="${oi}"><span>${escHtml(op)}</span></button>`;
                }).join("")}
              </div>
              <button type="button" class="btn-secondary btn-sm" style="margin-top:8px;" data-action="toggle-hint" data-qid="${q.id}">💡 Gợi ý</button>
              ${ui.hintsOpen[q.id] ? `<div class="q-hint">${escHtml(q.hint)}</div>` : ""}
              ${checked ? `<div class="q-feedback"><strong>${ok ? "✓ Đúng!" : "✕ Chỗ sai là: " + escHtml(q.options[q.ans])}</strong> — ${escHtml(q.explain)}</div>` : ""}
            </div>
          `;
        }).join("")}

        <h3 style="font-size:1.15rem;margin:18px 0 8px;">Phần C. Speaking (2 câu giao tiếp)</h3>
        ${wb.partC_speaking.map((q, i) => renderMcq(q, `C${i + 1}`)).join("")}

        <h3 style="font-size:1.15rem;margin:18px 0 8px;">Phần D. Reading Cloze — ${escHtml(wb.partD_cloze.title)} (5 chỗ trống)</h3>
        <div class="pastel-box pastel-lavender">
          <p style="margin:0;line-height:2.1;">${clozeHtml}</p>
          ${checked ? `
            <div style="margin-top:12px;border-top:1px solid var(--lavender-border);padding-top:10px;">
              ${wb.partD_cloze.blanks.map((b) => {
                const qid = `u${u.id}_wd${b.num}`;
                const ok = String(draft[qid]) === String(b.ans);
                return `<div style="font-size:0.86rem;margin-bottom:4px;"><strong>(${b.num}) ${ok ? "✓" : "✕"} ${escHtml(b.options[b.ans])}</strong> — ${escHtml(b.explain)}</div>`;
              }).join("")}
            </div>
          ` : ""}
        </div>

        <h3 style="font-size:1.15rem;margin:18px 0 8px;">Phần E. Writing — Viết lại câu giữ nguyên nghĩa (3 câu)</h3>
        ${wb.partE_writing.map((q, i) => {
          const val = draft[q.id] || "";
          const ok = checked && isAcceptedAnswer(val, q.answers, q.starter);
          return `
            <div class="q-card ${checked ? (ok ? "correct" : "wrong") : ""}">
              <p class="q-stem"><span class="num-font">E${i + 1}:</span> ${escHtml(q.original)}</p>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span style="font-weight:700;">→ ${escHtml(q.starter)}</span>
                <input type="text" class="fill-input" style="max-width:460px;" data-wb-text="${q.id}" value="${escAttr(val)}" placeholder="Viết tiếp câu (chấp nhận cả dạng viết tắt)..." />
              </div>
              <button type="button" class="btn-secondary btn-sm" style="margin-top:8px;" data-action="toggle-hint" data-qid="${q.id}">💡 Gợi ý</button>
              ${ui.hintsOpen[q.id] ? `<div class="q-hint">${escHtml(q.hint)}</div>` : ""}
              ${checked ? `<div class="q-feedback"><strong>${ok ? "✓ Chính xác!" : "✕ Gợi ý chuẩn: " + escHtml(q.displayAnswer)}</strong><br>${escHtml(q.explain)}</div>` : ""}
            </div>
          `;
        }).join("")}

        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px;">
          <button type="button" class="btn-primary" data-action="check-wb">Chấm điểm Sách Bài Tập A–E</button>
          ${checked ? `<button type="button" class="btn-secondary" data-action="reset-wb">Làm lại toàn bộ</button>` : ""}
        </div>
      </div>
    `;
  }

  /* ==================== PAGE: EXAMS ==================== */
  function renderExamsHub() {
    return `
      <section class="hero-card" style="padding:24px 28px;">
        <div class="hero-copy">
          <span class="eyebrow">Tự đánh giá chuẩn học kỳ lớp 9</span>
          <h1 style="font-size:clamp(1.5rem,2.6vw,2rem);">Phòng Luyện Thi Tổng Hợp</h1>
          <p style="margin-bottom:0;">4 đề thi chuẩn cấu trúc kèm <strong>tóm tắt kiến thức trước khi làm</strong>, đồng hồ đếm ngược <code>Inter</code>, bảng số câu nhảy nhanh và biểu đồ phần trăm đúng theo từng kỹ năng.</p>
        </div>
        ${window.getMascotSvg("puppy", "mascot-hero")}
      </section>
      <div class="grid-2">
        ${DATA.exams.map((ex) => {
          const res = state.examScores[ex.id];
          return `
            <div class="card" style="margin-bottom:0;display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="eyebrow">${escHtml(ex.scope)}</span>
                ${res ? `<span class="badge badge-mint num-font">Gần nhất: ${res.score10}/10</span>` : `<span class="badge badge-gold">Sẵn sàng</span>`}
              </div>
              <h2 style="font-size:1.3rem;">${escHtml(ex.title)}</h2>
              <p class="num-font" style="margin:0;font-size:0.86rem;color:var(--text-muted);">${ex.questions.length} câu trắc nghiệm • Thời gian: ${ex.durationMinutes} phút</p>
              <ul style="margin:4px 0 8px 18px;padding:0;font-size:0.84rem;color:var(--text-muted);flex:1;">
                ${ex.reviewSummary.slice(0, 2).map((s) => `<li>${escHtml(s)}</li>`).join("")}
              </ul>
              <button type="button" class="btn-primary" data-action="start-exam-intro" data-exam="${ex.id}">Mở đề & Ôn nhanh trước khi thi</button>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  function formatMMSS(sec) {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  function renderExamRunner() {
    const ex = DATA.exams.find((x) => x.id === ui.activeExamId) || DATA.exams[0];
    if (!ex) return renderExamsHub();

    if (ui.examPhase === "intro") {
      return `
        <div class="card">
          <button type="button" class="btn-secondary btn-sm" style="margin-bottom:14px;" data-action="nav" data-page="exams">← Quay lại danh sách đề</button>
          <span class="eyebrow">${escHtml(ex.scope)}</span>
          <h1 style="font-size:1.85rem;margin:6px 0 8px;">${escHtml(ex.title)}</h1>
          <p class="num-font" style="color:var(--text-muted);margin-bottom:16px;">Số lượng: <strong>${ex.questions.length} câu</strong> • Thời gian làm bài: <strong>${ex.durationMinutes} phút</strong> • Tự chấm thang điểm 10</p>
          <div class="pastel-box pastel-sky">
            <div class="pastel-title">Tóm tắt kiến thức trọng tâm trước khi bấm bắt đầu</div>
            <ul style="margin:0 0 0 18px;padding:0;">
              ${ex.reviewSummary.map((line) => `<li style="margin-bottom:6px;">${escHtml(line)}</li>`).join("")}
            </ul>
          </div>
          <button type="button" class="btn-primary" data-action="begin-exam" data-exam="${ex.id}">▶ Bắt đầu tính giờ & Làm bài</button>
        </div>
      `;
    }

    const isResult = ui.examPhase === "result";
    const answeredCount = Object.keys(ui.examAnswers).length;
    const res = ui.examResult;

    let resultBanner = "";
    if (isResult && res) {
      resultBanner = `
        <div class="card" style="border-top:4px solid var(--gold);">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap;">
            <div>
              <span class="eyebrow">Kết quả bài thi</span>
              <h2 style="font-size:2.2rem;" class="num-font">${res.score10} / 10 điểm</h2>
              <p style="margin:4px 0 0;color:var(--text-muted);">Đúng <strong>${res.correct}/${res.total}</strong> câu • Các câu làm sai đã tự động lưu vào <strong>Sổ tay ôn lại</strong>.</p>
            </div>
            ${window.getMascotSvg(res.score10 >= 7 ? "puppy" : "panda", "mascot-md")}
          </div>
          <div style="margin-top:18px;">
            <strong style="display:block;margin-bottom:10px;">Tỷ lệ đúng theo từng kỹ năng:</strong>
            ${Object.entries(res.skillStats).map(([sk, st]) => {
              const pct = Math.round((st.correct / Math.max(1, st.total)) * 100);
              return `
                <div class="skill-bar-row">
                  <span>${escHtml(sk)}</span>
                  <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>
                  <span class="num-font" style="text-align:right;font-weight:700;">${pct}%</span>
                </div>
              `;
            }).join("")}
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;">
            <button type="button" class="btn-secondary" data-action="begin-exam" data-exam="${ex.id}">Làm lại đề này</button>
            <button type="button" class="btn-gold" data-action="nav" data-page="notebook">Mở Sổ tay ôn lại →</button>
          </div>
        </div>
      `;
    }

    let lastPassage = "";
    return `
      <div class="exam-sticky-bar">
        <div>
          <strong>${escHtml(ex.title)}</strong>
          <div class="num-font" style="font-size:0.78rem;color:var(--text-muted);">Đã chọn: ${answeredCount}/${ex.questions.length} câu</div>
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          ${!isResult ? `<span id="exam-timer" class="timer-pill">${formatMMSS(ui.examTimeLeft)}</span>` : ""}
          ${!isResult ? `<button type="button" class="btn-primary btn-sm" data-action="submit-exam">Nộp bài & Chấm điểm</button>` : `<button type="button" class="btn-secondary btn-sm" data-action="nav" data-page="exams">← Danh sách đề</button>`}
        </div>
      </div>

      ${resultBanner}

      <div class="q-nav-grid" aria-label="Nhảy nhanh tới câu hỏi">
        ${ex.questions.map((q, idx) => {
          let cls = "";
          if (isResult) cls = ui.examAnswers[q.id] === q.ans ? "res-ok" : "res-bad";
          else if (ui.examAnswers[q.id] != null) cls = "answered";
          return `<button type="button" class="q-nav-dot ${cls}" data-action="jump-q" data-target="exam-q-${idx}">${idx + 1}</button>`;
        }).join("")}
      </div>

      ${ex.questions.map((q, idx) => {
        const picked = ui.examAnswers[q.id];
        const ok = isResult && picked === q.ans;
        let passageHtml = "";
        if (q.passage && q.passage !== lastPassage) {
          lastPassage = q.passage;
          passageHtml = `<div class="pastel-box pastel-sky" style="margin-top:10px;"><div class="pastel-title">Đoạn văn đọc hiểu</div><p style="margin:0;">${escHtml(q.passage)}</p></div>`;
        }
        return `
          ${passageHtml}
          <div id="exam-q-${idx}" class="q-card ${isResult ? (ok ? "correct" : "wrong") : ""}">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:8px;">
              <span class="eyebrow num-font">Câu ${idx + 1}</span>
              <span class="badge badge-sky" style="font-size:0.68rem;">${escHtml(q.skill)}</span>
            </div>
            <p class="q-stem">${escHtml(q.q)}${q.stemHtml ? `<br><span style="display:inline-block;margin-top:4px;font-weight:500;">${q.stemHtml}</span>` : ""}</p>
            <div class="opt-list">
              ${q.options.map((op, oi) => {
                let cls = "";
                if (isResult) {
                  if (oi === q.ans) cls = "is-correct";
                  else if (picked === oi) cls = "is-wrong";
                } else if (picked === oi) cls = "selected";
                return `<button type="button" class="opt-btn ${cls}" ${isResult ? "disabled" : ""} data-action="pick-exam" data-qid="${q.id}" data-oi="${oi}"><span class="opt-letter">${String.fromCharCode(65 + oi)}.</span><span>${escHtml(op)}</span></button>`;
              }).join("")}
            </div>
            ${isResult ? `<div class="q-feedback"><strong>${ok ? "✓ Đúng!" : "✕ Đáp án đúng: " + String.fromCharCode(65 + q.ans) + ". " + escHtml(q.options[q.ans])}</strong> — ${escHtml(q.explain)}</div>` : ""}
          </div>
        `;
      }).join("")}
    `;
  }

  /* ==================== PAGE: NOTEBOOK ==================== */
  function renderNotebook() {
    const reviewVocab = [];
    for (const u of DATA.units) {
      for (const v of (u.vocab || [])) {
        if (state.vocabStatus[v.id] === "review") reviewVocab.push({ unitId: u.id, v });
      }
    }

    return `
      <section class="hero-card" style="padding:24px 28px;">
        <div class="hero-copy">
          <span class="eyebrow">Ôn trúng chỗ yếu</span>
          <h1 style="font-size:clamp(1.5rem,2.6vw,2rem);">Sổ Tay Ôn Lại</h1>
          <p style="margin-bottom:0;">Tự động gom mọi <strong>câu từng làm sai</strong> (từ Looking Back, Sách Bài Tập A–E và 4 Đề thi) cùng danh sách <strong>từ vựng cần ôn lại</strong>.</p>
        </div>
        ${window.getMascotSvg("bunny", "mascot-hero")}
      </section>

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
          <h2 style="font-size:1.3rem;">Từ vựng đánh dấu "Cần ôn lại" (${reviewVocab.length})</h2>
        </div>
        ${reviewVocab.length === 0 ? `<div class="card-soft empty-state">Tuyệt vời! Hiện chưa có từ nào bị đánh dấu cần ôn lại.</div>` : `
          <div class="table-wrap">
            <table>
              <thead><tr><th>Unit</th><th>Từ vựng</th><th>IPA</th><th>Nghĩa tiếng Việt</th><th>Thao tác</th></tr></thead>
              <tbody>
                ${reviewVocab.map(({ unitId, v }) => `
                  <tr>
                    <td><span class="badge badge-sky num-font">U${unitId}</span></td>
                    <td><strong>${escHtml(v.word)}</strong></td>
                    <td class="ipa-text">${escHtml(v.ipa)}</td>
                    <td>${escHtml(v.meaning)}</td>
                    <td style="display:flex;gap:6px;flex-wrap:wrap;">
                      <button type="button" class="speak-btn" data-action="speak" data-speak="${escAttr(v.word)}">🔊 Nghe</button>
                      <button type="button" class="btn-gold btn-sm" data-action="mark-known-nb" data-vid="${v.id}">✓ Đã thuộc</button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        `}
      </div>

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
          <h2 style="font-size:1.3rem;">Câu làm sai cần xem lại (${state.mistakes.length})</h2>
          ${state.mistakes.length ? `<button type="button" class="btn-secondary btn-sm" data-action="clear-all-mistakes">Xóa toàn bộ sổ lỗi</button>` : ""}
        </div>
        ${state.mistakes.length === 0 ? `<div class="card-soft empty-state">Sổ lỗi đang trống sạch! Khi em làm bài tập hoặc đề thi có câu sai, hệ thống sẽ tự động gom về đây để ôn lại.</div>` : `
          ${state.mistakes.map((m) => `
            <div class="card-soft" style="margin-bottom:10px;border-left:4px solid var(--rose-ink);">
              <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                <span class="badge badge-rose">${escHtml(m.source)}</span>
                <button type="button" class="btn-secondary btn-sm" data-action="remove-mistake" data-mid="${escAttr(m.id)}">✓ Đã hiểu, xóa khỏi sổ</button>
              </div>
              <div style="font-weight:600;">${escHtml(m.q)}</div>
              <div style="font-size:0.86rem;margin-top:4px;">
                <span style="color:var(--rose-ink);">Em chọn: ${escHtml(m.userAnswer || "(bỏ trống)")}</span> •
                <span style="color:var(--mint-ink);font-weight:700;">Đáp án chuẩn: ${escHtml(m.correctAnswer)}</span>
              </div>
              <div style="font-size:0.84rem;color:var(--text-muted);margin-top:4px;">${escHtml(m.explain)}</div>
            </div>
          `).join("")}
        `}
      </div>
    `;
  }

  /* ==================== GRADING ACTIONS ==================== */
  function checkLookingBack(u) {
    const draft = ui.lbDraft[u.id] || {};
    let score = 0;
    const qs = u.lookingBack.questions || [];
    for (const q of qs) {
      const val = draft[q.id];
      const ok = q.type === "mcq" ? val === q.ans : isAcceptedAnswer(val, q.answers, q.starter);
      if (ok) {
        score += 1;
        clearMistake(q.id);
      } else {
        recordMistake({
          id: q.id,
          source: `Looking Back • Unit ${u.id}`,
          q: q.q + (q.original ? ` (${q.original})` : ""),
          userAnswer: q.type === "mcq" ? (val != null ? q.options[val] : "") : (val || ""),
          correctAnswer: q.type === "mcq" ? q.options[q.ans] : q.displayAnswer,
          explain: q.explain,
          unitId: u.id
        });
      }
    }
    ui.lbChecked[u.id] = true;
    state.lookingBackRes[u.id] = { score, total: qs.length };
    saveState();
    render();
    showToast("puppy", `Điểm Looking Back: ${score}/${qs.length}`, score >= Math.ceil(qs.length * 0.7) ? randomPraise() : "Đừng ngại nhé, các câu chưa đúng đã lưu sẵn trong Sổ tay ôn lại!");
  }

  function checkWorkbook(u) {
    const wb = u.workbook;
    const draft = ui.wbDraft[u.id] || {};
    let score = 0;
    let total = 0;

    const handleMcq = (q, partLabel) => {
      total += 1;
      const val = draft[q.id];
      if (val === q.ans) { score += 1; clearMistake(q.id); }
      else recordMistake({ id: q.id, source: `SBT ${partLabel} • Unit ${u.id}`, q: q.q, userAnswer: val != null ? q.options[val] : "", correctAnswer: q.options[q.ans], explain: q.explain, unitId: u.id });
    };

    wb.partA.forEach((q) => handleMcq(q, "Phần A"));
    wb.partB_wordForm.forEach((q) => {
      total += 1;
      const val = draft[q.id] || "";
      if (isAcceptedAnswer(val, q.answers)) { score += 1; clearMistake(q.id); }
      else recordMistake({ id: q.id, source: `SBT B Word Form • Unit ${u.id}`, q: `${q.sentenceBefore} ___ ${q.sentenceAfter} (${q.rootWord})`, userAnswer: val, correctAnswer: q.displayAnswer, explain: q.explain, unitId: u.id });
    });
    wb.partB_errorId.forEach((q) => handleMcq(q, "Phần B Lỗi sai"));
    wb.partC_speaking.forEach((q) => handleMcq(q, "Phần C"));
    wb.partD_cloze.blanks.forEach((b) => {
      total += 1;
      const qid = `u${u.id}_wd${b.num}`;
      const val = draft[qid];
      if (String(val) === String(b.ans)) { score += 1; clearMistake(qid); }
      else recordMistake({ id: qid, source: `SBT D Đục lỗ • Unit ${u.id}`, q: `${wb.partD_cloze.title} — chỗ trống (${b.num})`, userAnswer: val !== "" && val != null ? b.options[Number(val)] : "", correctAnswer: b.options[b.ans], explain: b.explain, unitId: u.id });
    });
    wb.partE_writing.forEach((q) => {
      total += 1;
      const val = draft[q.id] || "";
      if (isAcceptedAnswer(val, q.answers, q.starter)) { score += 1; clearMistake(q.id); }
      else recordMistake({ id: q.id, source: `SBT E Viết lại • Unit ${u.id}`, q: `${q.original} → ${q.starter}...`, userAnswer: val, correctAnswer: q.displayAnswer, explain: q.explain, unitId: u.id });
    });

    ui.wbChecked[u.id] = true;
    state.workbookRes[u.id] = { score, total };
    saveState();
    render();
    showToast("puppy", `Điểm Sách Bài Tập A–E: ${score}/${total}`, score >= Math.ceil(total * 0.7) ? randomPraise() : "Cố thêm chút nữa! Xem giải thích và ôn lại ở Sổ tay nhé.");
  }

  function submitExam() {
    const ex = DATA.exams.find((x) => x.id === ui.activeExamId);
    if (!ex) return;
    if (ui.examTimerHandle) { clearInterval(ui.examTimerHandle); ui.examTimerHandle = null; }
    let correct = 0;
    const skillStats = {};
    for (const q of ex.questions) {
      if (!skillStats[q.skill]) skillStats[q.skill] = { correct: 0, total: 0 };
      skillStats[q.skill].total += 1;
      const picked = ui.examAnswers[q.id];
      if (picked === q.ans) {
        correct += 1;
        skillStats[q.skill].correct += 1;
        clearMistake(q.id);
      } else {
        recordMistake({
          id: q.id,
          source: ex.title,
          q: q.q,
          userAnswer: picked != null ? q.options[picked] : "",
          correctAnswer: q.options[q.ans],
          explain: q.explain,
          unitId: null
        });
      }
    }
    const score10 = Math.round((correct / Math.max(1, ex.questions.length)) * 100) / 10;
    const result = { score10, correct, total: ex.questions.length, skillStats, date: new Date().toISOString().slice(0, 10) };
    ui.examResult = result;
    ui.examPhase = "result";
    const prev = state.examScores[ex.id];
    if (!prev || score10 >= prev.score10) {
      state.examScores[ex.id] = result;
    }
    saveState();
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast("puppy", `Nộp bài thành công: ${score10}/10`, score10 >= 7 ? randomPraise() : "Đã tự động lưu các câu sai vào Sổ tay để em ôn lại thật chắc!");
  }

  /* ==================== GLOBAL EVENT DELEGATION ==================== */
  document.addEventListener("click", function (ev) {
    const kwPop = document.getElementById("kw-popover");
    if (kwPop && !kwPop.hidden && !ev.target.closest("#kw-popover") && !ev.target.closest(".kw-btn")) {
      closeKwPopover();
    }
    const sBox = document.getElementById("search-results");
    if (sBox && !sBox.hidden && !ev.target.closest(".search-wrap")) {
      sBox.hidden = true;
    }

    const btn = ev.target.closest("[data-action]");
    if (!btn) return;
    const act = btn.getAttribute("data-action");

    if (act === "nav") { gotoPage(btn.getAttribute("data-page")); }
    else if (act === "open-sidebar") { openSidebar(); }
    else if (act === "close-sidebar") { closeSidebar(); }
    else if (act === "open-unit") { openUnit(btn.getAttribute("data-unit"), btn.getAttribute("data-tab") || 1); }
    else if (act === "search-go-unit") {
      document.getElementById("search-results").hidden = true;
      openUnit(btn.getAttribute("data-unit"), btn.getAttribute("data-tab") || 1);
    }
    else if (act === "search-go-verb") {
      document.getElementById("search-results").hidden = true;
      ui.foundationTab = "verbs";
      ui.verbQuery = btn.getAttribute("data-verb") || "";
      gotoPage("foundation");
    }
    else if (act === "toggle-voice") {
      state.voice = state.voice === "en-US" ? "en-GB" : "en-US";
      applyPrefs();
      saveState();
      showToast("owl", "Đổi giọng đọc", state.voice === "en-GB" ? "Đã chuyển sang giọng Anh-Anh (en-GB)." : "Đã chuyển sang giọng Anh-Mỹ (en-US).");
    }
    else if (act === "toggle-font") {
      state.fontPair = state.fontPair === "editorial" ? "classic" : "editorial";
      applyPrefs();
      saveState();
    }
    else if (act === "font-inc") {
      state.fontSize = Math.min(20, state.fontSize + 1);
      applyPrefs();
      saveState();
    }
    else if (act === "font-dec") {
      state.fontSize = Math.max(14, state.fontSize - 1);
      applyPrefs();
      saveState();
    }
    else if (act === "toggle-theme") {
      state.theme = state.theme === "dark" ? "light" : "dark";
      applyPrefs();
      saveState();
    }
    else if (act === "print-page") { window.print(); }
    else if (act === "speak") {
      ev.stopPropagation();
      const targetSel = btn.getAttribute("data-speak-target");
      let targetEl = null;
      if (targetSel) {
        const host = btn.closest(".flashcard-face") || document;
        targetEl = host.querySelector(targetSel);
      } else {
        targetEl = btn.closest("[data-speak-scope]") || btn;
      }
      speakText(btn.getAttribute("data-speak"), Number(btn.getAttribute("data-rate") || 1.0), null, targetEl);
    }
    else if (act === "speak-verb") {
      ev.stopPropagation();
      const row = btn.closest("tr[data-verb-row]");
      const items = [btn.getAttribute("data-v1"), btn.getAttribute("data-v2"), btn.getAttribute("data-v3")];
      const cells = row ? [row.querySelector(".verb-c1"), row.querySelector(".verb-c2"), row.querySelector(".verb-c3")] : [btn, btn, btn];
      speakSequence(items, 0.82, null, null, "verb", cells);
    }
    else if (act === "stop-speech") { stopSpeech(); }
    else if (act === "show-kw") { openKwPopover(btn); }
    else if (act === "ftab") {
      ui.foundationTab = btn.getAttribute("data-ftab");
      render();
    }
    else if (act === "unit-tab") {
      stopSpeech();
      ui.unitTab = Number(btn.getAttribute("data-tab"));
      markTabVisited(ui.unitId, ui.unitTab);
      render();
    }
    else if (act === "vmode") {
      ui.vocabMode = btn.getAttribute("data-mode");
      render();
    }
    else if (act === "vfilter") {
      ui.vocabFilter = btn.getAttribute("data-filter");
      ui.fcIndex = 0;
      ui.fcFlipped = false;
      render();
    }
    else if (act === "flip-card") {
      if (ev.target.closest(".speak-btn")) return;
      ui.fcFlipped = !ui.fcFlipped;
      const inner = document.querySelector(".flashcard-inner");
      if (inner) inner.classList.toggle("flipped", ui.fcFlipped);
    }
    else if (act === "fc-next") {
      const list = getFilteredVocab(getCurrentUnit());
      if (list.length) { ui.fcIndex = (ui.fcIndex + 1) % list.length; ui.fcFlipped = false; render(); }
    }
    else if (act === "fc-prev") {
      const list = getFilteredVocab(getCurrentUnit());
      if (list.length) { ui.fcIndex = (ui.fcIndex - 1 + list.length) % list.length; ui.fcFlipped = false; render(); }
    }
    else if (act === "fc-mark") {
      const vid = btn.getAttribute("data-vid");
      const status = btn.getAttribute("data-status");
      state.vocabStatus[vid] = status;
      saveState();
      if (status === "known") showToast("fox", "Cáo Cam vỗ tay!", randomPraise());
      else showToast("fox", "Đã ghi vào Sổ tay", "Từ này đã được đưa vào Sổ tay ôn lại để em gặp lại sớm nhé.");
      const list = getFilteredVocab(getCurrentUnit());
      if (list.length && ui.fcIndex < list.length - 1) ui.fcIndex += 1;
      ui.fcFlipped = false;
      render();
    }
    else if (act === "toggle-known") {
      const vid = btn.getAttribute("data-vid");
      const cur = state.vocabStatus[vid];
      state.vocabStatus[vid] = cur === "known" ? "review" : "known";
      saveState();
      render();
    }
    else if (act === "new-vocab-quiz") { buildVocabQuiz(getCurrentUnit()); render(); }
    else if (act === "pick-vq") {
      if (ui.vqChecked) return;
      ui.vqAnswers[btn.getAttribute("data-qid")] = Number(btn.getAttribute("data-oi"));
      render();
    }
    else if (act === "check-vocab-quiz") {
      ui.vqChecked = true;
      let ok = 0;
      ui.vqItems.forEach((it) => { if (ui.vqAnswers[it.id] === it.ans) ok += 1; });
      showToast("fox", `Kiểm tra nhanh: ${ok}/${ui.vqItems.length}`, ok >= 4 ? randomPraise() : "Xem lại các từ chưa nhớ và thử bộ 5 từ khác nhé!");
      render();
    }
    else if (act === "play-dialogue") {
      const u = getCurrentUnit();
      const lines = (u.dialogue?.lines || []).map((x) => x.en);
      const targets = lines.map((_, idx) => document.querySelector(`.dialogue-line[data-dline="${idx}"]`));
      speakSequence(lines, 0.92, (idx) => {
        document.querySelectorAll(".dialogue-line").forEach((el) => el.classList.remove("speaking-now"));
        const target = targets[idx];
        if (target) { target.classList.add("speaking-now"); target.scrollIntoView({ behavior: "smooth", block: "nearest" }); }
      }, null, "dialogue", targets);
    }
    else if (act === "toggle-dialogue-vi") { ui.showDialogueVi = !ui.showDialogueVi; render(); }
    else if (act === "play-reading") {
      const u = getCurrentUnit();
      const paras = (u.reading?.paragraphs || []).map((p) => stripMarkup(p.en));
      const targets = paras.map((_, idx) => document.querySelector(`.reading-para[data-rpara="${idx}"]`));
      speakSequence(paras, 0.92, (idx) => {
        const target = targets[idx];
        if (target) target.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, null, "reading", targets);
    }
    else if (act === "toggle-rvi") {
      const pi = Number(btn.getAttribute("data-pi"));
      ui.showReadingVi[pi] = !ui.showReadingVi[pi];
      render();
    }
    else if (act === "pick-read") {
      if (ui.readingChecked) return;
      ui.readingAnswers[btn.getAttribute("data-qid")] = Number(btn.getAttribute("data-oi"));
      render();
    }
    else if (act === "check-reading") {
      const u = getCurrentUnit();
      ui.readingChecked = true;
      let ok = 0;
      u.reading.questions.forEach((q) => { if (ui.readingAnswers[q.id] === q.ans) ok += 1; });
      showToast("cat", `Đọc hiểu: ${ok}/${u.reading.questions.length}`, ok >= 4 ? randomPraise() : "Em xem lại câu dẫn chứng nguyên văn ngay dưới mỗi câu nhé!");
      render();
    }
    else if (act === "reset-reading") { ui.readingAnswers = {}; ui.readingChecked = false; render(); }
    else if (act === "set-speed") { ui.listenSpeed = Number(btn.getAttribute("data-speed")); render(); }
    else if (act === "toggle-transcript") { ui.showTranscript = !ui.showTranscript; render(); }
    else if (act === "play-listening") {
      const u = getCurrentUnit();
      const lines = (u.listening?.transcript || []).map((ln) => ln.en);
      const targets = lines.map((_, idx) => document.querySelector(`.listen-line[data-lline="${idx}"]`));
      speakSequence(lines, ui.listenSpeed, (idx) => {
        document.querySelectorAll(".listen-line").forEach((el) => el.classList.remove("speaking-now"));
        const target = targets[idx];
        if (target) { target.classList.add("speaking-now"); target.scrollIntoView({ behavior: "smooth", block: "nearest" }); }
      }, null, "listening", targets);
    }
    else if (act === "pick-lb") {
      if (ui.listenChecked) return;
      ui.listenB[btn.getAttribute("data-qid")] = Number(btn.getAttribute("data-oi"));
      render();
    }
    else if (act === "check-listening") {
      const u = getCurrentUnit();
      ui.listenChecked = true;
      let ok = 0;
      const total = u.listening.partA.length + u.listening.partB.length;
      u.listening.partA.forEach((q) => { if (isAcceptedAnswer(ui.listenA[q.id], q.answers)) ok += 1; });
      u.listening.partB.forEach((q) => { if (ui.listenB[q.id] === q.ans) ok += 1; });
      showToast("cat", `Điểm bài Nghe: ${ok}/${total}`, ok >= 5 ? randomPraise() : "Hãy thử nghe lại ở tốc độ 0.7x hoặc bật lời thoại để so từng từ nhé!");
      render();
    }
    else if (act === "toggle-hint") {
      const qid = btn.getAttribute("data-qid");
      ui.hintsOpen[qid] = !ui.hintsOpen[qid];
      render();
    }
    else if (act === "pick-lbk") {
      const u = getCurrentUnit();
      if (ui.lbChecked[u.id]) return;
      if (!ui.lbDraft[u.id]) ui.lbDraft[u.id] = {};
      ui.lbDraft[u.id][btn.getAttribute("data-qid")] = Number(btn.getAttribute("data-oi"));
      render();
    }
    else if (act === "check-lbk") { checkLookingBack(getCurrentUnit()); }
    else if (act === "reset-lbk") {
      const u = getCurrentUnit();
      ui.lbDraft[u.id] = {};
      ui.lbChecked[u.id] = false;
      render();
    }
    else if (act === "pick-wb") {
      const u = getCurrentUnit();
      if (ui.wbChecked[u.id]) return;
      if (!ui.wbDraft[u.id]) ui.wbDraft[u.id] = {};
      ui.wbDraft[u.id][btn.getAttribute("data-qid")] = Number(btn.getAttribute("data-oi"));
      render();
    }
    else if (act === "check-wb") { checkWorkbook(getCurrentUnit()); }
    else if (act === "reset-wb") {
      const u = getCurrentUnit();
      ui.wbDraft[u.id] = {};
      ui.wbChecked[u.id] = false;
      render();
    }
    else if (act === "start-exam-intro") {
      ui.activeExamId = btn.getAttribute("data-exam");
      ui.examPhase = "intro";
      ui.examAnswers = {};
      ui.examResult = null;
      gotoPage("exam_run");
    }
    else if (act === "begin-exam") {
      const exId = btn.getAttribute("data-exam");
      const ex = DATA.exams.find((x) => x.id === exId);
      if (!ex) return;
      ui.activeExamId = exId;
      ui.examPhase = "running";
      ui.examAnswers = {};
      ui.examResult = null;
      ui.examTimeLeft = ex.durationMinutes * 60;
      if (ui.examTimerHandle) clearInterval(ui.examTimerHandle);
      ui.examTimerHandle = setInterval(() => {
        ui.examTimeLeft -= 1;
        const el = document.getElementById("exam-timer");
        if (el) el.textContent = formatMMSS(ui.examTimeLeft);
        if (ui.examTimeLeft <= 0) submitExam();
      }, 1000);
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    else if (act === "pick-exam") {
      if (ui.examPhase !== "running") return;
      ui.examAnswers[btn.getAttribute("data-qid")] = Number(btn.getAttribute("data-oi"));
      render();
    }
    else if (act === "jump-q") {
      const target = document.getElementById(btn.getAttribute("data-target"));
      if (target) target.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    else if (act === "submit-exam") { submitExam(); }
    else if (act === "mark-known-nb") {
      state.vocabStatus[btn.getAttribute("data-vid")] = "known";
      saveState();
      showToast("fox", "Đã thuộc thêm 1 từ!", randomPraise());
      render();
    }
    else if (act === "remove-mistake") {
      clearMistake(btn.getAttribute("data-mid"));
      saveState();
      render();
    }
    else if (act === "clear-all-mistakes") {
      state.mistakes = [];
      saveState();
      render();
    }
  });

  document.addEventListener("input", function (ev) {
    if (ev.target.id === "global-search") {
      handleSearch(ev.target.value);
    } else if (ev.target.id === "verb-search-input") {
      ui.verbQuery = ev.target.value;
      const pos = ev.target.selectionStart;
      render();
      const restored = document.getElementById("verb-search-input");
      if (restored) { restored.focus(); restored.setSelectionRange(pos, pos); }
    } else if (ev.target.hasAttribute("data-listen-a")) {
      ui.listenA[ev.target.getAttribute("data-listen-a")] = ev.target.value;
    } else if (ev.target.hasAttribute("data-lbk-text")) {
      if (!ui.lbDraft[ui.unitId]) ui.lbDraft[ui.unitId] = {};
      ui.lbDraft[ui.unitId][ev.target.getAttribute("data-lbk-text")] = ev.target.value;
    } else if (ev.target.hasAttribute("data-wb-text")) {
      if (!ui.wbDraft[ui.unitId]) ui.wbDraft[ui.unitId] = {};
      ui.wbDraft[ui.unitId][ev.target.getAttribute("data-wb-text")] = ev.target.value;
    }
  });

  document.addEventListener("change", function (ev) {
    if (ev.target.id === "verb-group-select") {
      ui.verbGroup = ev.target.value;
      render();
    } else if (ev.target.hasAttribute("data-wb-cloze")) {
      if (!ui.wbDraft[ui.unitId]) ui.wbDraft[ui.unitId] = {};
      ui.wbDraft[ui.unitId][ev.target.getAttribute("data-wb-cloze")] = ev.target.value;
    }
  });

  document.addEventListener("keydown", function (ev) {
    if (ev.target.matches("input, textarea, select")) return;
    if (ui.page === "unit" && ui.unitTab === 1 && ui.vocabMode === "flashcard") {
      const list = getFilteredVocab(getCurrentUnit());
      if (!list.length) return;
      if (ev.code === "Space") {
        ev.preventDefault();
        ui.fcFlipped = !ui.fcFlipped;
        const inner = document.querySelector(".flashcard-inner");
        if (inner) inner.classList.toggle("flipped", ui.fcFlipped);
      } else if (ev.code === "ArrowRight") {
        ui.fcIndex = (ui.fcIndex + 1) % list.length;
        ui.fcFlipped = false;
        render();
      } else if (ev.code === "ArrowLeft") {
        ui.fcIndex = (ui.fcIndex - 1 + list.length) % list.length;
        ui.fcFlipped = false;
        render();
      }
    }
  });

  document.getElementById("kw-pop-close")?.addEventListener("click", closeKwPopover);
  document.getElementById("kw-pop-speak")?.addEventListener("click", function () {
    const wordEl = document.getElementById("kw-pop-word");
    speakText(this.getAttribute("data-speak"), 0.85, null, wordEl || this);
  });

  /* ==================== BOOT ==================== */
  if ("speechSynthesis" in window) {
    window.speechSynthesis.getVoices();
  }
  applyPrefs();
  updateSidebarProgress();
  render();
})();
