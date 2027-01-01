const REPO = "jtuakalau12/lw-data";
const TOKEN_KEY = "lw-data-github-token";
const API = `https://api.github.com/repos/${REPO}`;

const searchInput = document.querySelector("[data-search]");
const resultsEl = document.querySelector("[data-results]");
const form = document.querySelector("[data-form]");
const fileEl = document.querySelector("[data-file]");
const titleInput = document.querySelector("[data-title]");
const bodyInput = document.querySelector("[data-body]");
const tokenInput = document.querySelector("[data-token]");
const statusEl = document.querySelector("[data-status]");
const githubLink = document.querySelector("[data-github]");
const newButton = document.querySelector("[data-new]");

let catalog = { folders: [] };
let current = null;

function setStatus(message) {
  statusEl.textContent = message || "";
}

function slugify(title) {
  const slug = String(title || "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[‘’'`´]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "song";
}

function folderForTitle(title) {
  const trimmed = String(title || "").normalize("NFC").trim();
  const letters = trimmed.replace(/^[^A-Za-z]+/, "");
  if (/^himi\b/i.test(letters)) {
    return "zHIMI";
  }
  const letter = letters.charAt(0).toUpperCase();
  if (letter === "U" || letter === "V") {
    return "UV";
  }
  if (letter >= "A" && letter <= "Z") {
    return letter;
  }
  return "A";
}

function catalogFolder(name) {
  return name === "HIMI" ? "zHIMI" : name;
}

function parseSongText(raw) {
  const text = String(raw || "")
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .trim();
  if (!text) {
    throw new Error("Song file is empty");
  }
  const newline = text.indexOf("\n");
  const title = (newline === -1 ? text : text.slice(0, newline)).trim();
  const body = newline === -1 ? "" : text.slice(newline + 1).trim();
  if (!title) {
    throw new Error("Song is missing a title");
  }
  const slides = (
    /^\s*---\s*$/m.test(body)
      ? body.split(/^\s*---\s*$/m).map((slide) => slide.replace(/^\n+|\n+$/g, ""))
      : body.split(/\n[ \t]*\n/).map((slide) => slide.trim())
  ).filter((slide) => slide.trim());
  if (!slides.length) {
    throw new Error(`Song "${title}" has no slides`);
  }
  return { title, slides };
}

function serializeSongText(song) {
  const slides = (song.slides || [])
    .map((slide) => String(slide || "").replace(/^\n+|\n+$/g, ""))
    .filter((slide) => slide.trim());
  return `${song.title}\n\n---\n\n${slides.join("\n\n---\n\n")}\n`;
}

function libraryPath(folder, slug) {
  return `library/${folder}/${slug}.txt`;
}

function libraryUrl(path) {
  return new URL(`../${path}`, location.href).href;
}

function githubEditUrl(path) {
  return `https://github.com/${REPO}/edit/main/${path}`;
}

function githubNewUrl(folder) {
  return `https://github.com/${REPO}/new/main/library/${folder || "A"}`;
}

function token() {
  return (tokenInput.value || localStorage.getItem(TOKEN_KEY) || "").trim();
}

function saveToken() {
  const value = tokenInput.value.trim();
  if (value) {
    localStorage.setItem(TOKEN_KEY, value);
  }
}

function headers(auth) {
  const result = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (auth) {
    result.Authorization = `Bearer ${auth}`;
  }
  return result;
}

function encodeBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

function decodeBase64(value) {
  const binary = atob(String(value || "").replace(/\n/g, ""));
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function fetchText(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${response.status}`);
  }
  return response.text();
}

async function listFolder(folder) {
  const files = [];
  for (let page = 1; page <= 5; page += 1) {
    const response = await fetch(
      `${API}/contents/library/${encodeURIComponent(folder)}?ref=main&per_page=100&page=${page}`
    );
    if (!response.ok) {
      throw new Error(`Could not list library/${folder}`);
    }
    const batch = await response.json();
    if (!Array.isArray(batch) || !batch.length) {
      break;
    }
    for (const item of batch) {
      if (item.type === "file" && item.name.endsWith(".txt") && !item.name.startsWith("_")) {
        files.push(item.name.replace(/\.txt$/i, ""));
      }
    }
    if (batch.length < 100) {
      break;
    }
  }
  return files;
}

async function readLibraryFile(path) {
  try {
    return await fetchText(libraryUrl(path));
  } catch {
    const response = await fetch(`${API}/contents/${path}?ref=main`);
    if (!response.ok) {
      throw new Error(`Could not load ${path}`);
    }
    const payload = await response.json();
    return decodeBase64(payload.content);
  }
}

function allCatalogSongs() {
  const songs = [];
  for (const folder of catalog.folders || []) {
    for (const song of folder.songs || []) {
      if (song && song.title) {
        songs.push({ folder: folder.name, title: song.title, slides: song.slides || [] });
      }
    }
  }
  return songs;
}

function findCatalogSong(folder, title) {
  const wantFolder = catalogFolder(folder);
  const wantTitle = String(title || "").trim().toLocaleLowerCase("en");
  return (
    allCatalogSongs().find(
      (song) =>
        catalogFolder(song.folder) === wantFolder &&
        song.title.trim().toLocaleLowerCase("en") === wantTitle
    ) ||
    allCatalogSongs().find((song) => song.title.trim().toLocaleLowerCase("en") === wantTitle) ||
    null
  );
}

async function resolveFile(folder, title, slugHint) {
  const folderName = catalogFolder(folder) || folderForTitle(title);
  const guesses = [slugHint, slugify(title)].filter(Boolean);
  for (const slug of guesses) {
    const path = libraryPath(folderName, slug);
    try {
      const text = await readLibraryFile(path);
      const parsed = parseSongText(text);
      if (!title || parsed.title.trim().toLocaleLowerCase("en") === title.trim().toLocaleLowerCase("en")) {
        return { folder: folderName, slug, path, text, ...parsed };
      }
    } catch {
      /* try the next guess */
    }
  }
  const slugs = await listFolder(folderName);
  for (const slug of slugs) {
    const path = libraryPath(folderName, slug);
    try {
      const text = await readLibraryFile(path);
      const parsed = parseSongText(text);
      if (parsed.title.trim().toLocaleLowerCase("en") === String(title || "").trim().toLocaleLowerCase("en")) {
        return { folder: folderName, slug, path, text, ...parsed };
      }
    } catch {
      /* keep looking */
    }
  }
  throw new Error(`Could not find ${title || slugHint} in library/${folderName}`);
}

function fillEditor(song) {
  current = song;
  titleInput.value = song.title || "";
  bodyInput.value = (song.slides || []).join("\n\n---\n\n");
  if (song.path) {
    fileEl.textContent = song.path;
    githubLink.href = githubEditUrl(song.path);
    githubLink.textContent = "Open this file on GitHub";
  } else {
    fileEl.textContent = "New song";
    githubLink.href = githubNewUrl(folderForTitle(song.title));
    githubLink.textContent = "Add a file on GitHub";
  }
  const params = new URLSearchParams();
  if (song.folder) {
    params.set("folder", song.folder);
  }
  if (song.title) {
    params.set("song", song.title);
  }
  if (song.slug) {
    params.set("slug", song.slug);
  }
  const next = params.toString() ? `edit.html?${params}` : "edit.html";
  history.replaceState(null, "", next);
}

function clearEditor() {
  current = null;
  titleInput.value = "";
  bodyInput.value = "";
  fileEl.textContent = "New song";
  githubLink.href = githubNewUrl("A");
  githubLink.textContent = "Add a file on GitHub";
  history.replaceState(null, "", "edit.html");
  setStatus("New song. Save writes a library file in lw-data.");
}

function renderResults() {
  const needle = searchInput.value.trim().toLocaleLowerCase("en");
  resultsEl.replaceChildren();
  if (!needle) {
    return;
  }
  const hits = allCatalogSongs()
    .filter((song) => {
      const hay = `${song.title}\n${(song.slides || []).join("\n")}`.toLocaleLowerCase("en");
      return hay.includes(needle);
    })
    .slice(0, 8);
  for (const song of hits) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = song.title;
    const small = document.createElement("small");
    small.textContent = song.folder === "zHIMI" ? "Hymns" : song.folder;
    button.append(small);
    button.addEventListener("click", () => openSong(song.folder, song.title));
    item.append(button);
    resultsEl.append(item);
  }
}

async function openSong(folder, title, slug) {
  setStatus("Loading song…");
  try {
    const song = await resolveFile(folder, title, slug);
    fillEditor(song);
    setStatus(`Editing ${song.path}`);
  } catch (error) {
    const catalogSong = findCatalogSong(folder, title);
    if (catalogSong) {
      fillEditor({
        folder: catalogFolder(catalogSong.folder),
        title: catalogSong.title,
        slides: catalogSong.slides,
      });
      setStatus("Loaded catalog lyrics. Save will write the library file.");
      return;
    }
    setStatus(error.message || "Could not load that song.");
  }
}

async function githubJson(path, options = {}) {
  const response = await fetch(`${API}${path}`, options);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || `GitHub ${response.status}`);
  }
  return payload;
}

async function uniqueSlug(folder, title, keepSlug) {
  const used = new Set(await listFolder(folder).catch(() => []));
  if (keepSlug) {
    used.delete(keepSlug);
  }
  const base = slugify(title);
  let slug = base;
  let n = 2;
  while (used.has(slug)) {
    slug = `${base}-${n}`;
    n += 1;
  }
  return slug;
}

async function putFile(path, text, message, auth, sha) {
  const body = {
    message,
    content: encodeBase64(text),
    branch: "main",
  };
  if (sha) {
    body.sha = sha;
  }
  return githubJson(`/contents/${path}`, {
    method: "PUT",
    headers: { ...headers(auth), "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function deleteFile(path, message, auth, sha) {
  return githubJson(`/contents/${path}`, {
    method: "DELETE",
    headers: { ...headers(auth), "Content-Type": "application/json" },
    body: JSON.stringify({ message, sha, branch: "main" }),
  });
}

async function fileSha(path, auth) {
  const response = await fetch(`${API}/contents/${path}?ref=main`, { headers: headers(auth) });
  if (response.status === 404) {
    return "";
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || `Could not read ${path}`);
  }
  return payload.sha || "";
}

async function saveSong(event) {
  event.preventDefault();
  const title = titleInput.value.trim();
  let parsed;
  try {
    parsed = parseSongText(`${title}\n\n${bodyInput.value}`);
  } catch (error) {
    setStatus(error.message);
    return;
  }
  const auth = token();
  if (!auth) {
    setStatus("Add a GitHub token with Contents write on lw-data, then save again.");
    tokenInput.focus();
    return;
  }
  saveToken();
  const folder = current?.folder || folderForTitle(parsed.title);
  setStatus("Saving to lw-data…");
  try {
    const slug = current?.slug || (await uniqueSlug(folder, parsed.title));
    const path = current?.path || libraryPath(folder, slug);
    const sha = await fileSha(path, auth);
    await putFile(path, serializeSongText(parsed), `Update ${parsed.title}`, auth, sha);
    if (current?.path && current.path !== path) {
      const oldSha = await fileSha(current.path, auth);
      if (oldSha) {
        await deleteFile(current.path, `Move ${parsed.title}`, auth, oldSha);
      }
    }
    fillEditor({ folder, slug, path, title: parsed.title, slides: parsed.slides });
    setStatus(
      `Saved ${path}. The catalog rebuilds from this file, then lw-controller can sync.`
    );
  } catch (error) {
    setStatus(error.message || "Could not save to lw-data.");
  }
}

async function loadCatalog() {
  const response = await fetch(new URL("lyrics.json", location.href));
  if (!response.ok) {
    throw new Error("Could not load the catalog");
  }
  catalog = await response.json();
}

function readRoute() {
  const params = new URLSearchParams(location.search);
  return {
    folder: params.get("folder") || "",
    title: params.get("song") || params.get("title") || "",
    slug: params.get("slug") || "",
  };
}

tokenInput.value = localStorage.getItem(TOKEN_KEY) || "";
tokenInput.addEventListener("change", saveToken);
searchInput.addEventListener("input", renderResults);
form.addEventListener("submit", saveSong);
newButton.addEventListener("click", clearEditor);

loadCatalog()
  .then(() => {
    const route = readRoute();
    if (route.title || route.slug) {
      return openSong(route.folder, route.title, route.slug);
    }
    clearEditor();
    return null;
  })
  .catch((error) => {
    setStatus(error.message || "Could not load the catalog.");
  });
