const DISCORD_USER_ID = "853310319002517524";

const isFrench = () => document.documentElement.lang === "fr";
const localText = (fr, en) => isFrench() ? fr : en;
const statusLabels = { online: "en ligne", idle: "absent", offline: "hors ligne", dnd: "ne pas déranger", available: "disponible" };
function showStatus(el, key) {
  el.dataset.statusKey = key;
  el.textContent = localText(statusLabels[key], key);
  const terminal = document.getElementById("termStatus");
  if (terminal && el.id === "statusText") terminal.textContent = el.textContent;
}

function switchTab(id) {
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
  document.querySelectorAll(".nav-link").forEach(b => b.classList.remove("active"));
  document.querySelectorAll(".mobile-nav-btn").forEach(b => b.classList.remove("active"));
  document.getElementById(id).classList.add("active");
  const btn = document.getElementById("nav-" + id);
  if (btn) btn.classList.add("active");
  const mBtn = document.getElementById("mnav-" + id);
  if (mBtn) mBtn.classList.add("active");
  lucide.createIcons();
}

const STATUS_STYLES = {
  online:  { bg: "rgba(93,186,126,0.12)",  border: "rgba(93,186,126,0.25)",  dot: "#5dba7e", text: "online"  },
  idle:    { bg: "rgba(250,166,26,0.12)",  border: "rgba(250,166,26,0.25)",  dot: "#faa61a", text: "idle"    },
  dnd:     { bg: "rgba(224,92,92,0.12)",   border: "rgba(224,92,92,0.25)",   dot: "#e05c5c", text: "dnd"     },
  offline: { bg: "rgba(128,128,128,0.1)", border: "rgba(128,128,128,0.2)", dot: "#777",    text: "offline" },
};

let ws;
function connectLanyard() {
  if (!DISCORD_USER_ID) return;
  ws = new WebSocket("wss://api.lanyard.rest/socket");
  ws.onopen    = () => ws.send(JSON.stringify({ op: 2, d: { subscribe_to_id: DISCORD_USER_ID } }));
  ws.onmessage = e => {
    const msg = JSON.parse(e.data);
    if (msg.op === 1) setInterval(() => ws.readyState === 1 && ws.send(JSON.stringify({ op: 3 })), msg.d.heartbeat_interval);
    if (msg.op === 0) updatePresence(msg.d);
  };
  ws.onclose = () => setTimeout(connectLanyard, 3000);
}

let allActivities = [];
let currentActivityIndex = 0;

function resolveImg(raw, appId) {
  if (!raw) return null;
  if (raw.startsWith("http")) return raw;
  if (raw.startsWith("mp:external/")) return "https://media.discordapp.net/external/" + raw.slice("mp:external/".length);
  if (raw.startsWith("spotify:")) return "https://i.scdn.co/image/" + raw.slice("spotify:".length);
  return `https://cdn.discordapp.com/app-assets/${appId}/${raw}.png`;
}

function buildIconCandidates(act) {
  const id = act.application_id;
  return [
    act.assets?.large_image && resolveImg(act.assets.large_image, id),
    id && `https://cdn.discordapp.com/app-assets/${id}/icon.png`,
    id && `https://cdn.discordapp.com/app-icons/${id}/icon.png`,
    act.assets?.small_image && resolveImg(act.assets.small_image, id),
  ].filter(Boolean);
}

function displayActivity(index) {
  if (!allActivities.length) return;
  currentActivityIndex = Math.max(0, Math.min(index, allActivities.length - 1));
  const act = allActivities[currentActivityIndex];

  const content = document.querySelector(".activity-content");
  content.style.animation = "none";
  setTimeout(() => { content.style.animation = "fadeInActivity 0.3s ease"; }, 10);

  document.getElementById("activityName").textContent  = act.name    || "";
  document.getElementById("activityState").textContent = act.details || act.state || "";

  const icon = document.getElementById("activityIcon");
  const candidates = buildIconCandidates(act);
  const tryNext = (i) => {
    if (i >= candidates.length) { icon.style.visibility = "hidden"; return; }
    icon.style.visibility = "visible";
    icon.onerror = () => tryNext(i + 1);
    icon.src = candidates[i];
  };
  candidates.length ? tryNext(0) : (icon.style.visibility = "hidden");

  document.getElementById("activityPrev").classList.toggle("disabled", currentActivityIndex === 0);
  document.getElementById("activityNext").classList.toggle("disabled", currentActivityIndex === allActivities.length - 1);
  document.getElementById("activityCounter").textContent = `${currentActivityIndex + 1}/${allActivities.length}`;

  lucide.createIcons();
}

function navigateActivity(dir) {
  const next = currentActivityIndex + dir;
  if (next >= 0 && next < allActivities.length) displayActivity(next);
}

function applyDominantColorFromAvatar(imgSrc) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    const canvas = document.createElement("canvas");
    const size = 64;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;
    let r = 0, g = 0, b = 0, count = 0;
    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i + 3];
      if (alpha < 128) continue; 
      r += data[i]; g += data[i + 1]; b += data[i + 2]; count++;
    }
    if (!count) return;
    r = Math.round(r / count);
    g = Math.round(g / count);
    b = Math.round(b / count);
    const darken = (v, f) => Math.max(0, Math.min(255, Math.round(v * f)));
    const bgR = darken(r, 0.15), bgG = darken(g, 0.15), bgB = darken(b, 0.15);
    const bg2R = darken(r, 0.22), bg2G = darken(g, 0.22), bg2B = darken(b, 0.22);
    const cardR = darken(r, 0.28), cardG = darken(g, 0.28), cardB = darken(b, 0.28);
    const amberR = Math.min(255, r + 40), amberG = Math.min(255, g + 40), amberB = Math.min(255, b + 40);
    const root = document.documentElement;
    root.style.setProperty("--bg",   `rgb(${bgR},${bgG},${bgB})`);
    root.style.setProperty("--bg2",  `rgb(${bg2R},${bg2G},${bg2B})`);
    root.style.setProperty("--card", `rgb(${cardR},${cardG},${cardB})`);
    root.style.setProperty("--card-hover", `rgb(${darken(r,0.35)},${darken(g,0.35)},${darken(b,0.35)})`);
    root.style.setProperty("--border",  `rgba(${r},${g},${b},0.15)`);
    root.style.setProperty("--border2", `rgba(${r},${g},${b},0.28)`);
    root.style.setProperty("--amber",     `rgb(${amberR},${amberG},${amberB})`);
    root.style.setProperty("--amber-dim",  `rgba(${r},${g},${b},0.13)`);
    root.style.setProperty("--amber-dim2", `rgba(${r},${g},${b},0.24)`);
    root.style.setProperty("--banner-tint", `rgba(${r},${g},${b},0.85)`);
  };
  img.src = imgSrc;
}

