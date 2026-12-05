/* ============================================================
   Flash — Formula Learning App
   Vanilla JS. Modules:
   1. Store        — data + LocalStorage persistence
   2. Helpers      — $, $$, escapeHTML, uid, toast
   3. Navigation    — pages + mobile drawer + theme
   4. Dashboard    — stats, recent, tips, streak
   5. Formulas     — CRUD, search, filter
   6. Study        — flashcard session, mastery, revision
   7. Progress     — chart, stats, reset
   ============================================================ */

"use strict";

/* ============================================================
   1. STORE — persisted state
   ============================================================ */
const STORAGE_KEY = "flash.data.v1";
const THEME_KEY = "flash.theme";

const sampleFormulas = [
  { id: uid(), name: "Quadratic Formula", formula: "x = (−b ± √(b² − 4ac)) / 2a", subject: "Mathematics", explanation: "Solves any quadratic equation ax² + bx + c = 0 for x.", mastered: false, revision: false, reviewCount: 0, createdAt: Date.now() - 86400000 * 6 },
  { id: uid(), name: "Pythagorean Theorem", formula: "a² + b² = c²", subject: "Mathematics", explanation: "In a right triangle, the square of the hypotenuse equals the sum of squares of the legs.", mastered: true, revision: false, reviewCount: 4, createdAt: Date.now() - 86400000 * 5 },
  { id: uid(), name: "Einstein's Mass–Energy", formula: "E = mc²", subject: "Physics", explanation: "Mass and energy are equivalent; a small mass holds enormous energy.", mastered: false, revision: true, reviewCount: 2, createdAt: Date.now() - 86400000 * 4 },
  { id: uid(), name: "Newton's Second Law", formula: "F = m · a", subject: "Physics", explanation: "Force equals mass times acceleration.", mastered: true, revision: false, reviewCount: 3, createdAt: Date.now() - 86400000 * 3 },
  { id: uid(), name: "Ideal Gas Law", formula: "PV = nRT", subject: "Chemistry", explanation: "Relates pressure, volume, moles and temperature of an ideal gas.", mastered: false, revision: false, reviewCount: 1, createdAt: Date.now() - 86400000 * 2 },
  { id: uid(), name: "Ohm's Law", formula: "V = I · R", subject: "Physics", explanation: "Voltage equals current times resistance.", mastered: false, revision: false, reviewCount: 0, createdAt: Date.now() - 86400000 }
];

const defaultState = () => ({
  formulas: sampleFormulas,
  reviewedTotal: 6,
  sessions: 1,
  streak: 2,
  lastStudyDay: todayKey()
});

const Store = {
  state: null,
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Basic shape validation so a corrupt payload can't break the app.
        if (Array.isArray(parsed.formulas)) {
          parsed.reviewedTotal = parsed.reviewedTotal || 0;
          parsed.sessions = parsed.sessions || 0;
          parsed.streak = parsed.streak || 0;
          this.state = parsed;
          return;
        }
      }
    } catch (e) {
      console.warn("Flash: could not read saved data, starting fresh.", e);
    }
    this.state = defaultState();
    this.save();
  },
  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {
      console.warn("Flash: could not save data.", e);
    }
  },
  get formulas() { return this.state.formulas; },
  get(id) { return this.state.formulas.find(f => f.id === id); },
  add(formula) { this.state.formulas.push(formula); this.save(); },
  update(formula) {
    const i = this.state.formulas.findIndex(f => f.id === formula.id);
    if (i > -1) { this.state.formulas[i] = formula; this.save(); }
  },
  remove(id) {
    this.state.formulas = this.state.formulas.filter(f => f.id !== id);
    this.save();
  }
};

/* ============================================================
   2. HELPERS
   ============================================================ */
function $(sel, root) { return (root || document).querySelector(sel); }
function $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

