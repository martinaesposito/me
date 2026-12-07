#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────
// Ottimizza tutti i media dentro assets/<progetto>/ per il web.
//
//   .jpg .jpeg .png  →  .webp (max 2560px sul lato lungo), l'originale viene eliminato
//   .mov .m4v        →  .mp4 H.264 (max 1920px di larghezza), l'originale viene eliminato
//   .mp4             →  ricompresso solo se diventa almeno il 15% più leggero
//   ogni video       →  poster <nome>_poster.webp se non esiste già
//
// I video già processati sono segnati in assets/.media-manifest.json,
// così non vengono ricompressi a ogni esecuzione.
//
// Gira in automatico su GitHub (vedi .github/workflows/optimize-media.yml).
// Opzioni: --dry (mostra solo cosa farebbe), --keep (non elimina gli originali)
// ─────────────────────────────────────────────────────────────

import { readdir, stat, unlink, rename, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const ASSETS = path.join(ROOT, "assets");
const MANIFEST = path.join(ASSETS, ".media-manifest.json");

const DRY = process.argv.includes("--dry");
const KEEP = process.argv.includes("--keep");

// impostazioni
const IMAGE_MAX = 3200; // px sul lato lungo
const AVIF_QUALITY = 80; // 0–100: più alto = più qualità e file più pesanti
const VIDEO_MAX_WIDTH = 1920;
const VIDEO_CRF = 24; // più alto = più leggero (23–28 è un buon range)
const MIN_SAVING = 0.15; // ricomprimi un .mp4 solo se risparmi almeno il 15%

const IMAGE_IN = [".jpg", ".jpeg", ".png"];
const VIDEO_IN = [".mp4", ".mov", ".m4v"];

let ffmpegPath = process.env.FFMPEG_PATH;
if (!ffmpegPath) {
  try {
    ffmpegPath = (await import("ffmpeg-static")).default;
  } catch {
    ffmpegPath = "ffmpeg";
  }
}

const rel = (p) => path.relative(ROOT, p);
const mb = (bytes) => (bytes / 1024 / 1024).toFixed(1) + " MB";

async function sha1(file) {
  return createHash("sha1").update(await readFile(file)).digest("hex");
}

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    p.stderr.on("data", (d) => (err += d));
    p.on("error", reject);
    p.on("close", (code) => (code === 0 ? resolve() : reject(new Error(err.slice(-800)))));
  });
}

async function listProjectFiles() {
  const out = [];
  for (const dir of await readdir(ASSETS, { withFileTypes: true })) {
    if (!dir.isDirectory() || dir.name.startsWith(".") || dir.name.startsWith("_")) continue;
    const walk = async (d) => {
      for (const f of await readdir(d, { withFileTypes: true })) {
        const full = path.join(d, f.name);
        if (f.isDirectory()) await walk(full);
        else out.push(full);
      }
    };
    await walk(path.join(ASSETS, dir.name));
  }
  return out;
}

async function optimizeImage(file) {
  const target = file.replace(/\.(jpe?g|png)$/i, ".avif");
  if (existsSync(target) && target !== file) {
    console.log(`  ⚠︎ ${rel(target)} esiste già, salto ${rel(file)}`);
    return;
  }
  const before = (await stat(file)).size;
  if (DRY) return console.log(`  [dry] ${rel(file)} → ${path.basename(target)}`);

  await sharp(file)
    .rotate() // rispetta l'orientamento EXIF delle foto
    .resize({ width: IMAGE_MAX, height: IMAGE_MAX, fit: "inside", withoutEnlargement: true })
    .avif({ quality: AVIF_QUALITY, effort: 5 })
    .toFile(target);

  const after = (await stat(target)).size;
  if (!KEEP) await unlink(file);
  console.log(`  🖼  ${rel(file)} → ${path.basename(target)}  (${mb(before)} → ${mb(after)})`);
}