function updatePresence(d) {
  const u = d.discord_user;
  const avatarEl = document.getElementById("avatarBig");
  const mobileAvatarEl = document.getElementById("mobileAvatar");
  const avatarHash = u.avatar;
  const avatarExt = avatarHash && avatarHash.startsWith("a_") ? "gif" : "png";
  const avatarSrc = avatarHash
    ? `https://cdn.discordapp.com/avatars/${u.id}/${avatarHash}.${avatarExt}?size=256`
    : `https://cdn.discordapp.com/embed/avatars/${(BigInt(u.id) >> 22n) % 6n}.png`;
  if (avatarEl && avatarEl.src !== avatarSrc) {
  avatarEl.src = avatarSrc;
  if ((localStorage.getItem("theme") || "pfp") === "pfp") {
    applyDominantColorFromAvatar(avatarSrc);
  }
}
  if (mobileAvatarEl && mobileAvatarEl.src !== avatarSrc) mobileAvatarEl.src = avatarSrc;
  document.getElementById("username").textContent = u.global_name || u.username;

  const decorEl = document.getElementById("avatarDecoration");
  if (decorEl) {
    const decoData = u.avatar_decoration_data;
    if (decoData && decoData.asset) {
      decorEl.src = `https://cdn.discordapp.com/avatar-decoration-presets/${decoData.asset}.png`;
      decorEl.style.display = "";
    } else {
      decorEl.style.display = "none";
    }
  }

  const guildTagEl  = document.getElementById("guildTag");
  const guildIconEl = document.getElementById("guildIcon");
  const wrapEl      = document.getElementById("guildTagWrap");
  const guild = u.primary_guild;

  if (guild && guild.tag) {
    if (guildTagEl) { guildTagEl.textContent = guild.tag; guildTagEl.style.display = ""; }
    if (wrapEl) wrapEl.style.display = "";
    if (guildIconEl) {
      const iconHash = guild.badge;
      const guildId  = guild.identity_guild_id;
      if (iconHash && guildId) {
        guildIconEl.src = `https://cdn.discordapp.com/clan-badges/${guildId}/${iconHash}.png?size=32`;
        guildIconEl.style.display = "";
        guildIconEl.onerror = () => { guildIconEl.style.display = "none"; };
      } else {
        guildIconEl.style.display = "none";
      }
    }
  } else {
    if (guildTagEl) guildTagEl.style.display = "none";
    if (guildIconEl) guildIconEl.style.display = "none";
    if (wrapEl) wrapEl.style.display = "none";
  }

  const s = STATUS_STYLES[d.discord_status] || STATUS_STYLES.offline;
  const pill = document.getElementById("statusPill");
  pill.style.background   = s.bg;
  pill.style.borderColor  = s.border;
  pill.style.color        = s.dot;
  document.getElementById("statusDot").style.background = s.dot;
  showStatus(document.getElementById("statusText"), s.text);

  let activities = d.activities?.filter(a => a.type === 0 || a.type === 2) || [];

  if (d.spotify && !activities.find(a => a.type === 2 && a.name === "Spotify")) {
    const sp = d.spotify;
    activities = [{
      name: "Spotify", details: sp.song, state: sp.artist,
      type: 2, assets: { large_image: sp.album_art_url },
    }, ...activities];
  }

  const card = document.getElementById("activityCard");
  if (activities.length) {
    allActivities = activities;
    currentActivityIndex = 0;
    card.classList.remove("hidden");
    displayActivity(0);
  } else {
    card.classList.add("hidden");
    allActivities = [];
  }
}

connectLanyard();

if (!DISCORD_USER_ID) {
  const avatar = "https://cdn.discordapp.com/embed/avatars/0.png";
  document.getElementById("avatarBig").src = avatar;
  document.getElementById("mobileAvatar").src = avatar;
  document.getElementById("username").textContent = "Adam";
  showStatus(document.getElementById("statusText"), "available");
}

function openSettings()  { document.getElementById("settingsModal").classList.add("open"); }
function closeSettings() { document.getElementById("settingsModal").classList.remove("open"); }
document.getElementById("settingsModal").addEventListener("click", e => {
  if (e.target.id === "settingsModal") closeSettings();
});

const CLIENT_STUDIO_GITHUB = "https://github.com/aidenhub/evren";

const projectData = {
  "Lumen": { lang: "// personal project", intro: "my main project right now.", description: "a tooling project in Luau.", images: [], roadmap: [] },
  "small Luau games": { lang: "// luau", intro: "small games and experiments.", description: "small games and experiments i make in Luau.", images: [], roadmap: [] },
  "adam.dev   this site": {
    lang: "// html · css · js · node",
    intro: "The portfolio you're looking at, designed, built, and deployed by me.",
    description: "A hand-coded personal site with no page framework: boot sequence, command palette, live Discord status, project galleries, and easter eggs.",
    images: ["images/showcase-perso1.png"],
    action: { href: "https://github.com/aexdm/angxl.dev.hub", label: "View on GitHub" },
    roadmap: [
      { cat: "Purpose",    title: "Why it exists",        desc: "A living portfolio to impress employers, devs, and visitors.", items: ["Show range: design + frontend + backend", "A personal, memorable web presence", "A playground for ideas & micro-interactions"], status: "done" },
      { cat: "Tech Stack", title: "What it's built with",  desc: "Vanilla frontend, lightweight Node backend.",               items: ["HTML / CSS / vanilla JS (no framework)", "Node.js + Express REST API", "SQLite (better-sqlite3) for persistence", "Discord OAuth2 + httpOnly session cookies"], status: "done" },
      { cat: "Features",   title: "What it does",          desc: "More than a static page.",                                 items: ["Live Discord status, commits & now-playing", "Command palette + keyboard navigation"], status: "done" },
      { cat: "Challenges", title: "Problems solved",       desc: "The hard parts, handled.",                                 items: ["Secure auth without leaking secrets to the client", "Rate limiting + input validation against abuse", "Server-side role checks (no client-trust)"], status: "done" }
    ],
  },
  "client studio": {
    lang: "// php · html · css · js",
    intro: "A full portfolio site built for an anonymous creative client.",
    description: "Built a complete portfolio site with a custom CMS from scratch. Includes an authenticated admin panel, project gallery with media support (images + video), theme customization, and Cloudinary integration for asset hosting. The client wanted full control over their content without touching code.",
    images: [
      "images/client-studio-redacted-1.png",
      "images/client-studio-redacted-2.png",
      "images/client-studio-redacted-3.png",
    ],
    action: { label: "View GitHub", href: CLIENT_STUDIO_GITHUB },
    roadmap: [
      { cat: "CMS",      title: "Admin Panel",    desc: "Full backend with login, sessions, brute-force protection.", items: ["Secure PHP auth with bcrypt", "Lockout system + activity log"], status: "done" },
      { cat: "Frontend", title: "Portfolio UI",   desc: "Public-facing portfolio with projects, skills, music.",      items: ["Tab navigation", "Project modal with gallery"], status: "done" },
      { cat: "Media",    title: "Cloudinary",     desc: "Cloud media upload and optimization.",                        items: ["Image + video upload via API", "Auto-quality transforms"], status: "done" },
    ],
  },
  "AW : Heart Of The Unreturned": {
    lang: "// lua",
    intro: "A Roblox fan game based on Abyss World. Built with a team.",
    description: "Heart Of The Unreturned is a Parkour Roblox fan game inspired by Abyss World. I used to work on this project, mainly fixing bugs. I am no longer involved.",
    images: [
      "images/hotu1.png",
      "images/hotu2.png",
      "images/hotu3.png",
      "images/hotu4.png",
    ],
    action: { label: "Play on Roblox", href: "https://www.roblox.com/games/132429881613824/ABYSS-WORLD-HOTU" },
    roadmap: [],
  },
  "Evren Studio": {
    lang: "// web · CMS · Cloudflare",
    intro: "I built a portfolio for Evren to showcase his films.",
    description: "I built a custom CMS so Evren can update each film’s title, poster and videos without editing code. Compare the UMAMI card in the gallery with its fields in the CMS.",
    images: ["images/evren-gallery.png", "images/evren-cms.png", "images/evren-home.png"],
    views: ["Films", "CMS", "Home"],
    action: { label: "Visit Evren Studio", href: "https://evren-studio.pages.dev/" },
  },
};

