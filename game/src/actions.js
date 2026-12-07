// Every move the player can make: scan a zone, work a Charter contract,
// buy Charter seed stock, fit an upgrade, trade at the Dome. Each action
// advances the clock, writes one line to the Terraform Log, and changes the
// numbers through the deltas in config.js — never by a magic number here.
import { CONTRACTS, GAME, ROUTES, TRADE, UPGRADES, ZONE_STATE, orbitScanCost } from "./config.js";
import { activeContract, dayClock, workBlockReason, zoneName, zonesGreen } from "./state.js";

function stamp(s) {
  const { day, clock } = dayClock(s);
  return `Day ${day} T+${clock}`;
}

function addMinutes(s, n) {
  s.totalMin += n;
}

function logLine(s, text) {
  s.log.push(text);
  if (s.log.length > 40) s.log = s.log.slice(-40);
}

function applyDelta(s, d) {
  if (!d) return;
  s.atmos += d.atmos ?? 0;
  s.water += d.water ?? 0;
  s.temp += d.temp ?? 0;
  s.biomass += d.biomass ?? 0;
  s.power += d.power ?? 0;
  s.pop += d.pop ?? 0;
  if (d.crew) s.crew = s.crew.map((m, i) => Math.min(99, m + d.crew[i]));
}

function milestoneMin(c) {
  const [h, m] = c.milestone.clock.split(":").map(Number);
  return (c.milestone.day - 1) * 1440 + h * 60 + m;
}

// Choose a route out of orbit: the fuel-and-time decision on the cover.
// LAND burns 40 fuel and 2 hours, puts the ship down on the Flats and
// surveys them; ORBIT SCAN burns 10 fuel and 20 minutes to survey the
// selected zone from orbit, fast where a surface scan is free but slow.
// Both refuse when the tanks cannot pay for them.
export function chooseRoute(s, routeId) {
  const r = ROUTES.find((x) => x.id === routeId);
  if (!r) return s;
  if (routeId === "land") {
    if (s.landed) {
      s.message = "Already on the surface.";
      return s;
    }
    if (s.fuel < r.cost) {
      s.message = `Not enough fuel to land - need ${r.cost}.`;
      return s;
    }
    s.fuel -= r.cost;
    addMinutes(s, r.minutes);
    s.landed = true;
    s.scanned.flats = true;
    s.zones.flats = "landing";
    s.view = "surface";
    const { clock } = dayClock(s);
    logLine(s, `T+${clock} - LAND ASHEN FLATS: burn ${r.cost} fuel. SS Verdant down.`);
    s.banner = "LANDING: ASHEN FLATS - Seeds aboard 240 - Zone 1 of 6";
    s.message = "SS Verdant down on the Ashen Flats.";
    return s;
  }
  // An orbit scan of the selected zone: the base 10 fuel plus that zone's
  // hazard extra, charged for real. A clear lane costs 10; a dust storm
  // costs 18. The survey is fast where a surface scan is free but slow,
  // so fuel against time is the decision on every zone.
  const scanCost = orbitScanCost(s.selectedZone);
  if (s.fuel < scanCost) {
    s.message = `Not enough fuel for an orbit scan - need ${scanCost}.`;
    return s;
  }
  s.fuel -= scanCost;
  addMinutes(s, r.minutes);
  s.telemetry.scans += 1;
  const zoneId = s.selectedZone;
  const { clock } = dayClock(s);
  if (!s.scanned[zoneId]) {
    s.scanned[zoneId] = true;
    logLine(s, `T+${clock} - ORBIT SCAN: ${zoneName(zoneId)} surveyed. Burn ${scanCost} fuel.`);
    s.message = `${zoneName(zoneId)} surveyed from orbit.`;
  } else {
    logLine(s, `T+${clock} - ORBIT SCAN: ${zoneName(zoneId)} re-surveyed. Burn ${scanCost} fuel.`);
    s.message = `${zoneName(zoneId)} re-surveyed from orbit.`;
  }
  return s;
}

