import {
  createInitialState,
  openPack,
  playConcert,
  sellDrummer,
  loanDrummer,
  sellKit,
  loanKit,
  selectKit,
  equipKitToDrummer,
  getSellValue,
  getLoanFee,
  getKitSellValue,
  getKitLoanFee,
  getKitBoost,
  getEffectiveOvr,
  getActiveBand,
  renderAvatarSVG,
  renderDrumKitSVG,
  SONGS,
} from "./game.js";
import { sound } from "./audio.js";

const SAVE_KEY = "drm_club_save_v2";

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      Array.isArray(parsed.club) &&
      Array.isArray(parsed.kits) &&
      typeof parsed.coins === "number"
    ) {
      return {
        selectedKitId: null,
        ...parsed,
        kits: parsed.kits.map((k) => ({ loanGigsLeft: 0, ...k })),
      };
    }
  } catch (err) {
    console.warn("Could not load DRM save:", err);
  }
  return createInitialState();
}

function saveState(currentState) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(currentState));
  } catch (err) {
    console.warn("Could not save DRM progress:", err);
  }
}

let state = loadState();
let showTimer = null;

const statusEl = document.getElementById("status");
const coinsDisplayEl = document.getElementById("coinsDisplay");
const rosterEl = document.getElementById("roster");
const kitsLockerEl = document.getElementById("kitsLocker");
const lockerHintEl = document.getElementById("lockerHint");
const logEl = document.getElementById("log");
const muteBtn = document.getElementById("muteBtn");
const resetBtn = document.getElementById("resetBtn");
const songSelect = document.getElementById("songSelect");

// Pack Animation Elements
const packOverlay = document.getElementById("packOverlay");
const packShaking = document.getElementById("packShaking");
const packOpeningLabel = document.getElementById("packOpeningLabel");
const walkoutStage = document.getElementById("walkoutStage");
const walkoutBanner = document.getElementById("walkoutBanner");
const walkoutItems = document.getElementById("walkoutItems");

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
  saveState(state);
  render();
}

function cycleKitForDrummer(drummerId) {
  const availableKits = state.kits.filter((k) => (k.loanGigsLeft || 0) === 0);
  if (availableKits.length === 0) return;

  const drummer = state.club.find((d) => d.id === drummerId);
  if (!drummer || drummer.loanGigsLeft > 0) return;

  const currentIdx = availableKits.findIndex((k) => k.id === drummer.equippedKitId);
  const nextKit = availableKits[(currentIdx + 1) % availableKits.length];

  state = equipKitToDrummer(state, nextKit.id, drummerId);
  saveState(state);
  sound.playCoinSound();
  render();
}

