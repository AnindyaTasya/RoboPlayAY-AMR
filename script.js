
/* =========================================================
   ROBOPLAYAY! - MINI AMR ADVENTURE
   Main Website Script
   Compatible with the original index.html

   FEATURES:
   - Welcome and player navigation
   - Player name validation
   - Robot connection interface
   - Robot configuration
   - Browser-based mission simulation
   - Mission results
   - Learning Centre integration
   - Mission 1 and Mission 2 comparison
   - Player history using localStorage

   NOTE:
   Mission movement is currently a browser simulation.
   Real ESP32-S3 / LD06 communication must be integrated
   with the actual firmware protocol.
========================================================= */


/* =========================================================
   1. GLOBAL VARIABLES
========================================================= */

const $ = (id) => document.getElementById(id);

let playerName = "";

let robotConnected = false;
let missionRunning = false;
let missionCompleted = false;
let missionTimer = null;

let missionElapsed = 0;
let missionDistance = 0;
let missionDisplacement = 0;
let missionAverageSpeed = 0;
let missionProgress = 0;
let missionStartTime = 0;

let currentMissionStatus = "READY";
let currentMissionSettings = null;

let missionStartPosition = { x: 15, y: 50 };
let missionGoalPosition = { x: 85, y: 50 };
let currentRobotPosition = { x: 15, y: 50 };

let missionOne = null;
let missionTwo = null;

let experimentSession = {
  id: null,
  trialNumber: 1,
  missions: []
};

const HISTORY_KEY = "roboplayHistory";
const SESSION_KEY = "roboplayExperimentSession";

const MAX_SIMULATED_SPEED = 0.5;
const ARENA_WIDTH_METERS = 2;


/* =========================================================
   2. PAGE NAVIGATION
========================================================= */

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

  if (pageId === "settingsPage") {
    updateSettings();
  }

  if (pageId === "missionPage") {
    renderMissionMap();
    updateMissionDisplay();
  }

  if (pageId === "historyPage") {
    renderHistory();
  }

  if (pageId === "comparePage") {
    renderExperimentComparison();
  }
}


/* =========================================================
   3. PLAYER
========================================================= */

function startPlayer() {
  const input = $("playerName");
  const name = input ? input.value.trim() : "";

  if (!name) {
    alert("Please enter your name first!");
    input?.focus();
    return;
  }

  playerName = name;

  experimentSession = {
    id: createID(),
    trialNumber: 1,
    missions: []
  };

  missionOne = null;
  missionTwo = null;

  saveExperimentSession();

  showPage("connectPage");
}


/* =========================================================
   4. ID GENERATOR
========================================================= */

function createID() {
  return (
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 8)
  );
}


/* =========================================================
   5. ROBOT CONNECTION
========================================================= */

/*
  This is a connection interface placeholder.

  It does NOT yet establish a real connection to the ESP32-S3.
  Replace the connection logic with the protocol implemented
  in the robot firmware.

  The expected firmware communication can later use:
  - HTTP requests
  - WebSocket
  - Web Serial
  - Another agreed communication protocol
*/

async function connectRobot() {
  const addressInput = $("robotAddress");
  const address = addressInput
    ? addressInput.value.trim()
    : "";

  if (!address) {
    setConnectionMessage("Please enter the robot IP address.");
    addressInput?.focus();
    return;
  }

  if (!isValidAddress(address)) {
    setConnectionMessage("Please enter a valid IP address.");
    return;
  }

  setConnectionMessage(
    "Connection interface is ready. Real firmware communication is not configured yet."
  );

  setConnectionStatus(false);

  console.info("Robot address entered:", address);
}


function disconnectRobot() {
  robotConnected = false;

  setConnectionStatus(false);

  setConnectionMessage(
    "Robot connection has been marked as disconnected."
  );

  updateSensorStatus("WAITING");
}


function isValidAddress(value) {
  const ipv4Pattern =
    /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;

  return ipv4Pattern.test(value);
}


function setConnectionStatus(connected) {
  robotConnected = connected;

  const status = $("connectionStatus");
  const indicator = $("connectionIndicator");

  if (status) {
    status.textContent = connected
      ? "CONNECTED"
      : "NOT CONNECTED";
  }

  if (indicator) {
    indicator.classList.toggle("connected", connected);
  }
}


function setConnectionMessage(message) {
  const element = $("connectionMessage");

  if (element) {
    element.textContent = message;
  }
}


