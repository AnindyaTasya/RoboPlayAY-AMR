
/* =========================================
   ROBOPLAYAY! - LEARNING CENTRE
   Complete Learning Centre JavaScript
========================================= */

let currentLearningSlide = 0;
let learningInitialized = false;

const LEARNING_CONTENT_PATH =
  "learningcentre/learning-content.html";

/* =========================================
   1. MISSION DATA
========================================= */

function getLatestMission() {
  try {
    if (typeof getBaselineExperiment === "function") {
      const baseline = getBaselineExperiment();
      if (baseline) return baseline;
    }

    const history = JSON.parse(
      localStorage.getItem("roboplayHistory") || "[]"
    );

    return Array.isArray(history) && history.length
      ? history[0]
      : null;

  } catch (error) {
    console.error("Cannot read mission history:", error);
    return null;
  }
}

function getMissionData() {
  const mission = getLatestMission();

  if (!mission) {
    return {
      distance: 0,
      displacement: 0,
      time: 0,
      averageSpeed: 0,
      hasData: false
    };
  }

  return {
    distance: Number(mission.distance) || 0,
    displacement: Number(mission.displacement) || 0,
    time: Number(mission.time) || 0,
    averageSpeed: Number(mission.averageSpeed) || 0,
    hasData: true
  };
}

function formatLearningNumber(value, digits = 2) {
  return Number(value || 0).toFixed(digits);
}

/* =========================================
   2. LEARNING MATERIALS
========================================= */

