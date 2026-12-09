import { createInitialState, openPack, playConcert } from "./game.js";

let state = createInitialState();

const statusEl = document.getElementById("status");
const rosterEl = document.getElementById("roster");
const logEl = document.getElementById("log");

function toggleLineup(id) {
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

function render() {
  const active = state.club.filter((d) => state.lineupIds.includes(d.id));
  const avgOvr = Math.round(active.reduce((s, d) => s + d.ovr, 0) / Math.max(active.length, 1));
  statusEl.textContent = `Coins: ${state.coins} | Active Lineup (${active.length}/3): Avg OVR ${avgOvr}`;

  rosterEl.innerHTML = "";
  for (const d of state.club) {
    const inLineup = state.lineupIds.includes(d.id);
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="ovr">${d.ovr} OVR</div>
      <strong>${d.name}</strong>
      <div>${d.archetype}</div>
      <small>SPD ${d.stats.speed} · GRV ${d.stats.groove} · STM ${d.stats.stamina} · DYN ${d.stats.dynamics}</small>
      <div style="margin-top:0.6rem;">
        <button class="secondary">${inLineup ? "In Lineup" : "Set Lineup"}</button>
      </div>
    `;
    card.querySelector("button").addEventListener("click", () => toggleLineup(d.id));
    rosterEl.appendChild(card);
  }

  logEl.textContent = state.log.slice(0, 12).join("\n");
}

document.getElementById("packBtn").addEventListener("click", () => {
  state = openPack(state);
  render();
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
