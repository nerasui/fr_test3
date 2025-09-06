// Pastel Multi-Quiz — v1.4
// ------------------------------------------------------------
// This file keeps the app logic. It intentionally includes
// robust comments for clarity and maintainability (and to
// match your request for a "full" version).
//
// Highlights in v1.4:
// - Centered "Create Quiz" button
// - Improved dark-mode contrast (option cards + hover)
// - All features from v1.3: history, play again, hints,
//   logout, filter-only before play, etc.
// - Inputs in light mode are visible (explicit borders).
// ------------------------------------------------------------

// ==========================
// Global In-Memory State
// ==========================
let users = {};          // { username: { password, quizzes: [id], history: [] } }
let quizzes = {};        // { id: { title, category, color, questions: [] } }
let currentUser = null;  // string username
let currentQuizId = null;
let editingQuestionIndex = null;

// A working set when playing a quiz
let filteredQuestions = [];
let currentIndex = 0;
let score = 0;
let attemptOnCurrent = 0; // 0 -> first attempt, 1 -> second attempt

// Keep last used filter to allow "play again"
let lastFilter = { topic: '', difficulty: '' };

// ==========================
/* DOM Elements */
// ==========================
const screens = {
  auth: document.getElementById('authScreen'),
  lobby: document.getElementById('lobbyScreen'),
  quizInfo: document.getElementById('quizInfoScreen'),
  manage: document.getElementById('manageQuizScreen'),
  addQ: document.getElementById('addQuestionScreen'),
  filter: document.getElementById('filterQuizScreen'),
  play: document.getElementById('playQuizScreen'),
  results: document.getElementById('resultsScreen'),
  history: document.getElementById('historyScreen'),
};

const modeSelect = document.getElementById('modeSelect');

// Auth
const loginForm   = document.getElementById('loginForm');
const signupForm  = document.getElementById('signupForm');
const loginBtn    = document.getElementById('loginBtn');
const signupBtn   = document.getElementById('signupBtn');
const showSignup  = document.getElementById('showSignup');
const showLogin   = document.getElementById('showLogin');
const loginUsername = document.getElementById('loginUsername');
const loginPassword = document.getElementById('loginPassword');
const signupUsername = document.getElementById('signupUsername');
const signupPassword = document.getElementById('signupPassword');

// Lobby
const welcomeMsg = document.getElementById('welcomeMsg');
const createQuizBtn = document.getElementById('createQuizBtn');
const quizList = document.getElementById('quizList');
const emptyState = document.getElementById('emptyState');
const viewHistoryBtn = document.getElementById('viewHistoryBtn');
const logoutBtn = document.getElementById('logoutBtn');

// Create Quiz
const quizTitle = document.getElementById('quizTitle');
const quizCategory = document.getElementById('quizCategory');
const newCategoryWrap = document.getElementById('newCategoryWrap');
const newCategoryInput = document.getElementById('newCategoryInput');
const quizColor = document.getElementById('quizColor');
const colorPreview = document.getElementById('colorPreview');
const saveQuizInfoBtn = document.getElementById('saveQuizInfoBtn');
const backToLobbyBtn = document.getElementById('backToLobbyBtn');

// Manage
const manageQuizTitle = document.getElementById('manageQuizTitle');
const manageColor = document.getElementById('manageColor');
const deleteQuizBtn = document.getElementById('deleteQuizBtn');
const addQuestionBtn = document.getElementById('addQuestionBtn');
const questionList = document.getElementById('questionList');
const backToLobbyFromManage = document.getElementById('backToLobbyFromManage');

// Add/Edit Question
const addQTitle = document.getElementById('addQTitle');
const questionText = document.getElementById('questionText');
const optionA = document.getElementById('optionA');
const optionB = document.getElementById('optionB');
const optionC = document.getElementById('optionC');
const optionD = document.getElementById('optionD');
const correctAnswer = document.getElementById('correctAnswer');
const topicInput = document.getElementById('topicInput');
const difficultyInput = document.getElementById('difficultyInput');
const hintInput = document.getElementById('hintInput');
const saveQuestionBtn = document.getElementById('saveQuestionBtn');
const backToManageBtn = document.getElementById('backToManageBtn');

