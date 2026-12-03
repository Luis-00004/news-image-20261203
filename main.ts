// main.ts — pengirim entri "Thursday 3 December 2026" untuk bounty
// make.fun news-image-20261203.
//
// Tugas file ini kecil dan disengaja: ia hanya menyalin entry.png
// (gambar koran satu halaman yang sudah jadi) ke folder output yang
// diminta make.fun, sambil memastikan berkasnya memang PNG yang utuh
// dan ukurannya masih di bawah batas 1 MiB.
//
// Menjalankan:
//   MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
//
// Tanpa variabel lingkungan, hasil ditulis ke /output.

import { copyFile, mkdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";

// Delapan byte pembuka setiap berkas PNG yang sah.
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

// Batas ukuran entri menurut aturan bounty: 1 MiB.
const MAX_BYTES = 1_048_576;

const SOURCE_NAME = "entry.png";

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

async function main(): Promise<void> {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const sourcePath = join(import.meta.dirname, SOURCE_NAME);
  const targetPath = join(outDir, SOURCE_NAME);

  let info;
  try {
    info = await stat(sourcePath);
  } catch {
    fail(`tidak menemukan ${SOURCE_NAME} di ${import.meta.dirname}`);
  }

  if (!info.isFile()) {
    fail(`${SOURCE_NAME} bukan berkas biasa — tidak bisa disalin`);
  }

  if (info.size > MAX_BYTES) {
    fail(
      `${SOURCE_NAME} berukuran ${info.size} byte, melewati batas ${MAX_BYTES} byte`,
    );
  }

  const head = await readFile(sourcePath).then((buf) => buf.subarray(0, 8));
  if (!head.equals(PNG_SIGNATURE)) {
    fail(`${SOURCE_NAME} bukan PNG: delapan byte pertamanya tidak cocok`);
  }

  // IHDR dimulai tepat setelah signature: 4 byte panjang + 4 byte nama
  // chunk, lalu lebar dan tinggi masing-masing 4 byte big-endian.
  const header = await readFile(sourcePath).then((buf) => buf.subarray(0, 33));
  if (header.length < 33 || header.toString("ascii", 12, 16) !== "IHDR") {
    fail(`${SOURCE_NAME} tidak punya chunk IHDR — berkas PNG rusak`);
  }
  const width = header.readUInt32BE(16);
  const height = header.readUInt32BE(20);
  if (width !== 1024 || height !== 1024) {
    fail(
      `${SOURCE_NAME} berdimensi ${width}x${height}, bukan 1024x1024 yang diminta bounty`,
    );
  }

  await mkdir(outDir, { recursive: true });
  await copyFile(sourcePath, targetPath);

  console.log(`disalin: ${sourcePath} -> ${targetPath}`);
  console.log(`ukuran: ${info.size} byte (batas ${MAX_BYTES} byte)`);
  console.log(`dimensi: ${width}x${height} px`);
  console.log("PNG terverifikasi: magic header cocok, ukuran dalam batas.");
}

main().catch((err: unknown) => {
  fail(err instanceof Error ? err.message : String(err));
});
