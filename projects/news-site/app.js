"use strict";

const BOOKMARK_KEY = "fuwafuwa-news-bookmarks";
let currentTab = "top";
let currentItems = [];

const $ = (selector) => document.querySelector(selector);

function escapeHtml(text) {
  return String(text ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
}

function relativeTime(iso) {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 3600) return `${Math.max(1, Math.floor(seconds / 60))}分前`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}時間前`;
  return `${Math.floor(seconds / 86400)}日前`;
}

function loadBookmarks() {
  try {
    return JSON.parse(localStorage.getItem(BOOKMARK_KEY)) || [];
  } catch {
    return [];
  }
}

function saveBookmarks(items) {
  localStorage.setItem(BOOKMARK_KEY, JSON.stringify(items));
}

function isBookmarked(id) {
  return loadBookmarks().some((item) => item.id === id);
}

function toggleBookmark(item) {
  const bookmarks = loadBookmarks();
  const index = bookmarks.findIndex((saved) => saved.id === item.id);
  if (index >= 0) bookmarks.splice(index, 1);
  else bookmarks.unshift(item);
  saveBookmarks(bookmarks);
  render();
}

async function fetchHackerNews(params) {
  const url = `https://hn.algolia.com/api/v1/search?${params}&hitsPerPage=30`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Hacker News: ${response.status}`);
  const data = await response.json();
  return data.hits
    .filter((hit) => hit.title)
    .map((hit) => ({
      id: `hn-${hit.objectID}`,
      title: hit.title,
      url: hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
      source: "Hacker News",
      detail: `${hit.points ?? 0}ポイント / コメント${hit.num_comments ?? 0}件`,
      time: hit.created_at,
    }));
}

async function fetchGitHub() {
  const since = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  const query = encodeURIComponent(`created:>${since}`);
  const url = `https://api.github.com/search/repositories?q=${query}&sort=stars&order=desc&per_page=30`;
  const response = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });
  if (!response.ok) throw new Error(`GitHub: ${response.status}`);
  const data = await response.json();
  return data.items.map((repo) => ({
    id: `gh-${repo.id}`,
    title: repo.full_name,
    url: repo.html_url,
    source: "GitHub",
    detail: `${repo.description || "説明なし"}（★${repo.stargazers_count}）`,
    time: repo.created_at,
  }));
}

async function load() {
  const status = $("#status");
  if (currentTab === "saved") {
    currentItems = loadBookmarks();
    status.textContent = currentItems.length ? "" : "保存した記事はまだありません。";
    render();
    return;
  }
  status.textContent = "読み込み中…";
  try {
    if (currentTab === "top") currentItems = await fetchHackerNews("tags=front_page");
    else if (currentTab === "ai") currentItems = await fetchHackerNews("tags=story&query=artificial%20intelligence");
    else currentItems = await fetchGitHub();
    status.textContent = "";
  } catch (error) {
    currentItems = [];
    status.textContent = `読み込めませんでした（${error.message}）。更新ボタンで再試行できます。`;
  }
  render();
}

function visibleItems() {
  const keyword = $("#search").value.trim().toLowerCase();
  if (!keyword) return currentItems;
  return currentItems.filter((item) =>
    `${item.title} ${item.detail}`.toLowerCase().includes(keyword));
}

function bookmarkButton(item) {
  const saved = isBookmarked(item.id);
  return `<button class="bookmark${saved ? " saved" : ""}" data-bookmark="${escapeHtml(item.id)}">${saved ? "保存済み" : "保存"}</button>`;
}

function render() {
  const items = visibleItems();
  const hero = $("#hero");
  const list = $("#list");

  if (!items.length) {
    hero.hidden = true;
    list.innerHTML = "";
    if (currentTab !== "saved" && !$("#status").textContent) {
      $("#status").textContent = "該当する記事がありません。";
    }
    return;
  }
  $("#status").textContent = "";

  const [first, ...rest] = items;
  hero.hidden = false;
  hero.innerHTML = `
    <p class="kicker">いちばんの話題</p>
    <h2><a href="${escapeHtml(first.url)}" target="_blank" rel="noopener">${escapeHtml(first.title)}</a></h2>
    <p class="meta">${escapeHtml(first.source)} / ${relativeTime(first.time)} / ${escapeHtml(first.detail)}</p>
    ${bookmarkButton(first)}`;

  list.innerHTML = rest.map((item) => `
    <article class="item">
      <div class="body">
        <h3><a href="${escapeHtml(item.url)}" target="_blank" rel="noopener">${escapeHtml(item.title)}</a></h3>
        <p>${escapeHtml(item.detail)}</p>
        <p class="meta">${escapeHtml(item.source)} / ${relativeTime(item.time)}</p>
      </div>
      ${bookmarkButton(item)}
    </article>`).join("");

  document.querySelectorAll("[data-bookmark]").forEach((button) => {
    button.addEventListener("click", () => {
      const item = currentItems.find((entry) => entry.id === button.dataset.bookmark)
        || loadBookmarks().find((entry) => entry.id === button.dataset.bookmark);
      if (item) toggleBookmark(item);
    });
  });
}

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((entry) => entry.classList.remove("active"));
    tab.classList.add("active");
    currentTab = tab.dataset.tab;
    load();
  });
});

$("#search").addEventListener("input", render);
$("#reload").addEventListener("click", load);
$("#today").textContent = new Date().toLocaleDateString("ja-JP", {
  year: "numeric", month: "long", day: "numeric", weekday: "long",
});

load();
