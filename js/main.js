// Hunar Sakhi — Shared Navigation & Contact Form Interactivity

document.addEventListener("DOMContentLoaded", () => {
  initMobileNav();
  initFooterYear();
  initContactForm();
});

function initMobileNav() {
  const toggle = document.querySelector(".nav-toggle");
  const navLinks = document.querySelector(".nav-links");

  if (!toggle || !navLinks) return;

  const setOpen = (isOpen) => {
    navLinks.classList.toggle("open", isOpen);
    toggle.setAttribute("aria-expanded", String(isOpen));
  };

  toggle.addEventListener("click", () => {
    const isCurrentlyOpen = navLinks.classList.contains("open");
    setOpen(!isCurrentlyOpen);
  });

  // Close menu when a link is clicked on mobile
  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });

  // Close menu with Escape key
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navLinks.classList.contains("open")) {
      setOpen(false);
      toggle.focus();
    }
  });
}

function initFooterYear() {
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
}

function initContactForm() {
  const form = document.getElementById("contact-form");
  if (!form) return;

  const nameInput = document.getElementById("name");
  const emailInput = document.getElementById("email");
  const topicInput = document.getElementById("topic");
  const messageInput = document.getElementById("message");
  const statusEl = document.getElementById("form-status");

  const setFieldError = (input, errorMessage) => {
    const errorEl = document.getElementById(`${input.id}-error`);
    if (errorEl) {
      errorEl.textContent = errorMessage;
    }
    input.classList.toggle("is-invalid", Boolean(errorMessage));
  };

  const validate = () => {
    let isValid = true;

    const nameVal = nameInput.value.trim();
    if (nameVal.length < 2) {
      setFieldError(nameInput, "Please enter your name (at least 2 characters).");
      isValid = false;
    } else {
      setFieldError(nameInput, "");
    }

    const emailVal = emailInput.value.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(emailVal)) {
      setFieldError(emailInput, "Please enter a valid email address.");
      isValid = false;
    } else {
      setFieldError(emailInput, "");
    }

    const msgVal = messageInput.value.trim();
    if (msgVal.length < 10) {
      setFieldError(messageInput, "Please share a short message (at least 10 characters).");
      isValid = false;
    } else {
      setFieldError(messageInput, "");
    }

    return isValid;
  };

  [nameInput, emailInput, messageInput].forEach((input) => {
    input.addEventListener("input", () => {
      if (input.classList.contains("is-invalid")) {
        validate();
      }
    });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    statusEl.className = "form-status";
    statusEl.textContent = "";

    if (!validate()) {
      const firstInvalid = form.querySelector(".is-invalid");
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    const senderName = nameInput.value.trim();
    const selectedTopic = topicInput ? topicInput.value : "General Inquiry";

    statusEl.classList.add("success");
    statusEl.textContent = `Thank you, ${senderName}! Your message regarding "${selectedTopic}" has been received. Our Hunar Sakhi team will reply within 1–2 business days.`;
    form.reset();
  });
}