function buildDrummerCardHTML(d, interactive = true) {
  const inLineup = state.lineupIds.includes(d.id);
  const onLoan = d.loanGigsLeft > 0;
  const sellVal = getSellValue(d);
  const loanVal = getLoanFee(d);
  const equippedKit = state.kits.find(
    (k) => k.id === d.equippedKitId && (k.loanGigsLeft || 0) === 0
  );
  const boost = getKitBoost(equippedKit);
  const effOvr = getEffectiveOvr(d, state);
  const isAssignTarget = interactive && Boolean(state.selectedKitId) && !onLoan;

  const kitLabel = equippedKit
    ? `Kit: ${equippedKit.name} (${equippedKit.ovr} OVR)`
    : "Kit: Stock Club Kit";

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
          <button data-action="kit" class="equip-btn" title="Cycle equipped drum kit">
            Swap Kit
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
    <div class="card ${d.rarity} ${onLoan ? "on-loan" : ""} ${isAssignTarget ? "assign-target" : ""}">
      <div class="card-top">
        <div class="ovr-group">
          <div class="ovr">${effOvr}</div>
          ${boost > 0 ? `<span class="ovr-boost">+${boost}</span>` : ""}
        </div>
        <span class="rarity-tag">${d.rarity}</span>
      </div>
      <div class="avatar-wrap">${renderAvatarSVG(d.appearance)}</div>
      <div class="drummer-name">${d.name}</div>
      <div class="archetype">${d.archetype}</div>
      <div class="kit-tag">${kitLabel}</div>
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

function buildKitWalkoutHTML(kit) {
  return `
    <div class="kit-card" style="width: 220px; border-color: ${kit.color};">
      <div class="kit-ovr">${kit.ovr} KIT OVR</div>
      <div class="kit-name">${kit.name}</div>
      <div>${renderDrumKitSVG(kit.color)}</div>
      <div class="kit-assigned">+${getKitBoost(kit)} Drummer OVR Boost</div>
    </div>
  `;
}

function triggerPackAnimation(result) {
  const { tier, pulledDrummer, pulledKit } = result;
  sound.playPackRoll();
  packOpeningLabel.textContent = `OPENING ${tier.name.toUpperCase()}...`;
  packOverlay.classList.remove("hidden");
  packShaking.classList.remove("hidden");
  walkoutStage.classList.add("hidden");

  setTimeout(() => {
    packShaking.classList.add("hidden");
    walkoutStage.classList.remove("hidden");
    sound.playWalkoutFanfare(pulledDrummer.rarity);

    walkoutBanner.textContent =
      pulledDrummer.rarity === "icon"
        ? `${tier.name} · ICON WALKOUT!!`
        : pulledDrummer.rarity === "gold"
        ? `${tier.name} · GOLD WALKOUT!`
        : `${tier.name} · ${pulledDrummer.rarity.toUpperCase()} SIGNING`;

    let itemsHTML = `<div class="walkout-card-holder">${buildDrummerCardHTML(pulledDrummer, false)}</div>`;
    if (pulledKit) {
      itemsHTML += buildKitWalkoutHTML(pulledKit);
    }
    walkoutItems.innerHTML = itemsHTML;
  }, 1100);
}

function handlePackPurchase(tierKey) {
  const result = openPack(state, tierKey);
  state = result.state;
  saveState(state);
  render();
  if (result.pulledDrummer) {
    triggerPackAnimation(result);
  }
}

function startLiveConcert(venue) {
  const songKey = songSelect.value;
  const song = SONGS[songKey] || SONGS.punk;
  const band = getActiveBand(state);
  const avgOvr = Math.round(
    band.reduce((s, d) => s + getEffectiveOvr(d, state), 0) / Math.max(band.length, 1)
  );
  const targetOvr = venue === "festival" ? 78 : 65;
  const finalHype = Math.min(100, Math.max(35, 70 + (avgOvr - targetOvr) * 2));

  stageTitle.textContent = venue === "festival" ? "LIVE FESTIVAL MAIN STAGE" : "LIVE CLUB GIG";
  stageSongLabel.textContent = `Now Playing: "${song.name}" (${song.bpm} BPM)`;

  stageBand.innerHTML = band
    .map((d) => {
      const equippedKit = state.kits.find(
        (k) => k.id === d.equippedKitId && (k.loanGigsLeft || 0) === 0
      );
      const kitColor = equippedKit ? equippedKit.color : d.appearance.hair;
      const effOvr = getEffectiveOvr(d, state);
      return `
        <div class="performer" id="perf-${d.id}">
          <div class="avatar-wrap" style="margin:0 auto 0.25rem;">${renderAvatarSVG(d.appearance)}</div>
          <div class="drum-kit-graphic">${renderDrumKitSVG(kitColor)}</div>
          <div style="font-weight:800; font-size:0.9rem; margin-top:0.2rem;">${d.name}</div>
          <div style="font-size:0.75rem; color:#facc15;">${effOvr} OVR · ${d.archetype}</div>
        </div>
      `;
    })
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
    saveState(state);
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

function renderKitsLocker() {
  const selectedKit = state.kits.find((k) => k.id === state.selectedKitId);
  if (lockerHintEl) {
    if (selectedKit) {
      lockerHintEl.innerHTML = `Selected <strong>${selectedKit.name}</strong> (+${getKitBoost(selectedKit)} OVR) — click any available drummer above to assign, or click the kit again to cancel.`;
      lockerHintEl.classList.add("active");
    } else {
      lockerHintEl.textContent = "Tip: Click a drum kit below, then click a drummer card above to equip it.";
      lockerHintEl.classList.remove("active");
    }
  }

  kitsLockerEl.innerHTML = "";
  for (const kit of state.kits) {
    const onLoan = (kit.loanGigsLeft || 0) > 0;
    const isSelected = state.selectedKitId === kit.id && !onLoan;
    const owner = state.club.find((d) => d.equippedKitId === kit.id && !onLoan);
    const sellVal = getKitSellValue(kit);
    const loanVal = getKitLoanFee(kit);

    const el = document.createElement("div");
    el.className = `kit-card ${onLoan ? "on-loan" : "selectable"} ${isSelected ? "selected-kit" : ""}`;
    el.style.borderColor = isSelected ? "#facc15" : kit.color;

    const actionsHTML = onLoan
      ? `<div class="loan-banner" style="width:100%;">On Loan (${kit.loanGigsLeft} gig${kit.loanGigsLeft > 1 ? "s" : ""} left)</div>`
      : `
        <div class="card-actions" style="margin-top:0.25rem;">
          <button data-action="loan-kit" class="loan-btn" title="Rent kit out for 2 gigs">
            Loan +${loanVal}
          </button>
          <button data-action="sell-kit" class="sell-btn" title="Sell drum kit">
            Sell +${sellVal}
          </button>
        </div>
      `;

    el.innerHTML = `
      <div class="kit-ovr">${kit.ovr} OVR <span style="font-size:0.8rem; color:#4ade80;">(+${getKitBoost(kit)})</span></div>
      <div class="kit-name">${kit.name}</div>
      <div>${renderDrumKitSVG(kit.color)}</div>
      <div class="kit-assigned">${
        isSelected
          ? "Selected — click a drummer!"
          : owner
          ? `Equipped: ${owner.name}`
          : "Unassigned in Locker"
      }</div>
      ${actionsHTML}
    `;

    el.addEventListener("click", (e) => {
      if (e.target.closest("button")) return;
      state = selectKit(state, kit.id);
      render();
    });

    const loanBtn = el.querySelector('[data-action="loan-kit"]');
    const sellBtn = el.querySelector('[data-action="sell-kit"]');

    if (loanBtn) {
      loanBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        state = loanKit(state, kit.id);
        saveState(state);
        sound.playCoinSound();
        render();
      });
    }

    if (sellBtn) {
      sellBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        state = sellKit(state, kit.id);
        saveState(state);
        sound.playCoinSound();
        render();
      });
    }

    kitsLockerEl.appendChild(el);
  }
}