const learningSlides = [

  {
    title: "Distance (Jarak) 📏",
    description: "Jarak adalah total panjang lintasan yang ditempuh oleh robot. Jarak tidak memperhatikan arah gerakan, sehingga semua lintasan yang dilewati tetap dihitung.",
    formula: "s = total panjang lintasan",
    unit: "Meter (m)",
    example: "Jika robot bergerak maju 3 meter, lalu bergerak lagi sejauh 2 meter, total jarak yang ditempuh adalah 5 meter.",
    calculation: d => `
      <strong>Hasil misi robot:</strong><br>
      Distance = ${formatLearningNumber(d.distance)} m<br><br>
      Robot telah menempuh total lintasan
      sepanjang ${formatLearningNumber(d.distance)} meter.
    `,
    robot: "Pada AMR, jarak digunakan untuk mengetahui seberapa panjang lintasan yang telah dilalui robot dari titik awal menuju tujuan."
  },

  {
    title: "Displacement (Perpindahan) 🎯",
    description: "Perpindahan adalah perubahan posisi robot dari titik awal menuju titik akhir. Berbeda dengan jarak, perpindahan memperhatikan arah dan posisi awal serta akhir.",
    formula: "Δx = x₂ − x₁",
    unit: "Meter (m)",
    example: "Robot berjalan 5 meter ke kanan, kemudian 2 meter ke kiri. Jaraknya 7 meter, tetapi perpindahannya hanya 3 meter ke kanan.",
    calculation: d => `
      <strong>Hasil misi robot:</strong><br>
      Displacement = ${formatLearningNumber(d.displacement)} m<br><br>
      Nilai ini menunjukkan perubahan posisi
      robot dari titik awal ke titik akhir.
    `,
    robot: "Dalam navigasi AMR, perpindahan membantu mengetahui seberapa jauh posisi akhir robot dari posisi awalnya."
  },

  {
    title: "Time (Waktu) ⏱️",
    description: "Waktu adalah durasi yang diperlukan robot untuk melakukan gerakan atau menyelesaikan perjalanan dari titik awal hingga tujuan.",
    formula: "Δt = t₂ − t₁",
    unit: "Sekon (s)",
    example: "Jika robot mulai bergerak pada detik ke-2 dan berhenti pada detik ke-10, waktu tempuhnya adalah 8 sekon.",
    calculation: d => `
      <strong>Hasil misi robot:</strong><br>
      Waktu tempuh = ${formatLearningNumber(d.time, 1)} s<br><br>
      Robot membutuhkan waktu sekitar
      ${formatLearningNumber(d.time, 1)} sekon
      untuk menyelesaikan simulasi misi.
    `,
    robot: "AMR menggunakan informasi waktu untuk mengetahui durasi perjalanan dan mengevaluasi efisiensi pergerakannya."
  },

  {
    title: "Speed (Kelajuan) ⚡",
    description: "Kelajuan menunjukkan seberapa cepat robot bergerak berdasarkan total jarak yang ditempuh setiap satuan waktu. Kelajuan tidak memperhatikan arah.",
    formula: "v = s / t",
    unit: "Meter per sekon (m/s)",
    example: "Robot menempuh jarak 10 meter selama 5 sekon. Kelajuan rata-ratanya adalah 2 m/s.",
    calculation: d => {
      const result = d.time > 0 ? d.distance / d.time : 0;

      return `
        <strong>Perhitungan hasil misi:</strong><br>
        v = s / t<br>
        v = ${formatLearningNumber(d.distance)} / ${formatLearningNumber(d.time, 1)}<br>
        <strong>v = ${formatLearningNumber(result)} m/s</strong>
      `;
    },
    robot: "Kelajuan rata-rata dapat membantu mengevaluasi seberapa cepat AMR menyelesaikan lintasannya."
  },

  {
    title: "Velocity (Kecepatan) 🧭",
    description: "Kecepatan adalah perubahan perpindahan setiap satuan waktu. Kecepatan memiliki besar dan arah, sehingga berbeda dari kelajuan.",
    formula: "v = Δx / Δt",
    unit: "Meter per sekon (m/s)",
    example: "Jika robot berpindah 8 meter ke arah kanan selama 4 sekon, kecepatan rata-ratanya adalah 2 m/s ke kanan.",
    calculation: d => {
      const result = d.time > 0 ? d.displacement / d.time : 0;

      return `
        <strong>Perhitungan hasil misi:</strong><br>
        v = Δx / Δt<br>
        v = ${formatLearningNumber(d.displacement)} / ${formatLearningNumber(d.time, 1)}<br>
        <strong>v = ${formatLearningNumber(result)} m/s</strong><br><br>
        Arah vektor perlu diketahui dari koordinat
        awal dan akhir robot.
      `;
    },
    robot: "Kecepatan membantu menjelaskan arah dan laju perubahan posisi AMR ketika bergerak menuju tujuan."
  },

  {
    title: "Acceleration (Percepatan) 🚀",
    description: "Percepatan adalah perubahan kecepatan setiap satuan waktu. Robot mengalami percepatan ketika kecepatannya bertambah, berkurang, atau berubah arah.",
    formula: "a = (v₂ − v₁) / Δt",
    unit: "Meter per sekon kuadrat (m/s²)",
    example: "Kecepatan robot meningkat dari 1 m/s menjadi 3 m/s selama 2 sekon. Percepatannya adalah 1 m/s².",
    calculation: () => `
      <strong>Contoh perhitungan:</strong><br>
      v₁ = 1 m/s<br>
      v₂ = 3 m/s<br>
      Δt = 2 s<br><br>
      a = (3 − 1) / 2<br>
      <strong>a = 1 m/s²</strong><br><br>
      Data percepatan aktual belum dapat dihitung
      karena simulasi belum menyimpan kecepatan
      pada setiap interval waktu.
    `,
    robot: "Percepatan berhubungan dengan perubahan perintah gerak motor ketika AMR mulai bergerak atau mengurangi kecepatan."
  },

  {
    title: "Uniform Linear Motion (GLB) 📈",
    description: "Gerak Lurus Beraturan (GLB) adalah gerak pada lintasan lurus dengan kecepatan tetap. Robot menempuh jarak yang sama dalam selang waktu yang sama.",
    formula: "s = v × t",
    unit: "Jarak (m), kecepatan (m/s), waktu (s)",
    example: "Robot bergerak lurus dengan kecepatan tetap 2 m/s selama 5 sekon. Jarak yang ditempuh adalah 10 meter.",
    calculation: d => `
      <strong>Model GLB:</strong><br>
      s = v × t<br>
      s = ${formatLearningNumber(d.averageSpeed)} × ${formatLearningNumber(d.time, 1)}<br>
      <strong>s = ${formatLearningNumber(d.averageSpeed * d.time)} m</strong><br><br>
      Ini adalah model GLB. Hasil dapat berbeda
      jika kecepatan robot tidak konstan.
    `,
    robot: "GLB dapat digunakan sebagai model sederhana ketika AMR bergerak lurus dengan kecepatan relatif konstan."
  },

  {
    title: "Uniformly Accelerated Motion (GLBB) 🏎️",
    description: "Gerak Lurus Berubah Beraturan (GLBB) adalah gerak lurus dengan percepatan tetap. Kecepatan robot berubah secara teratur terhadap waktu.",
    formula: "vₜ = v₀ + a × t",
    unit: "Kecepatan (m/s), percepatan (m/s²)",
    example: "Robot mulai bergerak dari keadaan diam dengan percepatan 2 m/s² selama 3 sekon. Kecepatan akhirnya adalah 6 m/s.",
    calculation: () => `
      <strong>Contoh perhitungan:</strong><br>
      v₀ = 0 m/s<br>
      a = 2 m/s²<br>
      t = 3 s<br><br>
      vₜ = v₀ + a × t<br>
      vₜ = 0 + (2 × 3)<br>
      <strong>vₜ = 6 m/s</strong>
    `,
    robot: "GLBB membantu menjelaskan proses AMR saat meningkatkan atau mengurangi kecepatan secara bertahap."
  },

  {
    title: "Circular Motion (Gerak Melingkar) 🔄",
    description: "Gerak melingkar adalah gerakan mengikuti lintasan berbentuk lingkaran. Pada AMR, konsep ini dapat diamati ketika roda berputar pada porosnya.",
    formula: "K = 2πr  |  v = 2πr / T",
    unit: "Keliling (m), kecepatan (m/s), periode (s)",
    example: "Roda dengan jari-jari 0,04 meter memiliki keliling sekitar 0,251 meter untuk satu putaran penuh.",
    calculation: () => {
      const radius = 0.04;
      const circumference = 2 * Math.PI * radius;

      return `
        <strong>Contoh menggunakan roda AMR:</strong><br>
        Diameter roda = 80 mm = 0,08 m<br>
        Jari-jari = 0,04 m<br><br>
        K = 2 × π × r<br>
        K = 2 × 3,14 × 0,04<br>
        <strong>K ≈ ${formatLearningNumber(circumference, 3)} m</strong><br><br>
        Dengan kondisi ideal tanpa slip, satu putaran
        roda menghasilkan perpindahan sepanjang
        keliling roda.
      `;
    },
    robot: "Roda AMR berputar untuk menghasilkan gerakan maju, mundur, dan manuver. Diameter roda rancangan AMR adalah 80 mm."
  },

  {
    title: "Rotational Motion (Gerak Rotasi) ⚙️",
    description: "Gerak rotasi adalah gerakan suatu benda berputar terhadap poros atau sumbu tertentu. Besar perubahan sudut disebut perpindahan sudut.",
    formula: "ω = Δθ / Δt",
    unit: "Radian per sekon (rad/s)",
    example: "Sebuah roda berputar sejauh 6,28 radian selama 2 sekon. Kecepatan sudutnya adalah 3,14 rad/s.",
    calculation: () => `
      <strong>Contoh perhitungan:</strong><br>
      Δθ = 6,28 rad<br>
      Δt = 2 s<br><br>
      ω = Δθ / Δt<br>
      ω = 6,28 / 2<br>
      <strong>ω = 3,14 rad/s</strong>
    `,
    robot: "Pada AMR, gerak rotasi terjadi pada roda. Perbedaan putaran roda kiri dan kanan juga dapat membuat badan robot berbelok."
  },

  {
    title: "Translation & Rotation 🤖",
    description: "Gerak translasi adalah perpindahan seluruh badan robot dari satu posisi ke posisi lain. Gerak rotasi adalah perubahan orientasi atau arah hadap robot.",
    formula: "v = (vR + vL) / 2",
    unit: "Kecepatan translasi (m/s)",
    example: "Jika kedua roda bergerak dengan kecepatan sama, robot bergerak lurus. Jika kecepatan roda kiri dan kanan berbeda, robot dapat berbelok.",
    calculation: () => `
      <strong>Model gerak differential drive:</strong><br>
      v = (vR + vL) / 2<br><br>
      Kecepatan sudut robot:<br>
      ω = (vR − vL) / L<br><br>
      vR = kecepatan roda kanan<br>
      vL = kecepatan roda kiri<br>
      L = jarak antara kedua roda.<br><br>
      Nilai L dan kecepatan roda harus diketahui
      untuk perhitungan numerik.
    `,
    robot: "Dua roda penggerak Mini AMR dapat menghasilkan gerakan lurus, berputar, dan berbelok melalui kombinasi kecepatan roda kiri dan kanan."
  }

];

