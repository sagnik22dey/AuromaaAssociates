let currentSlide = 0;
let slideInterval = null;
const SLIDE_DURATION = 6000;

function updateSlide(index) {
  const slides = document.querySelectorAll(".hero-slide");
  const dots = document.querySelectorAll(".hero-dot");
  const slideTexts = document.querySelectorAll(".hero-slide-text");

  if (!slides.length) return;

  slides.forEach((slide, i) => {
    slide.classList.toggle("active", i === index);
  });

  dots.forEach((dot, i) => {
    dot.classList.toggle("active", i === index);
  });

  slideTexts.forEach((text, i) => {
    if (i === index) {
      text.classList.remove("hidden");
    } else {
      text.classList.add("hidden");
    }
  });

  currentSlide = index;
}

function nextSlide() {
  const slides = document.querySelectorAll(".hero-slide");
  const total = slides.length || 4;
  const next = (currentSlide + 1) % total;
  updateSlide(next);
}

function startSlider() {
  if (slideInterval) clearInterval(slideInterval);
  slideInterval = setInterval(nextSlide, SLIDE_DURATION);
}

function stopSlider() {
  if (slideInterval) {
    clearInterval(slideInterval);
    slideInterval = null;
  }
}

function initSlider() {
  const heroSection = document.getElementById("hero");
  const dots = document.querySelectorAll(".hero-dot");

  if (!heroSection) return;

  dots.forEach((dot, index) => {
    dot.addEventListener("click", () => {
      updateSlide(index);
      startSlider();
    });
  });

  heroSection.addEventListener("mouseenter", stopSlider);
  heroSection.addEventListener("mouseleave", startSlider);

  let touchStartX = 0;
  let touchEndX = 0;

  heroSection.addEventListener("touchstart", (e) => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });

  heroSection.addEventListener("touchend", (e) => {
    touchEndX = e.changedTouches[0].screenX;
    const slides = document.querySelectorAll(".hero-slide");
    const total = slides.length || 4;
    if (touchEndX < touchStartX - 50) {
      nextSlide();
      startSlider();
    } else if (touchEndX > touchStartX + 50) {
      const prev = (currentSlide - 1 + total) % total;
      updateSlide(prev);
      startSlider();
    }
  }, { passive: true });

  updateSlide(0);
  startSlider();
}

function setCookie(name, value, days) {
  const d = new Date();
  d.setTime(d.getTime() + (days * 24 * 60 * 60 * 1000));
  const expires = "expires=" + d.toUTCString();
  document.cookie = name + "=" + value + ";" + expires + ";path=/;SameSite=Lax";
}

function getCookie(name) {
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  return match ? match[2] : null;
}

function hasAgreedDisclaimer() {
  const cookieVal = getCookie("auromaa_disclaimer_agreed");
  const localVal = localStorage.getItem("auromaa_disclaimer_agreed");
  return cookieVal === "true" || localVal === "true";
}

function revealSiteUI() {
  const floating = document.getElementById("floating-elements");
  if (floating) floating.classList.remove("hidden");
}

function initDisclaimer() {
  const overlay = document.getElementById("disclaimer-overlay");
  const agreeBtn = document.getElementById("disclaimer-agree");
  const exitBtn = document.getElementById("disclaimer-exit");
  const isHomePage = window.location.pathname === "/" || window.location.pathname === "";

  if (hasAgreedDisclaimer()) {
    document.documentElement.classList.add("disclaimer-agreed");
    if (getCookie("auromaa_disclaimer_agreed") !== "true") {
      setCookie("auromaa_disclaimer_agreed", "true", 365);
    }
    if (overlay) {
      overlay.classList.add("hidden");
      overlay.style.display = "none";
    }
    revealSiteUI();
  } else if (!isHomePage) {
    if (overlay) {
      overlay.classList.add("hidden");
      overlay.style.display = "none";
    }
    revealSiteUI();
  } else {
    document.documentElement.classList.remove("disclaimer-agreed");
    if (overlay) {
      overlay.classList.remove("hidden");
      overlay.style.display = "flex";
    }
  }

  if (agreeBtn) {
    agreeBtn.addEventListener("click", () => {
      setCookie("auromaa_disclaimer_agreed", "true", 365);
      localStorage.setItem("auromaa_disclaimer_agreed", "true");
      document.documentElement.classList.add("disclaimer-agreed");

      fetch("/api/accept-disclaimer", { method: "POST" }).catch(() => {});

      if (overlay) {
        overlay.classList.add("hidden");
        overlay.style.display = "none";
      }
      revealSiteUI();
    });
  }

  if (exitBtn) {
    exitBtn.addEventListener("click", () => {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.close();
      }
    });
  }
}