// Filter
const filterTopic = document.getElementById('filterTopic');
const filterDifficulty = document.getElementById('filterDifficulty');
const startFilteredQuizBtn = document.getElementById('startFilteredQuizBtn');
const backToLobbyFromFilter = document.getElementById('backToLobbyFromFilter');

// Play
const playQuizTitle = document.getElementById('playQuizTitle');
const questionContainer = document.getElementById('questionContainer');
const hintArea = document.getElementById('hintArea');
const skipQuestionBtn = document.getElementById('skipQuestionBtn');
const viewResultsBtn = document.getElementById('viewResultsBtn');

// Results
const scoreDisplay = document.getElementById('scoreDisplay');
const playAgainBtn = document.getElementById('playAgainBtn');
const backToLobbyFromResults = document.getElementById('backToLobbyFromResults');

// History
const historyList = document.getElementById('historyList');
const backToLobbyFromHistory = document.getElementById('backToLobbyFromHistory');

// ==========================
/* Helpers */
// ==========================

/**
 * Safe screen switcher: ensures only one is visible.
 */
function showScreen(name) {
  Object.values(screens).forEach(s => s.classList.add('hidden'));
  screens[name].classList.remove('hidden');
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[name].classList.add('active');
}

/**
 * Shuffle an array (Fisher–Yates).
 */
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Current quiz getter.
 */
function currentQuiz() {
  return quizzes[currentQuizId];
}

/**
 * Local storage sync — optional but helpful between reloads
 */
function saveToStorage() {
  try {
    localStorage.setItem('mq_users', JSON.stringify(users));
    localStorage.setItem('mq_quizzes', JSON.stringify(quizzes));
    localStorage.setItem('mq_currentUser', JSON.stringify(currentUser));
  } catch (e) {
    // ignore
  }
}
function loadFromStorage() {
  try {
    users = JSON.parse(localStorage.getItem('mq_users') || '{}');
    quizzes = JSON.parse(localStorage.getItem('mq_quizzes') || '{}');
    currentUser = JSON.parse(localStorage.getItem('mq_currentUser') || 'null');
  } catch (e) {
    users = {}; quizzes = {}; currentUser = null;
  }
}

// ==========================
/* Auth Handlers */
// ==========================

showSignup.addEventListener('click', (e) => {
  e.preventDefault();
  loginForm.classList.add('hidden');
  signupForm.classList.remove('hidden');
});

showLogin.addEventListener('click', (e) => {
  e.preventDefault();
  signupForm.classList.add('hidden');
  loginForm.classList.remove('hidden');
});

signupBtn.addEventListener('click', () => {
  const u = signupUsername.value.trim();
  const p = signupPassword.value.trim();
  if (!u || !p) return alert('Please fill all fields.');
  if (users[u]) return alert('Username already taken.');

  users[u] = { password: p, quizzes: [], history: [] };
  saveToStorage();

  alert('Account created! Please log in.');
  showLogin.click();
});

loginBtn.addEventListener('click', () => {
  const u = loginUsername.value.trim();
  const p = loginPassword.value.trim();
  if (!users[u] || users[u].password !== p) return alert('Invalid credentials.');

  currentUser = u;
  saveToStorage();

  renderLobby();
  showScreen('lobby');
});

logoutBtn.addEventListener('click', () => {
  currentUser = null;
  saveToStorage();
  showScreen('auth');
});

// ==========================
/* Theme */
// ==========================
modeSelect.addEventListener('change', () => {
  document.body.className = modeSelect.value;
  // Make sure selects/option contrast correct (CSS handles via tokens).
});

