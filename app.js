// RBLX Scout — Browser version
// Uses a CORS proxy so it can run purely in the browser.

const VALIDATE_URL = "https://auth.roblox.com/v1/usernames/validate";
// Free public CORS proxy (can be rate-limited / unstable — for personal use)
const PROXY = "https://corsproxy.io/?";

const state = {
  checked: 0,
  available: 0,
  taken: 0,
  availableNames: [],
  isRunning: false,
};

// DOM
const $ = (sel) => document.querySelector(sel);
const usernameInput = $("#usernameInput");
const checkBtn = $("#checkBtn");
const genShortBtn = $("#genShortBtn");
const genAestheticBtn = $("#genAestheticBtn");
const clearBtn = $("#clearBtn");
const logEl = $("#log");
const availableList = $("#availableList");
const checkedCount = $("#checkedCount");
const availableCount = $("#availableCount");
const takenCount = $("#takenCount");
const statusText = $("#statusText");
const sidebarCount = $("#sidebarCount");
const copyAllBtn = $("#copyAllBtn");
const downloadBtn = $("#downloadBtn");

// ── Helpers ──────────────────────────────

function updateStats() {
  checkedCount.textContent = state.checked;
  availableCount.textContent = state.available;
  takenCount.textContent = state.taken;
  sidebarCount.textContent = state.available;
  copyAllBtn.disabled = state.available === 0;
  downloadBtn.disabled = state.available === 0;
}

function addLog(username, status, message = "") {
  const entry = document.createElement("div");
  entry.className = "log-entry";

  const statusSpan = document.createElement("span");
  statusSpan.className = `status ${status}`;
  statusSpan.textContent =
    status === "available" ? "\u2713 AVAILABLE" :
    status === "taken" ? "\u2717 taken" :
    status === "inappropriate" ? "\u26a0 filtered" :
    status === "invalid" ? "\u00b7 invalid" : "\u00b7 error";

  const nameSpan = document.createElement("span");
  nameSpan.className = "name";
  nameSpan.textContent = username;

  const msgSpan = document.createElement("span");
  msgSpan.className = "msg";
  msgSpan.textContent = message;

  entry.append(statusSpan, nameSpan, msgSpan);
  logEl.prepend(entry);
}

function addAvailable(username) {
  if (state.availableNames.includes(username)) return;

  state.availableNames.push(username);
  state.available++;

  // Remove empty message
  const empty = availableList.querySelector(".empty");
  if (empty) empty.remove();

  const item = document.createElement("div");
  item.className = "available-item";
  item.innerHTML = `
    <span>${username}</span>
    <button title="Copy">copy</button>
  `;
  item.querySelector("button").onclick = () => {
    navigator.clipboard.writeText(username);
    item.querySelector("button").textContent = "\u2713";
    setTimeout(() => (item.querySelector("button").textContent = "copy"), 1200);
  };
  availableList.prepend(item);
  updateStats();
}

function isValidFormat(username) {
  if (username.length < 3 || username.length > 20) return false;
  if (!/^[a-zA-Z0-9_]+$/.test(username)) return false;
  if (username.startsWith("_") || username.endsWith("_")) return false;
  if ((username.match(/_/g) || []).length > 1) return false;
  return true;
}

async function checkOne(username) {
  username = username.trim();
  if (!username) return;

  if (!isValidFormat(username)) {
    state.checked++;
    addLog(username, "invalid", "bad format");
    updateStats();
    return;
  }

  const payload = {
    username,
    birthday: "2005-06-15T00:00:00.000Z",
    context: "Signup",
  };

  try {
    const res = await fetch(PROXY + encodeURIComponent(VALIDATE_URL), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-requested-with": "XMLHttpRequest",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    const code = data.code;
    const message = data.message || "";

    state.checked++;

    if (code === 0) {
      addLog(username, "available", message);
      addAvailable(username);
    } else if (code === 1) {
      state.taken++;
      addLog(username, "taken", message);
    } else if (code === 2) {
      addLog(username, "inappropriate", message);
    } else {
      addLog(username, "invalid", message);
    }
  } catch (err) {
    state.checked++;
    addLog(username, "error", err.message || "network error");
  }

  updateStats();
}

async function runChecks(usernames) {
  if (state.isRunning) return;
  state.isRunning = true;
  statusText.textContent = "Checking\u2026";
  checkBtn.disabled = true;
  genShortBtn.disabled = true;
  genAestheticBtn.disabled = true;

  // Simple sequential with small delay to be nicer to the proxy + Roblox
  for (const name of usernames) {
    await checkOne(name);
    await new Promise((r) => setTimeout(r, 400));
  }

  state.isRunning = false;
  statusText.textContent = "Done";
  checkBtn.disabled = false;
  genShortBtn.disabled = false;
  genAestheticBtn.disabled = false;
}

// ── Generators ───────────────────────────

function generateShort(count = 30, length = 4) {
  const names = new Set();
  const letters = "abcdefghijklmnopqrstuvwxyz";
  while (names.size < count) {
    let name = "";
    for (let i = 0; i < length; i++) {
      name += letters[Math.floor(Math.random() * letters.length)];
    }
    names.add(name);
  }
  return [...names];
}

function generateAesthetic(count = 25) {
  const prefixes = ["xo", "luv", "soft", "baby", "angel", "moon", "star", "cry", "sad", "lov", "pix", "lil"];
  const suffixes = ["ie", "y", "x", "z", "yy", "xo", "uwu", "qt", "bb", "ly"];
  const names = new Set();
  while (names.size < count) {
    const p = prefixes[Math.floor(Math.random() * prefixes.length)];
    const s = suffixes[Math.floor(Math.random() * suffixes.length)];
    const mid = Math.random() < 0.3 ? "x" : Math.random() < 0.2 ? "_" : "";
    const name = p + mid + s;
    if (name.length >= 3 && name.length <= 12) names.add(name);
  }
  return [...names];
}

// ── Events ───────────────────────────────

checkBtn.onclick = () => {
  const raw = usernameInput.value.trim();
  if (!raw) return;
  const list = raw.split(/[\s,]+/).filter(Boolean);
  runChecks(list);
};

usernameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") checkBtn.click();
});

genShortBtn.onclick = () => {
  const names = generateShort(30, 4);
  runChecks(names);
};

genAestheticBtn.onclick = () => {
  const names = generateAesthetic(25);
  runChecks(names);
};

clearBtn.onclick = () => {
  state.checked = 0;
  state.available = 0;
  state.taken = 0;
  state.availableNames = [];
  logEl.innerHTML = "";
  availableList.innerHTML = `<p class="empty">No available names yet</p>`;
  updateStats();
  statusText.textContent = "Ready";
};

copyAllBtn.onclick = () => {
  navigator.clipboard.writeText(state.availableNames.join("\n"));
  copyAllBtn.textContent = "Copied!";
  setTimeout(() => (copyAllBtn.textContent = "Copy All"), 1500);
};

downloadBtn.onclick = () => {
  const blob = new Blob([state.availableNames.join("\n")], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "available-roblox-names.txt";
  a.click();
  URL.revokeObjectURL(url);
};

// Init
updateStats();
