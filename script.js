/* =========================================
   ROBOPLAYAY! - MINI AMR ADVENTURE
   Main Program
   Mission Simulation + Experiment History
   + Learning Centre Flow + Comparison
========================================= */

const $ = (id) => document.getElementById(id);

/* =========================================
   1. GLOBAL VARIABLES
========================================= */

let playerName = "Engineer";
let currentTool = "robot";

let robot = { x: 15, y: 50 };
let goal = { x: 85, y: 50 };
let obstacles = [];

let missionRunning = false;
let missionCompleted = false;
let missionTimer = null;

let missionElapsed = 0;
let missionDistance = 0;
let missionDisplacement = 0;
let missionAverageSpeed = 0;
let missionProgress = 0;
let missionStartTime = 0;

let currentMissionSettings = null;
let currentMissionStatus = "READY";
let currentExperimentId = null;

/*
  Experiment flow:
  - First completed mission = baseline
  - After Learning Centre, user can retry
  - Retry keeps the same map
  - New settings can be adjusted
  - Second mission is compared with first
*/

let experimentSession = {
  id: null,
  baselineId: null,
  trialNumber: 1,
  learningCompleted: false
};


/* =========================================
   2. STORAGE CONSTANTS
========================================= */

const HISTORY_KEY = "roboplayHistory";
const SESSION_KEY = "roboplayExperimentSession";

const MAX_SAFE_SPEED = 0.5;
const ARENA_WIDTH_METERS = 2;


/* =========================================
   3. NAVIGATION
========================================= */

function showPage(pageId) {

  const target = $(pageId);

  if (!target) {
    console.error("Page not found:", pageId);
    return;
  }

  document.querySelectorAll(".page").forEach((page) => {
    page.classList.remove("active");
  });

  target.classList.add("active");

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });

  if (pageId === "mapPage") renderMap();

  if (pageId === "settingsPage") updateSettings();

  if (pageId === "historyPage") renderHistory();

  if (pageId === "comparePage") {
    renderExperimentComparison();
  }

  if (pageId === "missionPage") {
    renderMissionMap();
    updateMissionDisplay();
  }
}


/* =========================================
   4. PLAYER
========================================= */

function startPlayer() {

  const input = $("playerName");
  const name = input ? input.value.trim() : "";

  if (!name) {
    alert("Please enter your name first!");

    if (input) input.focus();

    return;
  }

  playerName = name;

  experimentSession = {
    id: createID(),
    baselineId: null,
    trialNumber: 1,
    learningCompleted: false
  };

  saveExperimentSession();

  showPage("mapPage");
}


/* =========================================
   5. ID GENERATOR
========================================= */

function createID() {

  return (
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 8)
  );

}


/* =========================================
   6. MAP BUILDER
========================================= */

function selectTool(tool) {

  currentTool = tool;

  document.querySelectorAll(".tool").forEach((button) => {
    button.classList.remove("active");
  });

  const selectedButton = $(tool + "Tool");

  if (selectedButton) {
    selectedButton.classList.add("active");
  }

}


function placeObject(event) {

  const arena = $("arena");

  if (!arena) return;

  const rect = arena.getBoundingClientRect();

  const x = (
    (event.clientX - rect.left) / rect.width
  ) * 100;

  const y = (
    (event.clientY - rect.top) / rect.height
  ) * 100;

  const point = {
    x: Math.max(5, Math.min(95, x)),
    y: Math.max(5, Math.min(95, y))
  };

  if (currentTool === "robot") {
    robot = point;
  }

  if (currentTool === "goal") {
    goal = point;
  }

  if (currentTool === "obstacle") {
    obstacles.push(point);
  }

  renderMap();

}


function clearObstacles() {

  obstacles = [];

  renderMap();

}


function addMapObject(container, point, emoji, className) {

  const element = document.createElement("div");

  element.className = "arena-object " + className;
  element.textContent = emoji;

  element.style.left = point.x + "%";
  element.style.top = point.y + "%";

  container.appendChild(element);

}


