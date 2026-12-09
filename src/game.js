const ARCHETYPES = ["Blast Beat", "Pocket Groove", "Jazz Swing", "Poly-Rhythm"];
const FIRST_NAMES = ["Kael", "Nora", "Tariq", "Mina", "Jax", "Sora", "Leo", "Cleo", "Dante", "Zara"];
const LAST_NAMES = ["Vance", "Kowalski", "Okafor", "Lindqvist", "Reyes", "Chen", "Mercer", "Novak"];

const KIT_PREFIXES = ["Garage", "Maple", "Birch", "Studio", "Titan", "Velvet", "Chrome", "Apex"];
const KIT_MODELS = ["Shells", "Custom Kit", "Tour Rig", "Signature Kit"];
const KIT_COLORS = ["#e11d48", "#38bdf8", "#facc15", "#a855f7", "#22c55e", "#f97316"];

const SKIN_TONES = ["#f8d5c2", "#e0ac8b", "#c6865c", "#8d5524", "#5c3818"];
const HAIR_COLORS = ["#18181b", "#451a03", "#b45309", "#d97706", "#e11d48", "#38bdf8", "#e4e4e7"];

export const PACK_TIERS = {
  starter: {
    id: "starter",
    name: "Starter Pack",
    cost: 80,
    minStat: 56,
    maxStat: 79,
    minKitOvr: 55,
    maxKitOvr: 76,
    includesKit: false,
  },
  pro: {
    id: "pro",
    name: "Pro Pack",
    cost: 120,
    minStat: 64,
    maxStat: 88,
    minKitOvr: 65,
    maxKitOvr: 86,
    includesKit: true,
  },
  headliner: {
    id: "headliner",
    name: "Headliner Pack",
    cost: 200,
    minStat: 75,
    maxStat: 95,
    minKitOvr: 78,
    maxKitOvr: 94,
    includesKit: true,
  },
};

export const SONGS = {
  punk: {
    name: "Punk Blast",
    bpm: 165,
    drums: ["C", "H", "S", "H", "K", "K", "S", "H"],
    bass:  [110, 110, 130.81, 130.81, 146.83, 146.83, 164.81, 130.81],
    lead:  [440, 0, 523.25, 0, 587.33, 659.25, 587.33, 523.25],
  },
  funk: {
    name: "Pocket Funk",
    bpm: 118,
    drums: ["C", "H", "S", "H", "K", "H", "S", "O"],
    bass:  [82.41, 0, 82.41, 98.0, 110.0, 0, 123.47, 98.0],
    lead:  [329.63, 392.0, 0, 440.0, 493.88, 0, 392.0, 329.63],
  },
  jazz: {
    name: "Midnight Jazz",
    bpm: 135,
    drums: ["C", "H", "O", "H", "K", "H", "S", "O"],
    bass:  [98.0, 110.0, 123.47, 146.83, 130.81, 123.47, 110.0, 98.0],
    lead:  [392.0, 0, 493.88, 587.33, 0, 523.25, 440.0, 0],
  },
  rock: {
    name: "Arena Rock",
    bpm: 126,
    drums: ["C", "H", "S", "H", "K", "H", "S", "K"],
    bass:  [73.42, 73.42, 73.42, 73.42, 98.0, 98.0, 110.0, 110.0],
    lead:  [293.66, 0, 440.0, 0, 392.0, 440.0, 523.25, 440.0],
  },
};

export function calcOvr(stats) {
  const { speed, groove, stamina, dynamics } = stats;
  return Math.round(speed * 0.25 + groove * 0.3 + stamina * 0.2 + dynamics * 0.25);
}

export function getRarity(ovr) {
  if (ovr >= 88) return "icon";
  if (ovr >= 78) return "gold";
  if (ovr >= 68) return "silver";
  return "bronze";
}

export function getKitBoost(kit) {
  if (!kit || (kit.loanGigsLeft || 0) > 0) return 0;
  return Math.max(1, Math.round((kit.ovr - 55) / 6));
}