function uid() { return "f_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

function escapeHTML(str) {
  return String(str).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function todayKey(d) {
  const date = d || new Date();
  return date.getFullYear() + "-" + (date.getMonth() + 1) + "-" + date.getDate();
}

const SUBJECT_ICONS = {
  "Mathematics": "📐", "Physics": "🧲", "Chemistry": "⚗️",
  "Biology": "🧬", "Computer Science": "💻", "Other": "📚"
};
const subjectIcon = s => SUBJECT_ICONS[s] || "📚";

/* Toast notifications ---------------------------------------- */
function toast(message, type) {
  const el = document.createElement("div");
  el.className = "toast" + (type ? " " + type : "");
  el.innerHTML = (type === "error" ? "⚠️ " : type === "info" ? "ℹ️ " : "✅ ") + escapeHTML(message);
  $("#toastStack").appendChild(el);
  setTimeout(() => {
    el.classList.add("hide");
    setTimeout(() => el.remove(), 320);
  }, 2600);
}

/* ============================================================
   3. NAVIGATION + THEME
   ============================================================ */
const Pages = {
  show(name) {
    $$(".page").forEach(p => p.classList.toggle("active", p.id === "page-" + name));
    $$("[data-page]").forEach(b => b.classList.toggle("active", b.dataset.page === name));
    closeMobileNav();
    if (name === "dashboard") Dashboard.render();
    if (name === "formulas") Formulas.render();
    if (name === "study") Study.renderSetup();
    if (name === "progress") Progress.render();
  },
  init() {
    $$("[data-page]").forEach(btn =>
      btn.addEventListener("click", () => Pages.show(btn.dataset.page)));
    $$("[data-goto]").forEach(btn =>
      btn.addEventListener("click", () => Pages.show(btn.dataset.goto)));
  }
};

/* Mobile drawer ------------------------------------------------ */
function closeMobileNav() {
  $("#mobileNav").classList.remove("open");
  $("#navBackdrop").classList.remove("show");
}

/* Dark mode ----------------------------------------------------- */
const Theme = {
  init() {
    const saved = localStorage.getItem(THEME_KEY);
    const dark = saved ? saved === "dark" : false;
    this.apply(dark);
    $("#themeToggle").addEventListener("click", () => {
      const nowDark = document.documentElement.getAttribute("data-theme") !== "dark";
      this.apply(nowDark);
      localStorage.setItem(THEME_KEY, nowDark ? "dark" : "light");
    });
  },
  apply(dark) {
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    $("#themeToggleIcon").textContent = dark ? "☀️" : "🌙";
    $("#themeToggleText").textContent = dark ? "Light mode" : "Dark mode";
  }
};

/* ============================================================
   4. DASHBOARD
   ============================================================ */
const TIPS = [
  "Consistency beats intensity. A few focused minutes each day builds lasting memory.",
  "Say formulas out loud while writing them — combining senses strengthens recall.",
  "Test yourself before re-reading. Effortful recall is what cements memory.",
  "Space your reviews: revisit a formula after 1 day, 3 days, then a week.",
  "Link each formula to a small example. Meaning makes memory stick.",
  "Teach the formula to someone (or to yourself out loud). Teaching reveals gaps.",
  "Sleep after studying. Memory consolidates while you rest.",
  "Interleave subjects. Mixing Math with Physics keeps attention sharp.",
  "Struggling is good: the harder the recall, the stronger the learning.",
  "Turn your phone notifications off for 15 focused study minutes."
];

const Dashboard = {
  init() {
    $("#quickStudyBtn").addEventListener("click", () => {
      Pages.show("study");
      if (!Study.active) Study.start();
    });
    $("#newTipBtn").addEventListener("click", () => {
      $("#dailyTip").textContent = TIPS[Math.floor(Math.random() * TIPS.length)];
    });
  },

  masteredCount() { return Store.formulas.filter(f => f.mastered).length; },

  progressPercent() {
    const total = Store.formulas.length;
    return total ? Math.round(this.masteredCount() / total * 100) : 0;
  },

  render() {
    const total = Store.formulas.length;
    const mastered = this.masteredCount();
    const pct = this.progressPercent();

    // Greeting by time of day
    const hour = new Date().getHours();
    const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
    $("#welcomeTitle").textContent = greet + "! Ready to learn? ⚡";
    $("#welcomeSub").textContent = total
      ? `You have ${total} formulas saved — ${total - mastered} still waiting to be mastered.`
      : "Start by adding your first formula to the library.";

    $("#statTotal").textContent = total;
    $("#statMastered").textContent = mastered;
    $("#statStreak").textContent = Store.state.streak;
    $("#statProgress").textContent = pct + "%";

    $("#progressPill").textContent = `${mastered} / ${total}`;
    $("#dashProgressFill").style.width = pct + "%";
    $("#dashProgressText").textContent = total
      ? `You've mastered ${mastered} of ${total} formulas. ${pct >= 100 ? "All done — incredible! 🎉" : "Keep going!"}`
      : "No formulas yet. Add some from the Formula Library.";

    // Daily tip — stable per day, refreshable
    const dayIndex = Math.floor(Date.now() / 86400000) % TIPS.length;
    $("#dailyTip").textContent = TIPS[dayIndex];

    this.renderRecent();
  },

  renderRecent() {
    const list = $("#recentList");
    const recent = [...Store.formulas].sort((a, b) => b.createdAt - a.createdAt).slice(0, 4);

    if (!recent.length) {
      list.innerHTML = `<p class="muted small">Nothing here yet — add your first formula!</p>`;
      return;
    }
    list.innerHTML = recent.map(f => `
      <div class="recent-item">
        <span class="recent-icon">${subjectIcon(f.subject)}</span>
        <div>
          <p class="recent-name">${escapeHTML(f.name)}</p>
          <p class="recent-sub">${escapeHTML(f.subject)}</p>
        </div>
        <span class="spacer"></span>
        <span class="status-dot ${f.mastered ? "mastered" : "learning"}" title="${f.mastered ? "Mastered" : "Learning"}"></span>
      </div>`).join("");
  }
};

/* Streak: counted at load, incremented when a review happens on a new day */
function registerStudyActivity() {
  const today = todayKey();
  const s = Store.state;
  if (s.lastStudyDay === today) return;
  const yesterday = todayKey(new Date(Date.now() - 86400000));
  s.streak = s.lastStudyDay === yesterday ? s.streak + 1 : 1;
  s.lastStudyDay = today;
  Store.save();
}

/* ============================================================
   5. FORMULAS — CRUD, search, filter
   ============================================================ */
const Formulas = {
  filter: { q: "", subject: "all" },

  init() {
    $("#addFormulaBtn").addEventListener("click", () => Modal.openAdd());
    $("#searchInput").addEventListener("input", e => {
      this.filter.q = e.target.value.trim().toLowerCase();
      this.render();
    });
    $("#subjectFilter").addEventListener("change", e => {
      this.filter.subject = e.target.value;
      this.render();
    });
    Modal.init();
  },

  populateSubjectFilters() {
    const subjects = [...new Set(Store.formulas.map(f => f.subject))].sort();
    const opts = ['<option value="all">All subjects</option>']
      .concat(subjects.map(s => `<option value="${escapeHTML(s)}">${escapeHTML(s)}</option>`));
    $("#subjectFilter").innerHTML = opts.join("");
    if (subjects.includes(this.filter.subject) || this.filter.subject === "all") {
      $("#subjectFilter").value = this.filter.subject;
    } else {
      this.filter.subject = "all";
      $("#subjectFilter").value = "all";
    }

    const studySel = $("#studySubjectFilter");
    const prev = studySel.value;
    studySel.innerHTML = opts.join("");
    studySel.value = [...studySel.options].some(o => o.value === prev) ? prev : "all";
  },

  visible() {
    const { q, subject } = this.filter;
    return Store.formulas.filter(f => {
      const matchSubject = subject === "all" || f.subject === subject;
      const matchQ = !q ||
        f.name.toLowerCase().includes(q) ||
        f.formula.toLowerCase().includes(q) ||
        (f.explanation || "").toLowerCase().includes(q) ||
        f.subject.toLowerCase().includes(q);
      return matchSubject && matchQ;
    });
  },

  render() {
    this.populateSubjectFilters();
    const list = $("#formulaList");
    const items = this.visible();

    if (!Store.formulas.length) {
      list.innerHTML = `
        <div class="card empty-state" style="grid-column:1/-1">
          <span class="empty-icon">📐</span>
          <h3>Your library is empty</h3>
          <p>Add your first formula — name, expression, subject and a short explanation. Flash will turn it into a flashcard automatically.</p>
          <button class="btn btn-primary" id="emptyAddBtn">＋ Add your first formula</button>
        </div>`;
      $("#emptyAddBtn").addEventListener("click", () => Modal.openAdd());
      return;
    }

    if (!items.length) {
      list.innerHTML = `
        <div class="card empty-state" style="grid-column:1/-1">
          <span class="empty-icon">🔍</span>
          <h3>No matches found</h3>
          <p>Try a different search term or subject filter.</p>
        </div>`;
      return;
    }

    list.innerHTML = items.map(f => this.cardHTML(f)).join("");
    $$(".fc-edit", list).forEach(btn =>
      btn.addEventListener("click", () => Modal.openEdit(btn.dataset.id)));
    $$(".fc-delete", list).forEach(btn =>
      btn.addEventListener("click", () => Confirm.ask(
        `Delete “${Store.get(btn.dataset.id).name}”?`,
        "This formula and its progress will be permanently removed.",
        () => {
          Store.remove(btn.dataset.id);
          toast("Formula deleted");
          this.render();
          Dashboard.render();
          Progress.render();
        }
      )));
  },

  cardHTML(f) {
    const badge = f.revision
      ? `<span class="fc-badge revision">Revision</span>`
      : f.mastered
        ? `<span class="fc-badge mastered">Mastered</span>`
        : `<span class="fc-badge learning">Learning</span>`;
    return `
      <article class="formula-card">
        <div class="fc-top">
          <span class="fc-subject">${escapeHTML(f.subject)}</span>
          ${badge}
        </div>
        <h3 class="fc-name">${escapeHTML(f.name)}</h3>
        <p class="fc-formula">${escapeHTML(f.formula)}</p>
        <p class="fc-explanation">${f.explanation ? escapeHTML(f.explanation) : "No explanation added."}</p>
        <div class="fc-actions">
          <button class="icon-btn fc-edit" data-id="${f.id}" title="Edit formula" aria-label="Edit ${escapeHTML(f.name)}">✏️</button>
          <button class="icon-btn fc-delete" data-id="${f.id}" title="Delete formula" aria-label="Delete ${escapeHTML(f.name)}">🗑️</button>
        </div>
      </article>`;
  }
};

/* ============================================================
   Modal (add / edit) + Confirm dialog
   ============================================================ */
const Modal = {
  init() {
    $("#formulaForm").addEventListener("submit", e => { e.preventDefault(); this.submit(); });
    $("#modalClose").addEventListener("click", () => this.close());
    $("#modalCancel").addEventListener("click", () => this.close());
    $("#modalBackdrop").addEventListener("click", e => {
      if (e.target === $("#modalBackdrop")) this.close();
    });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape") { this.close(); Confirm.close(); }
    });
  },

  openAdd() {
    $("#modalTitle").textContent = "Add formula";
    $("#formulaForm").reset();
    $("#formulaId").value = "";
    $("#formError").hidden = true;
    this.show();
    $("#fName").focus();
  },

  openEdit(id) {
    const f = Store.get(id);
    if (!f) return;
    $("#modalTitle").textContent = "Edit formula";
    $("#formulaId").value = f.id;
    $("#fName").value = f.name;
    $("#fFormula").value = f.formula;
    $("#fSubject").value = f.subject;
    $("#fExplanation").value = f.explanation || "";
    $("#formError").hidden = true;
    this.show();
    $("#fName").focus();
  },

  show() { $("#modalBackdrop").hidden = false; },
  close() { $("#modalBackdrop").hidden = true; },

  submit() {
    const name = $("#fName").value.trim();
    const formula = $("#fFormula").value.trim();
    if (!name || !formula) {
      $("#formError").hidden = false;
      return;
    }
    $("#formError").hidden = true;

    const id = $("#formulaId").value;
    if (id) {
      const existing = Store.get(id);
      Store.update(Object.assign({}, existing, {
        name, formula,
        subject: $("#fSubject").value,
        explanation: $("#fExplanation").value.trim()
      }));
      toast("Formula updated");
    } else {
      Store.add({
        id: uid(), name, formula,
        subject: $("#fSubject").value,
        explanation: $("#fExplanation").value.trim(),
        mastered: false, revision: false, reviewCount: 0,
        createdAt: Date.now()
      });
      toast("Formula saved to your library");
    }
    this.close();
    Formulas.render();
    Dashboard.render();
    Progress.render();
  }
};