function renderMap() {

  const arena = $("arena");

  if (!arena) return;

  arena.innerHTML = "";

  addMapObject(arena, robot, "🤖", "robot-object");

  addMapObject(arena, goal, "🏁", "goal-object");

  obstacles.forEach((point) => {
    addMapObject(arena, point, "🪨", "obstacle-object");
  });

}


const mapArena = $("arena");

if (mapArena) {
  mapArena.addEventListener("click", placeObject);
}


/* =========================================
   7. SETTINGS
========================================= */

function getSettings() {

  return {
    speed: Number($("speed")?.value || 60),
    safety: Number($("safety")?.value || 20),
    angle: Number($("angle")?.value || 45)
  };

}


function updateSettings() {

  const settings = getSettings();

  if ($("speedValue")) {
    $("speedValue").textContent = settings.speed;
  }

  if ($("safetyValue")) {
    $("safetyValue").textContent = settings.safety;
  }

  if ($("angleValue")) {
    $("angleValue").textContent = settings.angle;
  }

  const prediction = $("predictionText");

  if (prediction) {

    let speedDescription = "";

    if (settings.speed <= 40) {
      speedDescription = "Low speed command.";
    } else if (settings.speed <= 70) {
      speedDescription = "Medium speed command.";
    } else {
      speedDescription = "High speed command.";
    }

    prediction.textContent =
      speedDescription +
      " Safety distance: " + settings.safety + " cm." +
      " Avoidance angle: " + settings.angle + "°.";

  }

}


function goToSettings() {

  showPage("settingsPage");

}


/* =========================================
   8. EXPERIMENT SESSION STORAGE
========================================= */

function saveExperimentSession() {

  try {

    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify(experimentSession)
    );

  } catch (error) {

    console.error("Could not save experiment session:", error);

  }

}


function loadExperimentSession() {

  try {

    const saved = JSON.parse(
      localStorage.getItem(SESSION_KEY) || "null"
    );

    if (saved) {
      experimentSession = saved;
    }

  } catch (error) {

    console.error("Could not load experiment session:", error);

  }

}


/* =========================================
   9. PREPARE MISSION
========================================= */

function prepareMission() {

  const dx = goal.x - robot.x;
  const dy = goal.y - robot.y;

  if (Math.hypot(dx, dy) < 1) {

    alert("Robot and goal must be in different positions!");

    return;

  }

  resetMissionValues();

  currentMissionSettings = getSettings();

  currentMissionStatus = "READY";

  if ($("missionStatus")) {
    $("missionStatus").textContent = "READY";
  }

  if ($("runButton")) {
    $("runButton").disabled = false;
  }

  renderMissionMap();
  updateMissionDisplay();

  showPage("missionPage");

}


/* =========================================
   10. RESET MISSION VALUES
========================================= */

function resetMissionValues() {

  missionRunning = false;
  missionCompleted = false;

  clearInterval(missionTimer);

  missionElapsed = 0;
  missionDistance = 0;
  missionDisplacement = 0;
  missionAverageSpeed = 0;
  missionProgress = 0;

  missionStartTime = 0;

  currentExperimentId = null;

  currentMissionStatus = "READY";

}


/* =========================================
   11. MISSION ARENA
========================================= */

function renderMissionMap() {

  const arena = $("missionArena");

  if (!arena) return;

  arena.innerHTML = "";

  addMapObject(arena, robot, "🤖", "robot-object");

  addMapObject(arena, goal, "🏁", "goal-object");

  obstacles.forEach((point) => {

    addMapObject(
      arena,
      point,
      "🪨",
      "obstacle-object"
    );

  });

}


/* =========================================
   12. RUN MISSION
========================================= */

