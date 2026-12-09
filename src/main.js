import {
  createInitialState,
  openPack,
  playConcert,
  sellDrummer,
  loanDrummer,
  getSellValue,
  getLoanFee,
  getActiveBand,
  renderAvatarSVG,
  renderDrumKitSVG,
  SONGS,
} from "./game.js";
import { sound } from "./audio.js";

let state = createInitialState();
let showTimer = null;

const statusEl = document.getElementById("status");
const coinsDisplayEl = document.getElementById("coinsDisplay");
const rosterEl = document.getElementById("roster");
const logEl = document.getElementById("log");
const muteBtn = document.getElementById("muteBtn");
const songSelect = document.getElementById("songSelect");

// Pack Animation Elements
const packOverlay = document.getElementById("packOverlay");
const packShaking = document.getElementById("packShaking");
const walkoutStage = document.getElementById("walkoutStage");
const walkoutBanner = document.getElementById("walkoutBanner");
const walkoutCardHolder = document.getElementById("walkoutCardHolder");

// Live Stage Elements
const stageOverlay = document.getElementById("stageOverlay");
const stageTitle = document.getElementById("stageTitle");
const stageSongLabel = document.getElementById("stageSongLabel");
const stageBand = document.getElementById("stageBand");
const crowdBar = document.getElementById("crowdBar");
const crowdText = document.getElementById("crowdText");
const spotlights = document.getElementById("spotlights");

function toggleLineup(id) {
  const drummer = state.club.find((d) => d.id === id);
  if (!drummer || drummer.loanGigsLeft > 0) return;

  const exists = state.lineupIds.includes(id);
  if (exists && state.lineupIds.length === 1) return;

  state = {
    ...state,
    lineupIds: exists
      ? state.lineupIds.filter((item) => item !== id)
      : [...state.lineupIds.slice(-2), id],
  };
  render();
}

function buildCardHTML(d, interactive = true) {
  const inLineup = state.lineupIds.includes(d.id);
  const onLoan = d.loanGigsLeft > 0;
  const sellVal = getSellValue(d);
  const loanVal = getLoanFee(d);

  let footerHTML = "";
  if (interactive) {
    if (onLoan) {
      footerHTML = `<div class="loan-banner">On Tour (${d.loanGigsLeft} gig${d.loanGigsLeft > 1 ? "s" : ""} left)</div>`;
    } else {
      footerHTML = `
        <div class="card-actions">
          <button data-action="lineup" class="secondary ${inLineup ? "active-lineup" : ""}">
            ${inLineup ? "In Lineup" : "Lineup"}
          </button>
          <button data-action="loan" class="loan-btn" title="Loan for 2 gigs">
            Loan +${loanVal}
          </button>
          <button data-action="sell" class="sell-btn" title="Quick sell">
            Sell +${sellVal}
          </button>
        </div>
      `;
    }
  }

  return `
    <div class="card ${d.rarity} ${onLoan ? "on-loan" : ""}">
      <div class="card-top">
        <div class="ovr">${d.ovr}</div>
        <span class="rarity-tag">${d.rarity}</span>
      </div>
      <div class="avatar-wrap">${renderAvatarSVG(d.appearance)}</div>
      <div class="drummer-name">${d.name}</div>
      <div class="archetype">${d.archetype}</div>
      <div class="stats-grid">
        <div>SPD: <strong>${d.stats.speed}</strong></div>
        <div>GRV: <strong>${d.stats.groove}</strong></div>
        <div>STM: <strong>${d.stats.stamina}</strong></div>
        <div>DYN: <strong>${d.stats.dynamics}</strong></div>
      </div>
      ${footerHTML}
    </div>
  `;
}

function triggerPackAnimation(drummer) {
  sound.playPackRoll();
  packOverlay.classList.remove("hidden");
  packShaking.classList.remove("hidden");
  walkoutStage.classList.add("hidden");

  setTimeout(() => {
    packShaking.classList.add("hidden");
    walkoutStage.classList.remove("hidden");
    sound.playWalkoutFanfare(drummer.rarity);

    walkoutBanner.textContent =
      drummer.rarity === "icon"
        ? "ICON WALKOUT!!"
        : drummer.rarity === "gold"
        ? "GOLD WALKOUT!"
        : `${drummer.rarity.toUpperCase()} SIGNING`;

    walkoutCardHolder.innerHTML = buildCardHTML(drummer, false);
  }, 1100);
}

