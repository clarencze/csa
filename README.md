# Portfolio — where to edit what

```
index.html                 All page markup. Search for "SECTION:" to jump between sections.
css/
  base.css                 Theme colours (light/dark variables), background grid
  hero.css                 Rolling name animation in the hero
  theme-transition.css     Dark-mode blackout + Byte's torch effect
  projects.css             Project card frame, link buttons, pagination dots
  mascot.css               Byte's look and animations
  gallery-lightbox.css     Screenshot loading shimmer + full-screen viewer
  responsive.css           Mobile tweaks + reduced-motion (keep loaded last)
js/
  tailwind-config.js       Tailwind fonts + custom colour names
  data/
    projects.js            ★ Project titles, descriptions, tech, links, screenshots
    byte-messages.js       ★ Everything Byte says
  carousel.js              Project carousel, gallery, lightbox behaviour
  nav.js                   Sidebar highlight on scroll + mobile menu
  mascot.js                Byte wandering / dragging / hide-show
  mascot-reactions.js      Which elements Byte reacts to on hover
  theme.js                 Light/dark toggle
  contact-form.js          Contact form → opens Gmail (recipient email is here)
assets/
  img/                     Photos and project screenshots
  Clarence_Aquino_Resume.pdf
```

## Common edits

| I want to…                         | Edit                                                   |
|------------------------------------|--------------------------------------------------------|
| Change About / Skills / Experience text | `index.html` → search `SECTION: ABOUT` / `SKILLS` / `EXPERIENCE` |
| Add or change a project            | `js/data/projects.js` (+ drop screenshots in `assets/img/`) |
| Change contact links               | `index.html` → `SECTION: CONTACT`                      |
| Change what Byte says              | `js/data/byte-messages.js`                             |
| Change colours                     | `css/base.css` and `js/tailwind-config.js`             |
| Replace the résumé                 | overwrite `assets/Clarence_Aquino_Resume.pdf`          |

Scripts are plain `<script>` tags that share globals, so their order at the bottom of `index.html` matters: data files first.