// ==========================
/* Lobby */
// ==========================
function renderLobby() {
  if (!currentUser) return;

  welcomeMsg.textContent = `Welcome, ${currentUser}`;
  quizList.innerHTML = '';

  const ids = users[currentUser]?.quizzes || [];
  if (ids.length === 0) {
    emptyState.classList.remove('hidden');
  } else {
    emptyState.classList.add('hidden');
  }

  ids.forEach((id) => {
    const qz = quizzes[id];
    if (!qz) return;

    const card = document.createElement('div');
    card.className = 'quiz-card';
    card.style.borderLeftColor = qz.color;

    const title = document.createElement('h3');
    title.textContent = qz.title;

    const meta = document.createElement('p');
    meta.textContent = qz.category;

    const actions = document.createElement('div');
    actions.className = 'quiz-actions';

    const playBtn = document.createElement('button');
    playBtn.className = 'btn play';
    playBtn.textContent = 'Play';
    playBtn.onclick = () => {
      currentQuizId = id;
      setupFilterOptions();
      showScreen('filter'); // Only show questions after filters applied
    };

    const manageBtn = document.createElement('button');
    manageBtn.className = 'btn manage';
    manageBtn.textContent = 'Manage';
    manageBtn.onclick = () => {
      currentQuizId = id;
      renderManage();
      showScreen('manage');
    };

    actions.appendChild(playBtn);
    actions.appendChild(manageBtn);

    card.appendChild(title);
    card.appendChild(meta);
    card.appendChild(actions);
    quizList.appendChild(card);
  });

  saveToStorage();
}

createQuizBtn.addEventListener('click', () => {
  // reset fields
  quizTitle.value = '';
  quizCategory.value = '';
  newCategoryInput.value = '';
  newCategoryWrap.classList.add('hidden');
  quizColor.value = '#a8d8ea';
  colorPreview.style.setProperty('--swatch', '#a8d8ea');
  showScreen('quizInfo');
});

viewHistoryBtn.addEventListener('click', () => {
  renderHistory();
  showScreen('history');
});

// ==========================
/* Create Quiz */
// ==========================
quizCategory.addEventListener('change', () => {
  const isNew = quizCategory.value === 'new';
  newCategoryWrap.classList.toggle('hidden', !isNew);
});

quizColor.addEventListener('input', () => {
  colorPreview.style.setProperty('--swatch', quizColor.value);
});

saveQuizInfoBtn.addEventListener('click', () => {
  const title = quizTitle.value.trim();
  let category = quizCategory.value;
  if (category === 'new') category = newCategoryInput.value.trim();
  const color = quizColor.value;

  if (!title || !category) return alert('Please complete all fields.');

  const id = Date.now().toString();
  quizzes[id] = { title, category, color, questions: [] };
  users[currentUser].quizzes ??= [];
  users[currentUser].quizzes.push(id);

  saveToStorage();
  renderLobby();
  showScreen('lobby');
});

backToLobbyBtn.addEventListener('click', () => showScreen('lobby'));

// ==========================
/* Manage Quiz */
// ==========================
function renderManage() {
  const qz = currentQuiz();
  if (!qz) return;
  manageQuizTitle.textContent = qz.title;
  manageColor.value = qz.color;

  // Render list
  questionList.innerHTML = '';
  qz.questions.forEach((q, idx) => {
    const item = document.createElement('div');
    item.className = 'q-item';

    const title = document.createElement('div');
    title.textContent = `${idx + 1}. ${q.text}`;

    const meta = document.createElement('div');
    meta.className = 'q-meta';
    meta.textContent = `Topic: ${q.topic || '—'} • Difficulty: ${q.difficulty || '—'} • Correct: ${q.correct}`;

    const actions = document.createElement('div');
    actions.className = 'row';

    const edit = document.createElement('button');
    edit.className = 'btn';
    edit.textContent = 'Edit';
    edit.onclick = () => editQuestion(idx);

    const del = document.createElement('button');
    del.className = 'btn danger';
    del.textContent = 'Delete';
    del.onclick = () => {
      qz.questions.splice(idx, 1);
      saveToStorage();
      renderManage();
    };

    actions.appendChild(edit);
    actions.appendChild(del);

    item.appendChild(title);
    item.appendChild(meta);
    item.appendChild(actions);
    questionList.appendChild(item);
  });
}