// Scan a zone: the first scan of a zone is a discovery and opens the route
// to its contract; later scans just refresh the survey and the clock.
export function scanZone(s, zoneId) {
  s.selectedZone = zoneId;
  if (!s.landed) {
    s.message = "Land first - orbit scan is on the ORBIT tab.";
    return s;
  }
  addMinutes(s, GAME.scanMinutes);
  s.telemetry.scans += 1;
  const { clock } = dayClock(s);
  if (!s.scanned[zoneId]) {
    s.scanned[zoneId] = true;
    logLine(s, `T+${clock} - Scan: ${zoneName(zoneId)} surveyed. ${ZONE_STATE[s.zones[zoneId]].label.toLowerCase()} ground, worth reaching.`);
    s.message = `${zoneName(zoneId)} scanned - new survey in the log.`;
  } else {
    logLine(s, `T+${clock} - Re-scan: ${zoneName(zoneId)} unchanged.`);
    s.message = `${zoneName(zoneId)} re-scanned.`;
  }
  return s;
}

// Work the next Charter contract. The contract only completes when its zone
// is scanned and its seed is aboard; completing it pays the Charter rate,
// applies its terraform delta, fits its granted tech, and moves the world.
export function workContract(s) {
  const c = activeContract(s);
  if (!c) return s;
  const blocked = workBlockReason(s);
  if (blocked) {
    s.message = blocked;
    return s;
  }
  if (c.seedCost) {
    for (const [kind, n] of Object.entries(c.seedCost)) s.seeds[kind] -= n;
  }
  s.credits += c.pay;
  applyDelta(s, c.delta);
  for (const [k, v] of Object.entries(c.telemetry)) s.telemetry[k] += v;
  for (const [zone, state] of Object.entries(c.zoneAfter)) s.zones[zone] = state;
  if (c.grants && !s.upgradesOwned.includes(c.grants)) s.upgradesOwned.push(c.grants);
  s.totalMin = Math.max(s.totalMin, milestoneMin(c));
  s.jobsDone += 1;
  s.discoveries += 1;
  s.contracts[s.jobsDone - 1].status = "done";
  const next = CONTRACTS[s.jobsDone];
  if (next) s.contracts[s.jobsDone].status = "active";
  const following = CONTRACTS[s.jobsDone + 1];
  if (following) s.contracts[s.jobsDone + 1].status = "active";
  const { clock } = dayClock(s);
  logLine(s, c.log.replace(/^T\+[\d:]+/, `T+${clock}`));
  s.banner = c.banner;
  s.payoff = payoffFor(c);
  s.telemetry.zonesGreen = zonesGreen(s);
  if (s.jobsDone === CONTRACTS.length) {
    s.finished = true;
    s.view = "results";
    const finalScore = s.biomass + s.atmos * 50 + s.water * 50 + s.pop * 20 + s.jobsDone * 1000 + s.crew[0] + s.crew[1] + s.crew[2];
    logLine(s, `T+${clock} - ASHENVALE LIVES. Score ${finalScore.toLocaleString("en-US")}.`);    s.message = "ASHENVALE LIVES - Terraform complete.";
  } else {
    s.message = `${c.name} complete - ${c.pay} cr paid.`;
  }
  return s;
}

