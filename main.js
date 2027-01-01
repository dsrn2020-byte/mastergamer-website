const gamesGrid = document.querySelector("#gamesGrid");
const navToggle = document.querySelector(".nav-toggle");
const siteNav = document.querySelector("#siteNav");
const contactForm = document.querySelector(".contact-form");
const canvas = document.querySelector("#arcadeCanvas");
const ctx = canvas?.getContext("2d");

function normaliseAction(value) {
  if (!value || value === "#") return null;
  if (value === "coming-soon") return { comingSoon: true };
  if (typeof value === "object" && value.comingSoon) return value;
  if (typeof value === "object" && value.url) return value;
  return { url: value };
}

function linkTargetAttributes(url) {
  return /^https?:/i.test(url) || /\.mp4$/i.test(url) ? ' target="_blank" rel="noopener noreferrer"' : "";
}

function createActionLink(value, label, className = "") {
  const action = normaliseAction(value);
  if (!action) return "";

  if (action.comingSoon) {
    const comingSoonLabel = action.label || `${label} Coming Soon`;
    return `<span class="button button-disabled ${className}" aria-disabled="true">${comingSoonLabel}</span>`;
  }

  const linkLabel = action.label || label;
  return `<a class="button ${className}" href="${action.url}"${linkTargetAttributes(action.url)}>${linkLabel}</a>`;
}

function createBadgeMarkup(game) {
  if (!game.badge) return "";

  return `<span class="status-badge status-${game.collection || "available"}">${game.badge}</span>`;
}

function createGameActionLinks(game, options = {}) {
  const links = game.links || {};
  const actions = [
    createActionLink(links.appStore, "App Store"),
    createActionLink(links.googlePlay, "Google Play"),
    createActionLink(links.trailer, "Watch Trailer"),
  ];

  if (options.includeLearnMore && game.detailPage) {
    actions.push(`<a class="button button-secondary" href="${game.detailPage}">${game.detailLabel || "Learn More"}</a>`);
  }

  if (options.includeBackLink) {
    actions.push(`<a class="button button-secondary" href="${options.backHref || "index.html#games"}">Back to Library</a>`);
  }

  return actions.filter(Boolean).join("");
}

function createPlatformButtons(game) {
  const links = game.links || {};
  const platforms = [
    { key: "ios", label: "App Store", value: links.appStore },
    { key: "android", label: "Google Play", value: links.googlePlay },
  ];

  return platforms
    .map((platform) => {
      const action = normaliseAction(platform.value);
      if (!action) return "";

      if (action.comingSoon) {
        const comingSoonLabel = action.platformLabel || `${platform.label} Coming Soon`;
        return `<span class="platform-button platform-${platform.key} platform-coming-soon" aria-disabled="true">${comingSoonLabel}</span>`;
      }

      const url = action.url;
      const platformLabel = action.label || platform.label;
      return `<a class="platform-button platform-${platform.key}" href="${url}"${linkTargetAttributes(url)}>${platformLabel}</a>`;
    })
    .filter(Boolean)
    .join("");
}

function createGameCard(game, index) {
  const card = document.createElement("article");
  card.className = "game-card";
  card.id = game.id || `game-${index}`;
  card.style.setProperty("--accent", game.accent);
  const platforms = createPlatformButtons(game);
  const icon = createIconMarkup(game, "game-icon");
  const description = formatDescription(game.description);
  const banner = game.media?.banner
    ? `<img class="game-banner" src="${game.media.banner}" alt="${game.title} promotional banner" loading="lazy" />`
    : "";
  const features = game.features?.length
    ? `<ul class="feature-list">${game.features.map((feature) => `<li>${feature}</li>`).join("")}</ul>`
    : "";
  const actionLinks = createGameActionLinks(game, { includeLearnMore: true });

  card.innerHTML = `
    <button class="game-toggle" type="button" aria-expanded="false" aria-controls="game-panel-${index}">
      ${icon}
      <span class="game-meta">
        <strong>${game.title}</strong>
        ${createBadgeMarkup(game)}
        ${game.subtitle ? `<em>${game.subtitle}</em>` : ""}
        <span>${game.summary}</span>
      </span>
      <span class="expand-symbol" aria-hidden="true"></span>
    </button>
    <div class="platform-badges" aria-label="Available platforms">${platforms}</div>
    <div class="game-details" id="game-panel-${index}">
      ${banner}
      ${description}
      ${features}
      <div class="game-links">
        ${actionLinks}
      </div>
    </div>
  `;

  const toggle = card.querySelector(".game-toggle");
  const details = card.querySelector(".game-details");
  details.inert = true;

  toggle.addEventListener("click", () => {
    const isOpen = card.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(isOpen));
    details.inert = !isOpen;
    details.style.maxHeight = isOpen ? `${details.scrollHeight}px` : "0px";
  });

  return card;
}