const Confirm = {
  pending: null,
  init() {
    $("#confirmCancel").addEventListener("click", () => this.close());
    $("#confirmOk").addEventListener("click", () => { this.close(); if (this.pending) this.pending(); });
  },
  ask(title, text, onOk) {
    $("#confirmTitle").textContent = title;
    $("#confirmText").textContent = text;
    this.pending = onOk;
    $("#confirmBackdrop").hidden = false;
  },
  close() {
    $("#confirmBackdrop").hidden = true;
    this.pending = null;
  }
};

/* ============================================================
   6. STUDY — flashcard session
   ============================================================ */
const Study = {
  queue: [],          // formula ids in play order
  index: 0,
  active: false,
  mode: "all",        // all | revision | mastered

  init() {
    $("#startSessionBtn").addEventListener("click", () => this.start());
    $("#shuffleBtn").addEventListener("click", () => {
      if (this.active) { this.shuffle(); toast("Cards shuffled", "info"); }
      else toast("Start a session first", "info");
    });
    $("#flipZone").addEventListener("click", () => this.flip());
    $("#revealBtn").addEventListener("click", () => this.flip());
    $("#prevBtn").addEventListener("click", () => this.go(-1));
    $("#nextBtn").addEventListener("click", () => this.go(1));
    $("#gotBtn").addEventListener("click", () => this.mark(true));
    $("#needBtn").addEventListener("click", () => this.mark(false));
    $("#reviseModeBtn").addEventListener("click", () => this.startWith("revision"));
    $("#masteredOnlyBtn").addEventListener("click", () => this.startWith("mastered"));
    $("#endSessionBtn").addEventListener("click", () => this.end());
    $("#studySubjectFilter").addEventListener("change", () => {
      if (this.active) this.startWith(this.mode); // rebuild queue with new filter
    });
  },

  renderSetup() {
    Formulas.populateSubjectFilters();
    const total = Store.formulas.length;
    const revision = Store.formulas.filter(f => f.revision && !f.mastered).length;
    $("#studySetupTitle").textContent = total ? "Ready to study?" : "No formulas yet";
    $("#studySetupText").textContent = total
      ? `You have ${total} formulas${revision ? ` and ${revision} in your revision list` : ""}. Start a session and try to recall each formula before flipping.`
      : "Add formulas in the library first — then come back and study them as flashcards.";
    $("#startSessionBtn").hidden = !total;
    $("#studySetup").hidden = false;
    $("#studySession").hidden = true;
    this.active = false;
  },

  filteredIds(mode) {
    const subject = $("#studySubjectFilter").value;
    return Store.formulas
      .filter(f => (subject === "all" || f.subject === subject))
      .filter(f => {
        if (mode === "revision") return f.revision;   // difficult formulas only
        if (mode === "mastered") return f.mastered;    // mastered formulas only
        return true;                                    // everything
      })
      .map(f => f.id);
  },

  start() { this.startWith("all"); },

  startWith(mode) {
    let ids = this.filteredIds(mode);
    if (mode === "revision") ids = ids.filter(id => { const f = Store.get(id); return f && !f.mastered; });

    if (!ids.length) {
      const msg = mode === "revision"
        ? "Nothing in your revision list — great job! 🎉"
        : mode === "mastered"
          ? "No mastered formulas yet — study first, then review them here."
          : "No formulas to study. Add some in the library first.";
      toast(msg, "info");
      return;
    }
    this.mode = mode;
    this.queue = ids;
    this.index = 0;
    this.active = true;
    $("#studySetup").hidden = true;
    $("#studySession").hidden = false;
    this.showCard();
  },

  shuffle() {
    // Fisher–Yates
    for (let i = this.queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.queue[i], this.queue[j]] = [this.queue[j], this.queue[i]];
    }
    this.index = 0;
    this.showCard();
  },

  current() { return Store.get(this.queue[this.index]); },

  showCard() {
    const f = this.current();
    if (!f) { this.end(); return; }
    $("#flashcard").classList.remove("flipped");
    // Slight delay so the flip animation doesn't fight the content swap
    setTimeout(() => {
      $("#cardName").textContent = f.name;
      $("#cardSubject").textContent = subjectIcon(f.subject) + "  " + f.subject;
      $("#cardFormula").textContent = f.formula;
      $("#cardExplanation").textContent = f.explanation || "No explanation provided — consider adding one via Edit.";
      $("#sessionTag").textContent = f.mastered ? "✅ Mastered" : f.revision ? "🔁 In revision" : "📗 Learning";
    }, 60);

    const total = this.queue.length;
    $("#sessionCounter").textContent = `${this.index + 1} / ${total}`;
    $("#sessionProgress").style.width = ((this.index + 1) / total * 100) + "%";
  },

  flip() { $("#flashcard").classList.toggle("flipped"); },

  go(step) {
    if (!this.queue.length) return;
    this.index = (this.index + step + this.queue.length) % this.queue.length;
    this.showCard();
  },

  mark(got) {
    const f = this.current();
    if (!f) return;
    const updated = Object.assign({}, f, { reviewCount: f.reviewCount + 1 });
    if (got) {
      updated.mastered = true;
      updated.revision = false;
    } else {
      updated.mastered = false;
      updated.revision = true; // difficult formulas go to revision automatically
    }
    Store.update(updated);

    Store.state.reviewedTotal += 1;
    registerStudyActivity();
    Store.save();

    toast(got ? `“${f.name}” marked as mastered! 🎉` : `“${f.name}” added to revision list`, got ? "" : "info");
    Dashboard.render();
    Progress.render();

    // Move to next card (or wrap)
    if (this.index === this.queue.length - 1) {
      this.finishSession();
    } else {
      this.go(1);
    }
  },

  finishSession() {
    Store.state.sessions += 1;
    Store.save();
    toast("Session complete — nice work! 💪");
    Progress.render();
    this.end();
  },

  end() {
    this.active = false;
    this.renderSetup();
  }
};