export function getEffectiveOvr(drummer, state) {
  const kit = state.kits.find((k) => k.id === drummer.equippedKitId);
  return drummer.ovr + getKitBoost(kit);
}

export function getSellValue(drummer) {
  return Math.round(drummer.ovr * 1.4);
}

export function getLoanFee(drummer) {
  return Math.round(drummer.ovr * 0.65);
}

export function getKitSellValue(kit) {
  return Math.round(kit.ovr * 1.1);
}

export function getKitLoanFee(kit) {
  return Math.round(kit.ovr * 0.5);
}

function generateAppearance(rand) {
  return {
    skin: SKIN_TONES[rand(0, SKIN_TONES.length - 1)],
    hair: HAIR_COLORS[rand(0, HAIR_COLORS.length - 1)],
    hairStyle: rand(0, 2),
    glasses: rand(0, 1) === 1,
    headphones: rand(0, 1) === 1,
    smile: rand(0, 1) === 1,
  };
}

export function createDrumKit(id, minOvr = 60, maxOvr = 85) {
  const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const ovr = rand(minOvr, maxOvr);
  const prefix = KIT_PREFIXES[rand(0, KIT_PREFIXES.length - 1)].trim();
  const model = KIT_MODELS[rand(0, KIT_MODELS.length - 1)];
  const color = KIT_COLORS[rand(0, KIT_COLORS.length - 1)];
  return {
    id,
    name: `${prefix} ${model}`,
    ovr,
    rarity: getRarity(ovr),
    color,
    loanGigsLeft: 0,
  };
}

export function renderAvatarSVG(app) {
  const hairBack =
    app.hairStyle === 1
      ? `<rect x="20" y="25" width="60" height="55" rx="22" fill="${app.hair}" />`
      : "";

  let hairFront = "";
  if (app.hairStyle === 0) {
    hairFront = `<path d="M24 38 L32 16 L44 30 L50 12 L58 30 L68 16 L76 38 Z" fill="${app.hair}" />`;
  } else if (app.hairStyle === 1) {
    hairFront = `<path d="M24 40 Q50 18 76 40 L76 30 Q50 10 24 30 Z" fill="${app.hair}" />`;
  } else {
    hairFront = `<rect x="43" y="10" width="14" height="26" rx="6" fill="${app.hair}" />`;
  }

  const headphones = app.headphones
    ? `<path d="M20 48 A30 30 0 0 1 80 48" fill="none" stroke="#e11d48" stroke-width="5"/>
       <rect x="15" y="42" width="8" height="18" rx="4" fill="#27272a"/>
       <rect x="77" y="42" width="8" height="18" rx="4" fill="#27272a"/>`
    : "";

  const eyes = app.glasses
    ? `<rect x="30" y="44" width="16" height="9" rx="2" fill="#09090b"/>
       <rect x="54" y="44" width="16" height="9" rx="2" fill="#09090b"/>
       <line x1="46" y1="48" x2="54" y2="48" stroke="#09090b" stroke-width="2"/>`
    : `<circle cx="39" cy="48" r="3" fill="#18181b"/>
       <circle cx="61" cy="48" r="3" fill="#18181b"/>`;

  const mouth = app.smile
    ? `<path d="M40 63 Q50 72 60 63" fill="none" stroke="#18181b" stroke-width="2.5" stroke-linecap="round"/>`
    : `<line x1="42" y1="65" x2="58" y2="65" stroke="#18181b" stroke-width="2.5" stroke-linecap="round"/>`;

  return `
    <svg viewBox="0 0 100 100" width="82" height="82" xmlns="http://www.w3.org/2000/svg">
      ${hairBack}
      <rect x="41" y="70" width="18" height="22" rx="6" fill="${app.skin}" />
      <path d="M22 96 Q50 82 78 96 Z" fill="#27272a" />
      <rect x="26" y="26" width="48" height="52" rx="24" fill="${app.skin}" />
      ${hairFront}
      ${headphones}
      ${eyes}
      ${mouth}
    </svg>
  `;
}