manageColor.addEventListener('input', () => {
  const qz = currentQuiz();
  if (!qz) return;
  qz.color = manageColor.value;
  saveToStorage();
  renderLobby(); // update cards immediately
});

deleteQuizBtn.addEventListener('click', () => {
  if (!confirm('Delete this quiz?')) return;
  const qids = users[currentUser].quizzes;
  users[currentUser].quizzes = qids.filter(id => id !== currentQuizId);
  delete quizzes[currentQuizId];
  currentQuizId = null;
  saveToStorage();
  renderLobby();
  showScreen('lobby');
});

addQuestionBtn.addEventListener('click', () => {
  editingQuestionIndex = null;
  clearQuestionForm();
  addQTitle.textContent = 'Add Question';
  showScreen('addQ');
});

backToLobbyFromManage.addEventListener('click', () => {
  showScreen('lobby');
});

// ==========================
/* Add / Edit Question */
// ==========================
function clearQuestionForm() {
  questionText.value = '';
  optionA.value = '';
  optionB.value = '';
  optionC.value = '';
  optionD.value = '';
  correctAnswer.value = '';
  topicInput.value = '';
  difficultyInput.value = '';
  hintInput.value = '';
}

function editQuestion(idx) {
  const q = currentQuiz().questions[idx];
  editingQuestionIndex = idx;
  addQTitle.textContent = 'Edit Question';
  questionText.value = q.text;
  optionA.value = q.options.A;
  optionB.value = q.options.B;
  optionC.value = q.options.C;
  optionD.value = q.options.D;
  correctAnswer.value = q.correct;
  topicInput.value = q.topic || '';
  difficultyInput.value = q.difficulty || '';
  hintInput.value = q.hint || '';
  showScreen('addQ');
}

saveQuestionBtn.addEventListener('click', () => {
  const text = questionText.value.trim();
  const A = optionA.value.trim();
  const B = optionB.value.trim();
  const C = optionC.value.trim();
  const D = optionD.value.trim();
  const correct = correctAnswer.value;
  const topic = topicInput.value.trim();
  const difficulty = difficultyInput.value;
  const hint = hintInput.value.trim();

  if (!text || !A || !B || !C || !D || !correct || !difficulty) {
    return alert('Please fill out question, options, correct answer, and difficulty.');
  }

  const qObj = {
    text,
    options: { A, B, C, D },
    correct,
    topic,
    difficulty,
    hint
  };

  const qz = currentQuiz();
  if (editingQuestionIndex !== null) {
    qz.questions[editingQuestionIndex] = qObj;
  } else {
    qz.questions.push(qObj);
  }

  saveToStorage();
  renderManage();
  showScreen('manage');
});

backToManageBtn.addEventListener('click', () => showScreen('manage'));

// ==========================
/* Filter Quiz */
// ==========================
function setupFilterOptions() {
  const qz = currentQuiz();
  if (!qz) return;
  // Build topic list from question topics
  const topics = Array.from(new Set(qz.questions.map(q => q.topic).filter(Boolean))).sort();

  filterTopic.innerHTML = `<option value="">All Topics</option>`;
  topics.forEach(t => {
    const opt = document.createElement('option');
    opt.value = t;
    opt.textContent = t;
    filterTopic.appendChild(opt);
  });

  // reset difficulty
  filterDifficulty.value = '';
}

