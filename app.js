const VALIDATE_URL = "https://auth.roblox.com/v1/usernames/validate";

// Working free proxies
const PROXIES = [
  "https://api.allorigins.win/raw?url=",
  "https://corsproxy.org/?",
  "https://thingproxy.freeboard.io/fetch/"
];

const state = {
  checked: 0,
  available: 0,
  taken: 0,
  availableNames: [],
  isRunning: false,
};

const $ = (sel) => document.querySelector(sel);
const usernameInput = $("#usernameInput");
const checkBtn = $("#checkBtn");
const gen3Btn = $("#gen3Btn");
const gen4Btn = $("#gen4Btn");
const gen5Btn = $("#gen5Btn");
const genAestheticBtn = $("#genAestheticBtn");
const genRobloxBtn = $("#genRobloxBtn");
const clearBtn = $("#clearBtn");
const allowUnderscore = $("#allowUnderscore");
const logEl = $("#log");
const availableList = $("#availableList");
const checkedCount = $("#checkedCount");
const availableCount = $("#availableCount");
const takenCount = $("#takenCount");
const statusText = $("#statusText");
const copyAllBtn = $("#copyAllBtn");
const downloadBtn = $("#downloadBtn");

function updateStats() {
  checkedCount.textContent = state.checked;
  availableCount.textContent = state.available;
  takenCount.textContent = state.taken;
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
    status === "invalid" ? "\u00b7 invalid" :
    status === "error" ? "\u00b7 error" : "\u00b7 ???";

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

  const empty = availableList.querySelector(".empty");
  if (empty) empty.remove();

  const item = document.createElement("span");
  item.className = "available-item";
  item.innerHTML = `<span>${username}</span><button title="Copy">copy</button>`;
  item.querySelector("button").onclick = () => {
    navigator.clipboard.writeText(username);
    item.querySelector("button").textContent = "\u2713";
    setTimeout(() => (item.querySelector("button").textContent = "copy"), 1000);
  };
  availableList.appendChild(item);
  updateStats();
}

function isValidFormat(username) {
  if (username.length < 3 || username.length > 20) return false;
  if (!/^[a-zA-Z0-9_]+$/.test(username)) return false;

  if (!allowUnderscore.checked) {
    if (username.includes("_")) return false;
  } else {
    if (username.startsWith("_") || username.endsWith("_")) return false;
    if ((username.match(/_/g) || []).length > 1) return false;
  }
  return true;
}

async function fetchWithProxy(username) {
  const payload = {
    username,
    birthday: "2005-06-15T00:00:00.000Z",
    context: "Signup",
  };

  for (const proxy of PROXIES) {
    try {
      let url;
      if (proxy.includes("allorigins")) {
        url = proxy + encodeURIComponent(VALIDATE_URL);
      } else if (proxy.includes("thingproxy")) {
        url = proxy + VALIDATE_URL;
      } else {
        url = proxy + encodeURIComponent(VALIDATE_URL);
      }

      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-requested-with": "XMLHttpRequest",
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) continue;

      let data = await res.json();

      // allorigins sometimes wraps it
      if (data.contents) {
        try { data = JSON.parse(data.contents); } catch(e) {}
      }

      if (typeof data.code === "number") {
        return data;
      }
    } catch (e) {
      continue;
    }
  }
  return null;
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

  const data = await fetchWithProxy(username);

  state.checked++;

  if (!data) {
    addLog(username, "error", "proxy failed \u2013 try again later");
    updateStats();
    return;
  }

  const code = data.code;
  const message = data.message || "";

  if (code === 0) {
    addLog(username, "available", message);
    addAvailable(username);
  } else if (code === 1) {
    state.taken++;
    addLog(username, "taken", message);
  } else if (code === 2) {
    addLog(username, "inappropriate", message);
  } else {
    addLog(username, "error", `code ${code}: ${message}`);
  }

  updateStats();
}

async function runChecks(usernames) {
  if (state.isRunning) return;
  state.isRunning = true;
  statusText.textContent = "Checking\u2026";
  [checkBtn, gen3Btn, gen4Btn, gen5Btn, genAestheticBtn, genRobloxBtn].forEach(b => b.disabled = true);

  for (const name of usernames) {
    await checkOne(name);
    await new Promise((r) => setTimeout(r, 600));
  }

  state.isRunning = false;
  statusText.textContent = "Done";
  [checkBtn, gen3Btn, gen4Btn, gen5Btn, genAestheticBtn, genRobloxBtn].forEach(b => b.disabled = false);
}

function generateShort(count = 25, length = 4) {
  const names = new Set();
  const letters = "abcdefghijklmnopqrstuvwxyz";
  while (names.size < count) {
    let name = "";
    for (let i = 0; i < length; i++) name += letters[Math.floor(Math.random() * letters.length)];
    names.add(name);
  }
  return [...names];
}

function generateAesthetic(count = 20) {
  const prefixes = ["xo", "luv", "soft", "baby", "angel", "moon", "star", "cry", "sad", "lov", "pix", "lil"];
  const suffixes = ["ie", "y", "x", "z", "yy", "xo", "uwu", "qt", "bb", "ly"];
  const names = new Set();
  while (names.size < count) {
    const p = prefixes[Math.floor(Math.random() * prefixes.length)];
    const s = suffixes[Math.floor(Math.random() * suffixes.length)];
    const mid = allowUnderscore.checked && Math.random() < 0.25 ? "_" : (Math.random() < 0.3 ? "x" : "");
    const name = p + mid + s;
    if (name.length >= 3 && name.length <= 12) names.add(name);
  }
  return [...names];
}

function generateRoblox(count = 20) {
  const names = new Set();
  const letters = "abcdefghijklmnopqrstuvwxyz0123456789";
  while (names.size < count) {
    const len = 3 + Math.floor(Math.random() * 4);
    let suffix = "";
    for (let i = 0; i < len; i++) {
      suffix += letters[Math.floor(Math.random() * letters.length)];
    }
    const name = "Roblox_" + suffix;
    if (name.length <= 20) names.add(name);
  }
  return [...names];
}

checkBtn.onclick = () => {
  const raw = usernameInput.value.trim();
  if (!raw) return;
  runChecks(raw.split(/[\s,]+/).filter(Boolean));
};

usernameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") checkBtn.click();
});

gen3Btn.onclick = () => runChecks(generateShort(20, 3));
gen4Btn.onclick = () => runChecks(generateShort(25, 4));
gen5Btn.onclick = () => runChecks(generateShort(25, 5));
genAestheticBtn.onclick = () => runChecks(generateAesthetic());
genRobloxBtn.onclick = () => runChecks(generateRoblox());

clearBtn.onclick = () => {
  state.checked = 0;
  state.available = 0;
  state.taken = 0;
  state.availableNames = [];
  logEl.innerHTML = "";
  availableList.innerHTML = `<span class="empty">No available names yet</span>`;
  updateStats();
  statusText.textContent = "Ready";
};

copyAllBtn.onclick = () => {
  navigator.clipboard.writeText(state.availableNames.join("\n"));
  copyAllBtn.textContent = "Copied!";
  setTimeout(() => (copyAllBtn.textContent = "Copy All"), 1200);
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

updateStats();