export function renderDrumKitSVG(accentColor = "#e11d48") {
  return `
    <svg viewBox="0 0 120 56" width="120" height="56" xmlns="http://www.w3.org/2000/svg">
      <line x1="20" y1="12" x2="20" y2="52" stroke="#a1a1aa" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="8" y="10" width="24" height="5" rx="2.5" fill="#facc15"/>
      <line x1="100" y1="12" x2="100" y2="52" stroke="#a1a1aa" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="88" y="10" width="24" height="5" rx="2.5" fill="#facc15"/>
      <rect x="30" y="24" width="20" height="12" rx="3" fill="#e4e4e7"/>
      <rect x="70" y="24" width="20" height="12" rx="3" fill="${accentColor}"/>
      <circle cx="60" cy="36" r="16" fill="#18181b" stroke="#f4f4f5" stroke-width="2.5"/>
      <circle cx="60" cy="36" r="5" fill="${accentColor}"/>
    </svg>
  `;
}

export function createDrummer(id, minStat = 55, maxStat = 85, equippedKitId = null) {
  const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const name = `${FIRST_NAMES[rand(0, FIRST_NAMES.length - 1)]} ${LAST_NAMES[rand(0, LAST_NAMES.length - 1)]}`;
  const archetype = ARCHETYPES[rand(0, ARCHETYPES.length - 1)];
  const stats = {
    speed: rand(minStat, maxStat),
    groove: rand(minStat, maxStat),
    stamina: rand(minStat, maxStat),
    dynamics: rand(minStat, maxStat),
  };
  const ovr = calcOvr(stats);
  return {
    id,
    name,
    archetype,
    stats,
    ovr,
    rarity: getRarity(ovr),
    appearance: generateAppearance(rand),
    equippedKitId,
    loanGigsLeft: 0,
  };
}

export function createInitialState() {
  const kit1 = createDrumKit("k-1", 62, 72);
  const kit2 = createDrumKit("k-2", 60, 70);
  const starter = [
    createDrummer("d-1", 62, 74, kit1.id),
    createDrummer("d-2", 60, 72, kit2.id),
    createDrummer("d-3", 58, 70, null),
  ];
  return {
    coins: 260,
    club: starter,
    kits: [kit1, kit2],
    lineupIds: starter.map((d) => d.id),
    selectedKitId: null,
    log: ["Welcome to DRM! Click a drum kit then click a drummer to equip, open packs, and tour."],
  };
}

export function openPack(state, tierKey = "pro") {
  const tier = PACK_TIERS[tierKey] || PACK_TIERS.pro;
  if (state.coins < tier.cost) {
    return {
      state: {
        ...state,
        log: [`Not enough coins for ${tier.name} (${tier.cost} coins).`, ...state.log],
      },
      pulledDrummer: null,
      pulledKit: null,
      tier,
    };
  }

  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const pulledDrummer = createDrummer(`d-${stamp}`, tier.minStat, tier.maxStat, null);

  let pulledKit = null;
  const shouldDropKit = tier.includesKit || Math.random() < 0.35;
  if (shouldDropKit) {
    pulledKit = createDrumKit(`k-${stamp}`, tier.minKitOvr, tier.maxKitOvr);
  }

  const summaryParts = [
    `${pulledDrummer.name} (${pulledDrummer.rarity.toUpperCase()} — ${pulledDrummer.ovr} OVR)`,
  ];
  if (pulledKit) {
    summaryParts.push(`${pulledKit.name} (${pulledKit.ovr} KIT OVR)`);
  }

  return {
    tier,
    pulledDrummer,
    pulledKit,
    state: {
      ...state,
      coins: state.coins - tier.cost,
      club: [pulledDrummer, ...state.club],
      kits: pulledKit ? [pulledKit, ...state.kits] : state.kits,
      log: [`${tier.name.toUpperCase()}: Pulled ${summaryParts.join(" + ")}!`, ...state.log],
    },
  };
}

