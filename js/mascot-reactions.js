/* =====================================================
   BYTE HOVER REACTIONS
   Which page elements Byte reacts to when hovered/focused.
   ===================================================== */

function setByteReaction(element, message) {
  if (element) element.dataset.byteReaction = message;
}

projectFrameEl.dataset.byteCurrentProject = "true";
setByteReaction(mediaViewportEl, "Open the screenshot—Byte recommends inspecting the evidence.");
setByteReaction(projGithubEl, "The repository has the blueprints. Mind the commit history.");
setByteReaction(projLiveEl, "This one is live. Go press the buttons; that's what they're for.");

document.querySelectorAll("#skills span").forEach((badge) => {
  const technology = badge.textContent.trim();
  if (technologyMascotMessages[technology]) badge.dataset.byteTech = technology;
});

const experienceEntries = document.querySelectorAll("#experience .relative.pl-6 > .relative");
setByteReaction(experienceEntries[0], "At Dakila Soft, Clarence connects Django services to real IoT hardware.");
setByteReaction(experienceEntries[1], "Computer Engineering: half software, half hardware, entirely debugging.");

setByteReaction(
  document.querySelector('#contact a[href^="mailto:"]'),
  "Email is the fastest route to the human. I monitor morale, not the inbox."
);
setByteReaction(
  document.querySelector('#contact a[href*="github.com"]'),
  "More code lives over there. Some repositories may contain wild TODO comments."
);
setByteReaction(
  document.querySelector('#contact a[href*="linkedin.com"]'),
  "LinkedIn: the professional habitat of engineers and recruiters."
);
setByteReaction(
  document.querySelector('a[href*="Clarence_Aquino_Resume"]'),
  "The résumé is the compact version. This website has better animations."
);

let activeByteReactionTarget = null;
let mascotReactionResumeTimer;

function findByteReactionTarget(startNode) {
  let node = startNode instanceof Element ? startNode : startNode?.parentElement;
  while (node && node !== document.body) {
    if (node.dataset?.byteTech
      || node.dataset?.byteProjectIndex
      || node.dataset?.byteReaction
      || node.dataset?.byteCurrentProject) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

function getByteReaction(target) {
  if (target.dataset.byteTech) {
    const technology = target.dataset.byteTech;
    return technologyMascotMessages[technology]
      || `${technology} is part of the toolkit. Clarence can explain the serious details.`;
  }

  if (target.dataset.byteProjectIndex) {
    return projectMascotMessages[Number(target.dataset.byteProjectIndex)];
  }

  if (target.dataset.byteCurrentProject) {
    return projectMascotMessages[currentProjectIndex];
  }

  return target.dataset.byteReaction;
}

function reactToPageElement(target) {
  if (!target || target === activeByteReactionTarget || mascot.hidden || mascotThemeSequenceActive) return;
  const reaction = getByteReaction(target);
  if (!reaction) return;

  activeByteReactionTarget = target;
  clearTimeout(mascotMoveTimer);
  clearTimeout(mascotWalkTimer);
  clearTimeout(mascotReactionResumeTimer);
  mascot.classList.remove("is-walking");

  const targetRect = target.getBoundingClientRect();
  const mascotRect = mascot.getBoundingClientRect();
  mascot.classList.toggle(
    "is-facing-left",
    targetRect.left + targetRect.width / 2 < mascotRect.left + mascotRect.width / 2
  );
  showMascotMessage(reaction, 3000, true);

  mascotReactionResumeTimer = setTimeout(() => {
    activeByteReactionTarget = null;
    if (!mascot.hidden && !mascotThemeSequenceActive) moveMascot();
  }, 3400);
}

function stopReactingToPageElement(nextNode) {
  const nextTarget = findByteReactionTarget(nextNode);
  if (nextTarget === activeByteReactionTarget) return;
  activeByteReactionTarget = null;
}

document.addEventListener("pointerover", (event) => {
  reactToPageElement(findByteReactionTarget(event.target));
});
document.addEventListener("pointerout", (event) => {
  stopReactingToPageElement(event.relatedTarget);
});
document.addEventListener("focusin", (event) => {
  reactToPageElement(findByteReactionTarget(event.target));
});
document.addEventListener("focusout", (event) => {
  stopReactingToPageElement(event.relatedTarget);
});
