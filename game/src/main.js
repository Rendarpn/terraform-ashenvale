// The bootstrap of TERRAFORM: build the state, draw the screen, and wire
// every click and key to one action. One delegated listener handles the
// whole screen, so re-rendering never drops a button.
import { buySeedStock, buyUpgrade, chooseRoute, scanZone, trade, workContract } from "./actions.js";
import { render, sceneFor } from "./render.js";
import { markShotReady, stateForQuery } from "./shots.js";
import { freshState } from "./state.js";

const app = document.getElementById("app");
const stage = document.getElementById("stage");

let state = stateForQuery(window.location.search) ?? freshState();

function draw() {
  stage.style.backgroundImage = `url("./assets/${sceneFor(state)}")`;
  app.innerHTML = render(state);
}

function act(fn) {
  fn(state);
  draw();
}

app.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const action = el.dataset.action;
  if (action === "select-zone") {
    state.selectedZone = el.dataset.zone;
    draw();
  } else if (action === "scan") {
    act((s) => scanZone(s, el.dataset.zone));
  } else if (action === "work") {
    act((s) => workContract(s));
  } else if (action === "buy-seedstock") {
    act((s) => buySeedStock(s));
  } else if (action === "buy-upgrade") {
    act((s) => buyUpgrade(s, el.dataset.id));
  } else if (action === "route") {
    act((s) => chooseRoute(s, el.dataset.route));
  } else if (action === "trade-buy") {
    act((s) => trade(s, el.dataset.id, "buy"));
  } else if (action === "trade-sell") {
    act((s) => trade(s, el.dataset.id, "sell"));
  } else if (action === "view") {
    state.view = el.dataset.view;
    draw();
  } else if (action === "restart") {
    state = freshState();
    draw();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key >= "1" && e.key <= "6") {
    const zones = ["ice", "grove", "river", "dome", "crater", "flats"];
    state.selectedZone = zones[Number(e.key) - 1];
    draw();
  } else if (e.key === "s" || e.key === "S") {
    act((s) => scanZone(s, s.selectedZone));
  } else if (e.key === "Enter") {
    act((s) => workContract(s));
  } else if (e.key === "t" || e.key === "T") {
    state.view = state.view === "tech" ? "surface" : "tech";
    draw();
  } else if (e.key === "l" || e.key === "L") {
    if (state.view === "orbit") act((s) => chooseRoute(s, "land"));
  } else if (e.key === "o" || e.key === "O") {
    if (state.view === "orbit") act((s) => chooseRoute(s, "scan"));
  } else if (e.key === "c" || e.key === "C") {
    state.view = "surface";
    draw();
  } else if (e.key === "m" || e.key === "M") {
    state.view = "surface";
    draw();
  }
});

draw();

// The scene picture is the slowest thing on the screen: wait for it before
// telling a capture script the shot is ready.
const img = new Image();
img.onload = () => markShotReady();
img.onerror = () => markShotReady();
img.src = `./assets/${sceneFor(state)}`;
setTimeout(markShotReady, 1500);
