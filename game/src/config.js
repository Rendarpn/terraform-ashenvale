// The single source of numbers for TERRAFORM: every gauge, contract,
// upgrade, trade price and checkpoint in the game reads from this file, so
// the HUD, the log, the results screen and the screenshots can never
// disagree with each other. Change a number here and the whole game follows.
export const GAME = {
  title: "TERRAFORM",
  planet: "ASHENVALE",
  ship: "SS VERDANT",
  faction: "VERDANT CHARTER",
  windowDays: 30,
  startCredits: 2400,
  startPower: 68,
  startSeeds: { microbe: 80, grass: 60, tree: 40, algae: 60 },
  seedStockPrice: 100,
  seedStockBonus: { microbe: 10, grass: 10, tree: 10, algae: 10 },
  scanMinutes: 35,
  tradeMinutes: 5,
  landMinutes: 120,
  orbitScanMinutes: 20,
  fuelMax: 120,
  objective: "TERRAFORM ASHENVALE - turn the dead world green in 30 days",
};

// The two routes out of orbit: fuel and time are the decision. LAND is the
// slow, expensive way down; ORBIT SCAN is fast but burns fuel for a survey
// a surface scan does for free, only slower. Both are real actions in
// actions.js, and the fuel they burn is tracked in state.
export const ROUTES = [
  { id: "land", name: "LAND ASHEN FLATS", cost: 40, minutes: 120, costText: "BURN 40 FUEL / 2 HRS", note: "Down to the Flats - seeds aboard 240" },
  { id: "scan", name: "ORBIT SCAN", cost: 10, minutes: 20, costText: "BURN 10 FUEL / 20 MIN", note: "Survey one zone from orbit - fast, costs fuel" },
];

// Score = BIOMASS + ATMOS x50 + WATER x50 + POPULATION x20 + JOBS x1,000 + CREW
// (CREW = the three morale figures added together).
export function scoreOf(s) {
  const crew = s.crew[0] + s.crew[1] + s.crew[2];
  return s.biomass + s.atmos * 50 + s.water * 50 + s.pop * 20 + s.jobsDone * 1000 + crew;
}

export function rankOf(score) {
  if (score >= 20000) return "MASTER TERRAFORMER";
  if (score >= 12000) return "PLANET SHAPER";
  if (score >= 4000) return "GREENHAND";
  return "SETTLER";
}

// The crew of the SS Verdant: three original people, no borrowed names.
export const CREW = [
  { id: "dara", name: "Dara Kline", role: "Terraform Engineer" },
  { id: "mina", name: "Mina Sorel", role: "Botanist" },
  { id: "joss", name: "Joss Marek", role: "Pilot" },
];

// The six surface zones of Ashenvale. x/y are percent positions on the zone map.
// Each zone carries the hazard a survey has to burn through: an orbit scan
// of that zone costs the base 10 fuel plus the hazard's extra fuel, so the
// far and rough zones are genuinely more expensive to reach from orbit.
// The hazard is charged for real in actions.js, never just painted on.
export const ZONES = [
  { id: "ice", name: "North Ice Cap", x: 40, y: 26, hazard: "ice glare", hazardFuel: 2 },
  { id: "crater", name: "Old Crater", x: 66, y: 36, hazard: "dust storm", hazardFuel: 8 },
  { id: "grove", name: "First Grove", x: 30, y: 54, hazard: "spore haze", hazardFuel: 4 },
  { id: "river", name: "River Channels", x: 62, y: 66, hazard: "clear lane", hazardFuel: 0 },
  { id: "dome", name: "Verdant Dome", x: 10, y: 76, hazard: "glass glare", hazardFuel: 6 },
  { id: "flats", name: "Ashen Flats", x: 52, y: 88, hazard: "dust haze", hazardFuel: 0 },
];

// The fuel an orbit scan of one zone really costs: the base 10 plus the
// zone's hazard extra. The scripted run scans only the River Channels,
// whose lane is clear, so its 10 fuel never changes.
export function orbitScanCost(zoneId) {
  const z = ZONES.find((x) => x.id === zoneId);
  return ROUTES[1].cost + (z ? z.hazardFuel : 0);
}

// Zone states, in the order a world comes alive.
export const ZONE_STATE = {
  dead: { label: "DEAD", color: "#e0654f" },
  seeded: { label: "SEEDED", color: "#e8b13c" },
  melting: { label: "MELTING", color: "#6fb7e8" },
  green: { label: "GREEN", color: "#7ddc7a" },
  landing: { label: "LANDING", color: "#e8b13c" },
};