startFilteredQuizBtn.addEventListener('click', () => {
  const t = filterTopic.value;
  const d = filterDifficulty.value;

  const pool = currentQuiz().questions.filter(q => {
    const tOk = !t || q.topic === t;
    const dOk = !d || q.difficulty === d;
    return tOk && dOk;
  });

  if (pool.length === 0) {
    alert('No questions match the selected filters.');
    return;
  }

  filteredQuestions = shuffle([...pool]);
  currentIndex = 0;
  score = 0;
  attemptOnCurrent = 0;
  lastFilter = { topic: t, difficulty: d };

  // Prepare play UI
  hintArea.textContent = '';
  hintArea.classList.add('hidden');
  playQuizTitle.textContent = currentQuiz().title;
  viewResultsBtn.classList.add('hidden');
  skipQuestionBtn.classList.remove('hidden');

  showScreen('play');
  renderPlayQuestion();
});

backToLobbyFromFilter.addEventListener('click', () => showScreen('lobby'));

// ==========================
/* Play Quiz */
// ==========================
function renderPlayQuestion() {
  questionContainer.innerHTML = '';
  hintArea.textContent = '';
  hintArea.classList.add('hidden');

  // If already answered all, show "View Results"
  if (currentIndex >= filteredQuestions.length) {
    questionContainer.innerHTML = `<p class="center muted">All questions answered.</p>`;
    skipQuestionBtn.classList.add('hidden');
    viewResultsBtn.classList.remove('hidden');
    return;
  }

  const q = filteredQuestions[currentIndex];
  attemptOnCurrent = 0; // reset for this question

  // Question block
  const qEl = document.createElement('div');
  qEl.className = 'q-item';

  const qText = document.createElement('div');
  qText.innerHTML = `<strong>Q${currentIndex + 1}:</strong> ${q.text}`;

  const qMeta = document.createElement('div');
  qMeta.className = 'q-meta';
  qMeta.textContent = `Topic: ${q.topic || '—'} • Difficulty: ${q.difficulty}`;

  qEl.appendChild(qText);
  qEl.appendChild(qMeta);
  questionContainer.appendChild(qEl);

  // Option buttons
  ['A', 'B', 'C', 'D'].forEach(letter => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    btn.textContent = `${letter}. ${q.options[letter]}`;

    btn.onclick = () => handleOptionClick(btn, letter, q);
    questionContainer.appendChild(btn);
  });

  // Ensure correct buttons toggled
  skipQuestionBtn.classList.toggle('hidden', currentIndex >= filteredQuestions.length);
  viewResultsBtn.classList.add('hidden');
}

// Core option-click logic with hint system
function handleOptionClick(btn, letter, q) {
  // If already disabled (after resolved), ignore
  if (btn.disabled) return;

  const isCorrect = (letter === q.correct);

  if (isCorrect) {
    btn.classList.add('correct');
    score++;
    // Disable all options before moving on
    disableAllOptions();

    // Move to next after short pause
    setTimeout(() => {
      currentIndex++;
      maybeToggleResults();
      renderPlayQuestion();
    }, 700);

  } else {
    // Wrong attempt
    btn.classList.add('wrong');

    if (attemptOnCurrent === 0) {
      // First wrong attempt: show hint (if any), but allow another try
      attemptOnCurrent = 1;
      if (q.hint) {
        hintArea.textContent = `Hint: ${q.hint}`;
        hintArea.classList.remove('hidden');
      } else {
        hintArea.textContent = 'Try again!';
        hintArea.classList.remove('hidden');
      }
      // Disable only this incorrect option; others remain clickable
      btn.disabled = true;
    } else {
      // Second wrong attempt: reveal correct, lock, then move on
      revealCorrect(q.correct);
      disableAllOptions();

      setTimeout(() => {
        currentIndex++;
        maybeToggleResults();
        renderPlayQuestion();
      }, 900);
    }
  }
}

// Helpers for option interactions
function disableAllOptions() {
  [...questionContainer.querySelectorAll('.option-btn')].forEach(b => b.disabled = true);
}
function revealCorrect(correctLetter) {
  [...questionContainer.querySelectorAll('.option-btn')].forEach(b => {
    if (b.textContent.startsWith(correctLetter + '.')) b.classList.add('correct');
  });
}

