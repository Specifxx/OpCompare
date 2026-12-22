// Draws src/app/opengraph-image.png: the picture Reddit, Discord, X and WhatsApp show for a link to the home page, a market's home and
// every page without a picture of its own. It is a FILE (DECISIONS 2026-10-16: nothing is drawn on a visit), so it carries real cards and
// no price. Until 2026-12-23 it was the data-free fallback, an empty table. Run it where TCGplayer's photos can be reached:
//   npx tsx scripts/draw-home-picture.tsx
// and look at the picture before committing it.
import { writeFile } from "node:fs/promises";
import path from "node:path";
import React from "react";
import sharp from "sharp";
import { cardImage } from "../src/lib/images";
import { ogArt } from "../src/lib/og/art";
import { loadOgFonts } from "../src/lib/og/fonts";
import { OG_SIZE } from "../src/lib/og/theme";

/** Left to right: characters everyone knows, from the top of the price guide, in five different colours. TCGplayer's product ids. */
const CARDS = [
  { id: 587966, card: "Nami OP01-016 (Manga)" },
  { id: 541660, card: "Roronoa Zoro OP06-118 (Manga)" },
  { id: 657402, card: "Monkey.D.Luffy OP13-118 (Super Alternate Art)" },
  { id: 657442, card: "Shanks OP09-004 (SP, Gold)" },
  { id: 527019, card: "Trafalgar Law OP05-069 (Manga)" },
];

const OUT = process.env.OUT ?? path.join(process.cwd(), "src", "app", "opengraph-image.png");

async function main() {
  // tsx compiles JSX in the classic runtime; Next uses the automatic one.
  (globalThis as unknown as { React: typeof React }).React = React;
  const { HomeImage } = await import("../src/lib/og/compose");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { ImageResponse } = require("next/dist/compiled/@vercel/og/index.node.js");
  const arts = await Promise.all(
    CARDS.map(async (c) => {
      const art = await ogArt(cardImage.tile(c.id));
      if (!art) throw new Error(`no photo for ${c.card} (${c.id}): the file is left as it was`);
      return art;
    }),
  );
  const res = new ImageResponse(React.createElement(HomeImage, { arts }), { ...OG_SIZE, fonts: await loadOgFonts() });
  // A 256-colour PNG: a third of the size, and WhatsApp shows no picture over 600 KB.
  const png = await sharp(Buffer.from(await res.arrayBuffer())).png({ palette: true, quality: 95, effort: 10, dither: 1 }).toBuffer();
  await writeFile(OUT, png);
  console.log(`${OUT}: ${Math.round(png.length / 1024)} KB`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
