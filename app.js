const SUPABASE_URL = "https://shmkyntgdavbphqtidhi.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_5Unh4HdeyYaiRH48kcikyw_2qgui2MZ";
const GALLERY_FUNCTION = `${SUPABASE_URL}/functions/v1/public-gallery`;

let media = [];
const grid = document.getElementById("galleryGrid");
const lightbox = document.getElementById("lightbox");
const stage = document.getElementById("lightboxStage");
let visibleMedia = [];
let activeIndex = 0;
let lastFocusedElement = null;

function cardClass(index) {
  if (index % 5 === 0) return "wide";
  if (index % 5 === 1) return "narrow";
  return "";
}

function renderGallery(items) {
  grid.replaceChildren();
  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "gallery-empty";
    empty.textContent = "Inga bilder eller videor har publicerats ännu.";
    empty.style.cssText = "grid-column:1/-1;padding:3rem 0;color:#9b9b95;text-align:center;";
    grid.append(empty);
    return;
  }

  items.forEach((item, index) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = `media-card ${cardClass(index)}`;
    card.dataset.category = item.category;
    card.dataset.type = item.type;
    card.setAttribute("aria-label", `Öppna ${item.title}`);

    if (item.type === "video") {
      const video = document.createElement("video");
      video.src = item.src;
      video.poster = item.poster || "";
      video.muted = true;
      video.playsInline = true;
      video.preload = "metadata";
      card.append(video);
      const play = document.createElement("span");
      play.className = "play-icon";
      play.setAttribute("aria-hidden", "true");
      play.textContent = "▶";
      card.append(play);
    } else {
      const image = document.createElement("img");
      image.src = item.src;
      image.alt = item.title;
      image.loading = "lazy";
      card.append(image);
    }

    const caption = document.createElement("span");
    caption.className = "media-caption";
    const title = document.createElement("span");
    title.textContent = item.title;
    const type = document.createElement("span");
    type.className = "media-type";
    type.textContent = item.type === "video" ? "Film" : "Foto";
    caption.append(title, type);
    card.append(caption);
    card.addEventListener("click", () => openLightbox(visibleMedia.indexOf(item)));
    grid.append(card);
  });
}

function openLightbox(index) {
  activeIndex = index;
  lastFocusedElement = document.activeElement;
  renderLightbox();
  lightbox.classList.add("open");
  lightbox.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  document.getElementById("lightboxClose").focus();
}

function renderLightbox() {
  stage.replaceChildren();
  const item = visibleMedia[activeIndex];
  if (!item) return;

  if (item.type === "video") {
    const video = document.createElement("video");
    video.src = item.src;
    video.poster = item.poster || "";
    video.controls = true;
    video.playsInline = true;
    video.autoplay = true;
    stage.append(video);
  } else {
    const image = document.createElement("img");
    image.src = item.src;
    image.alt = item.title;
    stage.append(image);
  }
}

function closeLightbox() {
  const video = stage.querySelector("video");
  if (video) video.pause();
  lightbox.classList.remove("open");
  lightbox.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  if (lastFocusedElement) lastFocusedElement.focus();
}

function stepLightbox(direction) {
  if (!visibleMedia.length) return;
  activeIndex = (activeIndex + direction + visibleMedia.length) % visibleMedia.length;
  renderLightbox();
}

async function loadGallery() {
  try {
    const response = await fetch(GALLERY_FUNCTION, {
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY }
    });
    if (!response.ok) throw new Error(`Galleri kunde inte hämtas (${response.status}).`);
    const result = await response.json();
    media = Array.isArray(result.items) ? result.items : [];
    visibleMedia = [...media];
    renderGallery(visibleMedia);
  } catch (error) {
    grid.replaceChildren();
    const message = document.createElement("p");
    message.className = "gallery-empty";
    message.textContent = "Galleriet kunde inte laddas just nu. Försök igen senare.";
    message.style.cssText = "grid-column:1/-1;padding:3rem 0;color:#9b9b95;text-align:center;";
    grid.append(message);
    console.error(error);
  }
}

document.querySelector(".filters").addEventListener("click", (event) => {
  const button = event.target.closest(".filter");
  if (!button) return;

  document.querySelectorAll(".filter").forEach((filter) => {
    filter.classList.remove("active");
    filter.setAttribute("aria-pressed", "false");
  });
  button.classList.add("active");
  button.setAttribute("aria-pressed", "true");

  const filter = button.dataset.filter;
  visibleMedia = filter === "all"
    ? [...media]
    : media.filter((item) => item.type === filter || item.category === filter);
  renderGallery(visibleMedia);
});

document.getElementById("lightboxClose").addEventListener("click", closeLightbox);
document.getElementById("previousMedia").addEventListener("click", () => stepLightbox(-1));
document.getElementById("nextMedia").addEventListener("click", () => stepLightbox(1));
lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) closeLightbox();
});

document.addEventListener("keydown", (event) => {
  if (!lightbox.classList.contains("open")) return;
  if (event.key === "Escape") closeLightbox();
  if (event.key === "ArrowLeft" && event.target.tagName !== "VIDEO") stepLightbox(-1);
  if (event.key === "ArrowRight" && event.target.tagName !== "VIDEO") stepLightbox(1);
  if (event.key === "Tab") {
    const focusable = [...lightbox.querySelectorAll("button, video")]
      .filter((element) => !element.disabled);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.getElementById("navLinks");
navToggle.addEventListener("click", () => {
  const open = navLinks.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", String(open));
});
navLinks.addEventListener("click", () => {
  navLinks.classList.remove("open");
  navToggle.setAttribute("aria-expanded", "false");
});

document.getElementById("year").textContent = new Date().getFullYear();
loadGallery();