function runMission() {

  if (missionRunning || missionCompleted) return;

  missionRunning = true;

  currentMissionSettings = getSettings();

  currentMissionStatus = "RUNNING";

  if ($("missionStatus")) {
    $("missionStatus").textContent = "RUNNING";
  }

  if ($("runButton")) {
    $("runButton").disabled = true;
  }

  const settings = currentMissionSettings;

  const dx = goal.x - robot.x;
  const dy = goal.y - robot.y;

  const mapDistance = Math.hypot(dx, dy);

  /*
    Browser simulation assumptions:

    100% arena width = 2 meters
    100% speed command = 0.5 m/s

    Distance is estimated from the map.
    Obstacles add an estimated detour factor.
  */

  const directDistance =
    (mapDistance / 100) * ARENA_WIDTH_METERS;

  const detourFactor = calculateDetourFactor(settings);

  missionDisplacement = directDistance;

  missionDistance = directDistance * detourFactor;

  const commandedSpeed =
    (settings.speed / 100) * MAX_SAFE_SPEED;

  const effectiveSpeed = Math.max(commandedSpeed, 0.01);

  const estimatedDuration =
    missionDistance / effectiveSpeed;

  missionStartTime = Date.now();

  const startX = robot.x;
  const startY = robot.y;

  missionTimer = setInterval(() => {

    if (!missionRunning) return;

    /*
      Use actual elapsed time.
      Do not recalculate it after the mission ends.
    */

    missionElapsed =
      (Date.now() - missionStartTime) / 1000;

    missionProgress = Math.min(
      100,
      (missionElapsed / Math.max(estimatedDuration, 0.01)) * 100
    );

    const ratio = missionProgress / 100;

    const currentPosition = {

      x: startX + (goal.x - startX) * ratio,

      y: startY + (goal.y - startY) * ratio

    };

    renderMissionRobot(currentPosition);

    updateMissionDisplay();

    if (missionProgress >= 100) {
      finishMission();
    }

  }, 100);

}


/* =========================================
   13. DETOUR ESTIMATION
========================================= */

function calculateDetourFactor(settings) {

  if (obstacles.length === 0) return 1;

  let factor = 1;

  obstacles.forEach((obstacle) => {

    const distance = distancePointToLine(
      obstacle,
      robot,
      goal
    );

    const safetyRange = settings.safety / 2 + 8;

    if (distance < safetyRange) {

      factor += 0.12 + settings.angle / 500;

    }

  });

  return factor;

}


function distancePointToLine(point, start, end) {

  const dx = end.x - start.x;
  const dy = end.y - start.y;

  const lengthSquared = dx * dx + dy * dy;

  if (lengthSquared === 0) {

    return Math.hypot(
      point.x - start.x,
      point.y - start.y
    );

  }

  let t = (

    (point.x - start.x) * dx +
    (point.y - start.y) * dy

  ) / lengthSquared;

  t = Math.max(0, Math.min(1, t));

  const nearestX = start.x + t * dx;
  const nearestY = start.y + t * dy;

  return Math.hypot(
    point.x - nearestX,
    point.y - nearestY
  );

}
/* =========================================
   14. ROBOT MOVEMENT
========================================= */

function renderMissionRobot(position) {

  const arena = $("missionArena");

  if (!arena) return;

  const robotElement = arena.querySelector(".robot-object");

  if (!robotElement) return;

  robotElement.style.left = position.x + "%";
  robotElement.style.top = position.y + "%";

}


/* =========================================
   15. MISSION DISPLAY
========================================= */

function updateMissionDisplay() {

  const settings = currentMissionSettings || getSettings();

  const commandedSpeed =
    (settings.speed / 100) * MAX_SAFE_SPEED;

  const currentDistance =
    missionDistance * missionProgress / 100;

  if ($("missionTime")) {

    $("missionTime").textContent =
      missionElapsed.toFixed(1) + " s";

  }

  if ($("missionDistance")) {

    $("missionDistance").textContent =
      currentDistance.toFixed(2) + " m";

  }

  if ($("missionSpeed")) {

    $("missionSpeed").textContent =
      commandedSpeed.toFixed(2) + " m/s";

  }

  if ($("missionProgress")) {

    $("missionProgress").textContent =
      Math.round(missionProgress) + "%";

  }

  if ($("progressBar")) {

    $("progressBar").style.width =
      missionProgress + "%";

  }

}


/* =========================================
   16. FINISH MISSION
========================================= */

