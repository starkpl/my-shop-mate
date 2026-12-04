// Renders the PWA icons in public/ from public/favicon.svg, with the headless Chromium that the
// layout tests already use (no image library needed). Run `npm run icons` after changing the SVG,
// then commit the PNGs.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const svg = await readFile(new URL('../public/favicon.svg', import.meta.url), 'utf8');
const svgUrl = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

// The dark theme's --color-bg. Maskable and Apple icons must be opaque squares: the platform cuts
// its own shape (circle, squircle) out of them, so the tile's rounded corners are filled in.
const background = '#121413';

const icons = [
  { file: 'pwa-192x192.png', size: 192, opaque: false },
  { file: 'pwa-512x512.png', size: 512, opaque: false },
  { file: 'maskable-icon-512x512.png', size: 512, opaque: true },
  { file: 'apple-touch-icon-180x180.png', size: 180, opaque: true },
];

const browser = await chromium.launch();
try {
  for (const { file, size, opaque } of icons) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(
      `<body style="margin:0;background:${opaque ? background : 'transparent'}">` +
        `<img src="${svgUrl}" width="${size}" height="${size}" style="display:block"></body>`,
    );
    // Fails loudly if the SVG is invalid, instead of saving a broken-image placeholder.
    await page.locator('img').evaluate((img) => img.decode());
    await page.screenshot({
      path: fileURLToPath(new URL(`../public/${file}`, import.meta.url)),
      omitBackground: !opaque,
    });
    await page.close();
    console.log(`public/${file}`);
  }
} finally {
  await browser.close();
}
