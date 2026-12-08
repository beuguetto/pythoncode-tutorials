// Gera ícones PWA e imagem Open Graph a partir das artes oficiais, apenas redimensionando
// e acrescentando margem na cor de fundo original. As logos não são alteradas.
import sharp from "sharp";

const mono = "public/brand/monograma-ll-rose-gold.jpg";
const logo = "public/brand/logo-makeup-by-livia.jpg";
const black = { r: 0, g: 0, b: 0, alpha: 1 };

async function square(size, paddingRatio, out) {
  const inner = Math.round(size * (1 - paddingRatio * 2));
  const img = await sharp(mono).resize(inner, inner, { fit: "contain", background: black }).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: black } })
    .composite([{ input: img, gravity: "center" }])
    .png()
    .toFile(out);
}

await square(192, 0.08, "public/icons/icon-192.png");
await square(512, 0.08, "public/icons/icon-512.png");
await square(512, 0.2, "public/icons/icon-maskable-512.png");
await square(180, 0.1, "public/icons/apple-touch-icon.png");
await square(48, 0.04, "public/icons/favicon-48.png");

// Open Graph 1200x630: logo completa centralizada sobre a cor da borda da própria arte
const { data } = await sharp(logo).extract({ left: 600, top: 1200, width: 40, height: 40 }).resize(1, 1).raw().toBuffer({ resolveWithObject: true });
const bg = { r: data[0], g: data[1], b: data[2], alpha: 1 };
const lg = await sharp(logo).resize(630, 630).toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 4, background: bg } })
  .composite([{ input: lg, gravity: "center" }])
  .jpeg({ quality: 88 })
  .toFile("public/images/og-makeup-by-livia.jpg");
console.log("ok", bg);
