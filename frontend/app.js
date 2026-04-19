const newsContainer = document.getElementById("newsContainer");
const refreshButton = document.getElementById("refreshButton");
const loadMoreButton = document.getElementById("loadMoreButton");
const statusText = document.getElementById("statusText");
const BACKEND_URL = "http://localhost:5000/news";
const CACHE_KEY = "stockNewsCache";
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
const INITIAL_VISIBLE = 5;
const LOAD_STEP = 5;
let visibleCount = INITIAL_VISIBLE;
let currentNews = [];

const formatDate = (value) => {
  if (!value) return "Unknown date";
  const date = new Date(value);
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getCache = () => {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.warn("Could not read cache", err);
    return null;
  }
};

const saveCache = (news) => {
  const payload = {
    timestamp: Date.now(),
    news,
  };
  localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
};

const isCacheFresh = (cache) => {
  if (!cache || !cache.timestamp) return false;
  return Date.now() - cache.timestamp < CACHE_TTL;
};

const renderStatus = (cached, timestamp) => {
  if (cached) {
    statusText.textContent = `Showing cached news. Refresh allowed after ${new Date(timestamp + CACHE_TTL).toLocaleTimeString()}.`;
  } else {
    statusText.textContent = "Loaded fresh news from the backend.";
  }
};

const buildCard = (news) => {
  const card = document.createElement("article");
  card.className = "news-card";

  if (news.image) {
    const image = document.createElement("img");
    image.className = "news-image";
    image.src = news.image;
    image.alt = news.headline || news.title || "News image";
    image.loading = "lazy";
    card.appendChild(image);
  }

  const content = document.createElement("div");
  content.className = "news-content";

  const title = document.createElement("h2");
  const link = document.createElement("a");
  link.href = news.url || "#";
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.className = "news-link";
  link.textContent = news.headline || news.title || "No title";
  title.appendChild(link);

  const summary = document.createElement("p");
  summary.textContent = news.summary || news.description || "No preview available.";

  const meta = document.createElement("div");
  meta.className = "news-meta";

  const source = document.createElement("span");
  source.textContent = news.source ? `Source: ${news.source}` : "Source: Unknown";

  const dateLabel = document.createElement("span");
  const timestamp = news.datetime ? news.datetime * 1000 : news.datetime;
  dateLabel.textContent = formatDate(timestamp);

  meta.appendChild(source);
  meta.appendChild(dateLabel);

  content.append(title, summary, meta);
  card.appendChild(content);

  return card;
};

const showMessage = (text, isError = false) => {
  newsContainer.innerHTML = "";
  const message = document.createElement("div");
  message.className = isError ? "error-message" : "loading";
  message.textContent = text;
  newsContainer.appendChild(message);
  loadMoreButton.disabled = true;
  loadMoreButton.textContent = "Load more";
};

const renderNews = (news) => {
  newsContainer.innerHTML = "";
  const visibleNews = news.slice(0, visibleCount);

  visibleNews.forEach((item) => {
    newsContainer.appendChild(buildCard(item));
  });

  if (news.length > visibleCount) {
    loadMoreButton.disabled = false;
    loadMoreButton.textContent = `Load more (${Math.min(LOAD_STEP, news.length - visibleCount)} more)`;
  } else {
    loadMoreButton.disabled = true;
    loadMoreButton.textContent = "No more news";
  }
};

const fetchNews = async () => {
  const response = await fetch(BACKEND_URL);
  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }
  const news = await response.json();
  if (!Array.isArray(news)) {
    throw new Error("Unexpected API response");
  }
  return news;
};

const loadNews = async (forceRefresh = false) => {
  showMessage("Loading news...");
  visibleCount = INITIAL_VISIBLE;

  try {
    const cache = getCache();
    let useCache = isCacheFresh(cache) && !forceRefresh;

    if (useCache) {
      currentNews = cache.news;
      renderStatus(true, cache.timestamp);
      renderNews(currentNews);
      return;
    }

    currentNews = await fetchNews();
    saveCache(currentNews);
    renderStatus(false, Date.now());
    renderNews(currentNews);
  } catch (err) {
    const cache = getCache();
    if (cache && Array.isArray(cache.news)) {
      currentNews = cache.news;
      renderStatus(true, cache.timestamp);
      renderNews(currentNews);
      return;
    }
    showMessage("Could not fetch news. Verify the backend is running at http://localhost:5000.", true);
    console.error(err);
  }
};

refreshButton.addEventListener("click", () => loadNews(true));
loadMoreButton.addEventListener("click", () => {
  visibleCount += LOAD_STEP;
  renderNews(currentNews);
});

loadNews();
