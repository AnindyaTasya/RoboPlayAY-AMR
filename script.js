
/* =================================
   ROBOPLAYAY! - MINI AMR ADVENTURE
   Browser simulation
================================= */

const $ = (id) => document.getElementById(id);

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

/* ---------- NAVIGATION ---------- */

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
  window.scrollTo({ top: 0, behavior: "smooth" });

  if (pageId === "mapPage") renderMap();
  if (pageId === "settingsPage") updateSettings();
  if (pageId === "historyPage") renderHistory();
}

/* ---------- PLAYER ---------- */

function startPlayer() {
  const input = $("playerName");
  const name = input ? input.value.trim() : "";

  if (!name) {
    alert("Please enter your name first!");
    if (input) input.focus();
    return;
  }

  playerName = name;
  showPage("mapPage");
}

/* ---------- MAP BUILDER ---------- */

function selectTool(tool) {
  currentTool = tool;

  document.querySelectorAll(".tool").forEach((button) => {
    button.classList.remove("active");
  });

  const selectedButton = $(tool + "Tool");
  if (selectedButton) selectedButton.classList.add("active");
}

function placeObject(event) {
  const arena = $("arena");
  if (!arena) return;

  const rect = arena.getBoundingClientRect();

  const x = ((event.clientX - rect.left) / rect.width) * 100;
  const y = ((event.clientY - rect.top) / rect.height) * 100;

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

/* ---------- SETTINGS ---------- */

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

/* ---------- PREPARE MISSION ---------- */

function prepareMission() {
  const dx = goal.x - robot.x;
  const dy = goal.y - robot.y;

  if (Math.sqrt(dx * dx + dy * dy) < 1) {
    alert("Robot and goal must be in different positions!");
    return;
  }

  resetMissionValues();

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

function resetMissionValues() {
  missionRunning = false;
  missionCompleted = false;

  clearInterval(missionTimer);

  missionElapsed = 0;
  missionDistance = 0;
  missionDisplacement = 0;
  missionAverageSpeed = 0;
  missionProgress = 0;
}

/* ---------- MISSION ARENA ---------- */

function renderMissionMap() {
  const arena = $("missionArena");
  if (!arena) return;

  arena.innerHTML = "";

  addMapObject(arena, robot, "🤖", "robot-object");
  addMapObject(arena, goal, "🏁", "goal-object");

  obstacles.forEach((point) => {
    addMapObject(arena, point, "🪨", "obstacle-object");
  });
}

/* ---------- RUN MISSION ---------- */

function runMission() {
  if (missionRunning || missionCompleted) return;

  missionRunning = true;

  if ($("missionStatus")) {
    $("missionStatus").textContent = "RUNNING";
  }

  if ($("runButton")) {
    $("runButton").disabled = true;
  }

  const settings = getSettings();

  const dx = goal.x - robot.x;
  const dy = goal.y - robot.y;

  const mapDistance = Math.sqrt(dx * dx + dy * dy);

  /*
    Simulation assumptions:
    100% speed command = 0.5 m/s
    100% arena width = 2 meters
  */

  const directDistance = mapDistance / 100 * 2;
  const detourFactor = calculateDetourFactor(settings);

  missionDistance = directDistance * detourFactor;
  missionDisplacement = directDistance;

  const speed = (settings.speed / 100) * 0.5;
  const duration = missionDistance / Math.max(speed, 0.01);

  missionStartTime = Date.now();

  const startX = robot.x;
  const startY = robot.y;

  missionTimer = setInterval(() => {
    if (!missionRunning) return;

    missionElapsed = (Date.now() - missionStartTime) / 1000;

    missionProgress = Math.min(
      100,
      (missionElapsed / Math.max(duration, 0.01)) * 100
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

/* ---------- DETOUR ESTIMATION ---------- */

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

/* ---------- ROBOT MOVEMENT ---------- */

function renderMissionRobot(position) {
  const arena = $("missionArena");
  if (!arena) return;

  const robotElement = arena.querySelector(".robot-object");
  if (!robotElement) return;

  robotElement.style.left = position.x + "%";
  robotElement.style.top = position.y + "%";
}

function updateMissionDisplay() {
  const settings = getSettings();

  const speed = (settings.speed / 100) * 0.5;
  const currentDistance = missionDistance * missionProgress / 100;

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
      speed.toFixed(2) + " m/s";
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

/* ---------- FINISH / STOP ---------- */

function finishMission() {
  clearInterval(missionTimer);

  missionRunning = false;
  missionCompleted = true;
  missionProgress = 100;

  missionElapsed = missionDistance /
    Math.max((getSettings().speed / 100) * 0.5, 0.01);

  missionAverageSpeed =
    missionDistance / Math.max(missionElapsed, 0.01);

  if ($("missionStatus")) {
    $("missionStatus").textContent = "COMPLETED";
  }

  updateMissionDisplay();
  showResults();
}

function stopMission() {
  if (!missionRunning) {
    if ($("missionStatus")) {
      $("missionStatus").textContent = "STOPPED";
    }
    return;
  }

  missionRunning = false;
  clearInterval(missionTimer);

  if ($("missionStatus")) {
    $("missionStatus").textContent = "STOPPED";
  }

  if ($("runButton")) {
    $("runButton").disabled = false;
  }
}

/* ---------- RESULTS ---------- */

function showResults() {
  const settings = getSettings();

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
      "Robot menggunakan speed command " + settings.speed +
      "%, safety distance " + settings.safety +
      " cm, dan avoidance angle " + settings.angle +
      "°. Distance adalah total lintasan, sedangkan displacement " +
      "adalah jarak lurus dari posisi awal ke goal.";
  }

  saveResult();
  showPage("resultsPage");
}

/* ---------- HISTORY ---------- */

function getHistory() {
  try {
    return JSON.parse(
      localStorage.getItem("roboplayHistory") || "[]"
    );
  } catch (error) {
    console.error("Could not read history:", error);
    return [];
  }
}

function saveResult() {
  const settings = getSettings();
  const history = getHistory();

  history.unshift({
    name: playerName,
    date: new Date().toLocaleString("id-ID"),
    speed: settings.speed,
    safety: settings.safety,
    angle: settings.angle,
    distance: Number(missionDistance.toFixed(2)),
    displacement: Number(missionDisplacement.toFixed(2)),
    time: Number(missionElapsed.toFixed(1)),
    averageSpeed: Number(missionAverageSpeed.toFixed(2))
  });

  localStorage.setItem(
    "roboplayHistory",
    JSON.stringify(history.slice(0, 30))
  );
}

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
    title.textContent = "#" + (index + 1) + " · " + item.name;

    const date = document.createElement("span");
    date.textContent = item.date;

    left.appendChild(title);
    left.appendChild(document.createElement("br"));
    left.appendChild(date);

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

function clearHistory() {
  if (!confirm("Delete all experiment history?")) return;

  localStorage.removeItem("roboplayHistory");
  renderHistory();
}

/* ---------- COMPARE ---------- */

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
    "Average time: " + avgTime.toFixed(1) + " s";
}

/* ---------- RETRY ---------- */

function retryMission() {
  resetMissionValues();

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

/* ---------- INITIALIZE ---------- */

function initializeApp() {
  renderMap();
  updateSettings();
  renderHistory();
}

initializeApp();