function createIconMarkup(game, className) {
  if (game.media?.icon) {
    return `<span class="${className} artwork-${game.id || "default"}" aria-hidden="true"><img src="${game.media.icon}" alt="" /></span>`;
  }

  return `<span class="${className}" aria-hidden="true">${game.initials}</span>`;
}

function formatDescription(description) {
  return description
    .split("\n\n")
    .map((paragraph) => `<p>${paragraph}</p>`)
    .join("");
}

function formatDisplayDate(value) {
  return new Intl.DateTimeFormat("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

function getSortedNews() {
  if (typeof MASTERGAMER_NEWS === "undefined") return [];

  return [...MASTERGAMER_NEWS].sort(
    (first, second) => new Date(second.date) - new Date(first.date),
  );
}

function createNewsArtwork(article) {
  const images = Array.isArray(article.images) && article.images.length
    ? article.images
    : [article.image];
  const classes = ["news-artwork"];

  if (images.length > 1) {
    classes.push("news-artwork-multi", `news-artwork-${images.length}`);
  }

  if (article.imageFit === "contain") {
    classes.push("news-artwork-contain");
  }

  const artwork = images.map((source, index) => {
    const alt = Array.isArray(article.imageAlts) && article.imageAlts[index]
      ? article.imageAlts[index]
      : `${article.title}${images.length > 1 ? ` image ${index + 1}` : ""}`;

    return `<img src="${source}" alt="${alt}" loading="lazy" />`;
  }).join("");

  return `<span class="${classes.join(" ")}">${artwork}</span>`;
}

function createNewsCard(article) {
  const card = document.createElement("article");
  card.className = "news-card";
  card.innerHTML = `
    <a class="news-image-link" href="${article.url}" aria-label="Read ${article.title}">
      ${createNewsArtwork(article)}
    </a>
    <div class="news-card-copy">
      ${article.category ? `<span class="news-category">${article.category}</span>` : ""}
      <time datetime="${article.date}">${formatDisplayDate(article.date)}</time>
      <h3>${article.title}</h3>
      <p>${article.summary}</p>
      <a class="button button-secondary" href="${article.url}">Read More</a>
    </div>
  `;

  return card;
}

function renderNewsCards(selector, limit) {
  const grid = document.querySelector(selector);
  if (!grid) return;

  const articles = getSortedNews().slice(0, limit || undefined);
  articles.forEach((article) => grid.appendChild(createNewsCard(article)));
}

function renderGames() {
  if (!gamesGrid || typeof MASTERGAMER_GAMES === "undefined") return;
  const latestIds = [
    "battle-for-elina", "blade-skimmer", "rumble-tumble", "scrubjack", "wambush",
    "chicken-pop-blast", "closed-loop", "block-defender", "spell-stack",
    "watcher-in-the-dark", "tinyfall", "sevens", "zombie-block-kill-everything",
    "wing-chun-chicken", "jingle-tingle-present-hunt",
  ];
  const newGames = MASTERGAMER_GAMES.filter(game => game.collection === "new");
  const newOrder = [...latestIds.map(id => newGames.find(game => game.id === id)).filter(Boolean), ...newGames.filter(game => !latestIds.includes(game.id))];
  const groups = [
    {id: "new-releases", title: "New Releases", description: "Fresh favourites, ready to download. Choose the store available for your device.", games: newOrder},
    {id: "coming-soon", title: "Coming Soon", description: "Games not yet available to download. Check our news for release updates.", games: MASTERGAMER_GAMES.filter(game => game.collection === "upcoming").sort((a,b) => a.launchOrder-b.launchOrder)},
    {id: "more-to-play", title: "More to Play", description: "Keep exploring the Master Gamer collection.", games: MASTERGAMER_GAMES.filter(game => game.collection === "more")},
    {id: "updated-classics", title: "Updated Classics", description: "Our legacy games have been updated. Revisit the originals and check each store for the latest version available to you.", games: MASTERGAMER_GAMES.filter(game => game.collection === "legacy")},
    {id: "in-development", title: "Also in Development", description: "More from the studio, with release news to follow.", games: MASTERGAMER_GAMES.filter(game => game.collection === "development")},
  ];

  let cardIndex = 0;
  groups.forEach((group) => {
    if (!group.games.length) return;
    const heading = document.createElement("div");
    heading.className = "games-category-heading";
    heading.id = group.id;
    heading.innerHTML = `<h3>${group.title}<span>${group.games.length}</span></h3><p>${group.description}</p>`;
    gamesGrid.appendChild(heading);

    group.games.forEach((game) => {
      gamesGrid.appendChild(createGameCard(game, cardIndex));
      cardIndex += 1;
    });
  });
}

function restoreCatalogueAnchor() {
  const id = decodeURIComponent(window.location.hash.slice(1));
  if (!id || !gamesGrid) return;
  const target = document.getElementById(id);
  if (target && gamesGrid.contains(target)) target.scrollIntoView();
}

function renderFeaturedGames() {
  const featuredGrid = document.querySelector("#featuredGames");
  if (!featuredGrid || typeof MASTERGAMER_GAMES === "undefined") return;

  getFeaturedGames().forEach((game) => {
    const item = document.createElement("article");
    item.className = "featured-game";
    item.style.setProperty("--accent", game.accent);
    item.innerHTML = `
      ${createIconMarkup(game, "game-icon")}
      <div>
        <h3>${game.title}</h3>
        ${createBadgeMarkup(game)}
        <p>${game.summary}</p>
        <div class="platform-badges" aria-label="Available platforms">${createPlatformButtons(game)}</div>
      </div>
    `;
    featuredGrid.appendChild(item);
  });
}

function getFeaturedGames() {
  const featuredOrder = [
    "TinyFall",
    "Sevens",
    "Zombie Block: Kill Everything",
    "Wing Chun Chicken",
    "Closed Loop",
    "Chicken Flapper II: Never Ending Journey",
    "HumDing",
    "Chicken Flapper: Haunted Forest",
  ];

  return featuredOrder
    .map((title) => MASTERGAMER_GAMES.find((game) => game.title === title))
    .filter(Boolean);
}

function renderHeroFeaturedGames() {
  const heroGrid = document.querySelector("#heroFeaturedGames");
  if (!heroGrid || typeof MASTERGAMER_GAMES === "undefined") return;

  getFeaturedGames().forEach((game) => {
    const card = document.createElement("article");
    card.className = "hero-game-card";
    card.style.setProperty("--accent", game.accent);
    const displayTitle = game.title.replace(":", "");
    const learnMoreHref = game.detailPage || "#games";

    card.innerHTML = `
      ${createIconMarkup(game, "game-icon hero-game-icon")}
      <div class="hero-game-copy">
        <h3>${displayTitle}</h3>
        ${createBadgeMarkup(game)}
        ${game.subtitle ? `<strong>${game.subtitle}</strong>` : ""}
        <p>${game.summary}</p>
      </div>
      <div class="hero-game-actions">
        <a class="button button-primary" href="${learnMoreHref}">View Game</a>
        <a class="button button-secondary" href="${learnMoreHref}">Learn More</a>
      </div>
    `;

    heroGrid.appendChild(card);
  });
}

function renderDetailPageActions() {
  if (typeof MASTERGAMER_GAMES === "undefined") return;

  const actions = document.querySelector(".game-detail-hero .hero-actions");
  if (!actions) return;

  const currentPath = window.location.pathname.replace(/^\/+/, "") || "index.html";
  const pageName = currentPath.split("/").pop() || "index.html";
  const game = MASTERGAMER_GAMES.find((item) => {
    if (!item.detailPage) return false;
    const detailPage = item.detailPage.replace(/^\/+/, "");
    return detailPage === currentPath || detailPage === pageName || detailPage.split("/").pop() === pageName;
  });
  if (!game) return;

  const platformButtons = createPlatformButtons(game);
  let detailPlatforms = document.querySelector(".game-detail-copy .platform-badges");
  if (platformButtons) {
    if (!detailPlatforms) {
      detailPlatforms = document.createElement("div");
      detailPlatforms.className = "platform-badges platform-badges-detail";
      detailPlatforms.setAttribute("aria-label", "Available platforms");
      actions.before(detailPlatforms);
    }
    detailPlatforms.innerHTML = platformButtons;
  } else {
    detailPlatforms?.remove();
  }

  const depth = currentPath.includes("/") ? currentPath.split("/").length - 1 : 0;
  actions.innerHTML = createGameActionLinks(game, {
    includeBackLink: true,
    backHref: `${"../".repeat(depth)}index.html#games`,
  });
}

function setupScreenshotCarousel() {
  const carousel = document.querySelector("[data-carousel]");
  if (!carousel) return;

  const track = carousel.querySelector(".screenshot-track");
  const slides = [...carousel.querySelectorAll(".screenshot-slide")];
  const dots = [...carousel.querySelectorAll(".carousel-dot")];
  const previous = carousel.querySelector("[data-carousel-prev]");
  const next = carousel.querySelector("[data-carousel-next]");
  let activeIndex = 0;

  function updateCarousel(index) {
    activeIndex = (index + slides.length) % slides.length;
    track.style.transform = `translateX(-${activeIndex * 100}%)`;
    dots.forEach((dot, dotIndex) => {
      dot.classList.toggle("is-active", dotIndex === activeIndex);
      dot.setAttribute("aria-current", dotIndex === activeIndex ? "true" : "false");
    });
  }

  previous?.addEventListener("click", () => updateCarousel(activeIndex - 1));
  next?.addEventListener("click", () => updateCarousel(activeIndex + 1));
  dots.forEach((dot, index) => dot.addEventListener("click", () => updateCarousel(index)));
  updateCarousel(0);
}

function setupNavigation() {
  if (!navToggle || !siteNav) return;
  navToggle.addEventListener("click", () => {
    const isOpen = siteNav.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  siteNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      siteNav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });
}

function setupContactForm() {
  if (!contactForm) return;

  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const formData = new FormData(contactForm);
    const body = [
      `Name: ${formData.get("name") || ""}`,
      `Email: ${formData.get("email") || ""}`,
      ...(contactForm.classList.contains("request-form")
        ? [`Request Type: ${formData.get("request-type") || ""}`, `Details: ${formData.get("details") || ""}`]
        : [`Message: ${formData.get("message") || ""}`]),
    ].join("\n\n");

    window.location.href = `mailto:info@mastergamer.com.au?subject=${encodeURIComponent(contactForm.classList.contains("request-form") ? "Master Gamer Privacy Request" : "Mastergamer Website Enquiry")}&body=${encodeURIComponent(body)}`;
  });
}

