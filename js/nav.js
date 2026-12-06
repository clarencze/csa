/* =====================================================
   NAVIGATION
   Sidebar active-link highlighting on scroll + mobile menu open/close.
   ===================================================== */

// Handle Active State mapping during scroll
window.addEventListener('scroll', () => {
  let currentSection = '';
  const sections = document.querySelectorAll('section');
  const scrollPos = window.scrollY + 200;

  sections.forEach(section => {
    const sectionTop = section.offsetTop;
    const sectionHeight = section.offsetHeight;
    if (scrollPos >= sectionTop && scrollPos < sectionTop + sectionHeight) {
      currentSection = section.getAttribute('id');
    }
  });

  if (currentSection) {
    document.querySelectorAll('.nav-link').forEach(link => {
      const href = link.getAttribute('href');
      if (href === `#${currentSection}`) {
        link.classList.add('text-neutral-800', 'dark:text-neutral-200');
        link.classList.remove('text-neutral-400');
      } else {
        link.classList.remove('text-neutral-800', 'dark:text-neutral-200');
        link.classList.add('text-neutral-400');
      }
    });
  }
});

const mobileMenuTrigger = document.getElementById("mobile-menu-trigger");
const mobileMenuClose = document.getElementById("mobile-menu-close");
const mobileMenu = document.getElementById("mobile-menu");

function openMobileMenu() {
  mobileMenu.classList.remove("translate-x-full");
  mobileMenu.setAttribute("aria-hidden", "false");
  mobileMenu.inert = false;
  mobileMenuTrigger.setAttribute("aria-expanded", "true");
  document.body.classList.add("overflow-hidden");
  mobileMenuClose.focus();
}

function closeMobileMenu({ restoreFocus = true } = {}) {
  mobileMenu.classList.add("translate-x-full");
  mobileMenu.setAttribute("aria-hidden", "true");
  mobileMenu.inert = true;
  mobileMenuTrigger.setAttribute("aria-expanded", "false");
  document.body.classList.remove("overflow-hidden");
  if (restoreFocus) mobileMenuTrigger.focus();
}

mobileMenuTrigger.addEventListener("click", openMobileMenu);
mobileMenuClose.addEventListener("click", () => closeMobileMenu());

document.querySelectorAll(".mobile-nav-link").forEach((link) => {
  link.addEventListener("click", () => closeMobileMenu({ restoreFocus: false }));
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && mobileMenuTrigger.getAttribute("aria-expanded") === "true") {
    closeMobileMenu();
  }
});