// The six Charter contracts, in the order they are worked. Each contract's
// delta is the exact change it makes, and the six deltas add up to the
// Day 18 checkpoint: ATMOS +81, WATER +78, BIOMASS +4,200, CREDITS +5,450
// net of the 100 cr seed stock, POWER +22, POP +128, crew +12/+13/+11.
export const CONTRACTS = [
  {
    id: "seed", code: "SEED", name: "Seed the Ashen Flats", pay: 420, due: 4,
    zone: "flats", seedCost: { microbe: 20 }, grants: "vats",
    milestone: { day: 3, clock: "03:10" },
    delta: { atmos: 6, water: 5, temp: 8, biomass: 240, power: 3, pop: 5, crew: [2, 3, 2] },
    telemetry: { seedsSown: 2400 },
    zoneAfter: { flats: "seeded" },
    banner: "FIRST GREEN: Microbes take hold",
    log: "T+03:10 - DISCOVERY: Microbes take hold. First green.",
    hint: "Scan the Ashen Flats, then sow the microbe culture.",
  },
  {
    id: "melt", code: "MELT", name: "Melt the North Ice Cap", pay: 380, due: 8,
    zone: "ice", grants: "melters",
    milestone: { day: 6, clock: "06:40" },
    delta: { atmos: 8, water: 8, temp: 11, biomass: 0, power: 3, pop: 7, crew: [2, 3, 1] },
    telemetry: { iceMelted: 38000 },
    zoneAfter: { ice: "melting" },
    banner: "MELTWATER: Ice Cap meltwater reaches the Flats",
    log: "T+06:40 - Ice Cap meltwater reaches the Flats. +240 Biomass.",
    hint: "Scan the North Ice Cap, then run the melters.",
  },
  {
    id: "plant", code: "PLANT", name: "Plant the First Grove", pay: 640, due: 12,
    zone: "grove", seedCost: { grass: 20, tree: 20 }, grants: "drones",
    milestone: { day: 9, clock: "09:20" },
    delta: { atmos: 12, water: 15, temp: 12, biomass: 850, power: 4, pop: 20, crew: [2, 2, 2] },
    telemetry: { seedsSown: 5000 },
    zoneAfter: { grove: "green", flats: "green" },
    banner: "FIRST GROVE: Trees stand on Ashenvale",
    log: "T+09:20 - First Grove planted. Trees stand on Ashenvale.",
    hint: "Scan the First Grove, then plant grass and tree seed.",
  },
  {
    id: "river", code: "RIVER", name: "Open the River Channels", pay: 880, due: 14,
    zone: "river", grants: "gates",
    milestone: { day: 12, clock: "12:05" },
    delta: { atmos: 17, water: 22, temp: 13, biomass: 760, power: 4, pop: 24, crew: [2, 3, 1] },
    telemetry: { waterReleased: 41000 },
    zoneAfter: { river: "green", ice: "green" },
    banner: "RIVER CHANNELS OPEN: Water 52 - Half the world is green",
    log: "T+12:05 - River Channels open. Water 52.",
    hint: "Scan the River Channels, then open the gates.",
  },
  {
    id: "dome", code: "DOME", name: "Raise the First Dome", pay: 1480, due: 16,
    zone: "dome", seedCost: { grass: 20, tree: 20 }, grants: null,
    milestone: { day: 15, clock: "15:30" },
    delta: { atmos: 16, water: 10, temp: 6, biomass: 1100, power: 4, pop: 32, crew: [2, 1, 2] },
    telemetry: { seedsSown: 5000 },
    zoneAfter: { dome: "green" },
    banner: "FIRST DOME: Glass rises over the Grove",
    log: "T+15:30 - Dome frame up. First Grove planted.",
    hint: "Scan the Verdant Dome, then raise the glass.",
  },
  {
    id: "found", code: "FOUND", name: "Found Verdant Colony", pay: 1750, due: 18,
    zone: "crater", grants: null,
    milestone: { day: 18, clock: "18:00" },
    delta: { atmos: 18, water: 16, temp: 5, biomass: 1250, power: 4, pop: 40, crew: [2, 1, 3] },
    telemetry: {},
    zoneAfter: { crater: "green" },
    banner: "ASHENVALE LIVES",
    log: "T+18:00 - Verdant Colony founded. Pop 140.",
    hint: "Scan the Old Crater, then found the colony.",
  },
];

// The terraform tech tree: the first four are fitted as their contract is
// worked, the last two are bought with credits at the Charter yard.
export const UPGRADES = [
  { id: "vats", tag: "BIO", name: "Microbe Vats", desc: "microbes spread +50%", grantedBy: "seed" },
  { id: "melters", tag: "ICE", name: "Ice Melters", desc: "melt rate x2", grantedBy: "melt" },
  { id: "drones", tag: "SEED", name: "Seed Drones", desc: "plant 3 zones at once", grantedBy: "plant" },
  { id: "gates", tag: "WATER", name: "River Gates", desc: "channels flow year-round", grantedBy: "river" },
  { id: "glass", tag: "DOME", name: "Dome Glass Mk II", desc: "dome holds +20 C", cost: 1100, effect: { temp: 2, power: 2 } },
  { id: "array", tag: "AIR", name: "Terraform Array", desc: "ATMOS +10 per day", cost: 1400, effect: { atmos: 5, power: 2 } },
];