function updateSensorStatus(status) {
  const ids = [
    "lidarStatus",
    "imuStatus",
    "controllerStatus"
  ];

  ids.forEach((id) => {
    const element = $(id);

    if (element) {
      element.textContent = status;
    }
  });
}


/* =========================================
   ROBOT EXPLORER - START & GOAL SELECTION
========================================= */

let explorerSelectionMode = "start";

let explorerStartPosition = {
  x: 18,
  y: 78
};

let explorerGoalPosition = {
  x: 82,
  y: 22
};


// Select whether the user wants to place START or GOAL
function setMapSelectionMode(mode) {

  explorerSelectionMode = mode;

  const startButton = document.getElementById("selectStartBtn");
  const goalButton = document.getElementById("selectGoalBtn");
  const hint = document.getElementById("mapSelectionHint");

  startButton?.classList.toggle("active", mode === "start");
  goalButton?.classList.toggle("active", mode === "goal");

  if (hint) {
    hint.textContent =
      mode === "start"
        ? "Click on the map to place your START position."
        : "Click on the map to place your GOAL position.";
  }
}


// Handle map click
function handleExplorerMapClick(event) {

  const map = document.getElementById("explorerMap");

  if (!map) return;

  const rect = map.getBoundingClientRect();

  const x = Math.max(
    2,
    Math.min(98, ((event.clientX - rect.left) / rect.width) * 100)
  );

  const y = Math.max(
    2,
    Math.min(98, ((event.clientY - rect.top) / rect.height) * 100)
  );

  if (explorerSelectionMode === "start") {

    explorerStartPosition = { x, y };

  } else {

    explorerGoalPosition = { x, y };

  }

  renderExplorerMarkers();
  updateSelectedDestination();
}


// Update marker positions
function renderExplorerMarkers() {

  const startMarker = document.getElementById("explorerRobot");
  const goalMarker = document.getElementById("destinationMarker");

  if (startMarker) {
    startMarker.style.left = explorerStartPosition.x + "%";
    startMarker.style.top = explorerStartPosition.y + "%";
  }

  if (goalMarker) {
    goalMarker.style.left = explorerGoalPosition.x + "%";
    goalMarker.style.top = explorerGoalPosition.y + "%";
  }
}


// Update selected destination summary
function updateSelectedDestination() {

  const summary = document.getElementById(
    "selectedDestinationSummary"
  );

  if (summary) {
    summary.textContent =
      `Start: (${explorerStartPosition.x.toFixed(0)}%, ` +
      `${explorerStartPosition.y.toFixed(0)}%) | ` +
      `Goal: (${explorerGoalPosition.x.toFixed(0)}%, ` +
      `${explorerGoalPosition.y.toFixed(0)}%)`;
  }
}


// Initialize map
function initializeExplorerMap() {

  renderExplorerMarkers();
  updateSelectedDestination();

}

// Run when the page is loaded
document.addEventListener("DOMContentLoaded", () => {
  initializeExplorerMap();
});

/* =========================================================
   6. ROBOT CONFIGURATION
========================================================= */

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
    let speedDescription = "Medium speed";

    if (settings.speed <= 40) {
      speedDescription = "Low speed";
    } else if (settings.speed > 70) {
      speedDescription = "High speed";
    }

    prediction.textContent =
      speedDescription +
      " command. Safety distance: " +
      settings.safety +
      " cm. Avoidance angle: " +
      settings.angle +
      " degrees.";
  }
}


function goToSettings() {
  /*
    The user can proceed to configuration even while
    real robot communication is being developed.
    Mission execution remains a browser simulation.
  */

  showPage("settingsPage");
}


/* =========================================================
   7. EXPERIMENT SESSION STORAGE
========================================================= */

function saveExperimentSession() {
  try {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify(experimentSession)
    );
  } catch (error) {
    console.error("Session storage error:", error);
  }
}


function loadExperimentSession() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(SESSION_KEY) || "null"
    );

    if (saved) {
      experimentSession = saved;

      if (!Array.isArray(experimentSession.missions)) {
        experimentSession.missions = [];
      }

      const firstMission = experimentSession.missions.find(
        (item) => Number(item.trialNumber) === 1
      );

      const secondMission = experimentSession.missions.find(
        (item) => Number(item.trialNumber) === 2
      );

      missionOne = firstMission || null;
      missionTwo = secondMission || null;
    }
  } catch (error) {
    console.error("Could not load session:", error);
  }
}


