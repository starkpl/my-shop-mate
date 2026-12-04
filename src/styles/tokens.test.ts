import { describe, expect, it } from 'vitest';
import designMd from '../../docs/design.md?raw';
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
