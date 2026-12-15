
/* =====================================================
   ROBOPLAYAY! - LEARNING CENTRE
   Single Controller for Separate HTML Materials
===================================================== */

(() => {
  "use strict";

  // Prevent duplicate controller initialization.
  if (window.RoboLearningController) {
    console.warn("Learning controller already exists.");
    return;
  }

  const BASE = "learningcentre/";

  const LAYOUT_FILE = BASE + "learning-content.html";

  const SLIDES = [
    {
      title: "Gerak Lurus Beraturan",
      file: BASE + "materials/slide1-glb.html"
    },
    {
      title: "Percepatan",
      file: BASE + "materials/slide2-percepatan.html"
    },
    {
      title: "Keliling Roda dan Odometri",
      file: BASE + "materials/slide3-odometri.html"
    },
    {
      title: "Belok dan Arah",
      file: BASE + "materials/slide4-differential-drive.html"
    },
    {
      title: "Pythagoras",
      file: BASE + "materials/slide5-pythagoras.html"
    }
  ];

  let currentSlide = 0;
  let layoutLoaded = false;
  let loading = false;
  let slideRequest = 0;

  const $ = (id) => document.getElementById(id);

  function absoluteURL(path) {
    return new URL(path, document.baseURI).href;
  }

  async function fetchHTML(path) {
    const url = absoluteURL(path);

    const response = await fetch(url, {
      cache: "no-cache"
    });

    if (!response.ok) {
      throw new Error(
        `HTTP ${response.status}: ${path}`
      );
    }

    return response.text();
  }

  function showError(target, title, message) {
    if (!target) return;

    target.innerHTML = `
      <div class="learning-error">
        <div style="font-size:48px">🤖</div>
        <h3>${title}</h3>
        <p>${message}</p>
        <p>
          Periksa kembali nama file dan lokasi folder
          di dalam project RoboPlayAY.
        </p>
      </div>
    `;
  }

  /* ==============================================
     1. LOAD MAIN LEARNING LAYOUT
  ============================================== */

  async function loadLayout() {
    const mount = $("learningMount");

    if (!mount) {
      throw new Error(
        "Elemen #learningMount tidak ditemukan di index.html."
      );
    }

    if (layoutLoaded && $("learningSlideContent")) {
      return;
    }

    const html = await fetchHTML(LAYOUT_FILE);

    mount.innerHTML = html;

    const required = [
      "learningRoot",
      "learningSlideContent",
      "learningPrev",
      "learningNext",
      "learningDots",
      "learningProgressBar",
      "learningProgressText",
      "backToRobot"
    ];

    const missing = required.filter(id => !$(id));

    if (missing.length) {
      throw new Error(
        "Elemen kerangka HTML belum lengkap: " +
        missing.join(", ")
      );
    }

    layoutLoaded = true;

    bindNavigation();
  }

  /* ==============================================
     2. NAVIGATION BUTTONS
  ============================================== */

  function bindNavigation() {
    $("learningNext").addEventListener(
      "click",
      nextSlide
    );

    $("learningPrev").addEventListener(
      "click",
      previousSlide
    );

    $("backToRobot").addEventListener(
      "click",
      () => {
        if (typeof window.showPage === "function") {
          window.showPage("resultsPage");
        }
      }
    );
  }

  /* ==============================================
     3. EXECUTE SCRIPTS FROM LOADED MATERIAL
  ============================================== */

  function executeMaterialScripts(container) {
    const scripts = Array.from(
      container.querySelectorAll("script")
    );

    scripts.forEach(oldScript => {
      const newScript = document.createElement("script");

      Array.from(oldScript.attributes).forEach(attribute => {
        newScript.setAttribute(
          attribute.name,
          attribute.value
        );
      });

      newScript.textContent = oldScript.textContent;

      oldScript.replaceWith(newScript);
    });
  }

  /* ==============================================
     4. LOAD ONE MATERIAL
  ============================================== */

  async function showSlide(index) {
    if (
      index < 0 ||
      index >= SLIDES.length ||
      loading
    ) {
      return;
    }

    const container = $("learningSlideContent");

    if (!container) {
      console.error("learningSlideContent tidak ditemukan.");
      return;
    }

    loading = true;

    const requestId = ++slideRequest;
    const slide = SLIDES[index];

    $("learningNext").disabled = true;
    $("learningPrev").disabled = true;

    container.innerHTML = `
      <div class="learning-loading">
        <div class="loading-robot">🤖</div>
        <h3>Preparing ${slide.title}...</h3>
        <p>Please wait a moment!</p>
      </div>
    `;

    try {
      console.log("[Learning] Loading:", slide.file);

      const html = await fetchHTML(slide.file);

      // Ignore an outdated request.
      if (requestId !== slideRequest) return;

      container.innerHTML = html;

      executeMaterialScripts(container);

      currentSlide = index;

      updateProgress();

      updateMissionValues();

      console.log(
        `[Learning] Slide ${index + 1} loaded successfully.`
      );

    } catch (error) {
      console.error("[Learning] Material error:", error);

      if (requestId === slideRequest) {
        showError(
          container,
          "Material could not be loaded",
          error.message
        );
      }

    } finally {
      if (requestId === slideRequest) {
        loading = false;
        updateProgress();
      }
    }
  }

  /* ==============================================
     5. UPDATE PROGRESS
  ============================================== */

  function updateProgress() {
    const total = SLIDES.length;
    const number = currentSlide + 1;

    const progressText = $("learningProgressText");
    const progressBar = $("learningProgressBar");
    const progressTitle = $("learningProgressTitle");
    const previous = $("learningPrev");
    const next = $("learningNext");
    const dots = $("learningDots");

    if (!progressText || !progressBar || !previous || !next || !dots) {
      return;
    }

    progressText.textContent =
      `SLIDE ${number} / ${total}`;

    progressBar.style.width =
      `${(number / total) * 100}%`;

    if (progressTitle) {
      progressTitle.textContent =
        SLIDES[currentSlide].title;
    }

    previous.disabled =
      loading || currentSlide === 0;

    next.disabled = loading;

    next.textContent =
      currentSlide === total - 1
        ? "FINISH! 🎉"
        : "NEXT MATERIAL →";

    dots.innerHTML = "";

    SLIDES.forEach((slide, index) => {
      const dot = document.createElement("button");

      dot.type = "button";

      dot.className =
        "learning-dot" +
        (index === currentSlide ? " active" : "");

      dot.title = slide.title;

      dot.setAttribute(
        "aria-label",
        `Open ${slide.title}`
      );

      dot.addEventListener("click", () => {
        if (!loading) {
          showSlide(index);
        }
      });

      dots.appendChild(dot);
    });
  }

  /* ==============================================
     6. NEXT AND PREVIOUS
  ============================================== */

  async function nextSlide() {
    if (loading) return;

    if (currentSlide < SLIDES.length - 1) {
      await showSlide(currentSlide + 1);
    } else {
      finishLearning();
    }
  }

  async function previousSlide() {
    if (loading) return;

    if (currentSlide > 0) {
      await showSlide(currentSlide - 1);
    }
  }

  /* ==============================================
     7. MISSION DATA
  ============================================== */

  function getMissionData() {
    try {
      if (
        typeof window.experimentSession !== "undefined" &&
        window.experimentSession
      ) {
        return window.experimentSession;
      }

      const history = JSON.parse(
        localStorage.getItem("roboplayHistory") || "[]"
      );

      if (Array.isArray(history) && history.length) {
        return history[0];
      }

    } catch (error) {
      console.warn("Mission data unavailable:", error);
    }

    return null;
  }

  function updateMissionValues() {
    const mission = getMissionData();

    if (!mission) return;

    const distance = Number(
      mission.distance ??
      mission.totalDistance ??
      0
    );

    const time = Number(
      mission.time ??
      mission.travelTime ??
      0
    );

    const speed = Number(
      mission.averageSpeed ??
      mission.speed ??
      (time > 0 ? distance / time : 0)
    );

    const values = {
      "[data-mission-distance]":
        `${distance.toFixed(2)} m`,

      "[data-mission-time]":
        `${time.toFixed(2)} s`,

      "[data-mission-speed]":
        `${speed.toFixed(2)} m/s`
    };

    Object.entries(values).forEach(([selector, value]) => {
      document.querySelectorAll(selector).forEach(element => {
        element.textContent = value;
      });
    });
  }

  /* ==============================================
     8. FINISH LEARNING
  ============================================== */

  function finishLearning() {
    if (
      typeof window.completeLearningCentre === "function"
    ) {
      window.completeLearningCentre();
    } else {
      console.error(
        "completeLearningCentre() tidak ditemukan di script.js."
      );
    }
  }

  /* ==============================================
     9. PUBLIC FUNCTION
  ============================================== */

  async function loadLearningCentre() {
    if (loading) return;

    try {
      await loadLayout();

      currentSlide = 0;

      await showSlide(0);

    } catch (error) {
      console.error("[Learning] Layout error:", error);

      showError(
        $("learningMount"),
        "Learning Centre could not be loaded",
        error.message
      );
    }
  }

  window.RoboLearningController = {
    load: loadLearningCentre,
    showSlide,
    next: nextSlide,
    previous: previousSlide
  };

  window.loadLearningCentre = loadLearningCentre;
  window.showLearningSlide = showSlide;
  window.nextLearningSlide = nextSlide;
  window.previousLearningSlide = previousSlide;
  window.finishLearningCentre = finishLearning;

})();