/* =========================================
   3. RENDER SLIDE
========================================= */

function renderLearningSlide(index) {
  const content = document.getElementById("learningSlideContent");

  if (!content) {
    console.error("learningSlideContent tidak ditemukan.");
    return;
  }

  const slide = learningSlides[index];
  if (!slide) return;

  const mission = getMissionData();

  content.innerHTML = `
    <article class="learning-slide">

      <span class="slide-number">
        MATERIAL ${String(index + 1).padStart(2, "0")}
      </span>

      <h2>${slide.title}</h2>

      <p>${slide.description}</p>

      <h3>📚 Formula Corner</h3>

      <div class="formula-box">
        <strong>${slide.formula}</strong>
        <span>Unit: ${slide.unit}</span>
      </div>

      <h3>🧮 Let's Try!</h3>

      <div class="example-box">
        ${slide.example}
      </div>

      <h3>📊 Mission Calculation</h3>

      <div class="example-box">
        ${slide.calculation(mission)}
      </div>

      ${
        mission.hasData
          ? `
            <div class="mission-data">
              <div class="mission-data-item">
                <span>Distance</span>
                <strong>${formatLearningNumber(mission.distance)} m</strong>
              </div>

              <div class="mission-data-item">
                <span>Displacement</span>
                <strong>${formatLearningNumber(mission.displacement)} m</strong>
              </div>

              <div class="mission-data-item">
                <span>Time</span>
                <strong>${formatLearningNumber(mission.time, 1)} s</strong>
              </div>

              <div class="mission-data-item">
                <span>Average Speed</span>
                <strong>${formatLearningNumber(mission.averageSpeed)} m/s</strong>
              </div>
            </div>
          `
          : `
            <div class="robot-note">
              Belum ada hasil misi tersimpan.
              Jalankan misi terlebih dahulu untuk melihat
              perhitungan berdasarkan data robot.
            </div>
          `
      }

      <div class="robot-note">
        🤖 <strong>AMR Connection:</strong><br>
        ${slide.robot}
      </div>

    </article>
  `;

  updateLearningNavigation();
}

