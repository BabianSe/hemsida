(() => {
const isDashboardPage = window.location.pathname.endsWith("/dashboard.html");
const PROJECT_REF = "shmkyntgdavbphqtidhi";
const SUPABASE_URL = `https://${PROJECT_REF}.supabase.co`;
const SUPABASE_KEY = "sb_publishable_5Unh4HdeyYaiRH48kcikyw_2qgui2MZ";
const BUCKET = "Noel";
const FOLDER = "gallery";
const ADMIN_EMAIL = "Noel.thogersen@gmail.com";
let supabase = null;
let supabaseInitError = null;
try {
  if (!window.supabase?.createClient) throw new Error("Supabase-biblioteket kunde inte laddas. Kontrollera internetanslutningen eller ladda om sidan.");
  supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
} catch (error) { supabaseInitError = error; }

const loginPanel = document.getElementById("loginPanel");
const dashboard = document.getElementById("dashboard");
const signOutButton = document.getElementById("signOut");
const loginStatus = document.getElementById("loginStatus");
const passwordStatus = document.getElementById("passwordStatus");
const uploadStatus = document.getElementById("uploadStatus");
const listStatus = document.getElementById("listStatus");
const mediaList = document.getElementById("mediaList");

function setStatus(element, message, isError = false) {
  element.textContent = message;
  element.style.color = isError ? "#f0a3a3" : "#b9c9b9";
}

function showDashboard(user) {
  const allowed = user && user.email && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
  if (allowed && !isDashboardPage) { window.location.replace("dashboard.html"); return true; }
  if (!allowed && isDashboardPage) { window.location.replace("admin.html"); return false; }
  if (loginPanel) loginPanel.classList.toggle("hidden", Boolean(allowed));
  if (dashboard) dashboard.classList.toggle("hidden", !allowed);
  if (signOutButton) signOutButton.classList.toggle("hidden", !allowed);
  if (allowed) loadMedia();
  return allowed;
}

async function checkSession() {
  if (!supabase) {
    showDashboard(null);
    setStatus(loginStatus, "Tekniskt fel: " + (supabaseInitError?.message || "Supabase kunde inte startas."), true);
    return;
  }
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user && !showDashboard(session.user)) {
      await supabase.auth.signOut();
      setStatus(loginStatus, "Det här kontot har inte behörighet.", true);
    } else if (!session) showDashboard(null);
  } catch (error) {
    showDashboard(null);
    setStatus(loginStatus, "Tekniskt fel vid kontroll av inloggning: " + error.message, true);
  }
}

if (supabase) supabase.auth.onAuthStateChange((_event, session) => {
  setTimeout(() => {
    if (session?.user && !showDashboard(session.user)) {
      supabase.auth.signOut();
      setStatus(loginStatus, "Det här kontot har inte behörighet.", true);
    } else if (!session) showDashboard(null);
  }, 0);
});

document.getElementById("loginForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = document.getElementById("loginButton");
  const username = document.getElementById("username").value.trim().toLowerCase();
  const password = document.getElementById("password").value;
  if (username !== "noel" && username !== ADMIN_EMAIL.toLowerCase()) { setStatus(loginStatus, "Fel lösenord eller användarnamn.", true); return; }
  button.disabled = true;
  setStatus(loginStatus, "Loggar in…");
  if (!supabase) {
    button.disabled = false;
    setStatus(loginStatus, "Tekniskt fel: " + (supabaseInitError?.message || "Supabase kunde inte startas."), true);
    return;
  }
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email: ADMIN_EMAIL, password });
    button.disabled = false;
    if (error) {
      const message = (error.message || "").toLowerCase();
      const invalid = error.code === "invalid_credentials" || message.includes("invalid login credentials") || message.includes("invalid credentials");
      setStatus(loginStatus, invalid ? "Fel lösenord eller användarnamn." : "Tekniskt fel från Supabase (" + (error.code || error.status || "okänt") + "): " + error.message, true);
      return;
    }
    if (!data.user || data.user.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      await supabase.auth.signOut();
      setStatus(loginStatus, "Kontot saknar behörighet till administrationen.", true);
    } else {
      setStatus(loginStatus, "Inloggad. Öppnar administrationen…");
      showDashboard(data.user);
    }
  } catch (error) {
    button.disabled = false;
    setStatus(loginStatus, "Tekniskt anslutningsfel: " + (error.message || "Kunde inte nå Supabase."), true);
  }
});

document.getElementById("passwordForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = document.getElementById("savePasswordButton");
  const password = document.getElementById("newPassword").value;
  const confirmPassword = document.getElementById("confirmPassword").value;
  if (password.length < 8) {
    setStatus(passwordStatus, "Lösenordet måste vara minst 8 tecken.", true);
    return;
  }
  if (password !== confirmPassword) {
    setStatus(passwordStatus, "Lösenorden matchar inte.", true);
    return;
  }
  button.disabled = true;
  const { error } = await supabase.auth.updateUser({ password });
  button.disabled = false;
  if (error) {
    setStatus(passwordStatus, `Kunde inte spara lösenordet: ${error.message}`, true);
  } else {
    document.getElementById("passwordForm").reset();
    setStatus(passwordStatus, "Lösenordet har sparats. Nästa gång loggar du in med Noel och ditt lösenord.");
  }
});

function slugify(value) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "media";
}