function initCallbackModal() {
  const modal = document.getElementById("callback-modal");
  const openBtn = document.getElementById("bottom-callback-btn");
  const closeBtn = document.getElementById("callback-close");
  const form = document.getElementById("callback-form");
  const successMsg = document.getElementById("callback-success");
  const errorMsg = document.getElementById("callback-error");

  function openModal() {
    if (modal) {
      modal.classList.remove("hidden");
      modal.classList.add("flex");
    }
  }

  function closeModal() {
    if (modal) {
      modal.classList.add("hidden");
      modal.classList.remove("flex");
    }
  }

  if (openBtn) openBtn.addEventListener("click", openModal);
  if (closeBtn) closeBtn.addEventListener("click", closeModal);

  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("cb-name")?.value;
      const phone = document.getElementById("cb-phone")?.value;
      const area = document.getElementById("cb-area")?.value;
      const consent = document.getElementById("cb-consent")?.checked;

      const formData = new FormData();
      formData.append("name", name);
      formData.append("phone", phone);
      formData.append("area_of_interest", area);
      formData.append("consent", consent ? "true" : "false");

      try {
        const res = await fetch("/api/callback", {
          method: "POST",
          body: formData
        });
        const data = await res.json();
        if (data.success) {
          if (successMsg) successMsg.classList.remove("hidden");
          if (errorMsg) errorMsg.classList.add("hidden");
          form.reset();
          setTimeout(() => {
            closeModal();
            if (successMsg) successMsg.classList.add("hidden");
          }, 2500);
        } else {
          if (errorMsg) {
            errorMsg.textContent = data.message || "An error occurred.";
            errorMsg.classList.remove("hidden");
          }
        }
      } catch (err) {
        if (errorMsg) {
          errorMsg.textContent = "Failed to submit request. Please call us directly.";
          errorMsg.classList.remove("hidden");
        }
      }
    });
  }
}

function initEnquiryForm() {
  const form = document.getElementById("enquiry-form");
  const areaSelect = document.getElementById("area_of_interest");
  const successMsg = document.getElementById("enquiry-success");
  const errorMsg = document.getElementById("enquiry-error");

  const params = new URLSearchParams(window.location.search);
  const requestedArea = params.get("area");
  if (requestedArea && areaSelect) {
    const matched = Array.from(areaSelect.options).find(
      (opt) => opt.value.toLowerCase() === requestedArea.toLowerCase()
    );
    if (matched) {
      areaSelect.value = matched.value;
    }
  }

  document.querySelectorAll("[data-preselect-area]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const targetArea = trigger.getAttribute("data-preselect-area");
      if (targetArea && areaSelect) {
        const matched = Array.from(areaSelect.options).find(
          (opt) => opt.value.toLowerCase() === targetArea.toLowerCase()
        );
        if (matched) {
          areaSelect.value = matched.value;
        }
      }
      const nameInput = document.getElementById("full_name");
      if (nameInput) {
        setTimeout(() => nameInput.focus({ preventScroll: true }), 400);
      }
    });
  });

  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const formData = new FormData(form);

    try {
      const res = await fetch("/api/enquiry", {
        method: "POST",
        body: formData
      });
      const data = await res.json();
      if (data.success) {
        if (successMsg) successMsg.classList.remove("hidden");
        if (errorMsg) errorMsg.classList.add("hidden");
        form.reset();
      } else {
        if (errorMsg) {
          errorMsg.textContent = data.message || "An error occurred.";
          errorMsg.classList.remove("hidden");
        }
      }
    } catch (err) {
      if (errorMsg) {
        errorMsg.textContent = "Network error. Please try calling or emailing us.";
        errorMsg.classList.remove("hidden");
      }
    }
  });
}

