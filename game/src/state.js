// The live state of a TERRAFORM run: one object, built from config, and
// the only place the game keeps numbers. Every action in actions.js mutates
// this state through the helpers here, and render.js only ever reads it.
import { CHECKPOINTS, CONTRACTS, CREW, GAME, ZONES, scoreOf } from "./config.js";

export function clockToMinutes(day, clock) {
  const [h, m] = clock.split(":").map(Number);
  return (day - 1) * 1440 + h * 60 + m;
}

export function minutesToDayClock(total) {
  const day = Math.floor(total / 1440) + 1;
  const within = total % 1440;
  const h = String(Math.floor(within / 60)).padStart(2, "0");
  const m = String(within % 60).padStart(2, "0");
  return { day, clock: `${h}:${m}` };
}

// A fresh run: Day 1, in orbit over Ashenvale, fuel full, nothing done
// yet. The ice under the North Ice Cap is already surveyed from orbit -
// that is discovery 1, and the first thing the player does is choose a
// route: land, or scan from orbit first.
export function freshState() {
  const cp = CHECKPOINTS[1];
  const s = {
    totalMin: clockToMinutes(cp.day, cp.clock),
    atmos: cp.atmos,
    water: cp.water,
    temp: cp.temp,
    biomass: cp.biomass,
    credits: cp.credits,
    power: cp.power,
    fuel: cp.fuel,
    jobsDone: cp.jobsDone,
    pop: cp.pop,
    crew: [...cp.crew],
    discoveries: cp.discoveries,
    seeds: { ...cp.seeds },
    seedStockBought: false,
    landed: false,
    zones: { ...cp.zones },
    scanned: { flats: false, ice: true, grove: false, river: false, dome: false, crater: false },
    selectedZone: "flats",
    contracts: CONTRACTS.map((c) => ({ id: c.id, status: "locked" })),
    upgradesOwned: [],
    tradeStock: { seeds: 0, ice: 0, biomass: 0, parts: 0 },
    telemetry: { ...cp.telemetry },
    log: [...cp.log],
    banner: cp.banner,
    payoff: [],
    view: "orbit",
    finished: false,
    message: "",
  };
  s.contracts[0].status = "active";
  s.contracts[1].status = "active";
  return s;
}

// Load one of the four agreed checkpoints whole, for a screenshot.
export function checkpointState(n) {
  const cp = CHECKPOINTS[n];
  const s = freshState();
  s.totalMin = clockToMinutes(cp.day, cp.clock);
  s.atmos = cp.atmos;
  s.water = cp.water;
  s.temp = cp.temp;
  s.biomass = cp.biomass;
  s.credits = cp.credits;
  s.power = cp.power;
  s.fuel = cp.fuel;
  s.jobsDone = cp.jobsDone;
  s.pop = cp.pop;
  s.crew = [...cp.crew];
  s.discoveries = cp.discoveries;
  s.seeds = { ...cp.seeds };
  s.seedStockBought = n >= 2;
  s.landed = n >= 2;
  s.zones = { ...cp.zones };
  s.scanned = { flats: n >= 2, ice: true, grove: n >= 2, river: n >= 3, dome: n >= 3, crater: n >= 4 };
  s.selectedZone = n === 2 ? "grove" : "flats";
  s.upgradesOwned = [...cp.upgradesOwned];
  s.telemetry = { ...cp.telemetry };
  s.log = [...cp.log];
  s.banner = cp.banner;
  s.payoff = cp.payoff ? [...cp.payoff] : [];
  s.contracts = CONTRACTS.map((c, i) => ({
    id: c.id,
    status: i < s.jobsDone ? "done" : i < s.jobsDone + 2 ? "active" : "locked",
  }));
  s.view = n === 1 ? "orbit" : n === 3 ? "tech" : n === 4 ? "results" : "surface";
  s.finished = n === 4;
  return s;
}

// The contract the player is working on next.
export function activeContract(s) {
  return CONTRACTS[s.jobsDone] ?? null;
}

// Why the active contract cannot be worked yet, or "" when it can.
export function workBlockReason(s) {
  const c = activeContract(s);
  if (!c) return "";
  if (!s.landed) return "Choose a route first";
  if (!s.scanned[c.zone]) return `Scan ${zoneName(c.zone)} first`;
  if (c.seedCost) {
    for (const [kind, n] of Object.entries(c.seedCost)) {
      if (s.seeds[kind] < n) return `Need ${n} ${kind} seed`;
    }
  }
  return "";
}

export function zoneName(id) {
  return ZONES.find((z) => z.id === id).name;
}

export function crewTotal(s) {
  return s.crew[0] + s.crew[1] + s.crew[2];
}

export function zonesGreen(s) {
  return Object.values(s.zones).filter((z) => z === "green").length;
}

export function seedsTotal(s) {
  return s.seeds.microbe + s.seeds.grass + s.seeds.tree + s.seeds.algae;
}

export function dayClock(s) {
  return minutesToDayClock(s.totalMin);
}

export function daysLeft(s) {
  return GAME.windowDays - dayClock(s).day;
}

export function currentScore(s) {
  return scoreOf(s);
}

export { CREW };
