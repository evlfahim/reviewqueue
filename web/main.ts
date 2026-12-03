interface RankedItem {
  id: string; title: string; sourceType: string; urgency: string;
  status: string; score: number; dueAt?: string; createdAt: string; body?: string;
}

const listEl = document.getElementById("list")!;
const nextEl = document.getElementById("next")!;
const refreshBtn = document.getElementById("refresh") as HTMLButtonElement;
const watchEl = document.getElementById("watch") as HTMLInputElement;

let watchTimer: number | undefined;

async function fetchItems(): Promise<RankedItem[]> {
  const res = await fetch("/api/items");
  if (!res.ok) throw new Error(await res.text());
  return (await res.json()).items;
}

async function sync(): Promise<void> {
  const res = await fetch("/api/sync", { method: "POST" });
  if (!res.ok) throw new Error(await res.text());
}

async function act(id: string, action: string) {
  const res = await fetch("/api/act", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, action }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const msg = err?.error?.message ?? err?.error ?? "Action failed";
    alert(msg);
    return;
  }
  await load();
}

function urgencyClass(u: string) { return `urgency-${u}`; }

function renderItem(item: RankedItem, isNext: boolean): HTMLElement {
  const li = document.createElement("li");
  li.className = `item ${isNext ? "is-next" : ""}`;
  li.innerHTML = `
    <div class="item-head">
      <span class="badge ${urgencyClass(item.urgency)}">${item.urgency}</span>
      <span class="src">${item.sourceType}</span>
      <span class="score">${item.score.toFixed(1)}</span>
    </div>
    <div class="title"></div>
    ${item.body ? '<div class="body"></div>' : ""}
    <div class="actions">
      <button data-action="approve">Approve</button>
      <button data-action="reply">Reply</button>
      <button data-action="snooze">Snooze</button>
      <button data-action="dismiss">Dismiss</button>
    </div>`;
  li.querySelector(".title")!.textContent = item.title;
  if (item.body) li.querySelector(".body")!.textContent = item.body;
  li.querySelectorAll("button").forEach((b) =>
    b.addEventListener("click", () => act(item.id, (b as HTMLButtonElement).dataset.action!))
  );
  return li;
}

async function load(doSync = false) {
  try {
    if (doSync) await sync();
    const items = await fetchItems();
    listEl.innerHTML = "";
    nextEl.innerHTML = "";
    if (!items.length) {
      nextEl.innerHTML = "<p>Queue is empty.</p>";
      listEl.innerHTML = "<li class='empty'>No items. Try seeding fixtures via CLI: <code>npm run cli -- seed</code></li>";
      return;
    }
    const [top, ...rest] = items;
    nextEl.appendChild(renderItem(top, true));
    nextEl.querySelector(".title")!.textContent = `Next: ${top.title}`;
    for (const item of rest) listEl.appendChild(renderItem(item, false));
  } catch (err: any) {
    listEl.innerHTML = `<li class="empty">Error: ${err.message}</li>`;
  }
}

refreshBtn.addEventListener("click", () => load(true));
watchEl.addEventListener("change", () => {
  if (watchTimer) window.clearInterval(watchTimer);
  if (watchEl.checked) {
    load(true);
    watchTimer = window.setInterval(() => load(true), 5000);
  }
});

load();