function payoffFor(c) {
  if (c.id === "seed") {
    return [
      { title: "Biomass +240", text: "Microbes take hold in the Flats" },
      { title: "Water +13", text: "Ice Cap meltwater reaches the Flats" },
      { title: "New zone unlocked", text: "First Grove - River Channels next" },
    ];
  }
  if (c.id === "melt") {
    return [
      { title: "Water +8", text: "Meltwater flowing from the Cap" },
      { title: "Temp +11 C", text: "Thickening air holds the heat" },
      { title: "New zone unlocked", text: "First Grove ready to plant" },
    ];
  }
  if (c.id === "plant") {
    return [
      { title: "Biomass +850", text: "Trees stand on Ashenvale" },
      { title: "Atmos +12", text: "The Grove breathes out oxygen" },
      { title: "New zone unlocked", text: "River Channels - water next" },
    ];
  }
  if (c.id === "river") {
    return [
      { title: "Water +22", text: "Channels flow year-round" },
      { title: "Biomass +760", text: "Banks green from Cap to Grove" },
      { title: "New zone unlocked", text: "Verdant Dome - glass next" },
    ];
  }
  if (c.id === "dome") {
    return [
      { title: "Biomass +1,100", text: "Glass holds a warm spring" },
      { title: "Pop +32", text: "Settlers move under the Dome" },
      { title: "New zone unlocked", text: "Old Crater - colony next" },
    ];
  }
  return [
    { title: "Pop +40", text: "Verdant Colony founded" },
    { title: "Biomass +1,250", text: "Fields feed the colony" },
    { title: "ASHENVALE LIVES", text: "6 of 6 zones green" },
  ];
}

// The one-time Charter seed stock: 100 cr for 10 units of each seed kind.
export function buySeedStock(s) {
  if (s.seedStockBought) {
    s.message = "Charter seed stock already aboard.";
    return s;
  }
  if (s.credits < GAME.seedStockPrice) {
    s.message = "Not enough credits for seed stock.";
    return s;
  }
  s.credits -= GAME.seedStockPrice;
  s.seedStockBought = true;
  for (const [kind, n] of Object.entries(GAME.seedStockBonus)) s.seeds[kind] += n;
  addMinutes(s, GAME.tradeMinutes);
  const { clock } = dayClock(s);
  logLine(s, `T+${clock} - Seed stock bought Day ${dayClock(s).day}: -100 cr.`);
  s.message = "Seed stock aboard: +10 of each seed.";
  return s;
}

// Fit a bought upgrade: Dome Glass Mk II or the Terraform Array.
export function buyUpgrade(s, id) {
  const u = UPGRADES.find((x) => x.id === id);
  if (!u || !u.cost) return s;
  if (s.upgradesOwned.includes(id)) {
    s.message = `${u.name} already fitted.`;
    return s;
  }
  if (s.credits < u.cost) {
    s.message = `Need ${u.cost.toLocaleString("en-US")} cr for ${u.name}.`;
    return s;
  }
  s.credits -= u.cost;
  s.upgradesOwned.push(id);
  if (u.effect) {
    s.temp += u.effect.temp ?? 0;
    s.atmos += u.effect.atmos ?? 0;
    s.power += u.effect.power ?? 0;
  }
  addMinutes(s, GAME.tradeMinutes);
  const { clock } = dayClock(s);
  logLine(s, `T+${clock} - Fitted: ${u.name}. -${u.cost.toLocaleString("en-US")} cr.`);
  s.message = `${u.name} fitted - active now.`;
  return s;
}

// Charter Trade: buy and sell at the fixed Charter rate, one unit at a time.
export function trade(s, id, dir) {
  const item = TRADE.find((x) => x.id === id);
  if (!item) return s;
  if (dir === "buy") {
    if (s.credits < item.price) {
      s.message = `Need ${item.price} cr for ${item.name}.`;
      return s;
    }
    s.credits -= item.price;
    s.tradeStock[id] += 1;
    s.message = `Bought ${item.name} - ${item.price} cr.`;
  } else {
    if (s.tradeStock[id] <= 0) {
      s.message = `No ${item.name} in stock to sell.`;
      return s;
    }
    s.credits += item.price;
    s.tradeStock[id] -= 1;
    s.message = `Sold ${item.name} - ${item.price} cr.`;
  }
  addMinutes(s, GAME.tradeMinutes);
  return s;
}

export { stamp };