function render() {
  const active = getActiveBand(state);
  const avgOvr = Math.round(
    active.reduce((s, d) => s + getEffectiveOvr(d, state), 0) / Math.max(active.length, 1)
  );

  coinsDisplayEl.textContent = `${state.coins} Coins`;
  statusEl.textContent = `Stage Lineup (${active.length}/3): Avg Eff. OVR ${avgOvr} · Drummers: ${state.club.length} · Kits: ${state.kits.length} · Auto-Saved`;

  rosterEl.innerHTML = "";
  for (const d of state.club) {
    const wrapper = document.createElement("div");
    wrapper.innerHTML = buildDrummerCardHTML(d, true);
    const cardEl = wrapper.firstElementChild;

    // Click drummer card while a drum kit is selected to assign it
    cardEl.addEventListener("click", (e) => {
      if (e.target.closest("button")) return;
      if (!state.selectedKitId || d.loanGigsLeft > 0) return;

      state = equipKitToDrummer(state, state.selectedKitId, d.id);
      saveState(state);
      sound.playCoinSound();
      render();
    });

    const lineupBtn = cardEl.querySelector('[data-action="lineup"]');
    const kitBtn = cardEl.querySelector('[data-action="kit"]');
    const loanBtn = cardEl.querySelector('[data-action="loan"]');
    const sellBtn = cardEl.querySelector('[data-action="sell"]');

    if (lineupBtn) lineupBtn.addEventListener("click", () => toggleLineup(d.id));
    if (kitBtn) kitBtn.addEventListener("click", () => cycleKitForDrummer(d.id));
    if (loanBtn) {
      loanBtn.addEventListener("click", () => {
        state = loanDrummer(state, d.id);
        saveState(state);
        sound.playCoinSound();
        render();
      });
    }
    if (sellBtn) {
      sellBtn.addEventListener("click", () => {
        state = sellDrummer(state, d.id);
        saveState(state);
        sound.playCoinSound();
        render();
      });
    }

    rosterEl.appendChild(cardEl);
  }

  renderKitsLocker();
  logEl.textContent = state.log.slice(0, 12).join("\n");
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && state.selectedKitId) {
    state = { ...state, selectedKitId: null };
    render();
  }
});

muteBtn.addEventListener("click", () => {
  const isMuted = sound.toggleMute();
  muteBtn.textContent = isMuted ? "Sound: OFF" : "Sound: ON";
});

resetBtn.addEventListener("click", () => {
  if (confirm("Reset your DRM club and drum kits locker and start fresh?")) {
    localStorage.removeItem(SAVE_KEY);
    state = createInitialState();
    saveState(state);
    render();
  }
});

document.getElementById("starterPackBtn").addEventListener("click", () => handlePackPurchase("starter"));
document.getElementById("proPackBtn").addEventListener("click", () => handlePackPurchase("pro"));
document.getElementById("headlinerPackBtn").addEventListener("click", () => handlePackPurchase("headliner"));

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