function initMobileMenu() {
  const btn = document.getElementById("mobile-menu-btn");
  const menu = document.getElementById("mobile-menu");
  if (!btn || !menu) return;

  function updateMaxHeight() {
    if (menu.classList.contains("hidden")) return;
    const top = Math.max(0, menu.getBoundingClientRect().top);
    menu.style.maxHeight = `${Math.max(200, window.innerHeight - top)}px`;
  }

  btn.addEventListener("click", () => {
    menu.classList.toggle("hidden");
    updateMaxHeight();
  });

  window.addEventListener("resize", updateMaxHeight);
  window.addEventListener("scroll", updateMaxHeight, { passive: true });
}

function initFaq() {
  const tabButtons = document.querySelectorAll("[data-faq-tab]");
  const tabPanels = document.querySelectorAll("[data-faq-panel]");
  if (!tabButtons.length || !tabPanels.length) return;

  const breadcrumbCurrent = document.getElementById("faq-breadcrumb-current");

  function activateTab(slug, updateHistory) {
    tabButtons.forEach((btn) => {
      const active = btn.getAttribute("data-faq-tab") === slug;
      btn.setAttribute("aria-selected", active ? "true" : "false");
      btn.classList.toggle("text-gold-400", active);
      btn.classList.toggle("border-gold-400", active);
      btn.classList.toggle("text-slate-300", !active);
      btn.classList.toggle("border-transparent", !active);
      if (active && breadcrumbCurrent) {
        breadcrumbCurrent.textContent = btn.getAttribute("data-faq-label") || slug;
      }
    });

    tabPanels.forEach((panel) => {
      const active = panel.getAttribute("data-faq-panel") === slug;
      panel.classList.toggle("hidden", !active);
    });

    if (updateHistory && window.history && window.history.replaceState) {
      const currentPath = window.location.pathname.replace(/\/+$/, "");
      if (currentPath === "/faq" || currentPath.startsWith("/faq/")) {
        window.history.replaceState(null, "", "/faq/" + slug);
      }
    }
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const slug = btn.getAttribute("data-faq-tab");
      if (slug) {
        activateTab(slug, true);
      }
    });
  });

  const hashSlug = window.location.hash ? window.location.hash.slice(1).toLowerCase() : "";
  if (hashSlug && document.querySelector(`[data-faq-tab="${hashSlug}"]`)) {
    activateTab(hashSlug, false);
  }

  document.querySelectorAll("[data-faq-trigger]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const item = trigger.closest(".faq-item");
      const answer = item ? item.querySelector("[data-faq-answer]") : null;
      const icon = trigger.querySelector("[data-faq-icon]");
      if (!answer) return;

      const isExpanded = trigger.getAttribute("aria-expanded") === "true";
      trigger.setAttribute("aria-expanded", isExpanded ? "false" : "true");
      answer.classList.toggle("hidden", isExpanded);
      if (icon) {
        icon.classList.toggle("rotate-180", !isExpanded);
      }
    });
  });

  document.querySelectorAll("[data-faq-toggle-all]").forEach((toggleBtn) => {
    toggleBtn.addEventListener("click", () => {
      const slug = toggleBtn.getAttribute("data-faq-toggle-all");
      const panel = document.querySelector(`[data-faq-panel="${slug}"]`);
      if (!panel) return;

      const triggers = panel.querySelectorAll("[data-faq-trigger]");
      const anyCollapsed = Array.from(triggers).some(
        (t) => t.getAttribute("aria-expanded") !== "true"
      );

      triggers.forEach((trigger) => {
        const item = trigger.closest(".faq-item");
        const answer = item ? item.querySelector("[data-faq-answer]") : null;
        const icon = trigger.querySelector("[data-faq-icon]");
        trigger.setAttribute("aria-expanded", anyCollapsed ? "true" : "false");
        if (answer) answer.classList.toggle("hidden", !anyCollapsed);
        if (icon) icon.classList.toggle("rotate-180", anyCollapsed);
      });

      const labelEl = toggleBtn.querySelector("[data-toggle-label]");
      if (labelEl) {
        labelEl.textContent = anyCollapsed ? "Collapse All" : "Expand All";
      }
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initDisclaimer();
  initSlider();
  initCallbackModal();
  initEnquiryForm();
  initMobileMenu();
  initFaq();
});