function openProjectModal(projectName) {
  // Temporarily unlisted from the portfolio.
  if (projectName === "Lumen") return;
  document.getElementById("projectModal").dataset.project = projectName;
  const translations = {
    "adam.dev   this site": {
      title: "adam.dev · ce site",
      intro: "J’ai conçu, développé et mis en ligne le site que tu visites.",
      description: "J’ai créé l’interface en HTML, CSS et JavaScript, sans framework. Elle intègre un terminal animé, mon statut Discord et des galeries de projets.",
      action: { ...projectData["adam.dev   this site"].action, label: "Voir sur GitHub" },
      roadmap: [
        { cat: "Objectif", title: "Présenter mon travail", desc: "Un portfolio qui évolue avec mes projets.", items: ["Montrer mes réalisations web et mes jeux", "Tester de nouvelles interactions"], status: "done" },
        { cat: "Technologies", title: "Architecture du site", desc: "Une interface en JavaScript et un serveur Node.js.", items: ["HTML, CSS et JavaScript", "API REST avec Express", "Stockage avec SQLite", "Connexion via Discord OAuth2"], status: "done" },
        { cat: "Fonctions", title: "Navigation et activité", desc: "Le site affiche mon activité récente.", items: ["Statut Discord, musique et derniers commits", "Palette de commandes et raccourcis clavier"], status: "done" },
        { cat: "Défis", title: "Sécuriser les accès", desc: "Le serveur vérifie les autorisations.", items: ["Protection des données de connexion", "Validation des saisies et limitation des requêtes", "Vérification des rôles côté serveur"], status: "done" }
      ]
    },
    "AW : Heart Of The Unreturned": {
      intro: "Un jeu de parkour sur Roblox inspiré d’Abyss World, créé en équipe.",
      description: "Je m’occupais surtout de corriger les bugs. Je ne participe plus au développement du jeu.",
      action: { ...projectData["AW : Heart Of The Unreturned"].action, label: "Jouer sur Roblox" }
    },
    "Evren Studio": {
      intro: "J’ai créé le portfolio d’Evren pour présenter ses films.",
      description: "Avec le CMS que j’ai développé, Evren peut modifier les titres, les affiches et les vidéos sans toucher au code. La fiche du film UMAMI reprend les informations saisies dans le CMS.",
      views: ["Films", "CMS", "Accueil"],
      action: { ...projectData[projectName].action, label: "Voir le site" },
    },
    "Lumen": { lang: "// projet personnel", intro: "mon projet principal en ce moment.", description: "un projet d’outils en Luau." },
    "small Luau games": { title: "petits jeux en Luau", intro: "des petits jeux et expérimentations.", description: "des petits jeux et expérimentations que je réalise en Luau." }
  };
  const data = { ...(projectData[projectName] || {}), ...(document.documentElement.lang === "fr" ? translations[projectName] : {}) };
  const images = data.images || [];
  const preview = document.getElementById("lumenPreview");
  preview.hidden = projectName !== "Lumen";
  const video = document.getElementById("lumenPreviewVideo");
  video.hidden = preview.hidden || !data.video;
  if (!video.hidden && video.getAttribute("src") !== data.video) video.src = data.video;
  document.querySelector(".pmodal-gallery-main").parentElement.hidden = images.length === 0;

  document.getElementById("pModalLang").textContent        = data.lang        || "// project";
  document.getElementById("pModalTitle").textContent       = (data.title || projectName);
  document.getElementById("pModalIntro").textContent       = data.intro        || "";
  document.getElementById("pModalDescription").textContent = data.description  || "";

  const mainImg = document.getElementById("pModalImgMain");
  document.getElementById("pModalAction").style.display = data.action?.href && data.action.href !== "#" ? "" : "none";
  if (images.length) mainImg.src = images[0]; else mainImg.removeAttribute("src");
  const views = document.getElementById("projectViews");
  const thumbs = document.getElementById("pModalThumbs");
  views.replaceChildren();
  views.hidden = !data.views;
  thumbs.hidden = !!data.views;
  mainImg.alt = (data.title || projectName);
  if (data.views) {
    const selectView = i => {
      mainImg.src = images[i];
      mainImg.alt = (data.title || projectName) + " · " + data.views[i];
      Array.from(views.children).forEach((button, idx) => {
        button.setAttribute("aria-pressed", String(idx === i));
      });
    };
    data.views.forEach((label, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pmodal-tab-btn";
      button.textContent = label;
      button.onclick = () => selectView(i);
      views.append(button);
    });
    selectView(0);
  }
  document.querySelectorAll(".pmodal-thumb").forEach((thumb, i) => {
    if (images[i] || images[0]) thumb.src = images[i] || images[0];
    else thumb.removeAttribute("src");
    thumb.style.display = images[i] ? "block" : "none";
    thumb.classList.toggle("active", i === 0);
    thumb.onclick = () => {
      mainImg.style.opacity = "0";
      setTimeout(() => { mainImg.src = images[i]; mainImg.style.opacity = "1"; }, 150);
      document.querySelectorAll(".pmodal-thumb").forEach(x => x.classList.remove("active"));
      thumb.classList.add("active");
    };
  });

  document.getElementById("pModalActionLabel").textContent = data.action?.label || "View Project";
  document.getElementById("pModalAction").href             = data.action?.href  || "#";

  const tabBtns        = document.getElementById("pModalTabBtns");
  const roadmapContent = document.getElementById("pModalRoadmapContent");
  tabBtns.innerHTML        = "";
  roadmapContent.innerHTML = "";

  const roadmap = data.roadmap || [];
  document.querySelector('.pmodal-roadmap-label').hidden = roadmap.length === 0;
  document.querySelector('.pmodal-roadmap-label').previousElementSibling.hidden = roadmap.length === 0;
  document.querySelector('.pmodal-action-wrap').hidden = !data.action?.href || data.action.href === '#';
  if (!roadmap.length) {
    roadmapContent.innerHTML = "";
  } else {
    roadmap.forEach((item, i) => {
      const btn = document.createElement("button");
      btn.className = "pmodal-tab-btn" + (i === 0 ? " active" : "");
      btn.textContent = item.cat;
      btn.onclick = () => {
        tabBtns.querySelectorAll(".pmodal-tab-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        roadmapContent.querySelectorAll(".pmodal-roadmap-panel").forEach(p => p.classList.remove("active"));
        document.getElementById(`pRoadmapPanel-${i}`).classList.add("active");
      };
      tabBtns.appendChild(btn);

      const statusClass = item.status === "done" ? "pmodal-status-done" : "pmodal-status-wip";
      const statusText = item.status === "done" ? localText("terminé", "done") : localText("en cours", "in progress");
      const panel = document.createElement("div");
      panel.className = "pmodal-roadmap-panel" + (i === 0 ? " active" : "");
      panel.id = `pRoadmapPanel-${i}`;
      panel.innerHTML = `
        <div class="pmodal-roadmap-card">
          <div class="pmodal-roadmap-card-title">${item.title}</div>
          <div class="pmodal-roadmap-card-desc">${item.desc}</div>
          <ul>${item.items.map(li => `<li>${li}</li>`).join("")}</ul>
          <span class="${statusClass}">${statusText}</span>
        </div>`;
      roadmapContent.appendChild(panel);
    });
  }

  document.getElementById("projectModal").classList.add("open");
  lucide.createIcons();
}

function closeProjectModal() {
  document.getElementById("lumenPreviewVideo").pause();
  document.getElementById("projectModal").classList.remove("open");
}

const lumenPreviewPanel = document.querySelector(".lumen-preview-panel");
const lumenSearch = document.getElementById("lumenSearch");
const lumenControls = [...lumenPreviewPanel.querySelectorAll("[data-lumen-control]")];
const lumenTabs = [...lumenPreviewPanel.querySelectorAll("[data-lumen-tab]")];
const lumenPanels = [...lumenPreviewPanel.querySelectorAll("[data-lumen-panel]")];
const lumenSearchEmpty = document.getElementById("lumenSearchEmpty");
let activeLumenTab = lumenTabs[0].dataset.lumenTab;
function updateLumenPanels() {
  const query = lumenSearch.value.trim().toLowerCase();
  for (const control of lumenControls) {
    control.hidden = !control.textContent.toLowerCase().includes(query);
  }
  for (const panel of lumenPanels) {
    panel.hidden = query ? !panel.querySelector("[data-lumen-control]:not([hidden])") : panel.dataset.lumenPanel !== activeLumenTab;
  }
  lumenSearchEmpty.hidden = !query || lumenPanels.some(panel => !panel.hidden);
}
lumenSearch.addEventListener("input", updateLumenPanels);
for (const tab of lumenTabs) {
  tab.addEventListener("click", () => {
    activeLumenTab = tab.dataset.lumenTab;
    for (const button of lumenTabs) button.setAttribute("aria-pressed", String(button === tab));
    lumenSearch.value = "";
    updateLumenPanels();
  });
}
document.getElementById("lumenPreviewSize").addEventListener("input", event => {
  const height = 64 * event.target.valueAsNumber / 100;
  lumenPreviewPanel.style.setProperty("--lumen-preview-height", `${height}px`);
});
document.getElementById("lumenPreviewTheme").addEventListener("change", event => {
  lumenPreviewPanel.dataset.theme = event.target.value;
});
document.getElementById("lumenPreviewAccent").addEventListener("input", event => {
  lumenPreviewPanel.style.setProperty("--lumen-accent", event.target.value);
});
document.getElementById("projectModal").addEventListener("click", e => {
  if (e.target.id === "projectModal") closeProjectModal();
});

document.querySelectorAll(".project-row, .project-card").forEach(row => {
  row.addEventListener("click", e => {
    e.preventDefault();
    const name = row.dataset.project || row.querySelector(".project-name, .project-card-name")?.textContent?.trim() || "";
    openProjectModal(name);
  });
});

const cycleWords = [
  { fr: "mon lit (beaucoup trop)", en: "my bed (a little too much)" },
  { fr: "l’argent", en: "money" },
  { fr: "Roblox", en: "Roblox" },
  { fr: "l’art", en: "art" },
  { fr: "mes potes", en: "my friends" },
  { fr: "coder", en: "coding" },
  { fr: "mon téléphone", en: "my phone" },
  { fr: "dessiner", en: "drawing" },
  { fr: "la mode", en: "fashion" },
  { fr: "le chaos", en: "chaos" },
  { fr: "l’été", en: "summer" },
  { fr: "Tyler, The Creator", en: "Tyler, The Creator" },
  { fr: "les animés", en: "anime" },
  { fr: "les mèmes", en: "memes" },
  { fr: "bien manger", en: "good food" },
  { fr: "dormir", en: "sleeping" },
  { fr: "les chats", en: "cats" },
  { fr: "l’ambiance", en: "the vibe" },
];

const aboutWord = document.getElementById("aboutWord");
if (aboutWord) {
  let wordIndex = 0;
  function renderWord() {
    const lang = document.documentElement.lang === "en" ? "en" : "fr";
    aboutWord.textContent = cycleWords[wordIndex][lang];
  }
  renderWord();
  document.addEventListener("langchange", renderWord);
  setInterval(() => {
    aboutWord.style.opacity = "0";
    aboutWord.style.transform = "translateY(-5px)";
    setTimeout(() => {
      wordIndex = (wordIndex + 1) % cycleWords.length;
      renderWord();
      aboutWord.style.opacity = "1";
      aboutWord.style.transform = "translateY(0)";
    }, 220);
  }, 1800);
}

const themes = {
  midnight: {
    "--bg": "#070a14", "--bg2": "#0d1120", "--card": "#111827", "--card-hover": "#1a2540",
    "--border": "rgba(99,130,255,0.1)", "--border2": "rgba(99,130,255,0.2)",
    "--text": "#e8ecff", "--muted": "rgba(180,190,255,0.45)",
    "--amber": "#6384ff", "--amber-dim": "rgba(99,130,255,0.12)", "--amber-dim2": "rgba(99,130,255,0.22)",
    "--green": "#4dd8ad", "--green-dim": "rgba(77,216,173,0.12)",
  },
  orange: {
    "--bg": "#0c0c0b", "--bg2": "#111110", "--card": "#161614", "--card-hover": "#1c1c19",
    "--border": "rgba(255,245,210,0.08)", "--border2": "rgba(255,245,210,0.15)",
    "--text": "#f5f0e8", "--muted": "rgba(245,240,232,0.4)",
    "--amber": "#e8a030", "--amber-dim": "rgba(232,160,48,0.1)", "--amber-dim2": "rgba(232,160,48,0.18)",
    "--green": "#5dba7e", "--green-dim": "rgba(93,186,126,0.12)",
  },
  red:      { "--amber": "#ff4d4d" },
  blue:     { "--amber": "#4da6ff" },
  green:    { "--amber": "#5dba7e" },
  purple:   { "--amber": "#d946ef" },
  pink:     { "--amber": "#ec4899" },
  cyan:     { "--amber": "#06b6d4" },
  rose: {
    "--bg": "#120a0d", "--bg2": "#1e1015", "--card": "#2a1520", "--card-hover": "#361a28",
    "--border": "rgba(251,113,133,0.1)", "--border2": "rgba(251,113,133,0.2)",
    "--text": "#ffe8ed", "--muted": "rgba(255,180,195,0.45)",
    "--amber": "#fb7185", "--amber-dim": "rgba(251,113,133,0.12)", "--amber-dim2": "rgba(251,113,133,0.22)",
    "--green": "#f472b6", "--green-dim": "rgba(244,114,182,0.12)",
  },
};

function setTheme(name) {
  const root     = document.documentElement;
  const base     = themes.midnight;
  const selected = themes[name] || base;

  if (name === "pfp") {
    const avatarEl = document.getElementById("avatarBig");
    if (avatarEl && avatarEl.src && !avatarEl.src.endsWith("/")) {
      applyDominantColorFromAvatar(avatarEl.src);
    }
  } else {
    for (const key in base) root.style.setProperty(key, base[key]);
    for (const key in selected) root.style.setProperty(key, selected[key]);
  }

  localStorage.setItem("theme", name);
}

function updateThemeButtons() {
  const saved = localStorage.getItem("theme") || "default";
  document.querySelectorAll(".theme-grid button").forEach(btn => {
    btn.classList.remove("active-theme");
  });
  const active = document.querySelector(`.theme-grid button[onclick*="setTheme('${saved}')"]`);
  if (active) active.classList.add("active-theme");
}

const eggSounds = ["amogus1", "amogus2", "amogus3"];
document.getElementById("easterEgg").addEventListener("click", () => {
  const id    = eggSounds[Math.floor(Math.random() * eggSounds.length)];
  const audio = document.getElementById(id);
  if (!audio) return;
  audio.currentTime = 0;
  audio.play().catch(() => {}); 
});

window.addEventListener("load", () => {
  const saved = localStorage.getItem("theme") || "pfp";
  setTheme(saved);
  setTimeout(updateThemeButtons, 100);
});



const ADAM_BIRTHDATE = "2008-09-22"; 
const ADAM_EMAIL     = "adamchettouh63@gmail.com";
const ADAM_GITHUB    = "https://github.com/aexdm";
const ADAM_DISCORD_INVITE = ""; 

const $  = (id) => document.getElementById(id);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function fmtDuration(ms) {
  const s = Math.floor(ms / 1000);
  const days = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return `${days.toLocaleString(document.documentElement.lang)}${localText("j","d")} ${String(h).padStart(2,'0')}h ${String(m).padStart(2,'0')}m ${String(ss).padStart(2,'0')}s`;
}
function relativeTime(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (isFrench()) {
    if (m < 1) return "à l’instant";
    if (m < 60) return `il y a ${m} min`;
    if (m < 1440) return `il y a ${Math.floor(m / 60)} h`;
    const days = Math.floor(m / 1440);
    return days < 30 ? `il y a ${days} j` : `il y a ${Math.floor(days / 30)} mois`;
  }
  if (m < 1)   return "just now";
  if (m < 60)  return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24)  return `${h} hr ago`;
  const d = Math.floor(h / 24);
  if (d < 30)  return `${d} day${d>1?'s':''} ago`;
  const mo = Math.floor(d / 30);
  return `${mo} mo ago`;
}

