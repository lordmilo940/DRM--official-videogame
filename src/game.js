const ARCHETYPES = ["Blast Beat", "Pocket Groove", "Jazz Swing", "Poly-Rhythm"];
const FIRST_NAMES = ["Kael", "Nora", "Tariq", "Mina", "Jax", "Sora", "leo", "Cleo"];
const LAST_NAMES = ["Vance", "Kowalski", "Okafor", "Lindqvist", "Reyes", "Chen"];

export function calcOvr(stats) {
  const { speed, groove, stamina, dynamics } = stats;
  return Math.round(speed * 0.25 + groove * 0.3 + stamina * 0.2 + dynamics * 0.25);
}

export function createDrummer(id, minStat = 55, maxStat = 85) {
  const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const name = `${FIRST_NAMES[rand(0, FIRST_NAMES.length - 1)]} ${LAST_NAMES[rand(0, LAST_NAMES.length - 1)]}`;
  const archetype = ARCHETYPES[rand(0, ARCHETYPES.length - 1)];
  const stats = {
    speed: rand(minStat, maxStat),
    groove: rand(minStat, maxStat),
    stamina: rand(minStat, maxStat),
    dynamics: rand(minStat, maxStat),
  };
  return { id, name, archetype, stats, ovr: calcOvr(stats) };
}

export function createInitialState() {
  const starter = [
    createDrummer("d-1", 62, 74),
    createDrummer("d-2", 60, 72),
    createDrummer("d-3", 58, 70),
  ];
  return {
    coins: 250,
    club: starter,
    lineupIds: starter.map((d) => d.id),
    log: ["Welcome to DRM! Pick your best drummers and hit the stage."],
  };
}

export function openPack(state, cost = 100) {
  if (state.coins < cost) {
    return { ...state, log: ["Not enough coins to open a pack.", ...state.log] };
  }
  const pulled = createDrummer(`d-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 60, 92);
  return {
    ...state,
    coins: state.coins - cost,
    club: [pulled, ...state.club],
    log: [`Pulled ${pulled.name} (${pulled.archetype}) — OVR ${pulled.ovr}!`, ...state.log],
  };
}

export function playConcert(state, venue) {
  const active = state.club.filter((d) => state.lineupIds.includes(d.id));
  const pool = active.length > 0 ? active : state.club.slice(0, 3);
  const avgOvr = Math.round(pool.reduce((sum, d) => sum + d.ovr, 0) / Math.max(pool.length, 1));

  const targetOvr = venue === "festival" ? 78 : 65;
  const basePayout = venue === "festival" ? 180 : 90;
  const performanceBonus = Math.max(0, (avgOvr - targetOvr + 10) * 6);
  const earned = basePayout + performanceBonus;

  const crowdRating = Math.min(100, Math.max(35, 70 + (avgOvr - targetOvr) * 2));
  const label = venue === "festival" ? "Festival Set" : "Club Gig";

  return {
    ...state,
    coins: state.coins + earned,
    log: [
      `${label} (Avg OVR ${avgOvr}): Crowd hype ${crowdRating}% — earned +${earned} coins.`,
      ...state.log,
    ],
  };
}
