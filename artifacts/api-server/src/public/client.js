(function () {
  const DROPLET_TOP = 8;
  const DROPLET_BOTTOM = 232;
  const DROPLET_HEIGHT = DROPLET_BOTTOM - DROPLET_TOP;
  const WAVE_WIDTH = 400;
  const WAVE_AMPLITUDE = 4;

  const waterFill = document.getElementById("waterFill");
  const waveBack = document.getElementById("waveBack");
  const waveFront = document.getElementById("waveFront");
  const bubblesGroup = document.getElementById("bubbles");
  const dropletWrap = document.getElementById("dropletWrap");
  const percentageValue = document.getElementById("percentageValue");
  const sensorValue = document.getElementById("sensorValue");
  const statValue = document.getElementById("statValue");
  const statusValue = document.getElementById("statusValue");
  const progressFill = document.getElementById("progressFill");
  const connectionState = document.getElementById("connectionState");

  function buildWavePath(surfaceY) {
    let d = `M ${-WAVE_WIDTH / 2} ${surfaceY}`;
    const step = 20;
    for (let x = -WAVE_WIDTH / 2; x <= WAVE_WIDTH; x += step) {
      const y = surfaceY + Math.sin(x / 25) * WAVE_AMPLITUDE;
      d += ` L ${x + step} ${y}`;
    }
    d += ` L ${WAVE_WIDTH} 240 L ${-WAVE_WIDTH / 2} 240 Z`;
    return d;
  }

  let bubbleTimer = null;

  function ensureBubbles(active) {
    if (active && !bubbleTimer) {
      bubbleTimer = setInterval(() => {
        const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        const x = 60 + Math.random() * 80;
        circle.setAttribute("cx", String(x));
        circle.setAttribute("cy", "220");
        circle.setAttribute("r", String(2 + Math.random() * 3));
        bubblesGroup.appendChild(circle);
        setTimeout(() => circle.remove(), 3200);
      }, 550);
    } else if (!active && bubbleTimer) {
      clearInterval(bubbleTimer);
      bubbleTimer = null;
    }
  }

  function render(reading) {
    const available = reading.available === true;
    const percentage = available ? Math.max(0, Math.min(100, reading.percentage)) : 0;
    const surfaceY = DROPLET_BOTTOM - (percentage / 100) * DROPLET_HEIGHT;

    waterFill.setAttribute("y", String(surfaceY));
    waveBack.setAttribute("d", buildWavePath(surfaceY - 3));
    waveFront.setAttribute("d", buildWavePath(surfaceY));

    if (available) {
      percentageValue.textContent = `${percentage}%`;
      sensorValue.textContent = String(reading.value);
      statValue.textContent = `${percentage}%`;
      statusValue.textContent = `${reading.statusEmoji} ${reading.status}`;
    } else {
      percentageValue.textContent = "N/A";
      sensorValue.textContent = "N/A";
      statValue.textContent = "N/A";
      statusValue.textContent = `${reading.statusEmoji || "❔"} Not Available`;
    }
    progressFill.style.width = `${percentage}%`;

    dropletWrap.classList.toggle("glow", available && percentage > 80);
    ensureBubbles(available && percentage > 50);
  }

  render(
    window.__INITIAL_READING__ || {
      available: false,
      value: null,
      percentage: null,
      status: "Not Available",
      statusEmoji: "❔",
    },
  );

  const socket = io();

  socket.on("connect", () => {
    connectionState.textContent = "Live · connected";
    connectionState.classList.add("live");
  });

  socket.on("disconnect", () => {
    connectionState.textContent = "Reconnecting…";
    connectionState.classList.remove("live");
  });

  socket.on("waterUpdate", (reading) => {
    render(reading);
  });
})();