const bootLines = () => [
  ['dim',    '[    0.000000] ' + localText('démarrage du noyau adam.dev v3.17', 'booting adam.dev kernel v3.17 ...'),                240],
  ['',       '[    0.0123] ' + localText('test mémoire ... <span class="ok">OK</span> 32 Go', 'checking memory ........... <span class="ok">OK</span> 32gb'),                170],
  ['',       '[    0.0211] ' + localText('test de l’écran ... <span class="ok">1920×1080 @ 240hz</span>', 'verifying display ........... <span class="ok">1920×1080 @ 240hz</span>'), 170],
  ['',       '[    0.0341] ' + localText('montage de /home/adam ... <span class="ok">OK</span>', 'mounting /home/adam ....... <span class="ok">OK</span>'),                 85],
  ['',       '[    0.0428] ' + localText('montage de /dev/projects ... <span class="ok">OK</span>', 'mounting /dev/projects ...... <span class="ok">OK</span>'),                85],
  ['',       '[    0.0512] ' + localText('chargement de la caféine ... <span class="ok">OK</span> <span class="dim">(café froid détecté)</span>', 'loading caffeine module .... <span class="ok">OK</span> <span class="dim">(cold coffee detected)</span>'), 100],
  ['',       '[    0.0644] ' + localText('initialisation du clavier ... <span class="ok">OK</span> <span class="dim">(mécanique, bruyant)</span>', 'initializing keyboard ....... <span class="ok">OK</span> <span class="dim">(mechanical, loud)</span>'),     90],
  ['',       '[    0.0833] ' + localText('résolution DNS api.lanyard.rest ... <span class="ok">OK</span>', 'resolving dns api.lanyard.rest <span class="ok">OK</span>'),  90],
  ['',       '[    0.0961] ' + localText('négociation TLS ... <span class="ok">tls 1.3</span>', 'negotiating tls ............. <span class="ok">tls 1.3</span>'), 85],
  ['',       '[    0.1129] ' + localText('démarrage du scintillement ... <span class="ok">OK</span>', 'starting twinkle subsystem .. <span class="ok">OK</span>'),     85],
  ['',       '[    0.1322] ' + localText('création de la carte du ciel ... <span class="ok">22 étoiles</span>', 'generating constellation map  <span class="ok">22 stars</span>'), 100],
  ['',       '[    0.1547] ' + localText('chargement des thèmes ... <span class="ok">10 thèmes</span>', 'loading themes .............. <span class="ok">10 themes</span>'),  85],
  ['',       '[    0.1718] ' + localText('chargement des curseurs ... <span class="ok">★ étoiles</span>', 'mounting cursor pack ........ <span class="ok">★ stars</span>'),  85],
  ['',       '[    0.1922] ' + localText('contrôle du sommeil ... <span class="warn">DÉFICIT</span> <span class="dim">(estimation -3h)</span>', 'checking sleep status ....... <span class="warn">DEFICIT</span> <span class="dim">(estimated -3h)</span>'), 110],
  ['',       '[    0.2107] ' + localText('connexion à Discord ... <span class="accent">connecté</span>', 'linking discord presence .... <span class="accent">connected</span>'), 100],
  ['',       '[    0.2244] ' + localText('ajout des surprises ... <span class="ok">3 sons</span>', 'spawning easter eggs ........ <span class="ok">3 sounds</span>'),         85],
  ['',       '[    0.2398] ' + localText('activation des commandes ... <span class="ok">⌘ K</span>', 'enabling command palette .... <span class="ok">⌘ K</span>'),               85],
  ['',       '[    0.2541] ' + localText('raccourcis clavier ... <span class="ok">OK</span> <span class="dim">(touche ?)</span>', 'mounting keyboard shortcuts . <span class="ok">OK</span> <span class="dim">(press ?)</span>'), 100],
  ['',       '[    0.2703] ' + localText('indexation des projets ... <span class="ok">4 trouvés</span>', 'indexing projects ........... <span class="ok">4 found</span>'),          85],
  ['',       '[    0.3019] ' + localText('initialisation de l’interface ... <span class="ok">OK</span>', 'hydrating ui state .......... <span class="ok">OK</span>'),                85],
  ['',       '[    0.3166] ' + localText('tests automatiques ... <span class="ok">112/112 réussis</span>', 'running self-tests .......... <span class="ok">112/112 passed</span>'),    125],
  ['dim',    '[    0.3322] ' + localText('tous les systèmes sont opérationnels', 'all systems nominal'),                                                     175],
  ['',       ''],
  ['accent', '$ ./welcome --user=adam',                                                             225],
];
async function runBoot() {
  if (sessionStorage.getItem('booted') === '1') {
    $('bootOverlay')?.remove();
    return;
  }
  const stream = $('bootStream');
  const fill   = $('bootProgressFill');
  const pct    = $('bootProgressPct');
  const overlay = $('bootOverlay');
  if (!overlay) return;
  let skipped = false;
  const skip = () => {
    if (skipped) return;
    skipped = true;
    overlay.classList.add('gone');
    setTimeout(() => overlay.remove(), 300);
    sessionStorage.setItem('booted', '1');
  };
  document.addEventListener('keydown', skip, { once: true });
  overlay.addEventListener('click', skip, { once: true });

  const lines = bootLines();
  for (let i = 0; i < lines.length; i++) {
    if (skipped) return;
    const [klass, line, pace = 170] = lines[i];
    const div = document.createElement('div');
    if (klass) div.className = klass;
    div.innerHTML = line || '&nbsp;';
    stream.appendChild(div);
    
    const p = Math.round(((i + 1) / lines.length) * 100);
    if (fill) fill.style.width = p + '%';
    if (pct)  pct.textContent  = p + '%';
    await sleep(pace);
  }
  if (skipped) return;
  await sleep(350);
  skip();
}