function resizeCanvas() {
  if (!canvas || !ctx) return;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * ratio;
  canvas.height = window.innerHeight * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function drawArcadeGrid(time = 0) {
  if (!canvas || !ctx) return;
  const width = window.innerWidth;
  const height = window.innerHeight;
  ctx.clearRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(43, 220, 255, 0.055)";
  ctx.lineWidth = 1;

  for (let x = 0; x < width + 120; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x + Math.sin(time / 1600) * 10, 0);
    ctx.lineTo(x - 80 + Math.sin(time / 1700) * 10, height);
    ctx.stroke();
  }

  for (let i = 0; i < 20; i += 1) {
    const x = (i * 173 + time / 28) % width;
    const y = 80 + ((i * 97) % Math.max(140, height * 0.7));
    ctx.fillStyle = i % 2 === 0 ? "rgba(155, 92, 255, 0.28)" : "rgba(43, 220, 255, 0.24)";
    ctx.beginPath();
    ctx.arc(x, y, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) requestAnimationFrame(drawArcadeGrid);
}

renderGames();
restoreCatalogueAnchor();
renderFeaturedGames();
renderHeroFeaturedGames();
renderDetailPageActions();
renderNewsCards("#latestNewsGrid", 3);
renderNewsCards("#newsPageGrid");
setupNavigation();
setupScreenshotCarousel();
setupContactForm();
resizeCanvas();
drawArcadeGrid();

window.addEventListener("resize", resizeCanvas);

