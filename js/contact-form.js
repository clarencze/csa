/* =====================================================
   CONTACT FORM
   Validation + opens Gmail compose with the message. Change the recipient email here.
   ===================================================== */

const form = document.getElementById("contact-form");
const submitBtn = document.getElementById("form-submit");
const submitText = document.getElementById("submit-text");
const submitIndicator = document.getElementById("submit-indicator");
const formStatus = document.getElementById("form-status");

form?.addEventListener("submit", (e) => {
  e.preventDefault();

  // 🛡️ Honeypot (bot trap)
  const honeypot = document.getElementById("website")?.value;
  if (honeypot) return;

  const nameInput = document.getElementById("form-name");
  const emailInput = document.getElementById("form-email");
  const messageInput = document.getElementById("form-message");

  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  const message = messageInput.value.trim();

  // 🛡️ Basic validation
  if (!name || !email || !message) {
    alert("Please fill out your name, email, and message.");
    return;
  }

  if (!emailInput.checkValidity()) {
    alert("Please enter a valid email address.");
    emailInput.focus();
    return;
  }

  // 🛡️ Anti-spam timing
  const now = Date.now();
  const startTime = form.dataset.startTime;

  if (startTime && now - parseInt(startTime, 10) < 3000) {
    alert("Please take a moment to write your message.");
    return;
  }

  // UI loading state
  submitBtn.disabled = true;
  submitText.textContent = "OPENING GMAIL...";
  submitIndicator.classList.remove("bg-neutral-400");
  submitIndicator.classList.add("bg-amber-500", "animate-ping");

  const subject = "Portfolio Contact Message";

  const body =
`Name: ${name}
Email: ${email}

Message:
${message}

---
Sent from portfolio contact form`;

  const gmailUrl = new URL("https://mail.google.com/mail/");
  gmailUrl.searchParams.set("view", "cm");
  gmailUrl.searchParams.set("fs", "1");
  gmailUrl.searchParams.set("to", "aquinoclarence89@gmail.com");
  gmailUrl.searchParams.set("su", subject);
  gmailUrl.searchParams.set("body", body);

  const gmailWindow = window.open(gmailUrl.toString(), "_blank");
  if (!gmailWindow) {
    alert("Please allow popups for this site so Gmail can open in a new tab.");
    submitBtn.disabled = false;
    submitText.textContent = "SEND MESSAGE";
    submitIndicator.classList.remove("bg-amber-500", "animate-ping");
    submitIndicator.classList.add("bg-neutral-400");
    return;
  }

  gmailWindow.opener = null;

  submitText.textContent = "GMAIL OPENED";
  submitIndicator.classList.remove("bg-amber-500", "animate-ping");
  submitIndicator.classList.add("bg-emerald-500");

  formStatus.classList.remove("hidden");
  form.reset();

  // reset timer
  form.dataset.startTime = Date.now();

  setTimeout(() => {
    submitBtn.disabled = false;
    submitText.textContent = "SEND MESSAGE";
    submitIndicator.classList.remove("bg-emerald-500");
    submitIndicator.classList.add("bg-neutral-400");

    formStatus.classList.add("hidden");
  }, 2500);
});