function finishMission() {

  if (!missionRunning) return;

  clearInterval(missionTimer);

  /*
    Capture final elapsed time before
    changing mission state.
  */

  missionElapsed =
    (Date.now() - missionStartTime) / 1000;

  missionRunning = false;
  missionCompleted = true;

  missionProgress = 100;

  missionAverageSpeed =
    missionDistance / Math.max(missionElapsed, 0.01);

  currentMissionStatus = "COMPLETED";

  if ($("missionStatus")) {
    $("missionStatus").textContent = "COMPLETED";
  }

  updateMissionDisplay();

  showResults();

}


/* =========================================
   17. STOP MISSION
========================================= */

function stopMission() {

  if (!missionRunning) {

    if ($("missionStatus")) {
      $("missionStatus").textContent = "STOPPED";
    }

    return;

  }

  /*
    Save partial result when user stops
    after the mission has started.
  */

  missionElapsed =
    (Date.now() - missionStartTime) / 1000;

  missionDistance =
    missionDistance * missionProgress / 100;

  missionDisplacement =
    missionDisplacement * missionProgress / 100;

  missionAverageSpeed =
    missionElapsed > 0
      ? missionDistance / missionElapsed
      : 0;

  missionRunning = false;
  missionCompleted = false;

  clearInterval(missionTimer);

  currentMissionStatus = "STOPPED";

  if ($("missionStatus")) {
    $("missionStatus").textContent = "STOPPED";
  }

  if ($("runButton")) {
    $("runButton").disabled = false;
  }

  updateMissionDisplay();

  showResults();

}


/* =========================================
   18. RESULTS
========================================= */

function showResults() {

  const settings = currentMissionSettings || getSettings();

  if ($("resultGreeting")) {

    $("resultGreeting").textContent =
      "Great job, " + playerName + "!";

  }

  if ($("resultDistance")) {

    $("resultDistance").textContent =
      missionDistance.toFixed(2) + " m";

  }

  if ($("resultDisplacement")) {

    $("resultDisplacement").textContent =
      missionDisplacement.toFixed(2) + " m";

  }

  if ($("resultTime")) {

    $("resultTime").textContent =
      missionElapsed.toFixed(1) + " s";

  }

  if ($("resultAverageSpeed")) {

    $("resultAverageSpeed").textContent =
      missionAverageSpeed.toFixed(2) + " m/s";

  }

  if ($("resultExplanation")) {

    $("resultExplanation").textContent =

      "Robot menggunakan speed command " +
      settings.speed + "%, safety distance " +
      settings.safety + " cm, dan avoidance angle " +
      settings.angle + "°. Distance adalah estimasi total lintasan, " +
      "sedangkan displacement adalah perubahan posisi dari titik awal ke goal. " +
      "Status misi: " + currentMissionStatus + ".";

  }

  /*
    Save every completed or stopped trial.
    A stopped trial is stored with STOPPED status.
  */

  saveResult();

  updateResultActions();

  showPage("resultsPage");

}


/* =========================================
   19. RESULT ACTIONS
========================================= */

function updateResultActions() {

  const actionContainer =
    document.querySelector("#resultsPage .wrap-actions") ||
    $("resultActions");

  if (!actionContainer) return;

  const current = getHistory().find(
    item => item.id === currentExperimentId
  );

  if (!current) return;

  if (Number(current.trialNumber) === 1) {

    actionContainer.innerHTML = `
      <button class="secondary-btn" onclick="showPage('missionPage')">
        ← Previous Page
      </button>

      <button class="primary-btn" onclick="showPage('learningPage')">
        Learning Centre →
      </button>

      <button class="secondary-btn" onclick="showPage('historyPage')">
        View History
      </button>
    `;

  } else {

    actionContainer.innerHTML = `
      <button class="primary-btn" onclick="showPage('comparePage')">
        Compare Experiments →
      </button>

      <button class="secondary-btn" onclick="showPage('historyPage')">
        View History
      </button>
    `;

  }

}


/* =========================================
   20. HISTORY STORAGE
========================================= */