async function typeInto(el, text, speed = 35) {
  el.textContent = '';
  for (const ch of text) {
    el.textContent += ch;
    await sleep(speed + Math.random() * 30);
  }
}
function uptimeDays() {
  return Math.floor((Date.now() - new Date(ADAM_BIRTHDATE).getTime()) / 86400000);
}
async function runHomeTerminal() {
  const cmd = $('termCmd');
  const cur = $('termCursor');
  const out = $('termOut');
  if (!cmd || !out) return;

  await sleep(400);
  await typeInto(cmd, './welcome.sh');
  await sleep(280);
  cur.style.display = 'none';

  const count = terminalRows().length;
  for (let i = 0; i < count; i++) {
    const row = document.createElement('div');
    row.className = 'row';
    renderTerminalRow(row, i);
    out.appendChild(row);
    await sleep(140);
  }
  tickTerminal();
  setInterval(tickTerminal, 1000);
  const ctr = $('ctrUptime');
  if (ctr) ctr.textContent = uptimeDays().toLocaleString(document.documentElement.lang);
}

function terminalRows() {
  const rows = isFrench() ? [
    ['pseudo', '<span class="accent">adam</span> <span class="dim">(il)</span>'],
    ['profil', 'développeur de 18 ans · web + Luau + C#'],
    ['lieu', 'quelque part sur ma chaise'],
    ['âge', '<span class="live" id="liveUptime"> </span>'],
    ['projets', `${document.querySelectorAll('.proj[data-project]').length} projets · web + Luau + outils`],
    ['actu', 'je développe des <span class="accent">petits jeux en Luau</span>'],
    ['statut', $('statusText').textContent],
  ] : [
    ['user',     '<span class="accent">adam</span> <span class="dim">(he/him)</span>'],
    ['role',     '18 y/o dev · web + luau + c#'],
    ['location', 'the chair, somewhere'],
    ['uptime',   `<span class="live" id="liveUptime"> </span>`],
    ['projects', `${document.querySelectorAll('.proj[data-project]').length} projects · web + luau + tools`],
    ['now',      'building <span class="accent">small Luau games</span>'],
    ['status',   document.getElementById('statusText')?.textContent || 'unavailable'],
  ];
  return rows;
}

function renderTerminalRow(div, i) {
  const [k, v] = terminalRows()[i];
  div.innerHTML = `<span class="arrow">→</span><span class="key">${k}</span><span class="val">${v}</span>`;
  if (i === 6) div.querySelector('.val').id = 'termStatus';
}

function tickTerminal() {
  const live = $('liveUptime');
  const duration = fmtDuration(Date.now() - new Date(ADAM_BIRTHDATE).getTime());
  $('nsUptime').textContent = duration.split(' ')[0];
  if (!live) return;
  live.textContent = duration;
}

