const catalogEl = document.querySelector("[data-catalog]");
const foldersNav = document.querySelector("[data-folders]");
const listSection = document.querySelector("[data-list]");
const folderTitle = document.querySelector("[data-folder-title]");
const countEl = document.querySelector("[data-count]");
const songList = document.querySelector("[data-song-list]");
const backLink = document.querySelector("[data-back]");
const searchInput = document.querySelector("[data-search]");
const stage = document.querySelector("[data-stage]");
const stageBack = document.querySelector("[data-stage-back]");
const stageFolder = document.querySelector("[data-stage-folder]");
const stageCount = document.querySelector("[data-stage-count]");
const stageTitle = document.querySelector("[data-stage-title]");
const lyricsEl = document.querySelector("[data-lyrics]");
const prevHits = document.querySelectorAll("[data-prev], [data-prev-btn]");
const nextHits = document.querySelectorAll("[data-next], [data-next-btn]");

let catalog = { folders: [] };
let slideIndex = 0;

function folderLabel(name) {
  if (name === "zHIMI") {
    return "Hymns";
  }
  return name;
}

function normTitle(value) {
  return String(value || "")
    .normalize("NFC")
    .replace(/[\u2018\u2019]/g, "'")
    .trim();
}

function findFolder(name) {
  const want = normTitle(name);
  return catalog.folders.find((item) => normTitle(item.name) === want) || null;
}

function findSong(folder, title) {
  if (!folder || !title) {
    return null;
  }
  const want = normTitle(title);
  return (
    folder.songs.find((item) => item && normTitle(item.title) === want) ||
    folder.songs.find((item) => typeof item === "string" && normTitle(item) === want) ||
    null
  );
}

function songSlides(song) {
  if (!song) {
    return [];
  }
  if (Array.isArray(song.slides)) {
    return song.slides.filter((slide) => String(slide || "").trim());
  }
  return [];
}

