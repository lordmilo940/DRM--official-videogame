import {
  createInitialState,
  openPack,
  playConcert,
  sellDrummer,
  loanDrummer,
  getSellValue,
  getLoanFee,
  renderAvatarSVG,
} from "./game.js";

let state = createInitialState();

const statusEl = document.getElementById("status");
const coinsDisplayEl = document.getElementById("coinsDisplay");
const rosterEl = document.getElementById("roster");
const logEl = document.getElementById("log");

// Pack Animation Elements
const packOverlay = document.getElementById("packOverlay");
const packShaking = document.getElementById("packShaking");
const walkoutStage = document.getElementById("walkoutStage");
const walkoutBanner = document.getElementById("walkoutBanner");
const walkoutCardHolder = document.getElementById("walkoutCardHolder");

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
  packOverlay.classList.remove("hidden");
  packShaking.classList.remove("hidden");
  walkoutStage.classList.add("hidden");

  setTimeout(() => {
    packShaking.classList.add("hidden");
    walkoutStage.classList.remove("hidden");

    walkoutBanner.textContent =
      drummer.rarity === "icon"
        ? "ICON WALKOUT!!"
        : drummer.rarity === "gold"
        ? "GOLD WALKOUT!"
        : `${drummer.rarity.toUpperCase()} SIGNING`;

    walkoutCardHolder.innerHTML = buildCardHTML(drummer, false);
  }, 1150);
}

function render() {
  const active = state.club.filter(
    (d) => state.lineupIds.includes(d.id) && d.loanGigsLeft === 0
  );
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
        render();
      });
    }
    if (sellBtn) {
      sellBtn.addEventListener("click", () => {
        state = sellDrummer(state, d.id);
        render();
      });
    }

    rosterEl.appendChild(cardEl);
  }

  logEl.textContent = state.log.slice(0, 12).join("\n");
}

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
  state = playConcert(state, "club");
  render();
});

document.getElementById("arenaBtn").addEventListener("click", () => {
  state = playConcert(state, "festival");
  render();
});

render();