const PALETTE_ITEMS = [
  { id: 'tab-home',     label: 'Home',                  sub: 'go to home',         icon: 'terminal',    tag: 'tab',   action: () => switchTab('home') },
  { id: 'tab-about',    label: 'About',                 sub: 'go to about',        icon: 'user-circle', tag: 'tab',   action: () => switchTab('about') },
  { id: 'tab-projects', label: 'Projects',              sub: 'go to projects',     icon: 'layers',      tag: 'tab',   action: () => switchTab('projects') },
  { id: 'open-hotu',    label: 'Open HOTU',             sub: 'roblox parkour fan game', icon: 'gamepad-2', tag: 'project', action: () => { switchTab('projects'); setTimeout(() => openProjectModal('AW : Heart Of The Unreturned'), 320); } },
  { id: 'github',       label: 'GitHub',                sub: ADAM_GITHUB,            icon: 'github',     tag: 'link',  action: () => window.open(ADAM_GITHUB, '_blank') },
  { id: 'copy-email',   label: 'Copy email',            sub: ADAM_EMAIL,             icon: 'mail',       tag: 'copy',  action: () => copyText(ADAM_EMAIL, localText("adresse copiée","email copied")) },
  { id: 'theme-pfp',     label: 'Theme: pfp (auto)',    sub: 'derive from avatar',   icon: 'paintbrush', tag: 'theme', action: () => setThemeAndPersist('pfp') },
  { id: 'theme-midnight',label: 'Theme: midnight',      sub: 'deep blue',            icon: 'moon',       tag: 'theme', action: () => setThemeAndPersist('midnight') },
  { id: 'theme-orange',  label: 'Theme: orange',        sub: 'warm amber',           icon: 'sun',        tag: 'theme', action: () => setThemeAndPersist('orange') },
  { id: 'theme-rose',    label: 'Theme: rose',          sub: 'soft pink',            icon: 'flower',     tag: 'theme', action: () => setThemeAndPersist('rose') },
  { id: 'theme-red',     label: 'Theme: red',           sub: '',                     icon: 'circle',     tag: 'theme', action: () => setThemeAndPersist('red') },
  { id: 'theme-blue',    label: 'Theme: blue',          sub: '',                     icon: 'circle',     tag: 'theme', action: () => setThemeAndPersist('blue') },
  { id: 'theme-green',   label: 'Theme: green',         sub: '',                     icon: 'circle',     tag: 'theme', action: () => setThemeAndPersist('green') },
  { id: 'theme-purple',  label: 'Theme: purple',        sub: '',                     icon: 'circle',     tag: 'theme', action: () => setThemeAndPersist('purple') },
  { id: 'theme-pink',    label: 'Theme: pink',          sub: '',                     icon: 'circle',     tag: 'theme', action: () => setThemeAndPersist('pink') },
  { id: 'theme-cyan',    label: 'Theme: cyan',          sub: '',                     icon: 'circle',     tag: 'theme', action: () => setThemeAndPersist('cyan') },
  { id: 'shortcuts',     label: 'Show keyboard shortcuts', sub: 'press ? anytime',   icon: 'keyboard',   tag: 'help',  action: () => toggleShortcuts(true) },
  { id: 'settings',      label: 'Open settings',        sub: '',                    icon: 'settings-2', tag: 'app',   action: () => openSettings() },
  { id: 'easter',        label: 'amogus',               sub: 'play random sound',    icon: 'volume-2',   tag: 'fun',   action: () => $('easterEgg')?.click() },
];

let paletteOpen = false, paletteIdx = 0, paletteFiltered = [];
function openPalette() {
  paletteOpen = true;
  paletteIdx = 0;
  $('palette').classList.add('open');
  $('palette').setAttribute('aria-hidden', 'false');
  const inp = $('paletteInput');
  inp.value = '';
  inp.focus();
  renderPalette('');
}
function closePalette() {
  paletteOpen = false;
  $('palette').classList.remove('open');
  $('palette').setAttribute('aria-hidden', 'true');
}
function fuzzyScore(q, s) {
  q = q.toLowerCase(); s = s.toLowerCase();
  if (!q) return 1;
  if (s.includes(q)) return 100 - (s.indexOf(q));

  let qi = 0;
  for (let i = 0; i < s.length && qi < q.length; i++) if (s[i] === q[qi]) qi++;
  return qi === q.length ? 10 : 0;
}
const themeNames = { pfp: "avatar", midnight: "bleu nuit", orange: "orange", rose: "vieux rose", red: "rouge", blue: "bleu", green: "vert", purple: "violet", pink: "rose", cyan: "cyan" };
const commandLabels = {
  "tab-home": ["Accueil", "aller à l’accueil"],
  "tab-about": ["À propos", "en savoir plus sur moi"],
  "tab-projects": ["Projets", "voir mes projets"],
  "tab-uses": ["Matériel", "mon matériel et mes logiciels"],
  "open-hotu": ["Ouvrir HOTU", "jeu de parkour sur Roblox"],
  "copy-email": ["Copier mon adresse e-mail", ADAM_EMAIL],
  github: ["GitHub", ADAM_GITHUB],
  shortcuts: ["Afficher les raccourcis clavier", "touche ?"],
  settings: ["Ouvrir les réglages"],
  easter: ["amogus", "jouer un son aléatoire"],
  bsod: ["Écran bleu", "touche B"],
  matrix: ["Pluie de caractères", "touche M"]
};
function translateCommand(item) {
  if (!isFrench()) return item;
  const tags = {tab:"onglet", project:"projet", link:"lien", copy:"copie", theme:"thème", help:"aide", app:"site", fun:"bonus"};
  const [label, sub = ""] = item.tag === 'theme'
    ? ['Thème · ' + themeNames[item.id.slice(6)], item.id === 'theme-pfp' ? "couleurs de l’avatar" : ""]
    : commandLabels[item.id] || [item.label, item.sub];
  return { ...item, label, sub, tag: tags[item.tag] || item.tag };
}