function getHistory() {

  try {

    const data = JSON.parse(
      localStorage.getItem(HISTORY_KEY) || "[]"
    );

    return Array.isArray(data) ? data : [];

  } catch (error) {

    console.error("Could not read history:", error);

    return [];

  }

}


function saveResult() {

  const settings =
    currentMissionSettings || getSettings();

  const history = getHistory();

  const trialNumber =
    Number(experimentSession.trialNumber) || 1;

  const result = {

    id: createID(),

    sessionId: experimentSession.id,

    trialNumber: trialNumber,

    name: playerName,

    date: new Date().toISOString(),

    displayDate: new Date().toLocaleString("id-ID"),

    status: currentMissionStatus,

    speed: settings.speed,

    safety: settings.safety,

    angle: settings.angle,

    robot: { ...robot },

    goal: { ...goal },

    obstacles: obstacles.map(point => ({ ...point })),

    distance: Number(missionDistance.toFixed(2)),

    displacement: Number(missionDisplacement.toFixed(2)),

    time: Number(missionElapsed.toFixed(2)),

    averageSpeed: Number(missionAverageSpeed.toFixed(2)),

    progress: Number(missionProgress.toFixed(1))

  };

  history.unshift(result);

  try {

    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify(history)
    );

    currentExperimentId = result.id;

    if (trialNumber === 1) {

      experimentSession.baselineId = result.id;

    }

    saveExperimentSession();

  } catch (error) {

    console.error("Could not save experiment:", error);

    alert(
      "The experiment could not be saved. " +
      "Your browser storage may be full."
    );

  }

}


/* =========================================
   21. HISTORY DISPLAY
========================================= */

function renderHistory() {

  const list = $("historyList");

  if (!list) return;

  const history = getHistory();

  list.innerHTML = "";

  if (history.length === 0) {

    list.textContent =
      "No experiments yet. Run your first mission!";

    return;

  }

  history.forEach((item, index) => {

    const card = document.createElement("div");

    card.className = "history-item";

    const left = document.createElement("div");

    const title = document.createElement("strong");

    title.textContent =
      "#" + (index + 1) +
      " · " + item.name +
      " · Trial " + (item.trialNumber || 1);

    const date = document.createElement("span");

    date.textContent =
      item.displayDate || item.date;

    const status = document.createElement("span");

    status.textContent =
      "Status: " + (item.status || "COMPLETED");

    left.appendChild(title);
    left.appendChild(document.createElement("br"));
    left.appendChild(date);
    left.appendChild(document.createElement("br"));
    left.appendChild(status);

    const right = document.createElement("div");

    right.textContent =
      "Speed " + item.speed + "% · " +
      item.distance + " m · " +
      item.time + " s";

    card.appendChild(left);
    card.appendChild(right);

    list.appendChild(card);

  });

}


/* =========================================
   22. CLEAR HISTORY
========================================= */

function clearHistory() {

  if (!confirm("Delete all experiment history?")) {
    return;
  }

  localStorage.removeItem(HISTORY_KEY);

  experimentSession = {
    id: createID(),
    baselineId: null,
    trialNumber: 1,
    learningCompleted: false
  };

  saveExperimentSession();

  renderHistory();

}


/* =========================================
   23. GET BASELINE AND LATEST TRIAL
========================================= */

function getBaselineExperiment() {

  const history = getHistory();

  if (!experimentSession.baselineId) return null;

  return history.find(
    item => item.id === experimentSession.baselineId
  ) || null;

}


function getLatestSessionExperiment() {

  const history = getHistory();

  const sessionHistory = history.filter(
    item => item.sessionId === experimentSession.id
  );

  if (sessionHistory.length === 0) return null;

  return sessionHistory.sort((a, b) => {

    const trialDifference =
      Number(b.trialNumber || 1) - Number(a.trialNumber || 1);

    if (trialDifference !== 0) return trialDifference;

    return new Date(b.date).getTime() - new Date(a.date).getTime();

  })[0];

}
/* =========================================
   24. EXPERIMENT COMPARISON
========================================= */