// Charter Trade at the Verdant Dome: fixed Charter rates, buy and sell at par.
export const TRADE = [
  { id: "seeds", name: "Seed stock", price: 120 },
  { id: "ice", name: "Water ice", price: 85 },
  { id: "biomass", name: "Biomass", price: 240 },
  { id: "parts", name: "Spare parts", price: 150 },
];

// The four agreed checkpoints: Day 1, Day 6, Day 12 and Day 18. Shot mode
// loads one of these whole, so a screenshot always shows the agreed numbers.
export const CHECKPOINTS = [
  null,
  {
    shot: 1, day: 1, clock: "00:41", atmos: 4, water: 2, temp: -41, biomass: 0,
    credits: 2400, power: 68, fuel: 120, jobsDone: 0, pop: 12, crew: [82, 78, 85], discoveries: 1,
    seeds: { microbe: 80, grass: 60, tree: 40, algae: 60 },
    zones: { flats: "dead", ice: "dead", grove: "dead", river: "dead", dome: "dead", crater: "dead" },
    telemetry: { seedsSown: 0, iceMelted: 0, waterReleased: 0, scans: 1, zonesGreen: 0 },
    upgradesOwned: [],
    banner: "ORBIT: ASHENVALE - Choose a route - Fuel is the decision",
    log: [
      "T+00:12 - SS Verdant in orbit over Ashenvale. Air thin, -41 C.",
      "T+00:30 - Scan: ice under North Ice Cap. Microbes viable.",
      "T+00:41 - Route decision: fuel is the decision. Land or scan?",
    ],
  },
  {
    shot: 2, day: 6, clock: "06:40", atmos: 18, water: 15, temp: -22, biomass: 240,
    credits: 3100, power: 74, fuel: 80, jobsDone: 2, pop: 24, crew: [86, 84, 88], discoveries: 3,
    seeds: { microbe: 70, grass: 70, tree: 50, algae: 70 },
    zones: { flats: "seeded", ice: "melting", grove: "green", river: "dead", dome: "dead", crater: "dead" },
    telemetry: { seedsSown: 2400, iceMelted: 38000, waterReleased: 0, scans: 4, zonesGreen: 1 },
    upgradesOwned: ["vats", "melters"],
    banner: "FIRST GREEN: Microbes take hold",
    payoff: [
      { title: "Biomass +240", text: "Microbes take hold in the Flats" },
      { title: "Water +13", text: "Ice Cap meltwater reaches the Flats" },
      { title: "New zone unlocked", text: "First Grove - River Channels next" },
    ],
    log: [
      "T+02:41 - LAND ASHEN FLATS: burn 40 fuel. SS Verdant down.",
      "T+06:40 - DISCOVERY: Microbes take hold. First green.",
      "T+06:40 - Ice Cap meltwater reaches the Flats. +240 Biomass.",
    ],
  },
  {
    shot: 3, day: 12, clock: "12:05", atmos: 47, water: 52, temp: 3, biomass: 1850,
    credits: 4620, power: 82, fuel: 70, jobsDone: 4, pop: 68, crew: [90, 89, 91], discoveries: 5,
    seeds: { microbe: 70, grass: 50, tree: 30, algae: 70 },
    zones: { flats: "green", ice: "green", grove: "green", river: "green", dome: "dead", crater: "dead" },
    telemetry: { seedsSown: 7400, iceMelted: 38000, waterReleased: 41000, scans: 8, zonesGreen: 4 },
    upgradesOwned: ["vats", "melters", "drones", "gates"],
    banner: "DAY 12 - Half the world is green - River Channels open",
    log: [
      "T+09:20 - First Grove planted. Trees stand on Ashenvale.",
      "T+09:40 - ORBIT SCAN: River Channels surveyed. Burn 10 fuel.",
      "T+12:05 - River Channels open. Water 52.",
    ],
  },
  {
    shot: 4, day: 18, clock: "18:00", atmos: 81, water: 78, temp: 14, biomass: 4200,
    credits: 7850, power: 90, fuel: 70, jobsDone: 6, pop: 140, crew: [94, 91, 96], discoveries: 7,
    seeds: { microbe: 70, grass: 30, tree: 10, algae: 70 },
    zones: { flats: "green", ice: "green", grove: "green", river: "green", dome: "green", crater: "green" },
    telemetry: { seedsSown: 12400, iceMelted: 38000, waterReleased: 41000, scans: 11, zonesGreen: 6 },
    upgradesOwned: ["vats", "melters", "drones", "gates"],
    banner: "ASHENVALE LIVES",
    log: [
      "T+12:05 - River Channels open. Water 52.",
      "T+18:00 - Verdant Colony founded. Pop 140.",
      "T+18:00 - ASHENVALE LIVES. Score 21,231.",
    ],
  },
];
