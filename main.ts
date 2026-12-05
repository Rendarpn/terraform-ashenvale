// TERRAFORM hands itself in: the game is this directory's game/ folder,
// plain static files a desktop browser loads offline (game/index.html and
// its ES modules, no library and no network request), and this program
// copies game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library.
//
// TERRAFORM is a space exploration game: land the seed-ship SS Verdant on
// the dead world Ashenvale, scan its six surface zones, work six Charter
// contracts, fit terraform tech, trade at the Dome, and turn the red desert
// green inside a 30-day window. The run ends on a results screen with the
// score, the rank and the telemetry of the whole transformation.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";
import type { DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(listRefusals(out));
  process.exitCode = 1;
}

// A short list of every cap this entry breaks, so a refused run says why
// in one place instead of stopping at buildDossier's first refusal.
function listRefusals(dir: string): string {
  const lines: string[] = [];
  const n = (v: number): string => v.toLocaleString("en-US");
  const gameDir = join(dir, "game");
  let files = 0;
  let bytes = 0;
  const walk = (d: string): void => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      files += 1;
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else bytes += statSync(p).size;
    }
  };
  try {
    walk(gameDir);
  } catch {
    lines.push("dossier: game/ cannot be read");
  }
  if (files > 993) lines.push(`dossier cap: game/ has ${n(files)} files and directories (max 993)`);
  if (bytes > 50331648) lines.push(`dossier cap: game/ files come to ${n(bytes)} bytes (max 50,331,648)`);
  if (!existsSync(join(gameDir, "index.html"))) lines.push("dossier: game/index.html is missing");
  const shotsDir = join(dir, "screenshots");
  let shots: string[] = [];
  try {
    shots = readdirSync(shotsDir).filter((f) => !f.startsWith(".")).sort();
  } catch {
    lines.push("dossier: screenshots/ cannot be read");
  }
  if (shots.length === 0) lines.push("dossier: screenshots/ holds no image");
  if (shots.length > 4) lines.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
  for (const name of shots) {
    const size = statSync(join(shotsDir, name)).size;
    if (size > 262144) lines.push(`dossier cap: screenshots/${name} is ${n(size)} bytes (max 262,144)`);
  }
  return lines.length === 0 ? "(no local refusal found; see buildDossier's message above)" : lines.join("\n");
}