function renderExperimentComparison() {

  const output = $("compareAvgSpeed");

  if (!output) return;

  const baseline = getBaselineExperiment();

  const latest = getLatestSessionExperiment();

  if (!baseline || !latest || baseline.id === latest.id) {

    output.innerHTML = `
      <p>
        Complete your second mission to compare
        the first and latest experiments.
      </p>
    `;

    return;

  }

  const distanceChange =
    latest.distance - baseline.distance;

  const displacementChange =
    latest.displacement - baseline.displacement;

  const timeChange =
    latest.time - baseline.time;

  const speedChange =
    latest.averageSpeed - baseline.averageSpeed;

  function changeText(value, unit) {

    const sign = value > 0 ? "+" : "";

    return sign + value.toFixed(2) + " " + unit;

  }

  let conclusion = "";

  if (latest.status !== "COMPLETED") {

    conclusion =
      "Trial 2 dihentikan sebelum mencapai goal. " +
      "Karena itu, hasil perbandingan perlu dibaca sebagai data misi parsial.";

  } else if (timeChange < 0 && distanceChange <= 0) {

    conclusion =
      "Pada Trial 2, waktu tempuh lebih singkat dan jarak tempuh tidak bertambah. " +
      "Konfigurasi kedua menunjukkan hasil perjalanan yang lebih efisien.";

  } else if (timeChange < 0) {

    conclusion =
      "Pada Trial 2, robot menyelesaikan perjalanan lebih cepat, " +
      "meskipun jarak tempuhnya bertambah. Perubahan pengaturan memengaruhi " +
      "kecepatan dan lintasan robot.";

  } else if (timeChange > 0) {

    conclusion =
      "Pada Trial 2, waktu tempuh lebih lama. Periksa kembali pengaturan " +
      "kecepatan, safety distance, dan avoidance angle untuk mengetahui " +
      "faktor yang memengaruhi perjalanan.";

  } else {

    conclusion =
      "Waktu tempuh kedua percobaan relatif sama. Perhatikan perubahan " +
      "jarak, displacement, dan pengaturan robot untuk memahami hasilnya.";

  }

  output.innerHTML = `

    <div class="comparison-results">

      <h3>Experiment Comparison 🔬</h3>

      <div class="comparison-grid">

        <div class="comparison-card">

          <h4>Experiment 1</h4>

          <p>Trial 1</p>

          <strong>${baseline.distance.toFixed(2)} m</strong>
          <span>Distance</span>

          <strong>${baseline.displacement.toFixed(2)} m</strong>
          <span>Displacement</span>

          <strong>${baseline.time.toFixed(2)} s</strong>
          <span>Time</span>

          <strong>${baseline.averageSpeed.toFixed(2)} m/s</strong>
          <span>Average Speed</span>

          <hr>

          <p>Speed: ${baseline.speed}%</p>
          <p>Safety: ${baseline.safety} cm</p>
          <p>Angle: ${baseline.angle}°</p>

        </div>

        <div class="comparison-card">

          <h4>Experiment 2</h4>

          <p>Trial ${latest.trialNumber}</p>

          <strong>${latest.distance.toFixed(2)} m</strong>
          <span>Distance</span>

          <strong>${latest.displacement.toFixed(2)} m</strong>
          <span>Displacement</span>

          <strong>${latest.time.toFixed(2)} s</strong>
          <span>Time</span>

          <strong>${latest.averageSpeed.toFixed(2)} m/s</strong>
          <span>Average Speed</span>

          <hr>

          <p>Speed: ${latest.speed}%</p>
          <p>Safety: ${latest.safety} cm</p>
          <p>Angle: ${latest.angle}°</p>

        </div>

      </div>

      <div class="comparison-analysis">

        <h4>📊 Result Differences</h4>

        <p>
          Distance change:
          <strong>${changeText(distanceChange, "m")}</strong>
        </p>

        <p>
          Displacement change:
          <strong>${changeText(displacementChange, "m")}</strong>
        </p>

        <p>
          Time change:
          <strong>${changeText(timeChange, "s")}</strong>
        </p>

        <p>
          Average speed change:
          <strong>${changeText(speedChange, "m/s")}</strong>
        </p>

        <hr>

        <h4>Conclusion</h4>

        <p>${conclusion}</p>

      </div>

    </div>

  `;

}