function parseRoute() {
  const params = new URLSearchParams(location.search);
  let folderName = params.get("folder") || "";
  let title = params.get("song") || "";
  let slide = Math.max(1, Number(params.get("slide") || "1")) - 1;
  if (!folderName && location.hash) {
    try {
      const raw = decodeURIComponent(location.hash.replace(/^#/, "")).trim();
      const parts = raw.split("/").filter(Boolean);
      folderName = parts[0] || "";
      if (parts.length > 1 && /^\d+$/.test(parts[parts.length - 1])) {
        slide = Math.max(0, Number(parts.pop()) - 1);
      }
      title = parts.slice(1).join("/") || "";
    } catch {
      folderName = "";
      title = "";
    }
  }
  const folder = findFolder(folderName);
  const song = findSong(folder, title);
  const slides = songSlides(song);
  if (slides.length) {
    slide = Math.min(slide, slides.length - 1);
  } else {
    slide = 0;
  }
  return { folder, song, slide };
}

function songHref(folderName, title, slide) {
  const url = new URL(location.href);
  url.hash = "";
  const params = new URLSearchParams();
  if (folderName) {
    params.set("folder", folderName);
  }
  if (title) {
    params.set("song", title);
    if (slide > 0) {
      params.set("slide", String(slide + 1));
    }
  }
  url.search = params.toString();
  return url.pathname + url.search;
}

function setRoute(folderName, title, slide) {
  history.replaceState(null, "", songHref(folderName, title, slide));
}

function query() {
  return (searchInput?.value || "").trim().toLowerCase();
}

function matchingSongs(folder) {
  const q = query();
  const songs = folder
    ? folder.songs.map((song) =>
        typeof song === "string" ? { title: song, folder: folder.name, slides: [] } : { ...song, folder: folder.name }
      )
    : catalog.folders.flatMap((item) =>
        item.songs.map((song) =>
          typeof song === "string"
            ? { title: song, folder: item.name, slides: [] }
            : { ...song, folder: item.name }
        )
      );
  if (!q) {
    return songs;
  }
  return songs.filter((song) => song.title.toLowerCase().includes(q));
}

function renderFolders() {
  foldersNav.replaceChildren();
  for (const folder of catalog.folders) {
    const link = document.createElement("a");
    link.href = songHref(folder.name, "", 0);
    link.textContent = folderLabel(folder.name);
    foldersNav.append(link);
  }
}

function renderSongList(folder, songs) {
  listSection.hidden = false;
  folderTitle.textContent = folder ? folderLabel(folder.name) : "Search";
  const n = songs.length;
  if (folder && folder.name === "zHIMI") {
    countEl.textContent = n === 1 ? "1 hymn" : `${n} hymns`;
  } else {
    countEl.textContent = n === 1 ? "1 song" : `${n} songs`;
  }
  songList.replaceChildren();
  for (const song of songs) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = songHref(song.folder || folder.name, song.title, 0);
    const name = document.createElement("span");
    name.textContent = song.title;
    link.append(name);
    if (!folder) {
      const tag = document.createElement("span");
      tag.className = "songs-folder-tag";
      tag.textContent = folderLabel(song.folder);
      link.append(tag);
    }
    item.append(link);
    songList.append(item);
  }
  backLink.setAttribute("href", songHref("", "", 0));
}

function renderStage(folder, song) {
  const slides = songSlides(song);
  document.body.classList.add("is-presenting");
  catalogEl.hidden = true;
  stage.hidden = false;
  slideIndex = slides.length ? Math.max(0, Math.min(slideIndex, slides.length - 1)) : 0;
  stageTitle.textContent = song.title || "";
  stageFolder.textContent = folderLabel(folder.name);
  stageCount.textContent = slides.length ? `${slideIndex + 1} / ${slides.length}` : "0 / 0";
  const text = slides[slideIndex] || "";
  if (lyricsEl) {
    lyricsEl.textContent = text || "No lyrics on this slide.";
  }
  stageBack.setAttribute("href", songHref(folder.name, "", 0));
  const atStart = slideIndex === 0 || !slides.length;
  const atEnd = !slides.length || slideIndex >= slides.length - 1;
  for (const el of prevHits) {
    el.disabled = atStart;
  }
  for (const el of nextHits) {
    el.disabled = atEnd;
  }
}

function render() {
  const { folder, song, slide } = parseRoute();
  slideIndex = song ? slide : 0;
  if (song && folder) {
    renderStage(folder, song);
    return;
  }
  document.body.classList.remove("is-presenting");
  catalogEl.hidden = false;
  stage.hidden = true;
  renderFolders();
  const q = query();
  if (folder) {
    foldersNav.hidden = true;
    renderSongList(folder, matchingSongs(folder));
    return;
  }
  if (q) {
    foldersNav.hidden = true;
    renderSongList(null, matchingSongs(null));
    return;
  }
  foldersNav.hidden = false;
  listSection.hidden = true;
}

function step(delta) {
  const { folder, song } = parseRoute();
  if (!folder || !song) {
    return;
  }
  const slides = songSlides(song);
  const next = Math.max(0, Math.min(slides.length - 1, slideIndex + delta));
  if (next === slideIndex) {
    return;
  }
  slideIndex = next;
  setRoute(folder.name, song.title, slideIndex);
  renderStage(folder, song);
}

window.addEventListener("popstate", render);
window.addEventListener("hashchange", render);
searchInput?.addEventListener("input", render);

for (const el of prevHits) {
  el.addEventListener("click", () => step(-1));
}
for (const el of nextHits) {
  el.addEventListener("click", () => step(1));
}

window.addEventListener("keydown", (event) => {
  if (!document.body.classList.contains("is-presenting")) {
    return;
  }
  if (event.key === "ArrowRight" || event.key === "ArrowDown" || event.key === " " || event.key === "PageDown") {
    event.preventDefault();
    step(1);
  } else if (event.key === "ArrowLeft" || event.key === "ArrowUp" || event.key === "PageUp") {
    event.preventDefault();
    step(-1);
  } else if (event.key === "Escape") {
    const { folder } = parseRoute();
    location.href = folder ? songHref(folder.name, "", 0) : songHref("", "", 0);
  }
});

function lyricsUrl() {
  const url = new URL(location.href);
  url.hash = "";
  url.search = "";
  if (/index\.html$/i.test(url.pathname)) {
    url.pathname = url.pathname.replace(/index\.html$/i, "lyrics.json");
  } else if (url.pathname.endsWith("/")) {
    url.pathname += "lyrics.json";
  } else {
    url.pathname += "/lyrics.json";
  }
  return url;
}

fetch(lyricsUrl())
  .then((response) => {
    if (!response.ok) {
      throw new Error(response.status);
    }
    return response.json();
  })
  .then((data) => {
    catalog = data && Array.isArray(data.folders) ? data : { folders: [] };
    renderFolders();
    render();
  })
  .catch(() => {
    foldersNav.replaceChildren();
    const note = document.createElement("p");
    note.textContent = "The songs could not be loaded.";
    foldersNav.append(note);
  });
