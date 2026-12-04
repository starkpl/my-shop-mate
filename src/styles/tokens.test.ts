import { describe, expect, it } from 'vitest';
import designMd from '../../docs/design.md?raw';
import indexHtml from '../../index.html?raw';
import faviconSvg from '../../public/favicon.svg?raw';
import generateIconsScript from '../../scripts/generate-icons.mjs?raw';
import { themeColors } from '../data/theme';
import viteConfig from '../../vite.config.ts?raw';
import tokensCssRaw from './tokens.css?raw';

// Normalise line endings so the multi-line selector below also matches on a CRLF checkout.
const tokensCss = tokensCssRaw.replace(/\r\n/g, '\n');

type TokenValues = Record<string, string>;

/** Reads the "Design tokens" table rows: | `--color-x` | `#dark` | `#light` | use | */
function tokensFromDesignDoc(markdown: string) {
  const dark: TokenValues = {};
  const light: TokenValues = {};
  const row = /^\|\s*`(--color-[a-z-]+)`\s*\|\s*`(#[0-9a-f]{6})`\s*\|\s*`(#[0-9a-f]{6})`\s*\|/gim;
  for (const [, name, darkValue, lightValue] of markdown.matchAll(row)) {
    if (name && darkValue && lightValue) {
      dark[name] = darkValue.toLowerCase();
      light[name] = lightValue.toLowerCase();
    }
  }
  return { dark, light };
}

/** Reads the `--color-*` declarations inside the CSS block that starts with `selector {`. */
function colorTokensInBlock(css: string, selector: string): TokenValues {
  const start = css.indexOf(`${selector} {`);
  if (start === -1) throw new Error(`Selector not found in tokens.css: ${selector}`);
  const block = css.slice(start, css.indexOf('}', start));
  const values: TokenValues = {};
  for (const [, name, value] of block.matchAll(/(--color-[a-z-]+):\s*([^;]+);/g)) {
    if (name && value) values[name] = value.trim().toLowerCase();
  }
  return values;
}

describe('tokens.css', () => {
  const expected = tokensFromDesignDoc(designMd);

  it('finds the token table in design.md', () => {
    expect(Object.keys(expected.dark).length).toBeGreaterThan(0);
  });

  it('has exactly the dark token values from design.md, as the default theme', () => {
    expect(colorTokensInBlock(tokensCss, ":root,\n[data-theme='dark']")).toEqual(expected.dark);
  });

  it('has exactly the light token values from design.md', () => {
    expect(colorTokensInBlock(tokensCss, "[data-theme='light']")).toEqual(expected.light);
  });
});

// The manifest, the theme-color meta tag and the icons can't use CSS variables, so they hold copies
// of the dark colours. This keeps the copies in step with tokens.css.
describe('colour copies outside CSS', () => {
  const dark = colorTokensInBlock(tokensCss, ":root,\n[data-theme='dark']");
  const darkBg = dark['--color-bg'];
  const darkAccent = dark['--color-accent'];

  it.each([
    [
      'index.html (theme-color meta)',
      indexHtml,
      /<meta name="theme-color" content="(#[0-9a-f]{6})"/i,
    ],
    ['vite.config.ts (manifest)', viteConfig, /const darkBackground = '(#[0-9a-f]{6})'/i],
    ['scripts/generate-icons.mjs', generateIconsScript, /const background = '(#[0-9a-f]{6})'/i],
    ['public/favicon.svg (tile)', faviconSvg, /<rect [^>]*fill="(#[0-9a-f]{6})"/i],
  ])('%s uses the dark --color-bg', (_name, source, pattern) => {
    expect(source.match(pattern)?.[1]?.toLowerCase()).toBe(darkBg);
  });

  it('public/favicon.svg draws the check in the dark --color-accent', () => {
    expect(faviconSvg.match(/stroke="(#[0-9a-f]{6})"/i)?.[1]?.toLowerCase()).toBe(darkAccent);
  });
});

// The theme-color meta tag follows the active theme, so src/data/theme.ts and the inline script in
// index.html hold both themes' --color-bg.
describe('theme-color copies of both themes', () => {
  const darkBg = colorTokensInBlock(tokensCss, ":root,\n[data-theme='dark']")['--color-bg'];
  const lightBg = colorTokensInBlock(tokensCss, "[data-theme='light']")['--color-bg'];

  it("src/data/theme.ts has each theme's --color-bg", () => {
    expect(themeColors).toEqual({ dark: darkBg, light: lightBg });
  });

  it("the inline script in index.html sets each theme's --color-bg", () => {
    const colors = indexHtml.match(/theme === 'light' \? '(#[0-9a-f]{6})' : '(#[0-9a-f]{6})'/i);
    expect(colors?.[1]?.toLowerCase()).toBe(lightBg);
    expect(colors?.[2]?.toLowerCase()).toBe(darkBg);
  });
});