/* =========================================
   4. NAVIGATION
========================================= */

function updateLearningNavigation() {
  const previous = document.getElementById("learningPrev");
  const next = document.getElementById("learningNext");
  const progress = document.getElementById("learningProgressBar");
  const progressText = document.getElementById("learningProgressText");
  const dots = document.getElementById("learningDots");

  if (!previous || !next || !progress || !progressText || !dots) {
    console.error("Learning navigation element tidak lengkap.");
    return;
  }

  const total = learningSlides.length;
  const current = currentLearningSlide + 1;

  previous.disabled = currentLearningSlide === 0;

  next.textContent =
    currentLearningSlide === total - 1
      ? "FINISH! 🎉"
      : "NEXT MATERIAL →";

  progress.style.width = `${(current / total) * 100}%`;
  progressText.textContent = `SLIDE ${current} / ${total}`;

  dots.innerHTML = "";

  learningSlides.forEach((slide, index) => {
    const dot = document.createElement("button");

    dot.type = "button";
    dot.className =
      "learning-dot" +
      (index === currentLearningSlide ? " active" : "");

    dot.setAttribute("aria-label", `Go to material ${index + 1}`);

    dot.addEventListener("click", () => {
      currentLearningSlide = index;
      renderLearningSlide(currentLearningSlide);
    });

    dots.appendChild(dot);
  });
}

function nextLearningSlide() {
  if (currentLearningSlide < learningSlides.length - 1) {
    currentLearningSlide++;
    renderLearningSlide(currentLearningSlide);
    return;
  }

  if (typeof finishLearningCentre === "function") {
    finishLearningCentre();
  } else {
    console.error("finishLearningCentre() tidak ditemukan di script.js utama.");
  }
}

function previousLearningSlide() {
  if (currentLearningSlide > 0) {
    currentLearningSlide--;
    renderLearningSlide(currentLearningSlide);
  }
}

/* =========================================
   5. INITIALIZE LEARNING CENTRE
========================================= */

async function initializeLearningCentre() {
  const learningMount = document.getElementById("learningMount");

  if (!learningMount) {
    console.error("learningMount tidak ditemukan di index.html.");
    return;
  }

  if (learningInitialized) return;

  try {
    const response = await fetch(LEARNING_CONTENT_PATH, {
      cache: "no-cache"
    });

    if (!response.ok) {
      throw new Error(
        `Gagal memuat ${LEARNING_CONTENT_PATH}. Status: ${response.status}`
      );
    }

    const html = await response.text();
    learningMount.innerHTML = html;

    const requiredElements = [
      "learningRoot",
      "learningSlideContent",
      "learningPrev",
      "learningNext",
      "learningDots",
      "learningProgressBar",
      "learningProgressText",
      "backToRobot"
    ];

    const missing = requiredElements.filter(
      id => !document.getElementById(id)
    );

    if (missing.length > 0) {
      throw new Error(
        "Elemen HTML tidak ditemukan: " + missing.join(", ")
      );
    }

    currentLearningSlide = 0;

    document
      .getElementById("learningNext")
      .addEventListener("click", nextLearningSlide);

    document
      .getElementById("learningPrev")
      .addEventListener("click", previousLearningSlide);

    document
      .getElementById("backToRobot")
      .addEventListener("click", () => {
        if (typeof showPage === "function") {
          showPage("resultsPage");
        }
      });

    renderLearningSlide(currentLearningSlide);

    learningInitialized = true;

    console.log("Learning Centre berhasil dimuat.");
    console.log("Jumlah materi:", learningSlides.length);

  } catch (error) {
    console.error("Learning Centre error:", error);

    learningMount.innerHTML = `
      <div class="learning-error">
        <h3>Oops! Learning Centre cannot be loaded.</h3>
        <p>${error.message}</p>
        <p>Periksa kembali nama folder dan file HTML.</p>
      </div>
    `;
  }
}

/* =========================================
   6. START
========================================= */

initializeLearningCentre();