function startLiveConcert(venue) {
  const songKey = songSelect.value;
  const song = SONGS[songKey] || SONGS.punk;
  const band = getActiveBand(state);
  const avgOvr = Math.round(
    band.reduce((s, d) => s + d.ovr, 0) / Math.max(band.length, 1)
  );
  const targetOvr = venue === "festival" ? 78 : 65;
  const finalHype = Math.min(100, Math.max(35, 70 + (avgOvr - targetOvr) * 2));

  stageTitle.textContent = venue === "festival" ? "LIVE FESTIVAL MAIN STAGE" : "LIVE CLUB GIG";
  stageSongLabel.textContent = `Now Playing: "${song.name}" (${song.bpm} BPM)`;

  stageBand.innerHTML = band
    .map(
      (d) => `
      <div class="performer" id="perf-${d.id}">
        <div class="avatar-wrap" style="margin:0 auto 0.25rem;">${renderAvatarSVG(d.appearance)}</div>
        <div class="drum-kit-graphic">${renderDrumKitSVG(d.appearance.hair)}</div>
        <div style="font-weight:800; font-size:0.9rem; margin-top:0.2rem;">${d.name}</div>
        <div style="font-size:0.75rem; color:#facc15;">${d.ovr} OVR · ${d.archetype}</div>
      </div>
    `
    )
    .join("");

  stageOverlay.classList.remove("hidden");

  const stepMs = Math.round((60 / song.bpm / 2) * 1000);
  const totalSteps = 24;
  let step = 0;

  const endShow = () => {
    if (showTimer) {
      clearInterval(showTimer);
      showTimer = null;
    }
    stageOverlay.classList.add("hidden");
    state = playConcert(state, venue, song.name);
    sound.playCoinSound();
    render();
  };

  document.getElementById("finishShowBtn").onclick = endShow;

  const tick = () => {
    if (step >= totalSteps) {
      endShow();
      return;
    }

    const idx = step % 8;
    const drumHit = song.drums[idx];
    const bassFreq = song.bass[idx];
    const leadFreq = song.lead[idx];

    if (drumHit === "K") sound.playKick();
    else if (drumHit === "S") sound.playSnare();
    else if (drumHit === "H") sound.playHat(false);
    else if (drumHit === "O") sound.playHat(true);
    else if (drumHit === "C") {
      sound.playKick();
      sound.playCrash();
    }

    if (bassFreq) sound.playNote(bassFreq, 0.24, "triangle", 0.24);
    if (leadFreq) sound.playNote(leadFreq, 0.2, "sawtooth", 0.11);

    const activePerfEl = document.getElementById(`perf-${band[step % band.length].id}`);
    document.querySelectorAll(".performer").forEach((el) => {
      el.classList.remove("hit-kick", "hit-snare", "hit-crash");
    });
    if (activePerfEl) {
      if (drumHit === "K") activePerfEl.classList.add("hit-kick");
      else if (drumHit === "S") activePerfEl.classList.add("hit-snare");
      else if (drumHit === "C" || drumHit === "O") activePerfEl.classList.add("hit-crash");
    }

    spotlights.style.opacity = step % 2 === 0 ? "1" : "0.45";

    const progressHype = Math.round(30 + ((step + 1) / totalSteps) * (finalHype - 30));
    crowdBar.style.width = `${progressHype}%`;
    crowdText.textContent = `Crowd Hype: ${progressHype}%`;

    step++;
  };

  tick();
  showTimer = setInterval(tick, stepMs);
}

function render() {
  const active = getActiveBand(state);
  const avgOvr = Math.round(
    active.reduce((s, d) => s + d.ovr, 0) / Math.max(active.length, 1)
  );

  coinsDisplayEl.textContent = `${state.coins} Coins`;
  statusEl.textContent = `Stage Lineup (${active.length}/3): Avg OVR ${avgOvr} · Club Size: ${state.club.length}`;

  rosterEl.innerHTML = "";
  for (const d of state.club) {
    const wrapper = document.createElement("div");
    wrapper.innerHTML = buildCardHTML(d, true);
    const cardEl = wrapper.firstElementChild;

    const lineupBtn = cardEl.querySelector('[data-action="lineup"]');
    const loanBtn = cardEl.querySelector('[data-action="loan"]');
    const sellBtn = cardEl.querySelector('[data-action="sell"]');

    if (lineupBtn) lineupBtn.addEventListener("click", () => toggleLineup(d.id));
    if (loanBtn) {
      loanBtn.addEventListener("click", () => {
        state = loanDrummer(state, d.id);
        sound.playCoinSound();
        render();
      });
    }
    if (sellBtn) {
      sellBtn.addEventListener("click", () => {
        state = sellDrummer(state, d.id);
        sound.playCoinSound();
        render();
      });
    }

    rosterEl.appendChild(cardEl);
  }

  logEl.textContent = state.log.slice(0, 12).join("\n");
}

muteBtn.addEventListener("click", () => {
  const isMuted = sound.toggleMute();
  muteBtn.textContent = isMuted ? "Sound: OFF" : "Sound: ON";
});

document.getElementById("packBtn").addEventListener("click", () => {
  const result = openPack(state);
  state = result.state;
  render();
  if (result.pulled) {
    triggerPackAnimation(result.pulled);
  }
});

document.getElementById("closePackBtn").addEventListener("click", () => {
  packOverlay.classList.add("hidden");
});

document.getElementById("gigBtn").addEventListener("click", () => {
  startLiveConcert("club");
});

document.getElementById("arenaBtn").addEventListener("click", () => {
  startLiveConcert("festival");
});

render();