function uploadTus(file, path, session) {
  return new Promise((resolve, reject) => {
    if (!window.tus?.Upload) return reject(new Error("Uppladdningsbiblioteket kunde inte laddas."));
    const upload = new window.tus.Upload(file, {
      endpoint: `https://${PROJECT_REF}.storage.supabase.co/storage/v1/upload/resumable`,
      retryDelays: [0, 3000, 5000, 10000, 20000],
      headers: {
        authorization: `Bearer ${session.access_token}`,
        apikey: SUPABASE_KEY
      },
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      chunkSize: 6 * 1024 * 1024,
      metadata: {
        bucketName: BUCKET,
        objectName: path,
        contentType: file.type || "application/octet-stream",
        cacheControl: "3600"
      },
      onError: reject,
      onProgress(bytesUploaded, bytesTotal) {
        const percent = Math.round(bytesUploaded / bytesTotal * 100);
        setStatus(uploadStatus, `Laddar upp ${file.name}: ${percent}%`);
      },
      onSuccess: resolve
    });
    upload.findPreviousUploads().then((previous) => {
      if (previous.length) upload.resumeFromPreviousUpload(previous[0]);
      upload.start();
    }).catch(reject);
  });
}

document.getElementById("uploadForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const files = [...document.getElementById("files").files];
  if (!files.length) return;
  const button = document.getElementById("uploadButton");
  button.disabled = true;
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    button.disabled = false;
    setStatus(uploadStatus, "Sessionen har gått ut. Logga in igen.", true);
    return;
  }

  const category = document.getElementById("category").value;
  const titleInput = document.getElementById("title").value.trim();
  try {
    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
        throw new Error(`${file.name} är inte en bild eller video.`);
      }
      const baseName = file.name.replace(/\.[^.]+$/, "");
      const title = titleInput || baseName;
      const extension = file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "bin";
      const visibility = document.getElementById("publishNow").checked ? "published" : "draft";
      const path = `${FOLDER}/${visibility}--${category}--${slugify(title)}--${Date.now()}-${index}.${extension}`;
      await uploadTus(file, path, session);
    }
    document.getElementById("uploadForm").reset();
    setStatus(uploadStatus, `Klart! ${files.length} fil(er) har laddats upp.`);
    await loadMedia();
  } catch (error) {
    setStatus(uploadStatus, `Uppladdningen misslyckades: ${error.message}`, true);
  } finally {
    button.disabled = false;
  }
});

async function loadMedia() {
  setStatus(listStatus, "Hämtar material …");
  mediaList.replaceChildren();
  const { data: files, error } = await supabase.storage.from(BUCKET).list(FOLDER, {
    limit: 200,
    sortBy: { column: "created_at", order: "desc" }
  });
  if (error) {
    setStatus(listStatus, `Kunde inte läsa lagringen: ${error.message}`, true);
    return;
  }
  const visible = (files || []).filter((file) => file.name && file.id);
  if (!visible.length) {
    setStatus(listStatus, "Inget material uppladdat ännu.");
    return;
  }
  setStatus(listStatus, `${visible.length} fil(er) i galleriet.`);
  for (const file of visible) {
    const path = `${FOLDER}/${file.name}`;
    const { data: signed, error: signedError } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
    if (signedError) continue;
    const card = document.createElement("article");
    card.className = "item";
    const mime = file.metadata?.mimetype || "";
    const preview = mime.startsWith("video/") ? document.createElement("video") : document.createElement("img");
    preview.src = signed.signedUrl;
    if (preview.tagName === "VIDEO") {
      preview.controls = true;
      preview.preload = "metadata";
    } else {
      preview.alt = file.name;
      preview.loading = "lazy";
    }
    const info = document.createElement("div");
    info.className = "item-info";
    const name = document.createElement("strong");
    name.textContent = file.name;
    const isPublished = file.name.startsWith("published--");
    const toggle = document.createElement("button");
    toggle.className = "secondary";
    toggle.type = "button";
    toggle.textContent = isPublished ? "Avpublicera" : "Publicera";
    toggle.style.marginRight = "8px";
    toggle.addEventListener("click", async () => {
      toggle.disabled = true;
      const oldPrefix = isPublished ? "published--" : "draft--";
      const newPrefix = isPublished ? "draft--" : "published--";
      const newPath = `${FOLDER}/${newPrefix}${file.name.slice(oldPrefix.length)}`;
      const { error: moveError } = await supabase.storage.from(BUCKET).move(path, newPath);
      if (moveError) {
        setStatus(listStatus, `Kunde inte ändra publiceringen: ${moveError.message}`, true);
        toggle.disabled = false;
      } else {
        await loadMedia();
      }
    });
    const remove = document.createElement("button");
    remove.className = "danger";
    remove.type = "button";
    remove.textContent = "Ta bort";
    remove.addEventListener("click", async () => {
      if (!confirm(`Vill du ta bort ${file.name} permanent?`)) return;
      remove.disabled = true;
      const { error: removeError } = await supabase.storage.from(BUCKET).remove([path]);
      if (removeError) {
        setStatus(listStatus, `Kunde inte ta bort filen: ${removeError.message}`, true);
        remove.disabled = false;
      } else {
        await loadMedia();
      }
    });
    info.append(name, toggle, remove);
    card.append(preview, info);
    mediaList.append(card);
  }
}

document.getElementById("refreshButton")?.addEventListener("click", loadMedia);
signOutButton?.addEventListener("click", async () => {
  await supabase.auth.signOut();
  window.location.replace("admin.html");
});
if (supabase) checkSession();
else {
  showDashboard(null);
  setStatus(loginStatus, "Tekniskt fel: " + (supabaseInitError?.message || "Supabase kunde inte startas."), true);
}

})();