/* ============================================================
   7. PROGRESS — chart + stats
   ============================================================ */
const Progress = {
  init() {
    $("#resetProgressBtn").addEventListener("click", () =>
      Confirm.ask("Reset all progress?", "Mastered flags, revision list, streak and review counts will be cleared. Your formulas stay.",
        () => {
          Store.formulas.forEach(f => { f.mastered = false; f.revision = false; f.reviewCount = 0; });
          Store.state.reviewedTotal = 0;
          Store.state.sessions = 0;
          Store.state.streak = 0;
          Store.save();
          toast("Progress reset", "info");
          this.render();
          Dashboard.render();
        }));
  },

  render() {
    const total = Store.formulas.length;
    const mastered = Store.formulas.filter(f => f.mastered).length;
    const revision = Store.formulas.filter(f => f.revision).length;
    const pct = total ? Math.round(mastered / total * 100) : 0;

    $("#pTotal").textContent = total;
    $("#pMastered").textContent = mastered;
    $("#pLearning").textContent = total - mastered;
    $("#pRevision").textContent = revision;
    $("#pReviewed").textContent = Store.state.reviewedTotal;
    $("#pSessions").textContent = Store.state.sessions;
    $("#pStreak").textContent = Store.state.streak + (Store.state.streak === 1 ? " day" : " days");
    $("#pPercent").textContent = pct + "%";

    $("#legendMastered").textContent = mastered;
    $("#legendLearning").textContent = total - mastered;

    this.drawChart(mastered, total - mastered);
    this.renderSubjects();
  },

  drawChart(masteredCount, learningCount) {
    const canvas = $("#progressChart");
    const dpr = window.devicePixelRatio || 1;
    const w = 560, h = 260;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const total = masteredCount + learningCount;

    // Donut of mastered vs learning
    const cx = w * 0.32, cy = h / 2, r = 88, ring = 22;
    const colors = getComputedStyle(document.documentElement);
    const cMastered = "#22b07d";
    const cLearning = "#f59e0b";
    const track = colors.getPropertyValue("--bg-soft").trim() || "#e6e0f5";
    const textColor = colors.getPropertyValue("--text-muted").trim() || "#6f6a8a";

    ctx.lineWidth = ring;
    ctx.strokeStyle = track;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    const pct = total ? masteredCount / total : 0;
    if (total) {
      ctx.strokeStyle = cMastered;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
      ctx.stroke();
    }

    // Center label
    ctx.fillStyle = textColor;
    ctx.textAlign = "center";
    ctx.font = "700 34px 'Segoe UI', sans-serif";
    ctx.fillStyle = colors.getPropertyValue("--text").trim() || "#241f3a";
    ctx.fillText(Math.round(pct * 100) + "%", cx, cy + 4);
    ctx.font = "600 13px 'Segoe UI', sans-serif";
    ctx.fillStyle = textColor;
    ctx.fillText("MASTERED", cx, cy + 30);

    // Bar chart by mastery per subject position (simple horizontal bars, right side)
    if (total) {
      const subjects = [...new Set(Store.formulas.map(f => f.subject))].slice(0, 5);
      const bx = w * 0.58, bw = w * 0.4;
      let y = cy - (subjects.length * 40) / 2 + 10;
      subjects.forEach(subj => {
        const all = Store.formulas.filter(f => f.subject === subj);
        const m = all.filter(f => f.mastered).length;
        ctx.fillStyle = textColor;
        ctx.font = "600 12px 'Segoe UI', sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(subj.length > 16 ? subj.slice(0, 15) + "…" : subj, bx, y - 8);
        ctx.fillStyle = track;
        roundRect(ctx, bx, y, bw, 10, 5);
        ctx.fill();
        const frac = all.length ? m / all.length : 0;
        ctx.fillStyle = cMastered;
        roundRect(ctx, bx, y, Math.max(bw * frac, frac > 0 ? 10 : 0), 10, 5);
        ctx.fill();
        y += 40;
      });
    }
  },

  renderSubjects() {
    const box = $("#subjectBreakdown");
    const subjects = [...new Set(Store.formulas.map(f => f.subject))].sort();
    if (!subjects.length) {
      box.innerHTML = `<p class="muted small">Add formulas to see your subject breakdown.</p>`;
      return;
    }
    box.innerHTML = subjects.map(s => {
      const all = Store.formulas.filter(f => f.subject === s);
      const m = all.filter(f => f.mastered).length;
      const pct = Math.round(m / all.length * 100);
      return `
        <div class="sb-row">
          <div class="sb-top"><span>${subjectIcon(s)} <b>${escapeHTML(s)}</b></span><span class="muted small">${m}/${all.length} mastered</span></div>
          <div class="progress-bar slim"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>`;
    }).join("");
  }
};

function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* Redraw the chart on resize so it stays crisp */
let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if ($("#page-progress").classList.contains("active")) Progress.render();
  }, 200);
});

/* ============================================================
   BOOT
   ============================================================ */
Store.load();
Pages.init();
Theme.init();
Confirm.init();
Formulas.init();
Modal.init();
Dashboard.init();
Study.init();
Progress.init();
Dashboard.render();
Formulas.render();
Progress.render();
