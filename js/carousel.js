/* =====================================================
   PROJECTS CAROUSEL + GALLERY + LIGHTBOX
   Rendering logic. To change project content, edit js/data/projects.js instead.
   ===================================================== */

let currentProjectIndex = 0;
let currentImageIndex = 0;
let projectRenderTimer;
let touchStartX = 0;
let projectWasSwiped = false;

const projIndexEl = document.getElementById("proj-index");
const projTitleEl = document.getElementById("proj-title");
const projDescEl = document.getElementById("proj-desc");
const projLangEl = document.getElementById("proj-lang");
const projInterfaceEl = document.getElementById("proj-interface");
const projDevicesEl = document.getElementById("proj-devices");
const projGithubEl = document.getElementById("proj-github");
const projLiveEl = document.getElementById("proj-live");

const galleryImgEl = document.getElementById("gallery-img");
const galleryFallbackEl = document.getElementById("gallery-fallback");
const galleryCaptionEl = document.getElementById("gallery-caption");
const galleryCounterEl = document.getElementById("gallery-counter");
const galleryLoadingEl = document.getElementById("gallery-loading");
const galleryFallbackTextEl = document.getElementById("gallery-fallback-text");
const galleryRetryEl = document.getElementById("gallery-retry");
const mediaViewportEl = document.getElementById("media-viewport");
const lightboxEl = document.getElementById("project-lightbox");
const lightboxImageEl = document.getElementById("lightbox-image");
const lightboxCaptionEl = document.getElementById("lightbox-caption");
const projectFrameEl = document.querySelector(".project-frame");
const projectPaginationEl = document.getElementById("project-pagination");
const carouselSlideEl = document.getElementById("carousel-slide-content");

function handleImageFallback() {
  galleryImgEl.classList.add("hidden");
  galleryLoadingEl.classList.add("is-loaded");
  galleryFallbackEl.classList.remove("hidden");
  galleryFallbackEl.classList.add("flex");
  galleryFallbackTextEl.textContent = `${projects[currentProjectIndex].title} screenshot could not be loaded.`;
}

galleryImgEl.addEventListener("error", handleImageFallback);
galleryImgEl.addEventListener("load", () => {
  galleryLoadingEl.classList.add("is-loaded");
  galleryImgEl.style.opacity = 1;
});

galleryRetryEl.addEventListener("click", (event) => {
  event.stopPropagation();
  const activeImg = projects[currentProjectIndex].images[currentImageIndex];
  galleryFallbackEl.classList.add("hidden");
  galleryFallbackEl.classList.remove("flex");
  galleryLoadingEl.classList.remove("is-loaded");
  galleryImgEl.classList.remove("hidden");
  galleryImgEl.src = `${activeImg.src}?retry=${Date.now()}`;
});

projects.forEach((project, index) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "project-dot";
  button.setAttribute("aria-label", `Show project ${index + 1}: ${project.title}`);
  button.dataset.byteProjectIndex = String(index);
  button.addEventListener("click", () => goToProject(index));
  projectPaginationEl.append(button);
});

function updateProjectPagination() {
  projectPaginationEl.querySelectorAll(".project-dot").forEach((dot, index) => {
    dot.setAttribute("aria-current", index === currentProjectIndex ? "true" : "false");
  });
}

function goToProject(index) {
  currentProjectIndex = (index + projects.length) % projects.length;
  renderActiveProject();
}

function renderActiveProject() {
  const proj = projects[currentProjectIndex];
  
  // Perform transient transition fadeout on the entire viewport content
  clearTimeout(projectRenderTimer);
  carouselSlideEl.style.opacity = 0;
  carouselSlideEl.style.transform = "translateY(8px) scale(0.995)";
  carouselSlideEl.style.transition = "opacity 0.2s ease, transform 0.2s ease";
  updateProjectPagination();
  
  projectRenderTimer = setTimeout(() => {
    // Render Details
    projIndexEl.textContent = proj.index;
    projTitleEl.textContent = proj.title;
    projDescEl.textContent = proj.desc;
    projLangEl.replaceChildren();
    const languages = Array.isArray(proj.lang) ? proj.lang : [proj.lang];
    languages.forEach((language) => {
      const badge = document.createElement("span");
      badge.className = "px-3 py-1 rounded-full border border-neutral-300 dark:border-neutral-700 text-xs sm:text-sm";
      badge.textContent = language;
      badge.dataset.byteTech = language;
      projLangEl.append(badge);
    });
    projInterfaceEl.textContent = proj.interface;
    projDevicesEl.textContent = proj.devices;

    // Render Code Repository Links Dynamically
    if (proj.github) {
      projGithubEl.href = proj.github;
      projGithubEl.style.display = "inline-flex";
    } else {
      projGithubEl.style.display = "none";
    }

    if (proj.live) {
      projLiveEl.href = proj.live;
      projLiveEl.style.display = "inline-flex";
    } else {
      projLiveEl.style.display = "none";
    }

    // Reset Image Slideshow state to initial position
    currentImageIndex = 0;
    renderActiveGalleryImage();
    
    carouselSlideEl.style.opacity = 1;
    carouselSlideEl.style.transform = "translateY(0) scale(1)";
  }, 200);
}