/* =========================================
   25. FILTER-BASED COMPARISON
========================================= */

function compareExperiments() {

  const history = getHistory();

  const speedFilter = $("compareSpeed")?.value || "all";

  const safetyFilter = $("compareSafety")?.value || "all";

  const angleFilter = $("compareAngle")?.value || "all";

  const filtered = history.filter((item) => {

    let speedOK = true;
    let safetyOK = true;
    let angleOK = true;

    if (speedFilter === "low") {
      speedOK = item.speed >= 20 && item.speed <= 40;
    }

    if (speedFilter === "mid") {
      speedOK = item.speed >= 45 && item.speed <= 70;
    }

    if (speedFilter === "high") {
      speedOK = item.speed >= 75 && item.speed <= 100;
    }

    if (safetyFilter === "low") {
      safetyOK = item.safety >= 10 && item.safety <= 20;
    }

    if (safetyFilter === "high") {
      safetyOK = item.safety >= 25 && item.safety <= 50;
    }

    if (angleFilter === "low") {
      angleOK = item.angle >= 15 && item.angle <= 45;
    }

    if (angleFilter === "high") {
      angleOK = item.angle >= 50 && item.angle <= 90;
    }

    return speedOK && safetyOK && angleOK;

  });

  const output = $("compareAvgSpeed");

  if (!output) return;

  if (filtered.length === 0) {

    output.textContent =
      "No experiments match your selected filters.";

    return;

  }

  const avgSpeed = filtered.reduce(
    (sum, item) => sum + item.averageSpeed, 0
  ) / filtered.length;

  const avgTime = filtered.reduce(
    (sum, item) => sum + item.time, 0
  ) / filtered.length;

  output.innerHTML =

    "<strong>" + filtered.length +
    " experiments found</strong><br>" +

    "Average speed: " + avgSpeed.toFixed(2) + " m/s<br>" +

    "Average time: " + avgTime.toFixed(2) + " s";

}


/* =========================================
   26. LEARNING CENTRE FLOW
========================================= */

function finishLearningCentre() {

  /*
    Ask the user whether they want to run Trial 2.
    Choosing NO goes directly to History and does not
    create another experiment record.
  */

  experimentSession.learningCompleted = true;

  saveExperimentSession();

  const tryAgain = window.confirm(

    "Great job! You have completed the Learning Centre.\n\n" +

    "Would you like to try the robot again with new settings?\n\n" +

    "OK = Try again\nCancel = Go to History"

  );

  if (!tryAgain) {

    showPage("historyPage");

    return;

  }

  /*
    Keep the existing map for Trial 2.
    The baseline record remains saved in history.
  */

  experimentSession.trialNumber = 2;

  saveExperimentSession();

  resetMissionValues();

  currentMissionSettings = getSettings();

  showPage("settingsPage");

}


/* =========================================
   27. RETRY MISSION
========================================= */

function retryMission() {

  const baseline = getBaselineExperiment();

  if (baseline) {

    experimentSession.trialNumber = 2;

  } else {

    experimentSession.trialNumber = 1;

  }

  saveExperimentSession();

  resetMissionValues();

  currentMissionSettings = getSettings();

  if ($("missionStatus")) {
    $("missionStatus").textContent = "READY";
  }

  if ($("runButton")) {
    $("runButton").disabled = false;
  }

  renderMissionMap();

  updateMissionDisplay();

  showPage("settingsPage");

}


/* =========================================
   28. START A NEW EXPERIMENT SESSION
========================================= */

function startNewExperimentSession() {

  experimentSession = {

    id: createID(),

    baselineId: null,

    trialNumber: 1,

    learningCompleted: false

  };

  saveExperimentSession();

  resetMissionValues();

  showPage("mapPage");

}


/* =========================================
   29. INITIALIZE APP
========================================= */

function initializeApp() {

  loadExperimentSession();

  renderMap();

  updateSettings();

  renderHistory();

}


/* =========================================
   30. START
========================================= */

initializeApp();