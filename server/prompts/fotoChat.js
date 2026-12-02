/**
 * prompts/fotoChat.js
 * Foto yang dilampirkan pengguna di chat TanggapAI: validasi data URL dan instruksi analisis.
 */

// Foto sudah diperkecil di klien (web/Android) sebelum dikirim; ini batas pengaman saja.
export const MAKS_PANJANG_FOTO = 2_000_000; // karakter base64 (~1,5 MB gambar)
const POLA_FOTO = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=\s]+$/;

/**
 * @param {unknown} image
 * @returns {{ foto: string|null, galat: { code: string, message: string }|null }}
 */
export function periksaFotoChat(image) {
  if (image === undefined || image === null || image === "") return { foto: null, galat: null };
  if (typeof image !== "string" || !POLA_FOTO.test(image.slice(0, 64)) ) {
    return { foto: null, galat: { code: "INVALID_IMAGE", message: "Foto harus berupa gambar JPG, PNG, atau WEBP." } };
  }
  if (image.length > MAKS_PANJANG_FOTO) {
    return { foto: null, galat: { code: "IMAGE_TOO_LARGE", message: "Foto terlalu besar. Coba pilih foto lain." } };
  }
  return { foto: image, galat: null };
}

export const PROMPT_ANALISIS_FOTO = `FOTO DARI PENGGUNA:
Pengguna melampirkan sebuah foto. Lihat fotonya dengan teliti, lalu:
1. Jelaskan singkat apa yang terlihat (benda apa dan di mana kira-kira).
2. Kalau tampak kerusakan fasilitas sekolah, sebutkan kerusakannya, kategori fasilitas yang paling cocok, dan perkiraan tingkat keparahan (ringan / sedang / berat) beserta alasannya.
3. Kalau ada bahaya (kabel terkelupas, kaca pecah, air menggenang dekat listrik), beri satu saran keselamatan singkat.
4. Kalau foto bukan tentang fasilitas sekolah atau tidak jelas, katakan dengan sopan dan minta foto yang lebih jelas.
Jangan mengarang detail yang tidak terlihat di foto. Jangan menebak identitas orang yang ada di foto.`;
