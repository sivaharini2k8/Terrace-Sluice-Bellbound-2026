// TERRACE SLUICE: BELLBOUND
// Main game logic: bells, levels, runoff, sound and drawing.

const canvas = document.querySelector("#scene");
const ctx = canvas.getContext("2d");

const $ = (id) => document.getElementById(id);

const bells = [
  { x: 260, y: 265, number: "1", frequency: 392 },
  { x: 390, y: 230, number: "2", frequency: 440 },
  { x: 520, y: 265, number: "3", frequency: 494 },
  { x: 650, y: 230, number: "4", frequency: 587 }
];

// Each number represents a bell: 0 = bell 1, 1 = bell 2, etc.
const patterns = {
  1: [[0, 2, 1]],
  2: [[1, 3, 0], [2, 1, 3, 0]]
};

let stage = 1;
let ring = 0;
let position = 0;
let litBells = [];
let water = 0;
let stageComplete = false;
let gameOver = false;
let soundEnabled = true;
let audioContext = null;
let previousTime = 0;

function currentPattern() {
  return patterns[stage][ring];
}

function showMessage(message) {
  $("message").textContent = message;
}

function playTone(frequency) {
  if (!soundEnabled) return;

  try {
    audioContext = audioContext ||
      new (window.AudioContext || window.webkitAudioContext)();

    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = frequency;

    volume.gain.setValueAtTime(0.13, audioContext.currentTime);
    volume.gain.exponentialRampToValueAtTime(
      0.001, audioContext.currentTime + 0.45
    );

    oscillator.connect(volume);
    volume.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.46);
  } catch (error) {
    console.log("Audio is not available in this browser.");
  }
}

function updateHUD() {
  $("level").textContent = `LEVEL ${stage}`;

  const total = patterns[stage].reduce((sum, sequence) => {
    return sum + sequence.length;
  }, 0);

  const completedBefore = patterns[stage]
    .slice(0, ring)
    .reduce((sum, sequence) => sum + sequence.length, 0);

  $("count").textContent =
    `Bells: ${completedBefore + position} / ${total}`;

  $("water").textContent = stage === 1
    ? "Water: Calm"
    : `Water: ${Math.max(0, Math.ceil(100 - water))}% safe`;

  $("next").hidden = !stageComplete;
}

function resetStage() {
  ring = 0;
  position = 0;
  litBells = [];
  water = 0;
  stageComplete = false;
  gameOver = false;
  updateHUD();

  if (stage === 1) {
    showMessage("Stage 1: Learn the bell pattern. Tap 1 → 3 → 2.");
  } else {
    showMessage("Stage 2: Solve two connected patterns before the runoff rises!");
  }

  drawGame();
}

function selectBell(index) {
  if (stageComplete || gameOver) return;

  playTone(bells[index].frequency);

  if (index === currentPattern()[position]) {
    litBells.push(index);
    position++;

    if (position === currentPattern().length) {
      playTone(660);

      if (ring < patterns[stage].length - 1) {
        ring++;
        position = 0;
        litBells = [];
        showMessage("Chord unlocked! The gears turn. Solve the next connected ring.");
      } else {
        stageComplete = true;

        showMessage(stage === 1
          ? "Stage 1 complete! The first acoustic gate is open. Click Next stage."
          : "You win! Both sluice gates are open and the terraces are safe.");
      }
    } else {
      showMessage(`Good note! ${position} / ${currentPattern().length} in this chord.`);
    }
  } else {
    position = 0;
    litBells = [];
    showMessage("That note did not match. The chord resets—try again from bell 1.");
  }

  updateHUD();
  drawGame();
}