export function selectKit(state, kitId) {
  const kit = state.kits.find((k) => k.id === kitId);
  if (!kit) return state;

  if ((kit.loanGigsLeft || 0) > 0) {
    return {
      ...state,
      selectedKitId: null,
      log: [`${kit.name} is out on loan (${kit.loanGigsLeft} gigs left).`, ...state.log],
    };
  }

  return {
    ...state,
    selectedKitId: state.selectedKitId === kitId ? null : kitId,
  };
}

export function equipKitToDrummer(state, kitId, drummerId) {
  const kit = state.kits.find((k) => k.id === kitId);
  const drummer = state.club.find((d) => d.id === drummerId);
  if (!kit || !drummer || (kit.loanGigsLeft || 0) > 0) return state;

  if (drummer.loanGigsLeft > 0) {
    return {
      ...state,
      selectedKitId: null,
      log: [`Cannot assign ${kit.name} while ${drummer.name} is on tour.`, ...state.log],
    };
  }

  const updatedClub = state.club.map((d) => {
    if (d.id === drummerId) {
      return { ...d, equippedKitId: kitId };
    }
    if (d.equippedKitId === kitId) {
      return { ...d, equippedKitId: null };
    }
    return d;
  });

  return {
    ...state,
    club: updatedClub,
    selectedKitId: null,
    log: [
      `EQUIPPED: ${drummer.name} now plays the ${kit.name} (${kit.ovr} OVR, +${getKitBoost(kit)} OVR).`,
      ...state.log,
    ],
  };
}

export function sellKit(state, kitId) {
  const target = state.kits.find((k) => k.id === kitId);
  if (!target) return state;

  if ((target.loanGigsLeft || 0) > 0) {
    return {
      ...state,
      log: [`Cannot sell ${target.name} while it is out on loan!`, ...state.log],
    };
  }

  const value = getKitSellValue(target);
  const nextKits = state.kits.filter((k) => k.id !== kitId);
  const updatedClub = state.club.map((d) =>
    d.equippedKitId === kitId ? { ...d, equippedKitId: null } : d
  );

  return {
    ...state,
    coins: state.coins + value,
    kits: nextKits,
    club: updatedClub,
    selectedKitId: state.selectedKitId === kitId ? null : state.selectedKitId,
    log: [`SOLD KIT: ${target.name} (${target.ovr} OVR) for +${value} coins.`, ...state.log],
  };
}

export function loanKit(state, kitId) {
  const target = state.kits.find((k) => k.id === kitId);
  if (!target || (target.loanGigsLeft || 0) > 0) return state;

  const fee = getKitLoanFee(target);
  const nextKits = state.kits.map((k) =>
    k.id === kitId ? { ...k, loanGigsLeft: 2 } : k
  );
  const updatedClub = state.club.map((d) =>
    d.equippedKitId === kitId ? { ...d, equippedKitId: null } : d
  );

  return {
    ...state,
    coins: state.coins + fee,
    kits: nextKits,
    club: updatedClub,
    selectedKitId: state.selectedKitId === kitId ? null : state.selectedKitId,
    log: [
      `LOANED KIT: ${target.name} rented out for 2 gigs (+${fee} coins loan fee).`,
      ...state.log,
    ],
  };
}

