// Remove o fundo preto das artes oficiais do monograma (sem redesenhar):
// alfa = luminância máxima do pixel; cor = cor original "des-pré-multiplicada".
// Sobre fundo preto o resultado é idêntico ao original.
import sharp from "sharp";

for (const name of ["monograma-ll-rose-gold", "monograma-ll-bordo"]) {
  const { data, info } = await sharp(`public/brand/${name}.jpg`).raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const a = Math.max(r, g, b);
    const k = a > 8 ? 255 / a : 0;
    out[j] = Math.min(255, Math.round(r * k));
    out[j + 1] = Math.min(255, Math.round(g * k));
    out[j + 2] = Math.min(255, Math.round(b * k));
    out[j + 3] = a <= 8 ? 0 : a;
  }
  await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).trim({ threshold: 1 }).resize({ width: 640 }).png({ compressionLevel: 9 }).toFile(`public/brand/${name}.png`);
  console.log(name, "ok");
}
