/**
 * tools/perbaiki-tunnel.cjs
 * Menghidupkan lagi jalur AI deepseek FasTanggap di laptop:
 *   CodeBuddy (127.0.0.1:8787) -> 9router (localhost:20128) -> abc-tunnel (rac8slv.abc-tunnel.us)
 * Jalankan lewat perbaiki-tunnel.cmd (klik dua kali). Aman dijalankan berulang.
 */
const { spawn } = require("node:child_process");
const net = require("node:net");
const path = require("node:path");
const os = require("node:os");

const FOLDER_CODEBUDDY = path.resolve(__dirname, "..", "..", "codebuddy2api-dist", "codebuddy2api-1.4.5");
const KLIEN_9ROUTER = path.join(
  process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"),
  "npm", "node_modules", "9router", "src", "cli", "api", "client.js"
);
const URL_PUBLIK = "https://rac8slv.abc-tunnel.us/v1/models";

// Selesai tanpa process.exit() mendadak (di Windows bisa memunculkan "Assertion failed" walau sukses).
class Selesai extends Error {}
const keluar = (kode) => { process.exitCode = kode; throw new Selesai(); };
const tidur = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (t) => console.log(`[perbaiki-tunnel] ${t}`);

function portHidup(port) {
  return new Promise((selesai) => {
    const s = net.connect({ host: "127.0.0.1", port }, () => { s.destroy(); selesai(true); });
    s.on("error", () => selesai(false));
    s.setTimeout(2000, () => { s.destroy(); selesai(false); });
  });
}

async function tungguPort(port, detik) {
  for (let i = 0; i < detik; i++) {
    if (await portHidup(port)) return true;
    await tidur(1000);
  }
  return false;
}

function jalankanTerpisah(perintah, cwd) {
  // Membuka jendela baru yang tetap jalan walau jendela ini ditutup.
  spawn("cmd.exe", ["/c", "start", "", ...perintah], { cwd, detached: true, stdio: "ignore", windowsHide: false }).unref();
}

async function cekPublik() {
  try {
    const r = await fetch(URL_PUBLIK, { signal: AbortSignal.timeout(15000) });
    // 401 = tunnel tersambung (hanya butuh key); 530/502 = tunnel putus.
    return r.status;
  } catch {
    return 0;
  }
}

(async () => {
  // 1. CodeBuddy (model cb2/deepseek)
  if (await portHidup(8787)) {
    log("CodeBuddy (port 8787) sudah jalan.");
  } else {
    log("CodeBuddy mati. Menyalakan...");
    jalankanTerpisah([path.join(FOLDER_CODEBUDDY, "start-codebuddy2api.cmd")], FOLDER_CODEBUDDY);
    log((await tungguPort(8787, 60)) ? "CodeBuddy menyala." : "CodeBuddy belum menyala setelah 60 detik. Cek jendela CodeBuddy.");
  }

  // 2. 9router (gateway)
  if (await portHidup(20128)) {
    log("9router (port 20128) sudah jalan.");
  } else {
    log("9router mati. Menyalakan...");
    jalankanTerpisah(["9router", "--tray", "--skip-update"]);
    if (!(await tungguPort(20128, 60))) {
      log("9router belum menyala setelah 60 detik. Buka 9router manual lalu jalankan skrip ini lagi.");
      keluar(1);
    }
    log("9router menyala.");
  }

  // 3. Tunnel abc lewat API 9router (dicoba sampai 3 kali)
  const api = require(KLIEN_9ROUTER);
  const status = async () => ((await api.getTunnelStatus().catch(() => null))?.data?.tunnel) || {};
  for (let percobaan = 1; percobaan <= 3; percobaan++) {
    const st = await status();
    const publik = await cekPublik();
    if (publik === 401 || publik === 200) {
      log(`BERES. Tunnel tersambung di ${st.publicUrl || "https://rac8slv.abc-tunnel.us"}. Chatbot FasTanggap bisa pakai deepseek lagi.`);
      keluar(0);
    }
    log(`Percobaan ${percobaan}/3: tunnel putus (running=${Boolean(st.running)}, status publik ${publik || "tidak terjangkau"}). Menyalakan ulang...`);
    await api.disableTunnel().catch(() => {});
    await tidur(3000);
    // enableTunnel sering kena "Request timeout" padahal tetap jalan di belakang, jadi hasilnya cukup dicek lewat status publik.
    await api.enableTunnel().catch(() => {});
    for (let i = 0; i < 18; i++) {
      await tidur(5000);
      const s = await cekPublik();
      if (s === 401 || s === 200) break;
      if (i % 3 === 2) log(`  menunggu tunnel... (${(i + 1) * 5} detik)`);
    }
  }
  const akhir = await cekPublik();
  if (akhir === 401 || akhir === 200) {
    log("BERES. Tunnel tersambung di https://rac8slv.abc-tunnel.us.");
    keluar(0);
  }
  log("GAGAL: tunnel belum tersambung setelah 3 kali coba.");
  log("Coba: klik kanan ikon 9router di tray -> buka dashboard -> Settings -> matikan lalu nyalakan Tunnel.");
  log("Kalau masih gagal, tutup 9router dari tray, buka lagi, lalu jalankan skrip ini sekali lagi.");
  keluar(1);
})().catch((e) => {
  if (e instanceof Selesai) return;
  log(`Galat: ${e.message}`);
  process.exitCode = 1;
});