export function sellDrummer(state, id) {
  const available = state.club.filter((d) => d.loanGigsLeft === 0);
  if (available.length <= 1) {
    return { ...state, log: ["You must keep at least 1 available drummer in your club!", ...state.log] };
  }
  const target = state.club.find((d) => d.id === id);
  if (!target || target.loanGigsLeft > 0) return state;

  const value = getSellValue(target);
  const nextClub = state.club.filter((d) => d.id !== id);
  let nextLineup = state.lineupIds.filter((item) => item !== id);
  if (nextLineup.length === 0 && nextClub.length > 0) {
    const fallback = nextClub.find((d) => d.loanGigsLeft === 0);
    if (fallback) nextLineup = [fallback.id];
  }

  return {
    ...state,
    coins: state.coins + value,
    club: nextClub,
    lineupIds: nextLineup,
    log: [`SOLD: ${target.name} (${target.ovr} OVR) for +${value} coins.`, ...state.log],
  };
}

export function loanDrummer(state, id) {
  const available = state.club.filter((d) => d.loanGigsLeft === 0);
  if (available.length <= 1) {
    return { ...state, log: ["You need at least 1 drummer staying at the club!", ...state.log] };
  }
  const target = state.club.find((d) => d.id === id);
  if (!target || target.loanGigsLeft > 0) return state;

  const fee = getLoanFee(target);
  const nextClub = state.club.map((d) =>
    d.id === id ? { ...d, loanGigsLeft: 2 } : d
  );
  let nextLineup = state.lineupIds.filter((item) => item !== id);
  if (nextLineup.length === 0) {
    const fallback = nextClub.find((d) => d.loanGigsLeft === 0);
    if (fallback) nextLineup = [fallback.id];
  }

  return {
    ...state,
    coins: state.coins + fee,
    club: nextClub,
    lineupIds: nextLineup,
    log: [
      `LOANED OUT: ${target.name} went on a 2-gig tour (+${fee} coins loan fee).`,
      ...state.log,
    ],
  };
}

export function getActiveBand(state) {
  const active = state.club.filter(
    (d) => state.lineupIds.includes(d.id) && d.loanGigsLeft === 0
  );
  return active.length > 0
    ? active
    : state.club.filter((d) => d.loanGigsLeft === 0).slice(0, 3);
}

export function playConcert(state, venue, songName = "Setlist") {
  const pool = getActiveBand(state);
  const avgOvr = Math.round(
    pool.reduce((sum, d) => sum + getEffectiveOvr(d, state), 0) / Math.max(pool.length, 1)
  );

  const targetOvr = venue === "festival" ? 78 : 65;
  const basePayout = venue === "festival" ? 180 : 90;
  const performanceBonus = Math.max(0, (avgOvr - targetOvr + 10) * 6);
  const earned = basePayout + performanceBonus;

  const crowdRating = Math.min(100, Math.max(35, 70 + (avgOvr - targetOvr) * 2));
  const label = venue === "festival" ? "Festival Set" : "Club Gig";

  const returnedNames = [];
  const updatedClub = state.club.map((d) => {
    if (d.loanGigsLeft > 0) {
      const remaining = d.loanGigsLeft - 1;
      if (remaining === 0) returnedNames.push(d.name);
      return { ...d, loanGigsLeft: remaining };
    }
    return d;
  });

  const returnedKitNames = [];
  const updatedKits = state.kits.map((k) => {
    if ((k.loanGigsLeft || 0) > 0) {
      const remaining = k.loanGigsLeft - 1;
      if (remaining === 0) returnedKitNames.push(k.name);
      return { ...k, loanGigsLeft: remaining };
    }
    return k;
  });

  const newLogs = [
    `${label} — "${songName}" (Avg Eff. OVR ${avgOvr}): Crowd hype ${crowdRating}% — earned +${earned} coins.`,
  ];
  if (returnedNames.length > 0) {
    newLogs.unshift(`LOAN RETURN: ${returnedNames.join(", ")} returned from tour!`);
  }
  if (returnedKitNames.length > 0) {
    newLogs.unshift(`KIT RETURN: ${returnedKitNames.join(", ")} returned from rental!`);
  }

  return {
    ...state,
    coins: state.coins + earned,
    club: updatedClub,
    kits: updatedKits,
    log: [...newLogs, ...state.log],
  };
}