function renderPalette(q) {
  const results = $('paletteResults');
  results.innerHTML = '';
  paletteFiltered = PALETTE_ITEMS.map(translateCommand)
    .map(it => ({ it, score: Math.max(fuzzyScore(q, it.label), fuzzyScore(q, it.sub || ''), fuzzyScore(q, it.tag || '')) }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(x => x.it);

  if (!paletteFiltered.length) {
    const empty = document.createElement('div');
    empty.className = 'palette-empty';
    empty.textContent = localText(`Aucune commande pour « ${q} »`, `No commands match "${q}"`);
    results.append(empty);
    return;
  }
  paletteFiltered.forEach((it, i) => {
    const row = document.createElement('div');
    row.className = 'palette-item' + (i === paletteIdx ? ' active' : '');
    row.innerHTML = `
      <i data-lucide="${it.icon}"></i>
      <div><span>${it.label}</span>${it.sub ? `<span class="pi-sub">${it.sub}</span>` : ''}</div>
      <span class="pi-tag">${it.tag || ''}</span>`;
    row.addEventListener('click', () => { closePalette(); it.action(); });
    row.addEventListener('mouseenter', () => { paletteIdx = i; updatePaletteActive(); });
    results.appendChild(row);
  });
  if (window.lucide) lucide.createIcons();
}
function updatePaletteActive() {
  const items = document.querySelectorAll('.palette-item');
  items.forEach((el, i) => el.classList.toggle('active', i === paletteIdx));
  const active = items[paletteIdx];
  if (active) active.scrollIntoView({ block: 'nearest' });
}
function copyText(t, msg) {
  navigator.clipboard?.writeText(t).then(() => toast(msg)).catch(() => toast(localText("presse-papiers bloqué", "clipboard blocked")));
}
function setThemeAndPersist(name) { setTheme(name); updateThemeButtons(); toast(localText(`thème · ${themeNames[name]}`, `theme: ${name}`)); }

function toast(msg) {
  let t = document.getElementById('__toast');
  if (!t) {
    t = document.createElement('div');
    t.id = '__toast';
    Object.assign(t.style, {
      position: 'fixed', bottom: '24px', left: '50%', transform: 'translateX(-50%)',
      background: 'var(--card)', color: 'var(--text)',
      border: '1px solid var(--border2)', padding: '8px 14px',
      borderRadius: '8px', fontFamily: 'var(--mono)', fontSize: '12px',
      zIndex: 99999, opacity: 0, transition: 'opacity .2s ease',
      boxShadow: '0 12px 30px -10px rgba(0,0,0,0.5)',
    });
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.style.opacity = 1;
  clearTimeout(t.__timer);
  t.__timer = setTimeout(() => { t.style.opacity = 0; }, 1600);
}

function toggleShortcuts(force) {
  const el = $('shortcuts');
  const open = force ?? !el.classList.contains('open');
  el.classList.toggle('open', open);
  el.setAttribute('aria-hidden', open ? 'false' : 'true');
}

const TAB_BY_KEY = { '1': 'home', '2': 'projects', '3': 'about', '4': 'now' };
const VIM_TAB    = { 'h': 'home', 'a': 'about', 'p': 'projects', 'n': 'now' };
const THEME_CYCLE = ['pfp','midnight','orange','red','blue','green','purple','pink','cyan','rose'];

let vimPending = false, vimTimer = null;
window.addEventListener('keydown', (e) => {
  const t = e.target;
  const inField = (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);

  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    paletteOpen ? closePalette() : openPalette();
    return;
  }

  if (paletteOpen) {
    if (e.key === 'Escape')      { e.preventDefault(); closePalette(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); if (paletteIdx < paletteFiltered.length - 1) { paletteIdx++; updatePaletteActive(); } }
    else if (e.key === 'ArrowUp')   { e.preventDefault(); if (paletteIdx > 0) { paletteIdx--; updatePaletteActive(); } }
    else if (e.key === 'Enter')     { e.preventDefault(); const it = paletteFiltered[paletteIdx]; if (it) { closePalette(); it.action(); } }
    return;
  }

  if (inField) return;

  if (e.key === 'Escape') {
    closeSettings(); closeProjectModal(); toggleShortcuts(false);
    return;
  }
  if (e.key === '?') { e.preventDefault(); toggleShortcuts(); return; }
  if (e.key === 't') {
    const cur = localStorage.getItem('theme') || 'pfp';
    const next = THEME_CYCLE[(THEME_CYCLE.indexOf(cur) + 1) % THEME_CYCLE.length];
    setThemeAndPersist(next);
    return;
  }
  if (TAB_BY_KEY[e.key]) { switchTab(TAB_BY_KEY[e.key]); return; }

  if (e.key === 'g' && !vimPending) {
    vimPending = true;
    vimTimer = setTimeout(() => { vimPending = false; }, 700);
    return;
  }
  if (vimPending && VIM_TAB[e.key.toLowerCase()]) {
    clearTimeout(vimTimer); vimPending = false;
    switchTab(VIM_TAB[e.key.toLowerCase()]);
  }
});
$('paletteInput')?.addEventListener('input', (e) => {
  paletteIdx = 0;
  renderPalette(e.target.value);
});
$('palette')?.addEventListener('click', (e) => {
  if (e.target.id === 'palette') closePalette();
});

(function cursorTrail() {
  const c = $('trailCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  function resize() { c.width = innerWidth; c.height = innerHeight; }
  resize(); addEventListener('resize', resize);

  const particles = [];
  let lastSpawn = 0;
  addEventListener('mousemove', (e) => {
    const now = performance.now();
    if (now - lastSpawn < 22) return; 
    lastSpawn = now;
    particles.push({
      x: e.clientX, y: e.clientY,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4 + 0.2,
      size: 2 + Math.random() * 2.5,
      life: 1,
      decay: 0.025 + Math.random() * 0.02,
    });
    if (particles.length > 90) particles.splice(0, particles.length - 90);
  });

  function accent(alpha) {
    const v = (getComputedStyle(document.documentElement).getPropertyValue('--amber') || '#e8a030').trim();
    if (v.startsWith('#')) {
      const n = v.length === 4
        ? v.slice(1).split('').map(c => parseInt(c+c,16))
        : [parseInt(v.slice(1,3),16), parseInt(v.slice(3,5),16), parseInt(v.slice(5,7),16)];
      return `rgba(${n[0]},${n[1]},${n[2]},${alpha})`;
    }
    if (v.startsWith('rgb')) {
      const m = v.match(/\d+/g);
      return `rgba(${m[0]},${m[1]},${m[2]},${alpha})`;
    }
    return `rgba(232,160,48,${alpha})`;
  }
  function tinyStar(x, y, r, a) {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const ang = -Math.PI/2 + i * (Math.PI * 2 / 5);
      const ang2 = ang + Math.PI / 5;
      ctx.lineTo(x + Math.cos(ang) * r,  y + Math.sin(ang) * r);
      ctx.lineTo(x + Math.cos(ang2) * r * 0.45, y + Math.sin(ang2) * r * 0.45);
    }
    ctx.closePath();
    ctx.fillStyle = accent(a);
    ctx.fill();
  }

  function loop() {
    ctx.clearRect(0, 0, c.width, c.height);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx; p.y += p.vy;
      p.life -= p.decay;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      tinyStar(p.x, p.y, p.size * p.life, 0.55 * p.life);
    }
    requestAnimationFrame(loop);
  }
  loop();
})();

document.getElementById('pModalImgMain').addEventListener('click', () => {
  const src = document.getElementById('pModalImgMain').src;
  document.getElementById('imgZoomTarget').src = src;
  document.getElementById('imgZoomOverlay').classList.add('open');
});

(function(){
  const code = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
  let i = 0;
  window.addEventListener('keydown', e => {
    if (e.key === code[i]) { i++; if (i === code.length) { i = 0; $('easterEgg')?.click(); toast(localText("🎮 code secret activé","🎮 cheat code activated")); } }
    else i = 0;
  });
})();

function bindTilt() {
  document.querySelectorAll('.project-card, .proj').forEach(card => {
    if (card.__tilt) return;
    card.__tilt = true;
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top)  / r.height;
      const rx = (py - 0.5) * -6;
      const ry = (px - 0.5) *  8;
      card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(0)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });
}

function bindProjectFilters() {
  const row = document.getElementById('projFilters');
  if (!row || row.__bound) return;
  row.__bound = true;

  const all = document.querySelectorAll('.proj');
  const counts = { all: all.length, live: 0, wip: 0 };
  all.forEach(c => { counts[c.dataset.status] = (counts[c.dataset.status] || 0) + 1; });
  row.querySelectorAll('.proj-filter-count').forEach(el => {
    el.textContent = counts[el.dataset.count] ?? 0;
  });

  row.addEventListener('click', (e) => {
    const btn = e.target.closest('.proj-filter');
    if (!btn) return;
    row.querySelectorAll('.proj-filter').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const f = btn.dataset.filter;
    document.querySelectorAll('.proj').forEach(card => {
      const show = (f === 'all') || (card.dataset.status === f);
      card.classList.toggle('is-hidden', !show);
    });
  });

  document.querySelectorAll('.proj').forEach(card => {
    card.addEventListener('click', () => {
      const name = card.dataset.project;
      if (name && typeof openProjectModal === 'function') openProjectModal(name);
    });
  });
}

async function renderGitLog() {
  const body = $('gitLogBody');
  if (!body) return;
  try {
    const res = await fetch('https://api.github.com/repos/aexdm/client-portfolio/commits?per_page=6');
    const commits = await res.json();
    if (!Array.isArray(commits)) throw new Error();
    body.innerHTML = commits.map(c => {
      const msg   = c.commit.message.split('\n')[0];
      const scope = msg.includes(':') ? msg.split(':')[0] : '<span data-fr="mise à jour" data-en="update">' + localText('mise à jour', 'update') + '</span>';
      const text  = msg.includes(':') ? msg.split(':').slice(1).join(':').trim() : msg;
      const iso   = c.commit.author.date;
      const hash  = c.sha.slice(0, 7);
      return `<div class="git-row">
        <a href="${c.html_url}" target="_blank" rel="noopener" class="git-hash" style="text-decoration:none;">${hash}</a>
        <span class="git-msg"><span class="scope">[${scope}]</span>${text}</span>
        <span class="git-time" data-iso="${iso}">${relativeTime(iso)}</span>
      </div>`;
    }).join('');
  } catch {
    body.innerHTML = '<div class="git-row"><span class="git-msg" style="color:var(--muted);"><span data-fr="Impossible de charger les commits" data-en="could not load commits">' + localText("Impossible de charger les commits", "could not load commits") + '</span></span></div>';
  }
}
function refreshGitTimes() {
  document.querySelectorAll('.git-time[data-iso], .now-git-time[data-iso]').forEach(el => {
    el.textContent = relativeTime(el.dataset.iso);
  });
}

const NOW_ISO = new Date().toISOString();

const REPO = "aexdm/angxl.dev.hub";

function updateNowStamp() {
  const el = document.getElementById('nowUpdated');
  if (el) el.textContent = relativeTime(NOW_ISO);
}

async function fetchNowPlaying() {
  const card = document.getElementById('npCard');
  const art = document.getElementById('npArt');
  const track = document.getElementById('npTrack');
  const artist = document.getElementById('npArtist');
  try {
    const res = await fetch(`https://api.lanyard.rest/v1/users/${DISCORD_USER_ID}`);
    const data = await res.json();
    if (data?.data?.spotify) {
      const s = data.data.spotify;
      track.textContent = s.song;
      artist.textContent = s.artist;
      art.src = s.album_art_url;
      card.style.display = 'flex';
    } else {
      card.style.display = 'none';
    }
    const d = data?.data?.discord_status || 'offline';
    const el = document.getElementById('nsDiscord');
    if (el) {
      const s = STATUS_STYLES[d] || STATUS_STYLES.offline;
      el.innerHTML = `<span class="live" style="color:${s.dot}">●</span> <span></span>`;
      showStatus(el.lastElementChild, s.text);
    }
  } catch {}
}