async function makePoster(video) {
  const poster = video.replace(/\.(mp4|mov|m4v)$/i, "_poster.webp");
  if (existsSync(poster)) return;
  if (DRY) return console.log(`  [dry] poster ${path.basename(poster)}`);
  const tmp = poster.replace(/\.webp$/, ".tmp.png");
  try {
    await run(ffmpegPath, ["-y", "-ss", "1", "-i", video, "-frames:v", "1", tmp]);
  } catch {
    await run(ffmpegPath, ["-y", "-i", video, "-frames:v", "1", tmp]); // video più corto di 1s
  }
  await sharp(tmp)
    .resize({ width: VIDEO_MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: 75 })
    .toFile(poster);
  await unlink(tmp);
  console.log(`  🎞  poster ${rel(poster)}`);
}

async function optimizeVideo(file, manifest) {
  const ext = path.extname(file).toLowerCase();
  const target = file.slice(0, -ext.length) + ".mp4";
  const key = rel(target);

  // già processato e non modificato
  if (ext === ".mp4" && manifest[key] && manifest[key] === (await sha1(file))) {
    await makePoster(file);
    return;
  }
  if (ext !== ".mp4" && existsSync(target)) {
    console.log(`  ⚠︎ ${rel(target)} esiste già, salto ${rel(file)}`);
    return;
  }

  const before = (await stat(file)).size;
  if (DRY) return console.log(`  [dry] ${rel(file)} → ${path.basename(target)}`);

  const tmp = target.replace(/\.mp4$/, ".tmp.mp4");
  await run(ffmpegPath, [
    "-y", "-i", file,
    "-map", "0:v:0", "-map", "0:a:0?",
    "-vf", `scale='min(${VIDEO_MAX_WIDTH},iw)':-2`,
    "-c:v", "libx264", "-preset", "medium", "-crf", String(VIDEO_CRF),
    "-pix_fmt", "yuv420p", "-profile:v", "high",
    "-c:a", "aac", "-b:a", "128k",
    "-movflags", "+faststart",
    tmp,
  ]);
  const after = (await stat(tmp)).size;

  if (ext === ".mp4" && after > before * (1 - MIN_SAVING)) {
    // il file era già ben compresso: tengo l'originale
    await unlink(tmp);
    console.log(`  ✓  ${rel(file)} già ottimizzato (${mb(before)})`);
  } else {
    if (ext !== ".mp4" && !KEEP) await unlink(file);
    await rename(tmp, target);
    console.log(`  🎬 ${rel(file)} → ${path.basename(target)}  (${mb(before)} → ${mb(after)})`);
  }

  manifest[key] = await sha1(target);
  await makePoster(target);
}

// ─────────────────────────────────────────────────────────────

const manifest = existsSync(MANIFEST) ? JSON.parse(await readFile(MANIFEST, "utf8")) : {};
const files = await listProjectFiles();

console.log(`Ottimizzazione media in ${rel(ASSETS)}/ …`);
for (const file of files) {
  const ext = path.extname(file).toLowerCase();
  if (file.includes(".tmp.")) continue;
  try {
    if (IMAGE_IN.includes(ext)) await optimizeImage(file);
    else if (VIDEO_IN.includes(ext)) await optimizeVideo(file, manifest);
  } catch (e) {
    // un file problematico non blocca gli altri: lo segnala e va avanti
    console.log(`  ✗ errore su ${rel(file)}:\n${e.message}`);
    console.log(`::warning file=${rel(file)}::Non ottimizzato, è rimasto l'originale`);
  }
}

// pulisce il manifest dai file che non esistono più
for (const file of await listProjectFiles()) {
  if (file.includes(".tmp.")) await unlink(file);
}
for (const key of Object.keys(manifest)) {
  if (!existsSync(path.join(ROOT, key))) delete manifest[key];
}
if (!DRY) {
  const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(MANIFEST, JSON.stringify(sorted, null, 2) + "\n");
}
console.log("Fatto.");