function drawGame() {
  const width = canvas.width;
  const height = canvas.height;

  ctx.clearRect(0, 0, width, height);

  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#8fc1b1");
  sky.addColorStop(0.55, "#d7c88f");
  sky.addColorStop(1, "#6e9a68");

  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Hillside
  ctx.fillStyle = "#6c8d61";
  ctx.beginPath();
  ctx.moveTo(0, 230);
  ctx.quadraticCurveTo(300, 80, 560, 220);
  ctx.quadraticCurveTo(750, 120, 900, 190);
  ctx.lineTo(900, 540);
  ctx.lineTo(0, 540);
  ctx.fill();

  // Paddy terraces
  for (let row = 0; row < 3; row++) {
    const y = 340 + row * 65;
    ctx.fillStyle = row % 2 ? "#a6b978" : "#8aa96c";
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(400, y - 48, 900, y + 5);
    ctx.lineTo(900, y + 45);
    ctx.quadraticCurveTo(400, y - 5, 0, y + 42);
    ctx.fill();

    ctx.strokeStyle = "#d8d09b";
    ctx.lineWidth = 5;
    ctx.stroke();
  }

  // Sluice channel and gate
  ctx.fillStyle = "#304c45";
  ctx.fillRect(90, 390, 720, 15);
  ctx.fillStyle = "#d0b77a";
  ctx.fillRect(90, 385, 720, 7);
  ctx.fillStyle = "#293d3c";
  ctx.fillRect(760, 280, 65, 115);
  ctx.fillStyle = stageComplete ? "#e6ca70" : "#7a9b89";
  ctx.fillRect(770, 292, 45, 92);

  // Bell support
  ctx.strokeStyle = "#e5d2a0";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(130, 300);
  ctx.lineTo(770, 300);
  ctx.stroke();

  ctx.fillStyle = "#394b42";
  ctx.font = "bold 20px system-ui";
  ctx.fillText(
    stage === 1 ? "STARTER TERRACE" : "UPPER TERRACE • LINKED GEARS",
    35, 42
  );

  ctx.font = "15px system-ui";
  ctx.fillStyle = "#243a36";
  ctx.fillText("Tap the hanging bells in the right order", 35, 68);

  // Bells
  bells.forEach((bell, index) => {
    const active = litBells.includes(index);

    ctx.strokeStyle = "#564632";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(bell.x, bell.y - 100);
    ctx.lineTo(bell.x, bell.y - 15);
    ctx.stroke();

    ctx.fillStyle = active ? "#fff0a4" : "#d6a94f";
    ctx.beginPath();
    ctx.ellipse(bell.x, bell.y + 4, 31, 39, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#8d632e";
    ctx.fillRect(bell.x - 8, bell.y + 36, 16, 10);

    ctx.strokeStyle = "#fff0bd";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "#283a35";
    ctx.font = "bold 20px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(bell.number, bell.x, bell.y + 11);
    ctx.textAlign = "left";
  });

  // Water strip in advanced stage
  ctx.fillStyle = "#203b45";
  ctx.fillRect(0, 490, width, 50);

  if (stage === 2) {
    ctx.fillStyle = "#4a9fbd";
    ctx.fillRect(0, 490, width, Math.min(50, water * 0.5));
    ctx.fillStyle = "#eaf5dc";
    ctx.font = "14px system-ui";
    ctx.fillText("MONSOON RUNOFF", 18, 520);
  }

  ctx.fillStyle = "#20352f";
  ctx.font = "14px system-ui";
  ctx.fillText(
    stageComplete ? "GATE OPEN ✓" : gameOver ? "TRY AGAIN" : "SLUICE GATE",
    730, 260
  );

  if (stageComplete || gameOver) {
    ctx.fillStyle = "rgba(10,24,23,.72)";
    ctx.fillRect(180, 100, 540, 90);
    ctx.fillStyle = "#fff2c7";
    ctx.textAlign = "center";
    ctx.font = "bold 28px system-ui";
    ctx.fillText(stageComplete ? "GATE UNLOCKED!" : "WATER OVERFLOW", 450, 140);
    ctx.font = "16px system-ui";
    ctx.fillText(
      stageComplete ? "Great work!" : "Restart the stage and move faster.",
      450, 168
    );
    ctx.textAlign = "left";
  }
}

function gameLoop(time) {
  const delta = Math.min(0.05, (time - previousTime) / 1000 || 0);
  previousTime = time;

  if (stage === 2 && !stageComplete && !gameOver) {
    water += delta * 3.7;

    if (water >= 100) {
      gameOver = true;
      showMessage("The runoff overflowed! Restart Stage 2 and solve the bell rings faster.");
    }

    updateHUD();
    drawGame();
  }

  requestAnimationFrame(gameLoop);
}

// Buttons
$("hint").addEventListener("click", () => {
  const sequence = currentPattern().map((number) => number + 1).join(" → ");
  showMessage(`Hint: Ring ${ring + 1} sequence is ${sequence}.`);
});

$("restart").addEventListener("click", resetStage);

$("next").addEventListener("click", () => {
  if (stage === 1 && stageComplete) {
    stage = 2;
    resetStage();
  }
});

$("sound").addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  $("sound").textContent = soundEnabled ? "🔊 Sound on" : "🔇 Sound off";
});

// Mouse and mobile touch input
canvas.addEventListener("pointerdown", (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * canvas.width / rect.width;
  const y = (event.clientY - rect.top) * canvas.height / rect.height;

  const selected = bells.findIndex((bell) =>
    Math.hypot(x - bell.x, y - (bell.y + 4)) < 48
  );

  if (selected !== -1) selectBell(selected);
});

// Keyboard input
document.addEventListener("keydown", (event) => {
  if ("1234".includes(event.key)) {
    selectBell(Number(event.key) - 1);
  }
});

resetStage();
requestAnimationFrame(gameLoop);
