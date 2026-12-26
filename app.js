const media = [
  {
    type: "photo",
    category: "coast",
    title: "Kustland",
    src: "assets/placeholder.svg"
  },
  {
    type: "photo",
    category: "landscape",
    title: "Höga platser",
    src: "assets/placeholder.svg"
  },
  {
    type: "photo",
    category: "coast",
    title: "Öppen horisont",
    src: "assets/placeholder.svg"
  },
  {
    type: "photo",
    category: "landscape",
    title: "Nordiskt ljus",
    src: "assets/placeholder.svg"
  },
  {
    type: "photo",
    category: "places",
    title: "I skogsranden",
    src: "assets/placeholder.svg"
  },
  {
    type: "video",
    category: "coast",
    title: "Kustlinje",
    src: "https://videos.pexels.com/video-files/2169880/2169880-hd_1920_1080_30fps.mp4",
    poster: "assets/placeholder.svg"
  }
];

const grid = document.getElementById("galleryGrid");
const lightbox = document.getElementById("lightbox");
const stage = document.getElementById("lightboxStage");
let visibleMedia = [...media];
let activeIndex = 0;
let lastFocusedElement = null;

function cardClass(index) {
  if (index % 5 === 0) return "wide";
  if (index % 5 === 1) return "narrow";
  return "";
}

function renderGallery(items) {
  grid.replaceChildren();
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
      image.addEventListener("error", () => {
        image.src = "assets/placeholder.svg";
      }, { once: true });
      card.append(image);
    }

    const caption = document.createElement("span");
    caption.className = "media-caption";
    caption.innerHTML = `<span>${item.title}</span><span class="media-type">${item.type === "video" ? "Film" : "Foto"}</span>`;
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
    video.muted = true;
    stage.append(video);
  } else {
    const image = document.createElement("img");
    image.src = item.src;
    image.alt = item.title;
    image.addEventListener("error", () => {
      image.src = "assets/placeholder.svg";
    }, { once: true });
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
renderGallery(media);
