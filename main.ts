// Entry program for the 3 December 2026 front page (news-image-20261203).
// v2, the evening edition: Huang's Senate admission leads the page,
// Bitcoin closes at $52,000, Brent settles at $92.94.
//
// The entry itself is the finished image, entry.png (1024x1024, 45
// stories, all from Thursday 3 December 2026). This program copies it
// into output/ so the harness can find the deliverable in one place.
import { copyFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "entry.png");

if (!existsSync(src)) {
  throw new Error("entry.png not found next to main.ts");
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
copyFileSync(src, join(outDir, "entry.png"));
const bytes = statSync(join(outDir, "entry.png")).size;
console.log(`entry.png copied to ${join(outDir, "entry.png")} (${bytes} bytes)`);
