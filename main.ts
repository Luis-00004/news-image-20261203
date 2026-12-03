// Program kecil untuk menyalin entry.png ke direktori keluaran.
// Dijalankan oleh kit make.fun: MAKEFUN_OUTPUT_DIR menentukan tujuan,
// bawaan /output. Sebelum menyalin, berkas diverifikasi:
//  - ada dan merupakan berkas biasa
//  - ukuran tidak lebih dari 1.048.576 byte (1 MiB)
//  - 8 byte pertama adalah tanda tangan PNG
//  - chunk IHDR menyatakan 1024x1024
// Kegagalan apa pun mencetak pesan ke stderr dan keluar dengan kode 1.

import { copyFile, mkdir, stat } from "node:fs/promises";
import path from "node:path";

const NAMA_BERKAS = "entry.png";
const UKURAN_MAKS = 1_048_576;
const LEBAR_DIINGINKAN = 1024;
const TINGGI_DIINGINKAN = 1024;

// Tanda tangan PNG: 0x89 0x50 0x4E 0x47 0x0D 0x0A 0x1A 0x0A
const TANDA_TANGAN_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

function gagal(pesan: string): never {
  console.error(`error: ${pesan}`);
  process.exit(1);
}

async function main(): Promise<void> {
  const dirSumber = import.meta.dirname;
  const sumber = path.join(dirSumber, NAMA_BERKAS);

  const dirKeluaran =
    process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const tujuan = path.join(dirKeluaran, NAMA_BERKAS);

  // 1. Berkas harus ada dan merupakan berkas biasa.
  let info: Awaited<ReturnType<typeof stat>>;
  try {
    info = await stat(sumber);
  } catch {
    gagal(`berkas tidak ditemukan: ${sumber}`);
  }
  if (!info.isFile()) {
    gagal(`bukan berkas biasa: ${sumber}`);
  }

  // 2. Ukuran tidak boleh melebihi 1 MiB.
  if (info.size > UKURAN_MAKS) {
    gagal(
      `ukuran ${info.size} byte melebihi batas ${UKURAN_MAKS} byte`,
    );
  }

  // 3. Baca 33 byte pertama: tanda tangan (8) + panjang IHDR (4)
  //    + jenis chunk "IHDR" (4) + lebar (4) + tinggi (4) + data lain.
  const { open } = await import("node:fs/promises");
  const pegangan = await open(sumber, "r");
  try {
    const kepala = Buffer.alloc(33);
    const { bytesRead } = await pegangan.read(kepala, 0, 33, 0);
    if (bytesRead < 33) {
      gagal(`berkas terlalu pendek (${bytesRead} byte terbaca)`);
    }

    // 4. Periksa tanda tangan PNG.
    if (!kepala.subarray(0, 8).equals(TANDA_TANGAN_PNG)) {
      gagal("tanda tangan PNG tidak cocok");
    }

    // 5. Periksa chunk pertama adalah IHDR dan dimensinya 1024x1024.
    const jenisChunk = kepala.subarray(12, 16).toString("ascii");
    if (jenisChunk !== "IHDR") {
      gagal(`chunk pertama bukan IHDR, melainkan ${jenisChunk}`);
    }
    const lebar = kepala.readUInt32BE(16);
    const tinggi = kepala.readUInt32BE(20);
    if (lebar !== LEBAR_DIINGINKAN || tinggi !== TINGGI_DIINGINKAN) {
      gagal(
        `dimensi ${lebar}x${tinggi}, diharapkan ` +
          `${LEBAR_DIINGINKAN}x${TINGGI_DIINGINKAN}`,
      );
    }

    // Semua pemeriksaan lolos — salin berkasnya.
    await mkdir(dirKeluaran, { recursive: true });
    await copyFile(sumber, tujuan);

    console.log(`disalin ke: ${tujuan}`);
    console.log(`ukuran: ${info.size} byte`);
    console.log(`dimensi: ${lebar}x${tinggi}`);
    console.log("entry.png terverifikasi dan disalin.");
  } finally {
    await pegangan.close();
  }
}

await main();
