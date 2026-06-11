const state = {
  games: [],
  filter: "全部",
  query: "",
  lightboxImages: [],
  lightboxIndex: 0,
  lightboxName: ""
};

const elements = {
  grid: document.querySelector("#game-grid"),
  filters: document.querySelector("#filters"),
  search: document.querySelector("#search-input"),
  results: document.querySelector("#result-count"),
  empty: document.querySelector("#empty-state"),
  lightbox: document.querySelector("#lightbox"),
  lightboxImage: document.querySelector("#lightbox-image"),
  lightboxCaption: document.querySelector("#lightbox-caption")
};

const escapeHtml = (value = "") => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&#039;");

const assetUrl = file => `assets/${encodeURIComponent(file)}`;

function updateStats() {
  const types = new Set(state.games.map(game => game.type));
  const screenshots = state.games.reduce((total, game) => total + game.screenshots.length, 0);
  document.querySelector("#game-count").textContent = state.games.length;
  document.querySelector("#type-count").textContent = types.size;
  document.querySelector("#shot-count").textContent = screenshots;
}

function renderFilters() {
  const counts = state.games.reduce((map, game) => {
    map.set(game.type, (map.get(game.type) || 0) + 1);
    return map;
  }, new Map());
  const types = ["全部", ...counts.keys()];

  elements.filters.innerHTML = types.map(type => {
    const count = type === "全部" ? state.games.length : counts.get(type);
    return `<button class="filter-button ${type === state.filter ? "active" : ""}"
      type="button" data-type="${escapeHtml(type)}">${escapeHtml(type)} · ${count}</button>`;
  }).join("");
}

function gameCard(game) {
  const screenshots = game.screenshots.length
    ? game.screenshots.map((file, index) => `
        <button class="gallery-button" type="button"
          data-game-id="${game.id}" data-image-index="${index}" aria-label="放大查看${escapeHtml(game.name)}截图 ${index + 1}">
          <img src="${assetUrl(file)}" alt="${escapeHtml(game.name)}游戏截图 ${index + 1}" loading="lazy">
        </button>`).join("")
    : `<div class="no-screenshot">暂无游戏截图</div>`;

  const remark = game.remark
    ? `<p class="remark">${escapeHtml(game.remark)}</p>`
    : "";

  return `
    <article class="game-card">
      <div class="gallery">${screenshots}</div>
      <div class="card-body">
        <div class="card-title-row">
          <img class="game-icon" src="${assetUrl(game.icon)}" alt="${escapeHtml(game.name)}图标" loading="lazy">
          <div class="title-wrap">
            <span class="type-tag">${escapeHtml(game.type)}</span>
            <h3>${escapeHtml(game.name)}</h3>
          </div>
        </div>
        <p class="description">${escapeHtml(game.description)}</p>
        ${remark}
        <a class="play-button" href="${escapeHtml(game.url)}" target="_blank" rel="noopener noreferrer">
          立即体验 <span aria-hidden="true">↗</span>
        </a>
      </div>
    </article>`;
}

function renderGames() {
  const query = state.query.trim().toLowerCase();
  const visible = state.games.filter(game => {
    const matchesType = state.filter === "全部" || game.type === state.filter;
    const haystack = `${game.name} ${game.type} ${game.description}`.toLowerCase();
    return matchesType && (!query || haystack.includes(query));
  });

  elements.grid.innerHTML = visible.map(gameCard).join("");
  elements.results.textContent = `当前显示 ${visible.length} 款产品`;
  elements.empty.hidden = visible.length !== 0;
}

function showLightbox(gameId, index) {
  const game = state.games.find(item => item.id === Number(gameId));
  if (!game) return;
  state.lightboxImages = game.screenshots;
  state.lightboxIndex = Number(index);
  state.lightboxName = game.name;
  updateLightbox();
  elements.lightbox.showModal();
}

function updateLightbox() {
  const file = state.lightboxImages[state.lightboxIndex];
  elements.lightboxImage.src = assetUrl(file);
  elements.lightboxImage.alt = `${state.lightboxName}游戏截图`;
  elements.lightboxCaption.textContent =
    `${state.lightboxName} · ${state.lightboxIndex + 1} / ${state.lightboxImages.length}`;
  const hideNav = state.lightboxImages.length < 2;
  document.querySelector("#lightbox-prev").hidden = hideNav;
  document.querySelector("#lightbox-next").hidden = hideNav;
}

function moveLightbox(direction) {
  const count = state.lightboxImages.length;
  state.lightboxIndex = (state.lightboxIndex + direction + count) % count;
  updateLightbox();
}

elements.filters.addEventListener("click", event => {
  const button = event.target.closest("[data-type]");
  if (!button) return;
  state.filter = button.dataset.type;
  renderFilters();
  renderGames();
});

elements.search.addEventListener("input", event => {
  state.query = event.target.value;
  renderGames();
});

elements.grid.addEventListener("click", event => {
  const button = event.target.closest("[data-game-id]");
  if (button) showLightbox(button.dataset.gameId, button.dataset.imageIndex);
});

document.querySelector("#lightbox-close").addEventListener("click", () => elements.lightbox.close());
document.querySelector("#lightbox-prev").addEventListener("click", () => moveLightbox(-1));
document.querySelector("#lightbox-next").addEventListener("click", () => moveLightbox(1));

elements.lightbox.addEventListener("click", event => {
  if (event.target === elements.lightbox) elements.lightbox.close();
});

document.addEventListener("keydown", event => {
  if (!elements.lightbox.open) return;
  if (event.key === "ArrowLeft") moveLightbox(-1);
  if (event.key === "ArrowRight") moveLightbox(1);
});

fetch("games.json")
  .then(response => {
    if (!response.ok) throw new Error("产品数据加载失败");
    return response.json();
  })
  .then(games => {
    state.games = games;
    updateStats();
    renderFilters();
    renderGames();
  })
  .catch(error => {
    elements.empty.hidden = false;
    elements.empty.innerHTML = `<strong>页面加载失败</strong><span>${escapeHtml(error.message)}</span>`;
  });
