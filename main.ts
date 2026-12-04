// Astra Cartographer — the entrypoint that hands the game in.
// The game itself is plain static files in game/ (an index page and ES modules,
// no build step, no network): this program copies game/ and screenshots/ into
// the output directory and writes dossier.json there with the vendored make.fun
// library, so the judge can read the entry. Run it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// and serve the game itself with `node serve.ts` (http://localhost:8080).
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from "./vendor/makefun-game.ts";

const entryDir = fileURLToPath(new URL("./", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The scorer's caps: text_max_bytes shapes the dossier; the rest refuse an
// entry the scorer would refuse (too many or too heavy screenshots, too many
// files or bytes under game/, a path under game/ over the limit).
const caps: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1000,
};

fs.mkdirSync(outDir, { recursive: true });
fs.cpSync(path.join(entryDir, "game"), path.join(outDir, "game"), { recursive: true });
fs.mkdirSync(path.join(outDir, "screenshots"), { recursive: true });
if (fs.existsSync(path.join(entryDir, "screenshots"))) {
  fs.cpSync(path.join(entryDir, "screenshots"), path.join(outDir, "screenshots"), { recursive: true });
}

try {
  const text = buildDossier(outDir, caps);
  fs.writeFileSync(path.join(outDir, "dossier.json"), text);
  console.log(`dossier.json written (${Buffer.byteLength(text)} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalText(outDir, "game", caps, err));
  process.exitCode = 1;
}

// ---- refusal report: what buildDossier would refuse, all of it at once ----

/** A number with thousands separators (en-US), for the report. */
function fmt(n: number): string {
  return n.toLocaleString("en-US");
}

/** One cap value for a tree root ("game" or "app") and a kind. */
function limitFor(caps: DossierCaps, root: "game" | "app", kind: "max_files" | "max_bytes" | "path_max_bytes"): number | undefined {
  return (caps as unknown as Record<string, number | undefined>)[`${root}_${kind}`];
}

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line each.
 * buildDossier itself stops at the first refusal; this walks the same trees and
 * collects them all, so one run shows everything to fix. It only reads directory
 * listings and each screenshot's first 8 bytes.
 */
function collectRefusals(dir: string, root: "game" | "app", caps: DossierCaps): string[] {
  const problems: string[] = [];
  const isDir = (p: string): boolean => {
    try {
      return fs.lstatSync(p).isDirectory();
    } catch {
      return false;
    }
  };
  const readDir = (p: string, shown: string) => {
    try {
      return fs.readdirSync(p, { withFileTypes: true });
    } catch {
      problems.push(`dossier: ${shown} cannot be read`);
      return [];
    }
  };

  // The tree under root/: every file, directory and link is an entry, and the
  // files' sizes are summed. Walked depth-first, in listing order.
  const treeDir = path.join(dir, root);
  const maxEntries = limitFor(caps, root, "max_files") ?? Infinity;
  const maxTreeBytes = limitFor(caps, root, "max_bytes") ?? Infinity;
  const maxPathBytes = limitFor(caps, root, "path_max_bytes") ?? GAME_PATH_MAX_BYTES;
  if (!isDir(treeDir)) {
    problems.push(`dossier: ${root}/ is missing or not a directory (it holds the static files, with index.html at its root)`);
  } else {
    const files: { path: string; bytes: number }[] = [];
    const dirs: string[] = [];
    const overlong: string[] = [];
    const perTop = new Map<string, number>();
    let entries = 0;
    const walk = (rel: string): void => {
      for (const e of readDir(rel === "" ? treeDir : path.join(treeDir, rel), rel === "" ? `${root}/` : `${root}/${rel}/`)) {
        const p = rel === "" ? e.name : `${rel}/${e.name}`;
        const pb = Buffer.byteLength(p);
        if (pb > maxPathBytes) overlong.push(`dossier cap: path ${root}/${p} runs ${fmt(pb)} bytes, over the ${fmt(maxPathBytes)}-byte limit`);
        entries += 1;
        if (rel !== "") {
          const top = p.split("/")[0]!;
          perTop.set(top, (perTop.get(top) ?? 0) + 1);
        }
        const st = fs.lstatSync(path.join(treeDir, p));
        if (st.isDirectory()) {
          dirs.push(p);
          walk(p);
        } else if (st.isFile()) files.push({ path: p, bytes: st.size });
        else problems.push(`dossier: ${root}/${p} is a symbolic link or special file (${root}/ holds plain files and directories only)`);
      }
    };
    walk("");
    problems.push(...overlong.slice(0, 5));
    if (overlong.length > 5) problems.push(`dossier cap: ... and ${fmt(overlong.length - 5)} more paths under ${root}/ over ${fmt(maxPathBytes)} bytes`);
    if (entries > maxEntries) {
      const biggest = [...perTop].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([top, count]) => `${root}/${top}/ (${fmt(count)})`);
      problems.push(`dossier cap: ${root}/ has ${fmt(entries)} files and directories (max ${fmt(maxEntries)})${biggest.length > 0 ? `; the most in ${biggest.join(", ")}` : ""}`);
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > maxTreeBytes) {
      const largest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((f) => `${root}/${f.path} (${fmt(f.bytes)} bytes)`);
      problems.push(`dossier cap: ${root}/'s files come to ${fmt(total)} bytes (max ${fmt(maxTreeBytes)}); the largest: ${largest.join(", ")}`);
    }
    const index = files.find((f) => f.path === "index.html");
    if (dirs.includes("index.html")) problems.push(`dossier: ${root}/index.html is a directory, not the page`);
    else if (index === undefined) problems.push(`dossier: ${root}/index.html is missing (the page a browser opens, at ${root}/'s root)`);
    else if (index.bytes > INDEX_HTML_MAX_BYTES) problems.push(`dossier cap: ${root}/index.html is ${fmt(index.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }

  // screenshots/: its plain files whose names do not start with ".", in name order.
  const shotsDir = path.join(dir, "screenshots");
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    problems.push("dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)");
  } else {
    const shots = readDir(shotsDir, "screenshots/")
      .filter((e) => e.isFile() && !e.name.startsWith("."))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push("dossier: screenshots/ holds no image (the first by name is the cover)");
    if (shots.length > maxShots) problems.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(maxShots)}): ${shots.join(", ")}`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const p = path.join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      const bytes = fs.lstatSync(p).size;
      if (bytes > maxShotBytes) problems.push(`dossier cap: screenshots/${name} is ${fmt(bytes)} bytes (max ${fmt(maxShotBytes)})`);
      const head = Buffer.alloc(8);
      const fd = fs.openSync(p, "r");
      try {
        fs.readSync(fd, head, 0, 8, 0);
      } finally {
        fs.closeSync(fd);
      }
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`);
      }
    }
  }
  return problems;
}

/** What main.ts prints on stderr when buildDossier refuses: every refusal found, then buildDossier's own words. */
function refusalText(dir: string, root: "game" | "app", caps: DossierCaps, err: Error): string {
  let problems: string[] = [];
  try {
    problems = collectRefusals(dir, root, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still name what it refused.
  }
  if (problems.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${problems.length === 1 ? "1 reason" : `${problems.length} reasons`}):`,
    ...problems.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join("\n");
}