function renderActiveGalleryImage() {
  const proj = projects[currentProjectIndex];
  const activeImg = proj.images[currentImageIndex];

  // Fade-out active image container layer
  galleryImgEl.style.opacity = 0;
  galleryLoadingEl.classList.remove("is-loaded");

  setTimeout(() => {
    // Try displaying active image asset
    galleryImgEl.classList.remove("hidden");
    galleryFallbackEl.classList.add("hidden");
    galleryFallbackEl.classList.remove("flex");
    galleryImgEl.src = activeImg.src;
    galleryImgEl.alt = `${proj.title}: ${activeImg.label}`;
    if (galleryImgEl.complete && galleryImgEl.naturalWidth > 0) {
      galleryLoadingEl.classList.add("is-loaded");
      galleryImgEl.style.opacity = 1;
    }

    // Set metadata and tracking metrics
    galleryCaptionEl.textContent = activeImg.label;
    galleryCounterEl.textContent = `${(currentImageIndex + 1).toString().padStart(2, '0')} / ${proj.images.length.toString().padStart(2, '0')}`;
  }, 100);
}

function updateLightbox() {
  const project = projects[currentProjectIndex];
  const image = project.images[currentImageIndex];
  lightboxImageEl.src = image.src;
  lightboxImageEl.alt = `${project.title}: ${image.label}`;
  lightboxCaptionEl.textContent = `${project.title} — ${image.label} — ${currentImageIndex + 1} / ${project.images.length}`;
}

function openLightbox() {
  if (projectWasSwiped) {
    projectWasSwiped = false;
    return;
  }
  if (galleryImgEl.classList.contains("hidden")) return;
  updateLightbox();
  lightboxEl.showModal();
  document.body.classList.add("overflow-hidden");
  document.getElementById("lightbox-close").focus();
}

function closeLightbox() {
  lightboxEl.close();
  document.body.classList.remove("overflow-hidden");
  mediaViewportEl.focus({ preventScroll: true });
}

function changeLightboxImage(direction) {
  const project = projects[currentProjectIndex];
  currentImageIndex = (currentImageIndex + direction + project.images.length) % project.images.length;
  renderActiveGalleryImage();
  updateLightbox();
}

mediaViewportEl.tabIndex = 0;
mediaViewportEl.addEventListener("click", openLightbox);
mediaViewportEl.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    openLightbox();
  }
});
document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
document.getElementById("lightbox-prev").addEventListener("click", () => changeLightboxImage(-1));
document.getElementById("lightbox-next").addEventListener("click", () => changeLightboxImage(1));
lightboxEl.addEventListener("click", (event) => {
  if (event.target === lightboxEl) closeLightbox();
});
lightboxEl.addEventListener("cancel", () => document.body.classList.remove("overflow-hidden"));
lightboxEl.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") changeLightboxImage(-1);
  if (event.key === "ArrowRight") changeLightboxImage(1);
});

// Connect Left and Right Event Triggers inside the gallery box
document.getElementById("gallery-prev").addEventListener("click", (e) => {
  e.stopPropagation(); // Avoid parent transition bubbles
  const proj = projects[currentProjectIndex];
  currentImageIndex = (currentImageIndex - 1 + proj.images.length) % proj.images.length;
  renderActiveGalleryImage();
});

document.getElementById("gallery-next").addEventListener("click", (e) => {
  e.stopPropagation(); // Avoid parent transition bubbles
  const proj = projects[currentProjectIndex];
  currentImageIndex = (currentImageIndex + 1) % proj.images.length;
  renderActiveGalleryImage();
});

// Parent Slide Triggers
document.getElementById("carousel-prev").addEventListener("click", () => {
  goToProject(currentProjectIndex - 1);
});

document.getElementById("carousel-next").addEventListener("click", () => {
  goToProject(currentProjectIndex + 1);
});

projectFrameEl.addEventListener("keydown", (event) => {
  if (event.target.closest("a, button, input, textarea")) return;
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    goToProject(currentProjectIndex - 1);
  }
  if (event.key === "ArrowRight") {
    event.preventDefault();
    goToProject(currentProjectIndex + 1);
  }
});

projectFrameEl.addEventListener("touchstart", (event) => {
  touchStartX = event.changedTouches[0].clientX;
  projectWasSwiped = false;
}, { passive: true });

projectFrameEl.addEventListener("touchend", (event) => {
  const distance = event.changedTouches[0].clientX - touchStartX;
  if (Math.abs(distance) < 55) return;
  projectWasSwiped = true;
  setTimeout(() => { projectWasSwiped = false; }, 500);
  goToProject(currentProjectIndex + (distance < 0 ? 1 : -1));
}, { passive: true });

// Run initial execution thread on startup
window.addEventListener("DOMContentLoaded", () => {
  renderActiveProject();
});