async function renderNowGitLog() {
  const body = document.getElementById('nowGitLog');
  if (!body) return;
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/commits?per_page=5`);
    const commits = await res.json();
    if (!Array.isArray(commits)) throw new Error();
    body.innerHTML = commits.map(c => {
      const msg = c.commit.message.split('\n')[0];
      const hash = c.sha.slice(0, 7);
      return `<div class="now-git-row">
        <a href="${c.html_url}" target="_blank" rel="noopener" class="now-git-hash">${hash}</a>
        <span class="now-git-msg">${msg}</span>
        <span class="now-git-time" data-iso="${c.commit.author.date}">${relativeTime(c.commit.author.date)}</span>
      </div>`;
    }).join('');
  } catch {
    body.innerHTML = '<div class="now-loading"><span data-fr="Impossible de charger les commits" data-en="failed to load commits">' + localText("Impossible de charger les commits", "failed to load commits") + '</span></div>';
  }
}

function populateSiteStats() {
  const files = document.querySelectorAll('link[rel="stylesheet"], script[src], img[src], source[src]');
  const cssSize = document.querySelector('link[rel="stylesheet"][href*="index.css"]') ? '43kb' : ' ';
  const jsSize = document.querySelector('script[src*="index.js"]') ? '44kb' : ' ';
  const count = document.querySelectorAll('.proj').length;
  const fEl = document.getElementById('nsFiles'); if (fEl) fEl.textContent = files.length + localText(" ressources", " assets");
  const cEl = document.getElementById('nsCss'); if (cEl) cEl.textContent = cssSize;
  const jEl = document.getElementById('nsJs'); if (jEl) jEl.textContent = jsSize;
  const pEl = document.getElementById('nsProjCount'); if (pEl) pEl.textContent = count;
}

window.addEventListener('load', async () => {

  await runBoot();
  runHomeTerminal();
  await renderGitLog();
  setInterval(refreshGitTimes, 30000);
  bindTilt();
  bindProjectFilters();
  if (window.lucide) lucide.createIcons();
});

let _nowInit = false;
function initNowTab() {
  if (_nowInit) return;
  _nowInit = true;
  try { updateNowStamp(); } catch {}
  try { fetchNowPlaying(); } catch {}
  setInterval(() => { try { fetchNowPlaying(); } catch {} }, 15000);
  try { renderNowGitLog(); } catch {}
  try { populateSiteStats(); } catch {}
}

const _origSwitchTab = window.switchTab;
window.switchTab = function (id) {
  _origSwitchTab(id);
  if (id === 'now') setTimeout(initNowTab, 100);
  if (id === 'projects') setTimeout(() => { bindTilt(); bindProjectFilters(); }, 50);
};

(function () {
  const BIRTH = new Date(ADAM_BIRTHDATE).getTime();
  const el = document.getElementById('ctrAge');
  if (!el) return;
  function tick() {
    const diff = Date.now() - BIRTH;
    const years  = diff / (365.25 * 24 * 3600 * 1000);
    el.textContent = years.toFixed(9);
  }
  tick();
  setInterval(tick, 100);
})();

(async function () {
  const el = document.getElementById('ctrVisitors');
  if (!el) return;
  try {
    const res = await fetch('/api/visitor');
    const data = await res.json();
    el.textContent = data.count.toLocaleString();
  } catch {
    el.textContent = '0';
  }
})();

function triggerBsod() {
  const overlay = document.getElementById('bsodOverlay');
  if (!overlay) return;
  overlay.classList.add('open');
  overlay.setAttribute('aria-hidden', 'false');
  let pct = 0;
  const pctEl = document.getElementById('bsodPct');
  const iv = setInterval(() => {
    pct += Math.floor(Math.random() * 4) + 1;
    if (pct >= 100) { pct = 100; clearInterval(iv); }
    if (pctEl) pctEl.textContent = pct + localText(" % terminé", "% complete");
  }, 80);
}
function closeBsod() {
  const overlay = document.getElementById('bsodOverlay');
  if (!overlay) return;
  overlay.classList.remove('open');
  overlay.setAttribute('aria-hidden', 'true');
}

let matrixActive = false;
let matrixCanvas, matrixCtx, matrixRaf;

function triggerMatrix() {
  if (matrixActive) { closeMatrix(); return; }
  matrixActive = true;
  matrixCanvas = document.createElement('canvas');
  matrixCanvas.style.cssText = 'position:fixed;inset:0;z-index:99997;pointer-events:none;';
  matrixCanvas.width  = window.innerWidth;
  matrixCanvas.height = window.innerHeight;
  document.body.appendChild(matrixCanvas);
  matrixCtx = matrixCanvas.getContext('2d');

  const cols = Math.floor(matrixCanvas.width / 16);
  const drops = Array(cols).fill(1);
  const chars = 'アイウエオカキクケコサシスセソタチツテトナニヌネノABCDEFGHIJ0123456789';

  function draw() {
    matrixCtx.fillStyle = 'rgba(0,0,0,0.04)';
    matrixCtx.fillRect(0, 0, matrixCanvas.width, matrixCanvas.height);
    const amber = getComputedStyle(document.documentElement).getPropertyValue('--amber').trim() || '#d4b8ff';
    matrixCtx.fillStyle = amber;
    matrixCtx.font = '14px "DM Mono", monospace';
    for (let i = 0; i < drops.length; i++) {
      const ch = chars[Math.floor(Math.random() * chars.length)];
      matrixCtx.fillText(ch, i * 16, drops[i] * 16);
      if (drops[i] * 16 > matrixCanvas.height && Math.random() > 0.975) drops[i] = 0;
      drops[i]++;
    }
    matrixRaf = requestAnimationFrame(draw);
  }
  draw();
  toast(localText("Appuie à nouveau sur M pour quitter le mode Matrix", "Press M again to exit Matrix mode"));
  setTimeout(closeMatrix, 8000);
}
function closeMatrix() {
  matrixActive = false;
  if (matrixRaf) cancelAnimationFrame(matrixRaf);
  if (matrixCanvas) { matrixCanvas.remove(); matrixCanvas = null; }
}

window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if (e.key === 'b' && !e.metaKey && !e.ctrlKey) triggerBsod();
  if (e.key === 'm' && !e.metaKey && !e.ctrlKey) triggerMatrix();
});

PALETTE_ITEMS.push(
  { id: 'tab-uses',      label: 'Uses',        sub: 'go to uses / my setup', icon: 'cpu',       tag: 'tab',     action: () => switchTab('uses') },
  { id: 'bsod',          label: 'BSOD',        sub: 'press B anytime',       icon: 'monitor-x', tag: 'fun',     action: () => triggerBsod() },
  { id: 'matrix',        label: 'Matrix rain', sub: 'press M anytime',       icon: 'terminal',  tag: 'fun',     action: () => triggerMatrix() }
);


document.addEventListener("langchange", () => {
  const status = $("statusText");
  if (!status.dataset.statusKey) showStatus(status, "offline");
  document.querySelectorAll("[data-status-key]").forEach(el => showStatus(el, el.dataset.statusKey));
  $("termOut").querySelectorAll(".row").forEach(renderTerminalRow);
  tickTerminal();
  refreshGitTimes();
  if (_nowInit) {
    updateNowStamp();
    populateSiteStats();
  }
  if (paletteOpen) renderPalette($("paletteInput").value);
  const modal = $("projectModal");
  if (modal.classList.contains("open")) {
    const view = $("projectViews").querySelector('[aria-pressed="true"]');
    const selected = view ? Array.from(view.parentElement.children).indexOf(view) : -1;
    const activeTab = $("pModalTabBtns").querySelector(".active");
    const tab = activeTab ? Array.from(activeTab.parentElement.children).indexOf(activeTab) : -1;
    openProjectModal(modal.dataset.project);
    $("projectViews").children[selected]?.click();
    $("pModalTabBtns").children[tab]?.click();
  }
});