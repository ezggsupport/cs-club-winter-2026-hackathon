const KEYS = {
  tasks: "motiva:Tasks",
  points: "motiva:Points",
  freeTime: "motiva:FreeTime",
  dailyReward: "motiva:DailyReward",
  streak: "motiva:Streak",
  settings: "motiva:Settings"
};

const MOTIVATIONS = [
  "Start small. Finish strong.",
  "One focused step is all it takes.",
  "Future you is already grateful.",
  "Make progress, not perfection.",
  "You can do hard things.",
  "This task is no match for your momentum."
];

const SPIN_TASKS = [
  "Clean my desk",
  "Take a 15-minute walk",
  "Read 10 pages",
  "Review my class notes",
  "Practice flash cards for 20 minutes",
  "Organize my school materials",
  "Wash the dishes",
  "Prepare clothes for tomorrow"
];

const SAMPLE_STRUCTURED_DATA = {
  summary: "Spanish project",
  details: "Complete the task and prepare it for submission.",
  difficulty: "Medium",
  estimatedMinutes: 45,
  points: 45,
  motivation: "Life's too short. Don't waste it ."
};

function read(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function seedData() {
  if (!localStorage.getItem(KEYS.tasks)) {
    write(KEYS.tasks, []);
  }
  const tasks = getTasks();
  const pendingTasks = tasks.filter(task => task.status !== "completed");
  if (pendingTasks.length !== tasks.length) write(KEYS.tasks, pendingTasks);
  if (!localStorage.getItem(KEYS.points)) write(KEYS.points, 25);
  if (!localStorage.getItem(KEYS.freeTime)) write(KEYS.freeTime, 0);
  if (!localStorage.getItem(KEYS.streak)) write(KEYS.streak, 0);
  if (!localStorage.getItem(KEYS.settings)) {
    write(KEYS.settings, { sound: true });
  }
  awardDailyPoints();
}

function awardDailyPoints() {
  const today = new Date().toISOString().slice(0, 10);
  const daily = read(KEYS.dailyReward, { date: null, claimed: false });
  if (daily.date === today && daily.claimed) return;

  let streak = read(KEYS.streak, 0);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = yesterday.toISOString().slice(0, 10);

  if (daily.date === yesterdayKey) streak += 1;
  else streak = 1;

  const points = read(KEYS.points, 0);
  write(KEYS.points, points + 10);
  write(KEYS.streak, streak);
  write(KEYS.dailyReward, { date: today, claimed: true });
  announce("Daily 10 points added");
}

function getTasks() { return read(KEYS.tasks, []); }
function getPoints() { return read(KEYS.points, 0); }
function getFreeTime() { return read(KEYS.freeTime, 0); }

function saveTask(task) {
  const tasks = getTasks();
  tasks.unshift(task);
  write(KEYS.tasks, tasks);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatDeadline(deadline) {
  if (!deadline) return "No deadline";
  const date = new Date(`${deadline}T23:59:59`);
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function taskStatus(task) {
  if (task.status === "completed") return "Completed";
  if (!task.deadline) return "Any time";
  const due = new Date(`${task.deadline}T23:59:59`);
  if (due < new Date()) return "Overdue";
  return formatDeadline(task.deadline);
}

function topBar() {
  return `
    <header class="topbar">
      <div class="brand"><img src="favicon.ico" alt="">Motiva</div>
      <div class="balances" aria-label="Balances">
        <div class="balance gold"><i data-lucide="star" aria-hidden="true"></i><span id="points-value">${getPoints()}</span></div>
        <div class="balance blue"><i data-lucide="clock" aria-hidden="true"></i><span>${getFreeTime()}m</span></div>
      </div>
    </header>`;
}

function refreshIcons() {
  if (window.lucide) {
    window.lucide.createIcons({
      attrs: { "stroke-width": 2 }
    });
  }
}

function setActiveNav(route) {
  document.querySelectorAll(".nav-item").forEach(item => {
    item.classList.toggle("active", item.dataset.route === route);
  });
  document.querySelectorAll(".nav-action").forEach(item => {
    item.classList.toggle("active", item.dataset.route === route);
  });
}

function renderHome() {
  setActiveNav("home");
  const tasks = getTasks().filter(task => task.status !== "completed");
  const ordered = [...tasks].sort((a, b) => {
    if (!a.deadline) return 1;
    if (!b.deadline) return -1;
    return new Date(a.deadline) - new Date(b.deadline);
  });
  const task = ordered[0];
  const streak = read(KEYS.streak, 0);

  if (!task) {
    document.getElementById("app").innerHTML = `
      ${topBar()}
      <div class="daily-strip"><span>Daily streak</span><strong>${streak} day${streak === 1 ? "" : "s"}</strong></div>
      <section class="empty-card">
        <div class="spin-wheel" aria-hidden="true"><i data-lucide="gem"></i></div>
        <h1>Your tasks are clear</h1>
        <p>Spin for a small task and earn more free time.</p>
        <button class="button primary" id="spin-button">Spin for a task</button>
      </section>`;
    document.getElementById("spin-button").addEventListener("click", () => {
      location.hash = "spin";
    });
    refreshIcons();
    return;
  }

  document.getElementById("app").innerHTML = `
    ${topBar()}
    <div class="daily-strip"><span>Daily streak</span><strong>${streak} day${streak === 1 ? "" : "s"}</strong></div>
    <article class="task-card">
      <span class="eyebrow">Up next</span>
      <h1>${escapeHtml(task.title)}</h1>
      <div class="task-meta">
        <span class="pill ${taskStatus(task) === "Overdue" ? "danger" : ""}"><i data-lucide="clock"></i> ${taskStatus(task)}</span>
        <span class="pill"><i data-lucide="timer"></i> ${task.estimatedMinutes} min</span>
        <span class="pill points"><i data-lucide="star"></i> ${task.points} points</span>
      </div>
      <div class="card-actions">
        <button class="button primary" onclick="location.href = '#task/${encodeURIComponent(task.id)}'">Open task</button>
        <button class="button secondary" onclick="location.href = '#tasks'">View all tasks</button>
      </div>
    </article>`;
  refreshIcons();
}

function renderSpin() {
  setActiveNav("home");
  const randomTask = SPIN_TASKS[Math.floor(Math.random() * SPIN_TASKS.length)];
  const id = crypto.randomUUID();
  document.getElementById("app").innerHTML = `
    ${topBar()}
    <header class="page-header">
      <a class="icon-button" href="#home" aria-label="Back to home"><i data-lucide="chevron-left"></i></a>
      <h1>Spin for a task</h1>
      <span></span>
    </header>
    <section class="empty-card">
      <div class="spin-wheel" aria-hidden="true"><i data-lucide="sparkles"></i></div>
      <h1>${escapeHtml(randomTask)}</h1>
      <p>Small step · 15 minutes · 15 points</p>
      <div class="card-actions" style="width:100%">
        <button class="button primary" id="accept-spin">Add this task</button>
        <button class="button secondary" id="again-spin">Spin again</button>
      </div>
    </section>`;

  document.getElementById("again-spin").addEventListener("click", renderSpin);
  document.getElementById("accept-spin").addEventListener("click", () => {
    saveTask({
      id,
      title: randomTask,
      description: "A quick task selected with the Motiva task spinner.",
      deadline: "",
      difficulty: "Easy",
      estimatedMinutes: 15,
      points: 15,
      motivation: "Life is too short to waste it.",
      status: "pending",
      createdAt: new Date().toISOString()
    });
    announce("Task added");
    location.hash = "home";
  });
  refreshIcons();
}

function renderTask(id) {
  setActiveNav("home");
  const task = getTasks().find(item => item.id === id);
  if (!task) {
    location.hash = "home";
    return;
  }

  document.getElementById("app").innerHTML = `
    ${topBar()}
    <header class="page-header">
      <a class="icon-button" href="#home" aria-label="Back to home"><i data-lucide="chevron-left"></i></a>
      <h1>Task</h1>
      <span></span>
    </header>
    <div class="motivation">${escapeHtml(task.motivation || MOTIVATIONS[0])}</div>
    <section class="detail-card">
      <h2>${escapeHtml(task.title)}</h2>
      <div class="detail-row"><span>Deadline</span><strong>${taskStatus(task)}</strong></div>
      <div class="detail-row"><span>Points</span><strong><i data-lucide="star"></i> ${task.points}</strong></div>
      <div class="detail-row"><span>Difficulty</span><strong>${escapeHtml(task.difficulty)}</strong></div>
      <div class="detail-row"><span>Estimated time</span><strong>${task.estimatedMinutes} minutes</strong></div>
    </section>
    <section class="detail-card">
      <h2>Details</h2>
      <p style="margin:0;color:var(--muted);line-height:1.6">${escapeHtml(task.description || "No extra details provided.")}</p>
    </section>
    <div class="complete-bar">
      <button class="button primary" id="complete-button">Complete task</button>
    </div>`;

  document.getElementById("complete-button").addEventListener("click", () => {
    openConfirm(
      "Complete task?",
      `Mark "${task.title}" complete and earn ${task.points} points?`,
      () => completeTask(task.id)
    );
  });
  refreshIcons();
}

function completeTask(id) {
  const tasks = getTasks();
  const task = tasks.find(item => item.id === id);
  if (!task || task.status === "completed") return;

  write(KEYS.tasks, tasks.filter(item => item.id !== id));
  write(KEYS.points, getPoints() + task.points);
  announce(`Earned ${task.points} points`);
  location.hash = "home";

  setTimeout(() => {
    if (location.hash !== "#home") return;

    const confetti = document.createElement("img");
    confetti.className = "confetti-burst";
    confetti.alt = "";
    confetti.setAttribute("aria-hidden", "true");

    const credit = document.createElement("a");
    credit.className = "confetti-credit";
    credit.href = "https://commons.wikimedia.org/wiki/File:Wikipedia20_animated_Confetti.gif";
    credit.target = "_blank";
    credit.rel = "noopener noreferrer";
    credit.textContent = "Confetti: Wikimedia Deutschland, Kunal Sen & Tisha Pillai · CC BY-SA 4.0";

    const removeConfetti = () => {
      confetti.remove();
      credit.remove();
    };

    confetti.addEventListener("load", () => {
      confetti.classList.add("show");
      credit.classList.add("show");
      setTimeout(removeConfetti, 3000);
    }, { once: true });
    confetti.addEventListener("error", () => {
      removeConfetti();
      announce("Confetti animation could not be loaded");
    }, { once: true });

    document.body.append(confetti, credit);
    confetti.src = "https://upload.wikimedia.org/wikipedia/commons/f/fd/Wikipedia20_animated_Confetti.gif";
  }, 180);
}

function openConfirm(title, message, confirmAction) {
  const dialog = document.getElementById("confirm-dialog");
  document.getElementById("dialog-title").textContent = title;
  document.getElementById("dialog-message").textContent = message;
  dialog.returnValue = "";
  dialog.showModal();

  dialog.addEventListener("close", function handleClose() {
    dialog.removeEventListener("close", handleClose);
    if (dialog.returnValue === "confirm") confirmAction();
  }, { once: true });
}

function renderAdd() {
  setActiveNav("add");
  document.getElementById("app").innerHTML = `
    ${topBar()}
    <header class="page-header">
      <a class="icon-button" href="#home" aria-label="Back to home"><i data-lucide="chevron-left"></i></a>
      <h1>New task</h1>
      <span></span>
    </header>
    <form class="form" id="task-form">
      <div class="field">
        <label for="title">Task name</label>
        <input id="title" name="title" placeholder="What do you need to finish?" required>
      </div>
      <div class="field">
        <label for="description">Details</label>
        <textarea id="description" name="description" placeholder="Add any helpful details"></textarea>
      </div>
      <div class="field">
        <label for="deadline">Deadline</label>
        <input id="deadline" name="deadline" type="date">
      </div>
      <p class="form-note">Sample task details and rewards are generated after submission.</p>
      <button class="button primary" type="submit">Add task</button>
    </form>`;

  document.getElementById("task-form").addEventListener("submit", event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = form.get("title").trim();
    if (!title) return;

    const data = {
      ...SAMPLE_STRUCTURED_DATA,
      summary: title
    };

    saveTask({
      id: crypto.randomUUID(),
      title: data.summary,
      description: data.details,
      deadline: form.get("deadline"),
      difficulty: data.difficulty,
      estimatedMinutes: data.estimatedMinutes,
      points: data.points,
      motivation: data.motivation,
      status: "pending",
      createdAt: new Date().toISOString()
    });
    announce("Task added");
    location.hash = "home";
  });
  refreshIcons();
}

function renderTasks() {
  setActiveNav("home");
  const tasks = getTasks();
  document.getElementById("app").innerHTML = `
    ${topBar()}
    <header class="page-header">
      <a class="icon-button" href="#home" aria-label="Back to home"><i data-lucide="chevron-left"></i></a>
      <h1>All tasks</h1>
      <span></span>
    </header>
    ${tasks.length ? `
      <section class="task-list">
        ${tasks.map(task => `
          <a class="task-list-card ${task.status === "completed" ? "completed" : ""}" href="#task/${encodeURIComponent(task.id)}">
            <h3>${escapeHtml(task.title)} ${task.status === "completed" ? '<i data-lucide="check"></i>' : ""}</h3>
            <div class="task-meta">
              <span class="pill"><i data-lucide="clock"></i> ${taskStatus(task)}</span>
              <span class="pill points"><i data-lucide="star"></i> ${task.points}</span>
            </div>
          </a>`).join("")}
      </section>` : `
      <section class="empty-card">
        <h1>No tasks yet</h1>
        <p>Add a task or spin for one.</p>
        <a class="button primary" href="#add" style="display:grid;place-items:center">Add task</a>
      </section>`}`;
  refreshIcons();
}

function renderRewards() {
  setActiveNav("rewards");
  const points = getPoints();
  const rewards = [
    { name: "15-minute break", cost: 15, icon: "coffee", minutes: 15 },
    { name: "30-minute break", cost: 30, icon: "play", minutes: 30 },
    { name: "1-hour break", cost: 60, icon: "clock", minutes: 60 },
    { name: "2-hour break", cost: 110, icon: "sparkles", minutes: 120 }
  ];

  document.getElementById("app").innerHTML = `
    ${topBar()}
    <div class="section-title">
      <h1>Rewards</h1>
    </div>
    <div class="reward-grid">
      ${rewards.map(reward => `
        <article class="reward-card">
          <div class="reward-icon" aria-hidden="true"><i data-lucide="${reward.icon}"></i></div>
          <div>
            <h3>${reward.name}</h3>
            <p>${reward.cost} points</p>
          </div>
          <button class="redeem-button" data-cost="${reward.cost}" data-minutes="${reward.minutes}" ${points < reward.cost ? "disabled" : ""}>
            ${points < reward.cost ? `${reward.cost - points} more` : "Redeem"}
          </button>
        </article>`).join("")}
    </div>`;

  document.querySelectorAll(".redeem-button:not(:disabled)").forEach(button => {
    button.addEventListener("click", () => {
      const cost = Number(button.dataset.cost);
      const minutes = Number(button.dataset.minutes);
      openConfirm(
        "Redeem free time?",
        `Spend ${cost} points for ${minutes} minutes of free time?`,
        () => {
          write(KEYS.points, getPoints() - cost);
          write(KEYS.freeTime, getFreeTime() + minutes);
          announce("Free time redeemed");
          renderRewards();
        }
      );
    });
  });
  refreshIcons();
}

function announce(message) {
  const region = document.getElementById("live-region");
  region.textContent = "";
  setTimeout(() => { region.textContent = message; }, 20);
}

function route() {
  const hash = location.hash.replace(/^#/, "") || "home";
  if (hash === "home") renderHome();
  else if (hash === "add") renderAdd();
  else if (hash === "tasks") renderTasks();
  else if (hash === "rewards") renderRewards();
  else if (hash === "spin") renderSpin();
  else if (hash.startsWith("task/")) renderTask(decodeURIComponent(hash.slice(5)));
  else renderHome();
  refreshIcons();
}

seedData();
window.addEventListener("hashchange", route);
route();