/* =========================================================
   8. MISSION PREPARATION
========================================================= */

function prepareMission() {
  currentMissionSettings = getSettings();

  resetMissionValues();

  missionsStartPosition = { ...explorerStartPosition };
  missionGoalPosition = { ...explorerGoalPosition };
  currentRobotPosition = { ...missionsStartPosition }; 

  currentMissionStatus = "READY";

  if ($("missionStatus")) {
    $("missionStatus").textContent = "READY";
  }

  if ($("runButton")) {
    $("runButton").disabled = false;
  }

  if ($("stopButton")) {
    $("stopButton").disabled = false;
  }

  updateSensorStatus(
    robotConnected ? "CONNECTED" : "SIMULATION"
  );

  renderMissionMap();
  updateMissionDisplay();

  showPage("missionPage");
}


function resetMissionValues() {
  clearInterval(missionTimer);

  missionRunning = false;
  missionCompleted = false;

  missionElapsed = 0;
  missionDistance = 0;
  missionDisplacement = 0;
  missionAverageSpeed = 0;
  missionProgress = 0;

  missionStartTime = 0;
}


/* =========================================================
   9. MISSION ARENA
========================================================= */

function renderMissionMap() {
  const arena = $("missionArena");

  if (!arena) return;

  arena.innerHTML = "";

  const path = document.createElement("div");

  path.className = "mission-path";
  path.style.left = missionStartPosition.x + "%";
  path.style.top = missionStartPosition.y + "%";

  path.style.width =
    (missionGoalPosition.x - missionStartPosition.x) + "%";

  arena.appendChild(path);

  addArenaObject(
    arena,
    missionStartPosition,
    "🤖",
    "robot-object"
  );

  addArenaObject(
    arena,
    missionGoalPosition,
    "🏁",
    "goal-object"
  );
}


function addArenaObject(container, point, emoji, className) {
  const element = document.createElement("div");

  element.className = "arena-object " + className;
  element.textContent = emoji;

  element.style.left = point.x + "%";
  element.style.top = point.y + "%";

  container.appendChild(element);

  return element;
}


function renderMissionRobot(position) {
  const arena = $("missionArena");

  if (!arena) return;

  const robotElement =
    arena.querySelector(".current-robot");

  if (!robotElement) return;

  robotElement.style.left = position.x + "%";
  robotElement.style.top = position.y + "%";
}


/* =========================================================
   10. RUN MISSION
========================================================= */

function runMission() {
  if (missionRunning || missionCompleted) return;

  currentMissionSettings = getSettings();

  missionRunning = true;
  currentMissionStatus = "RUNNING";

  if ($("missionStatus")) {
    $("missionStatus").textContent = "RUNNING";
  }

  if ($("runButton")) {
    $("runButton").disabled = true;
  }

  const dx =
    missionGoalPosition.x - missionStartPosition.x;

  const dy =
    missionGoalPosition.y - missionStartPosition.y;

  const mapDistance = Math.hypot(dx, dy);

  missionDisplacement =
    (mapDistance / 100) * ARENA_WIDTH_METERS;

  const detourFactor = getDetourFactor(
    currentMissionSettings
  );

  missionDistance =
    missionDisplacement * detourFactor;

  const commandedSpeed =
    (currentMissionSettings.speed / 100) *
    MAX_SIMULATED_SPEED;

  const effectiveSpeed =
    Math.max(commandedSpeed, 0.01);

  const estimatedDuration =
    missionDistance / effectiveSpeed;

  missionStartTime = Date.now();

  missionTimer = setInterval(() => {
    if (!missionRunning) return;

    missionElapsed =
      (Date.now() - missionStartTime) / 1000;

    missionProgress = Math.min(
      100,
      (missionElapsed / Math.max(estimatedDuration, 0.1)) * 100
    );

    const ratio = missionProgress / 100;

    currentRobotPosition = {
      x:
        missionStartPosition.x +
        (missionGoalPosition.x - missionStartPosition.x) * ratio,

      y:
        missionStartPosition.y +
        (missionGoalPosition.y - missionStartPosition.y) * ratio
    };

    renderMissionRobot(currentRobotPosition);
    updateMissionDisplay();

    if (missionProgress >= 100) {
      finishMission();
    }
  }, 100);
}


/* =========================================================
   11. DETOUR ESTIMATION
========================================================= */