function maybeToggleResults() {
  if (currentIndex >= filteredQuestions.length) {
    skipQuestionBtn.classList.add('hidden');
    viewResultsBtn.classList.remove('hidden');
  }
}

// Skip logic — reveal answer but no score
skipQuestionBtn.addEventListener('click', () => {
  const q = filteredQuestions[currentIndex];
  const btns = [...questionContainer.querySelectorAll('.option-btn')];
  btns.forEach(b => {
    if (b.textContent.startsWith(q.correct + '.')) b.classList.add('correct');
    b.disabled = true;
  });

  setTimeout(() => {
    currentIndex++;
    maybeToggleResults();
    renderPlayQuestion();
  }, 800);
});

// View results
viewResultsBtn.addEventListener('click', () => {
  const total = filteredQuestions.length;
  scoreDisplay.textContent = `You scored ${score} out of ${total}`;

  // Record history
  const qz = currentQuiz();
  const entry = {
    when: new Date().toISOString(),
    quizId: currentQuizId,
    quizTitle: qz?.title || '(deleted quiz)',
    total,
    score,
    filter: { ...lastFilter }
  };
  (users[currentUser].history ??= []).unshift(entry);
  saveToStorage();

  showScreen('results');
});

// Play again with same filters
playAgainBtn.addEventListener('click', () => {
  if (!currentQuizId) return;
  // Rebuild filtered pool
  const qz = currentQuiz();
  const { topic, difficulty } = lastFilter;
  const pool = qz.questions.filter(q => {
    const tOk = !topic || q.topic === topic;
    const dOk = !difficulty || q.difficulty === difficulty;
    return tOk && dOk;
  });
  filteredQuestions = shuffle([...pool]);
  currentIndex = 0;
  score = 0;
  attemptOnCurrent = 0;

  hintArea.textContent = '';
  hintArea.classList.add('hidden');
  playQuizTitle.textContent = qz.title;
  viewResultsBtn.classList.add('hidden');
  skipQuestionBtn.classList.remove('hidden');

  showScreen('play');
  renderPlayQuestion();
});

// Back to lobby from results
backToLobbyFromResults.addEventListener('click', () => {
  showScreen('lobby');
});

// ==========================
/* History */
// ==========================
function renderHistory() {
  historyList.innerHTML = '';
  const entries = users[currentUser]?.history || [];

  if (entries.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = 'No quiz plays yet.';
    historyList.appendChild(empty);
    return;
  }

  entries.forEach((e, idx) => {
    const row = document.createElement('div');
    row.className = 'q-item';

    const title = document.createElement('div');
    const dt = new Date(e.when);
    const subtitle = ` • ${dt.toLocaleString()} • ${e.score}/${e.total}`;
    title.innerHTML = `<strong>${e.quizTitle}</strong>${subtitle}`;

    const meta = document.createElement('div');
    meta.className = 'q-meta';
    const f = e.filter || {};
    const fTxt = `Filters — Topic: ${f.topic || 'All'} • Difficulty: ${f.difficulty || 'All'}`;
    meta.textContent = fTxt;

    row.appendChild(title);
    row.appendChild(meta);
    historyList.appendChild(row);
  });
}

backToLobbyFromHistory.addEventListener('click', () => {
  showScreen('lobby');
});

// ==========================
/* Global Nav Shortcut */
// ==========================
document.getElementById('backToLobbyBtn').addEventListener('click', () => showScreen('lobby'));

// ==========================
/* Init */
// ==========================
(function init() {
  loadFromStorage();

  // Session restore shortcut: if a user exists, show lobby
  if (currentUser) {
    renderLobby();
    showScreen('lobby');
  } else {
    document.body.className = 'light';
    showScreen('auth');
  }
})();
