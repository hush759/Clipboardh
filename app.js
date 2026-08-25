const STORAGE_KEY = "clipboardh-history-v1";
const MAX_ITEMS = 200;

const listEl = document.getElementById("list");
const emptyEl = document.getElementById("empty");
const manualEl = document.getElementById("manual");
const searchEl = document.getElementById("search");
const statusEl = document.getElementById("status");

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function save(items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
}

function setStatus(msg, ms = 2500) {
  statusEl.textContent = msg || "";
  if (msg && ms) setTimeout(() => {
    if (statusEl.textContent === msg) statusEl.textContent = "";
  }, ms);
}

function addItem(text) {
  const t = String(text || "").trim();
  if (!t) return;
  let items = load();
  // de-dupe consecutive identical
  if (items[0] && items[0].text === t) {
    items[0].at = Date.now();
  } else {
    items.unshift({ id: crypto.randomUUID(), text: t, at: Date.now() });
  }
  save(items);
  render();
}

function removeItem(id) {
  save(load().filter((x) => x.id !== id));
  render();
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    setStatus("Copied");
  } catch {
    // fallback
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    setStatus("Copied");
  }
}

function formatTime(ts) {
  try {
    return new Date(ts).toLocaleString();
  } catch {
    return "";
  }
}

function render() {
  const q = (searchEl.value || "").trim().toLowerCase();
  let items = load();
  if (q) items = items.filter((x) => x.text.toLowerCase().includes(q));

  listEl.innerHTML = "";
  emptyEl.classList.toggle("hidden", items.length > 0);

  for (const item of items) {
    const li = document.createElement("li");
    li.className = "item";
    li.innerHTML = `
      <div class="item-text"></div>
      <div class="item-meta">
        <time></time>
        <div class="item-actions">
          <button type="button" class="btn small primary" data-act="copy">Copy</button>
          <button type="button" class="btn small danger" data-act="del">Delete</button>
        </div>
      </div>`;
    li.querySelector(".item-text").textContent = item.text;
    li.querySelector("time").textContent = formatTime(item.at);
    li.querySelector('[data-act="copy"]').addEventListener("click", () => copyText(item.text));
    li.querySelector('[data-act="del"]').addEventListener("click", () => removeItem(item.id));
    listEl.appendChild(li);
  }
}

document.getElementById("btn-add").addEventListener("click", () => {
  addItem(manualEl.value);
  manualEl.value = "";
  setStatus("Saved");
});

document.getElementById("btn-paste").addEventListener("click", async () => {
  try {
    const text = await navigator.clipboard.readText();
    if (!text) {
      setStatus("Clipboard empty");
      return;
    }
    addItem(text);
    setStatus("Pasted from clipboard");
  } catch {
    setStatus("Clipboard permission denied — paste into the box instead");
    manualEl.focus();
  }
});

document.getElementById("btn-clear").addEventListener("click", () => {
  if (!confirm("Clear all clipboard history on this device?")) return;
  save([]);
  render();
  setStatus("Cleared");
});

searchEl.addEventListener("input", render);

manualEl.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
    e.preventDefault();
    document.getElementById("btn-add").click();
  }
});

render();