function getDetourFactor(settings) {
  /*
    Placeholder estimation for browser simulation.
    Actual obstacle avoidance must use LD06 scan data.
  */

  const safetyFactor = settings.safety / 100;
  const angleFactor = settings.angle / 500;

  return 1 + safetyFactor * 0.1 + angleFactor * 0.1;
}


/* =========================================================
   12. MISSION TELEMETRY DISPLAY
========================================================= */

function updateMissionDisplay() {
  const settings =
    currentMissionSettings || getSettings();

  const commandedSpeed =
    (settings.speed / 100) * MAX_SIMULATED_SPEED;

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


/* =========================================================
   13. FINISH MISSION
========================================================= */

function finishMission() {
  if (!missionRunning) return;

  clearInterval(missionTimer);

  missionElapsed =
    (Date.now() - missionStartTime) / 1000;

  missionRunning = false;
  missionCompleted = true;

  missionProgress = 100;

  missionAverageSpeed =
    missionDistance / Math.max(missionElapsed, 0.01);

  currentRobotPosition = {
    ...missionGoalPosition
  };

  currentMissionStatus = "COMPLETED";

  if ($("missionStatus")) {
    $("missionStatus").textContent = "COMPLETED";
  }

  if ($("runButton")) {
    $("runButton").disabled = true;
  }

  renderMissionRobot(currentRobotPosition);
  updateMissionDisplay();

  showResults();
}


/* =========================================================
   14. STOP MISSION
========================================================= */

function stopMission() {
  if (!missionRunning) {
    currentMissionStatus = "STOPPED";

    if ($("missionStatus")) {
      $("missionStatus").textContent = "STOPPED";
    }

    return;
  }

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


/* =========================================================
   15. SAVE MISSION RESULT
========================================================= */

function buildMissionResult() {
  const settings =
    currentMissionSettings || getSettings();

  return {
    id: createID(),

    sessionId: experimentSession.id,

    trialNumber: experimentSession.trialNumber,

    name: playerName,

    date: new Date().toISOString(),

    displayDate: new Date().toLocaleString("id-ID"),

    status: currentMissionStatus,

    speedSetting: settings.speed,

    safety: settings.safety,

    angle: settings.angle,

    distance: Number(missionDistance.toFixed(2)),

    displacement: Number(missionDisplacement.toFixed(2)),

    time: Number(missionElapsed.toFixed(2)),

    averageSpeed: Number(missionAverageSpeed.toFixed(2)),

    progress: Number(missionProgress.toFixed(1))
  };
}


function saveResult() {
  const history = getHistory();

  const result = buildMissionResult();

  history.unshift(result);

  try {
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify(history)
    );
  } catch (error) {
    console.error("Could not save result:", error);
  }

  experimentSession.missions.push(result);

  if (experimentSession.trialNumber === 1) {
    missionOne = result;
  } else {
    missionTwo = result;
  }

  saveExperimentSession();

  return result;
}


/* =========================================================
   16. RESULTS PAGE
========================================================= */

function showResults() {
  saveResult();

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

  if ($("resultStatus")) {
    $("resultStatus").textContent =
      currentMissionStatus;
  }

  if ($("resultStatusDescription")) {
    $("resultStatusDescription").textContent =
      currentMissionStatus === "COMPLETED"
        ? "Your robot has reached the destination."
        : "The mission was stopped before completion.";
  }

  if ($("resultTitle")) {
    $("resultTitle").textContent =
      experimentSession.trialNumber === 1
        ? "Mission 1 Results!"
        : "Mission 2 Results!";
  }

  if ($("resultExplanation")) {
    $("resultExplanation").textContent =
      "Distance is the total path traveled by the robot. " +
      "Displacement is the straight-line change from its starting " +
      "position to its final position. Average speed is calculated " +
      "by dividing distance by travel time. These values are " +
      "currently generated by the browser simulation.";
  }

  updateResultActions();

  showPage("resultsPage");
}


/* =========================================================
   17. RESULT ACTIONS
========================================================= */

function updateResultActions() {
  const container =
    document.querySelector("#resultsPage .wrap-actions");

  if (!container) return;

  if (experimentSession.trialNumber === 1) {
    container.innerHTML = `
      <button class="primary-btn" onclick="openLearningCentre()">
        GO TO LEARNING CENTRE →
      </button>

      <button
        class="secondary-btn"
        onclick="finishSessionAndOpenHistory()"
      >
        FINISH SESSION
      </button>
    `;
  } else {
    container.innerHTML = `
      <button
        class="primary-btn"
        onclick="showPage('comparePage')"
      >
        COMPARE MISSIONS →
      </button>

      <button
        class="secondary-btn"
        onclick="finishSessionAndOpenHistory()"
      >
        FINISH SESSION
      </button>
    `;
  }
}


/* =========================================================
   18. LEARNING CENTRE INTEGRATION
========================================================= */

function openLearningCentre() {
  showPage("learningPage");

  if (typeof loadLearningCentre === "function") {
    window.loadLearningCentre();
  } else {
    const mount = $("learningMount");

    if (mount) {
      mount.innerHTML = `
        <div class="panel">
          <h2>Learning Centre</h2>

          <p>
            Learning Centre script is not loaded.
            Please check learningcentre/learning.js.
          </p>

          <button
            class="primary-btn"
            onclick="showPage('nextStepPage')"
          >
            CONTINUE
          </button>
        </div>
      `;
    }
  }
}


function completeLearningCentre() {
  experimentSession.learningCompleted = true;

  saveExperimentSession();

  showPage("nextStepPage");
}


/* =========================================================
   19. REPEAT MISSION
========================================================= */

function retryMission() {
  if (!missionOne) {
    alert("Mission 1 data was not found.");
    return;
  }

  experimentSession.trialNumber = 2;

  saveExperimentSession();

  /*
    Mission 2 uses the same mission route.
    The player can adjust speed, safety distance,
    and avoidance angle before running again.
  */

  resetMissionValues();

  currentRobotPosition = {
    ...missionStartPosition
  };

  showPage("settingsPage");
}


/* =========================================================
   20. FINISH SESSION
========================================================= */

function finishSessionAndOpenHistory() {
  clearInterval(missionTimer);

  missionRunning = false;

  showPage("historyPage");

  renderHistory();
}


function startNewSessionFromHistory() {
  const input = $("playerName");

  if (input && playerName) {
    input.value = playerName;
  }

  showPage("namePage");
}



/* =========================================================
   21. HISTORY STORAGE
========================================================= */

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


/* SEARCH PLAYER */

function searchPlayerHistory() {
  const input = $("historyPlayerName");
  const query = input ? input.value.trim() : "";

  if (!query) {
    $("historySearchMessage").textContent =
      "Please enter a player name.";

    renderHistory([]);
    return;
  }

  const history = getHistory();

  const matches = history.filter(item =>
    String(item.name || "")
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  $("historySearchMessage").textContent =
    matches.length
      ? matches.length + " mission record(s) found."
      : "No history found for this player.";

  renderHistory(matches, query);
}


/* RENDER HISTORY */

function renderHistory(records = null, playerQuery = "") {
  const list = $("historyList");

  if (!list) return;

  const history = records === null ? getHistory() : records;

  if (!history.length) {
    list.innerHTML = `
      <div class="empty-history">
        <h3>No History Found</h3>
        <p>Try searching another player name.</p>
      </div>
    `;

    updateHistorySummary([]);
    return;
  }

  const grouped = {};

  history.forEach(item => {
    const key = item.sessionId || item.id;

    if (!grouped[key]) grouped[key] = [];

    grouped[key].push(item);
  });

  list.innerHTML = Object.entries(grouped)
    .map(([sessionId, missions]) => {
      const first = missions[0];

      const missionCards = missions.map(mission => `
        <div class="history-mission">

          <div class="history-mission-info">
            <strong>
              Mission ${mission.trialNumber || 1}
            </strong>

            <span class="history-status">
              ${escapeHTML(mission.status || "UNKNOWN")}
            </span>

            <p>
              Distance:
              ${Number(mission.distance || 0).toFixed(2)} m
              · Time:
              ${Number(mission.time || 0).toFixed(1)} s
            </p>
          </div>

          <button
            type="button"
            class="secondary-btn history-detail-btn"
            onclick="showHistoryDetail('${String(mission.id)}')">
            VIEW DETAILS
          </button>

        </div>
      `).join("");

      return `
        <article class="history-session">

          <div class="history-session-heading">
            <div class="history-player-info">
              <h3>${escapeHTML(first.name || "Unknown Player")}</h3>
              <p>${escapeHTML(first.displayDate || "")}</p>
            </div>

            <span>${missions.length} mission(s)</span>
          </div>

          <div class="history-missions">
            ${missionCards}
          </div>

        </article>
      `;
    })
    .join("");

  updateHistorySummary(history, playerQuery);
}


/* PLAYER HISTORY SUMMARY */

function updateHistorySummary(records, query = "") {
  const summary = $("playerHistorySummary");

  if (!summary) return;

  if (!records.length) {
    summary.style.display = "none";
    return;
  }

  summary.style.display = "block";

  const names = [
    ...new Set(records.map(item => item.name).filter(Boolean))
  ];

  if ($("historyPlayerDisplay")) {
    $("historyPlayerDisplay").textContent =
      query || names.join(", ");
  }

  const sessionCount = new Set(
    records.map(item => item.sessionId || item.id)
  ).size;

  $("historySessionCount").textContent = sessionCount;
  $("historyMissionCount").textContent = records.length;
}


/* OPEN HISTORY DETAIL POPUP */

function showHistoryDetail(id) {
  console.log("VIEW DETAILS CLICKED:", id);

  const history = getHistory();

  const item = history.find(entry =>
    String(entry.id) === String(id)
  );

  if (!item) {
    alert("Mission data not found.");
    return;
  }

  const dialog = $("historyDialog");
  const content = $("historyDialogContent");

  if (!dialog || !content) {
    alert("Popup element not found. Please check index.html.");
    return;
  }

  content.innerHTML = `
    <div class="history-detail-player">
      <small>PLAYER NAME</small>
      <h3>${escapeHTML(item.name || "-")}</h3>
    </div>

    <div class="history-detail-grid">

      <div>
        <strong>📅 Date</strong>
        <span>${escapeHTML(item.displayDate || "-")}</span>
      </div>

      <div>
        <strong>🏁 Mission Status</strong>
        <span>${escapeHTML(item.status || "-")}</span>
      </div>

      <div>
        <strong>📏 Distance</strong>
        <span>${Number(item.distance || 0).toFixed(2)} m</span>
      </div>

      <div>
        <strong>↔️ Displacement</strong>
        <span>${Number(item.displacement || 0).toFixed(2)} m</span>
      </div>

      <div>
        <strong>⏱️ Travel Time</strong>
        <span>${Number(item.time || 0).toFixed(1)} s</span>
      </div>

      <div>
        <strong>⚡ Average Speed</strong>
        <span>${Number(item.averageSpeed || 0).toFixed(2)} m/s</span>
      </div>

      <div>
        <strong>🏎️ Robot Speed</strong>
        <span>${item.speedSetting ?? "-"}%</span>
      </div>

      <div>
        <strong>🛡️ Safety Distance</strong>
        <span>${item.safety ?? "-"} cm</span>
      </div>

      <div>
        <strong>↪️ Avoidance Angle</strong>
        <span>${item.angle ?? "-"}°</span>
      </div>

    </div>
  `;

  dialog.showModal();
}


/* CLOSE HISTORY DETAIL */

function closeHistoryDetail() {
  const dialog = $("historyDialog");

  if (dialog && dialog.open) {
    dialog.close();
  }
}


/* CLEAR HISTORY */

function clearHistory() {
  const confirmed = confirm(
    "Are you sure you want to delete all saved player history?"
  );

  if (!confirmed) return;

  localStorage.removeItem(HISTORY_KEY);

  renderHistory([]);

  if ($("historyPlayerName")) {
    $("historyPlayerName").value = "";
  }

  if ($("historySearchMessage")) {
    $("historySearchMessage").textContent =
      "All history has been cleared.";
  }
}

/* =========================================================
   22. SEARCH PLAYER HISTORY
========================================================= */


function searchPlayerHistory() {
  const input = $("historyPlayerName");
  const query = input ? input.value.trim() : "";

  if (!query) {
    $("historySearchMessage").textContent =
      "Please enter a player name.";
    renderHistory([]);
    return;
  }

  const history = getHistory();

  const matches = history.filter(item =>
    String(item.name || "")
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  $("historySearchMessage").textContent =
    matches.length
      ? matches.length + " mission record(s) found."
      : "No history found for this player.";

  renderHistory(matches, query);
}

/* =========================================
   RENDER PLAYER HISTORY
========================================= */

function renderHistory(records = null, playerQuery = "") {

  const list = $("historyList");
  if (!list) return;

  const history = records === null ? getHistory() : records;

  if (!history.length) {
    list.innerHTML = `
      <div class="empty-history">
        <h3>No History Found</h3>
        <p>Try searching another player name.</p>
      </div>
    `;

    updateHistorySummary([]);
    return;
  }

  const grouped = {};

  history.forEach(item => {
    const key = item.sessionId || item.id;

    if (!grouped[key]) grouped[key] = [];

    grouped[key].push(item);
  });

  list.innerHTML = Object.entries(grouped)
    .map(([sessionId, missions]) => {

      const first = missions[0];

      const missionHTML = missions
        .sort((a, b) =>
          Number(a.trialNumber || 1) -
          Number(b.trialNumber || 1)
        )
        .map(mission => `
          <div class="history-mission">

            <div class="history-mission-info">
              <strong>
                Mission ${mission.trialNumber || 1}
              </strong>

              <span class="history-status">
                ${escapeHTML(mission.status || "UNKNOWN")}
              </span>

              <p>
                Distance:
                ${Number(mission.distance || 0).toFixed(2)} m
                · Time:
                ${Number(mission.time || 0).toFixed(1)} s
              </p>
            </div>

            <button
              type="button"
              class="secondary-btn history-detail-btn"
              data-history-id="${escapeHTML(String(mission.id))}"
              onclick="showHistoryDetail(this.dataset.historyId)"
            >
              VIEW DETAILS
            </button>

          </div>
        `).join("");

      return `
        <article class="history-session">

          <div class="history-session-heading">

            <div class="history-player-info">
              <h3>${escapeHTML(first.name || "Unknown Player")}</h3>
              <p>${escapeHTML(first.displayDate || "")}</p>
            </div>

            <span class="history-mission-count">
              ${missions.length} mission(s)
            </span>

          </div>

          <div class="history-missions">
            ${missionHTML}
          </div>

        </article>
      `;

    }).join("");

  updateHistorySummary(history, playerQuery);
}

/* =========================================
   OPEN HISTORY POPUP
========================================= */


function showHistoryDetail(id) {

  console.log("Opening history:", id);

  const history = getHistory();

  const item = history.find(entry =>
    String(entry.id) === String(id)
  );

  if (!item) {
    alert("Mission history not found.");
    return;
  }

  const dialog = document.getElementById("historyDialog");
  const content = document.getElementById("historyDialogContent");

  if (!dialog || !content) {
    alert("History popup HTML was not found.");
    return;
  }

  content.innerHTML = `
    <div class="history-detail-player">
      <small>PLAYER NAME</small>
      <h3>${escapeHTML(item.name || "-")}</h3>
    </div>

    <div class="history-detail-grid">

      <div>
        <strong>📅 Date</strong>
        <span>${escapeHTML(item.displayDate || "-")}</span>
      </div>

      <div>
        <strong>🏁 Status</strong>
        <span>${escapeHTML(item.status || "-")}</span>
      </div>

      <div>
        <strong>📏 Distance</strong>
        <span>${Number(item.distance || 0).toFixed(2)} m</span>
      </div>

      <div>
        <strong>↔️ Displacement</strong>
        <span>${Number(item.displacement || 0).toFixed(2)} m</span>
      </div>

      <div>
        <strong>⏱️ Travel Time</strong>
        <span>${Number(item.time || 0).toFixed(1)} s</span>
      </div>

      <div>
        <strong>⚡ Average Speed</strong>
        <span>${Number(item.averageSpeed || 0).toFixed(2)} m/s</span>
      </div>

      <div>
        <strong>🏎️ Robot Speed</strong>
        <span>${item.speedSetting ?? "-"}%</span>
      </div>

      <div>
        <strong>🛡️ Safety Distance</strong>
        <span>${item.safety ?? "-"} cm</span>
      </div>

      <div>
        <strong>↪️ Avoidance Angle</strong>
        <span>${item.angle ?? "-"}°</span>
      </div>

    </div>
  `;

  dialog.showModal();
}

/* =========================================
   CLOSE HISTORY POPUP
========================================= */

function closeHistoryDetail() {

  const modal = $("historyModal");

  if (!modal) return;

  modal.classList.remove("active");
  modal.setAttribute("aria-hidden", "true");

  document.body.style.overflow = "";

}
/* =========================================================
   24. HISTORY SUMMARY
========================================================= */

function updateHistorySummary(records, query = "") {
  const summary = $("playerHistorySummary");

  if (!summary) return;

  if (!records.length) {
    summary.style.display = "none";
    return;
  }

  summary.style.display = "block";

  const names = [
    ...new Set(
      records
        .map((item) => item.name)
        .filter(Boolean)
    )
  ];

  if ($("historyPlayerDisplay")) {
    $("historyPlayerDisplay").textContent =
      query || names.join(", ");
  }

  const sessionCount = new Set(
    records.map((item) => item.sessionId || item.id)
  ).size;

  if ($("historySessionCount")) {
    $("historySessionCount").textContent =
      sessionCount;
  }

  if ($("historyMissionCount")) {
    $("historyMissionCount").textContent =
      records.length;
  }
}

/* =========================================================
   26. CLEAR HISTORY
========================================================= */

function clearHistory() {
  const confirmed = confirm(
    "Are you sure you want to delete all saved player history?"
  );

  if (!confirmed) return;

  localStorage.removeItem(HISTORY_KEY);

  renderHistory([]);

  if ($("historyPlayerName")) {
    $("historyPlayerName").value = "";
  }

  if ($("historySearchMessage")) {
    $("historySearchMessage").textContent =
      "All history has been cleared.";
  }

  if ($("historyDetail")) {
    $("historyDetail").style.display = "none";
  }
}


/* =========================================================
   27. MISSION COMPARISON
========================================================= */

function renderExperimentComparison() {
  const history = getHistory();

  const sessionRecords = history
    .filter(
      (item) => item.sessionId === experimentSession.id
    )
    .sort((a, b) =>
      Number(a.trialNumber || 1) -
      Number(b.trialNumber || 1)
    );

  const first = sessionRecords.find(
    (item) => Number(item.trialNumber) === 1
  );

  const second = sessionRecords.find(
    (item) => Number(item.trialNumber) === 2
  );

  if (!first || !second) {
    const output = $("comparisonResult");

    if (output) {
      output.textContent =
        "Both Mission 1 and Mission 2 are required for comparison.";
    }

    return;
  }

  setText(
    "compareDistance1",
    first.distance + " m"
  );

  setText(
    "compareDisplacement1",
    first.displacement + " m"
  );

  setText(
    "compareTime1",
    first.time + " s"
  );

  setText(
    "compareSpeed1",
    first.averageSpeed + " m/s"
  );

  setText(
    "compareDistance2",
    second.distance + " m"
  );

  setText(
    "compareDisplacement2",
    second.displacement + " m"
  );

  setText(
    "compareTime2",
    second.time + " s"
  );

  setText(
    "compareSpeed2",
    second.averageSpeed + " m/s"
  );

  const output = $("comparisonResult");

  if (output) {
    const timeDifference =
      Number(first.time) - Number(second.time);

    const distanceDifference =
      Number(first.distance) - Number(second.distance);

    output.innerHTML = `
      <p>
        <strong>Travel time difference:</strong>
        ${Math.abs(timeDifference).toFixed(2)} seconds.
      </p>

      <p>
        <strong>Distance difference:</strong>
        ${Math.abs(distanceDifference).toFixed(2)} meters.
      </p>

      <p>
        ${
          timeDifference > 0
            ? "Mission 2 took less time than Mission 1."
            : timeDifference < 0
              ? "Mission 2 took more time than Mission 1."
              : "Both missions took the same amount of time."
        }
      </p>

      <p>
        Compare the settings and results to understand
        how speed, safety distance, and avoidance angle
        affect robot movement.
      </p>
    `;
  }
}


/* =========================================================
   28. UTILITY FUNCTIONS
========================================================= */

function setText(id, value) {
  const element = $(id);

  if (element) {
    element.textContent = value;
  }
}


function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return entities[character];
  });
}


/* =========================================================
   29. KEYBOARD SUPPORT & INITIALIZATION
========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const playerInput = $("playerName");

  if (playerInput) {
    playerInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        startPlayer();
      }
    });
  }

  const historyInput = $("historyPlayerName");

  if (historyInput) {
    historyInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        searchPlayerHistory();
      }
    });
  }

  updateSettings();

  loadExperimentSession();

  if ($("playerHistorySummary")) {
    $("playerHistorySummary").style.display = "none";
  }

  if ($("historyDetail")) {
    $("historyDetail").style.display = "none";
  }

  console.log(
    "RoboPlayay! website initialized successfully."
  );
});
