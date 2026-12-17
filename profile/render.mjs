import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import * as icons from 'simple-icons';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const cardsDir = path.join(here, 'cards');
const config = JSON.parse(await fs.readFile(path.join(here, 'config.json'), 'utf8'));
const quotes = JSON.parse(await fs.readFile(path.join(here, 'quotes.json'), 'utf8'));

const LOCAL_ICON_FILES = {
  'C#': { file: 'csharp.svg', type: 'svg' },
  Java: { file: 'java.svg', type: 'svg' },
  GPT: { file: 'openai.svg', type: 'svg' },
  C: { file: 'c.svg', type: 'svg' },
  Hermes: { file: 'hermes', type: 'png-theme' }
};
const localIcons = {};
for (const [key, entry] of Object.entries(LOCAL_ICON_FILES)) {
  if (entry.type === 'png-theme') {
    const themes = {};
    for (const themeName of ['light', 'dark']) {
      try {
        themes[themeName] = (await fs.readFile(path.join(here, 'icons', `${entry.file}-${themeName}.png`))).toString('base64');
      } catch {
        themes[themeName] = null;
      }
    }
    localIcons[key] = themes;
  } else {
    try {
      localIcons[key] = await fs.readFile(path.join(here, 'icons', entry.file), 'utf8');
    } catch {
      localIcons[key] = null;
    }
  }
}

const FONT_URLS = {
  regular: 'https://fonts.gstatic.com/s/jetbrainsmono/v24/tDbY2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKxjPQ.ttf',
  bold: 'https://fonts.gstatic.com/s/jetbrainsmono/v24/tDbY2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8L6tjPQ.ttf'
};

const THEMES = {
  light: {
    name: 'light',
    bg: '#FBF3EC',
    border: '#EAD3CC',
    text: '#1E0B0C',
    secondary: '#7A5E5A',
    accent: '#E1141A',
    squares: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10']
  },
  dark: {
    name: 'dark',
    bg: '#140A0B',
    border: '#2E1A1C',
    text: '#FBF3EC',
    secondary: '#A98F8B',
    accent: '#FF5A5E',
    squares: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E']
  }
};

const SIMPLE_ICONS = {
  Dart: icons.siDart,
  'C#': icons.siDotnet,
  TypeScript: icons.siTypescript,
  JavaScript: icons.siJavascript,
  Python: icons.siPython,
  Kotlin: icons.siKotlin,
  Rust: icons.siRust,
  Go: icons.siGo,
  PHP: icons.siPhp,
  Lua: icons.siLua,
  'C++': icons.siCplusplus,
  C: icons.siC,
  Julia: icons.siJulia,
  Ruby: icons.siRuby,
  Haskell: icons.siHaskell,
  Zig: icons.siZig,
  Java: icons.siOpenjdk,
  Swift: icons.siSwift,
  Bash: icons.siGnubash,
  Flutter: icons.siFlutter,
  Godot: icons.siGodotengine,
  Unity: icons.siUnity,
  Git: icons.siGit,
  Docker: icons.siDocker,
  Email: icons.siGmail,
  Instagram: icons.siInstagram,
  TikTok: icons.siTiktok,
  GitHub: icons.siGithub,
  Support: icons.siBuymeacoffee,
  OpenCode: icons.siOpencode,
  Claude: icons.siClaude,
  Gemini: icons.siGooglegemini,
  Hermes: icons.siHermes,
  DeepSeek: icons.siDeepseek,
  VSCode: null
};

const LANGUAGE_COLORS = {
  Dart: '#00B4AB',
  'C#': '#178600',
  TypeScript: '#3178C6',
  JavaScript: '#F7DF1E',
  Python: '#3572A5',
  Kotlin: '#7F52FF',
  Rust: '#DEA584',
  Go: '#00ADD8',
  PHP: '#777BB4',
  Lua: '#7F7FFF',
  GDScript: '#478CBF',
  HTML: '#E34F26',
  CSS: '#1572B6',
  Svelte: '#FF3E00',
  Julia: '#A270BA',
  Ruby: '#CC342D',
  Haskell: '#5E5086',
  Zig: '#F7A41D',
  Java: '#B07219',
  Swift: '#F05138'
};

const GLYPHS = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  N: ['10001', '11001', '11001', '10101', '10011', '10011', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110']
};

function esc(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function decodeEntities(text) {
  return text
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&amp;', '&');
}

function hash(text) {
  let value = 0;
  for (const char of text) value = (value * 31 + char.codePointAt(0)) >>> 0;
  return value.toString(16).padStart(7, '0').slice(0, 7);
}

function seeded(x, y) {
  const value = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function seededShuffle(items, seedText) {
  let seed = 0;
  for (const char of seedText) seed = (Math.imul(seed, 31) + char.codePointAt(0)) >>> 0;
  const next = () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function quoteCss(count, slot = 12) {
  const total = count * slot;
  const unit = 100 / count;
  const fade = Number(((1.4 / total) * 100).toFixed(4));
  const hold = Number((unit - fade).toFixed(4));
  const end = Number(unit.toFixed(4));
  return (
    `.q{opacity:0;animation:quote ${total}s linear infinite}` +
    `@keyframes quote{0%{opacity:0}${fade}%{opacity:1}${hold}%{opacity:1}${end}%{opacity:0}100%{opacity:0}}`
  );
}

function fmtDate(iso) {
  const date = new Date(`${iso}T00:00:00Z`);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function wrap(text, maxChars) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    if (!line) line = word;
    else if ((line + ' ' + word).length <= maxChars) line += ' ' + word;
    else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  return lines;
}

function streaksFor(days) {
  let longest = { length: 0, start: null, end: null };
  let currentRun = { length: 0, start: null, end: null };
  let runStart = null;
  let runLength = 0;
  for (let i = 0; i < days.length; i++) {
    const day = days[i];
    if (day.contributionCount > 0) {
      if (runLength === 0) runStart = day.date;
      runLength += 1;
      if (runLength > longest.length) longest = { length: runLength, start: runStart, end: day.date };
    } else {
      runLength = 0;
      runStart = null;
    }
  }
  let endIndex = days.length - 1;
  if (endIndex >= 0 && days[endIndex].contributionCount === 0) endIndex -= 1;
  currentRun = { length: 0, start: null, end: endIndex >= 0 ? days[endIndex].date : null };
  for (let i = endIndex; i >= 0 && days[i].contributionCount > 0; i--) {
    currentRun.length += 1;
    currentRun.start = days[i].date;
  }
  const key = (iso) => iso;
  const inRange = (iso, range) => range.start && iso >= range.start && iso <= range.end;
  return { longest, current: currentRun, inLongest: (iso) => inRange(iso, longest), key };
}

function sampleData() {
  const days = [];
  const today = new Date();
  for (let i = 370; i >= 0; i--) {
    const date = new Date(today);
    date.setUTCDate(today.getUTCDate() - i);
    const iso = date.toISOString().slice(0, 10);
    const wave = seeded(i, 37);
    let count = wave > 0.72 ? 2 + Math.floor(seeded(i, 8) * 8) : 0;
    if (i >= 300 && i <= 338) count = Math.max(count, 1);
    if (i < 39) count = Math.max(count, 1);
    days.push({ date: iso, contributionCount: count });
  }
  return {
    sample: true,
    createdAt: '2025-09-28T07:20:10Z',
    followers: 3,
    profileViews: 474,
    stats: { commits: 4280, pullRequests: 214, issues: 96, stars: 50, repos: 37 },
    languages: [
      { name: 'C#', size: 9121, color: '#178600' },
      { name: 'Dart', size: 7209, color: '#00B4AB' },
      { name: 'JavaScript', size: 4006, color: '#F7DF1E' },
      { name: 'Kotlin', size: 3578, color: '#7F52FF' },
      { name: 'TypeScript', size: 3306, color: '#3178C6' },
      { name: 'Python', size: 864, color: '#3572A5' }
    ],
    calendar: {
      totalContributions: days.reduce((sum, day) => sum + day.contributionCount, 0),
      days
    },
    activity: {
      windowDays: 90,
      events: 168,
      hours: Array.from({ length: 24 }, (_, hour) => 2 + Math.round(seeded(hour, 21) * 14))
    }
  };
}

async function loadData() {
  try {
    const raw = await fs.readFile(path.join(here, 'data', 'github.json'), 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed.calendar?.days?.length) return sampleData();
    return { sample: false, ...parsed };
  } catch {
    return sampleData();
  }
}

let fontBuffers = null;
async function loadFonts() {
  if (fontBuffers) return fontBuffers;
  const load = async (url) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Font download failed: HTTP ${response.status}`);
    return Buffer.from(await response.arrayBuffer());
  };
  fontBuffers = {
    regular: await load(FONT_URLS.regular),
    bold: await load(FONT_URLS.bold)
  };
  return fontBuffers;
}

async function fontCss(bodyText) {
  const fonts = await loadFonts();
  const base = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,;:!?@#/_-()[]{}'\"=+%";
  const chars = Array.from(new Set((base + bodyText).split(''))).join('');
  const regular = await subsetFont(fonts.regular, chars, { targetFormat: 'woff2' });
  const bold = await subsetFont(fonts.bold, chars, { targetFormat: 'woff2' });
  return (
    `@font-face{font-family:'ProfileMono';font-weight:400;src:url(data:font/woff2;base64,${regular.toString('base64')}) format('woff2');}` +
    `@font-face{font-family:'ProfileMono';font-weight:700;src:url(data:font/woff2;base64,${bold.toString('base64')}) format('woff2');}`
  );
}

function animationCss(extra = '') {
  return `
*{font-family:'ProfileMono',monospace}
.pop{transform-box:fill-box;transform-origin:center;animation:pop var(--dur,12s) cubic-bezier(.22,1,.36,1) infinite both}
.rand{animation:randFade var(--dur,12s) ease-in-out infinite both}
.spin{transform-box:fill-box;transform-origin:center;animation:spin 36s linear infinite}
.fade{animation:fadeUp var(--dur,12s) cubic-bezier(.22,1,.36,1) infinite both}
.drop{animation:dropIn var(--dur,12s) cubic-bezier(.22,1,.36,1) infinite both}
.draw{transform-box:fill-box;transform-origin:top center;animation:drawY var(--dur,12s) ease-in-out infinite both}
.sweep{animation:sweep var(--dur,12s) ease-in-out infinite both}
.pulse{animation:pulseOpacity var(--dur,12s) ease-in-out infinite both}
.tile{transform-box:fill-box;transform-origin:center;animation:tileIn var(--dur,12s) cubic-bezier(.22,1,.36,1) infinite both}
@keyframes pop{0%{opacity:0;transform:scale(.55)}10%{opacity:1;transform:scale(1.08)}16%,86%{opacity:1;transform:scale(1)}97%,100%{opacity:0;transform:scale(.55)}}
@keyframes randFade{0%,10%{opacity:.45}26%,86%{opacity:.04}97%,100%{opacity:.45}}
@keyframes fadeUp{0%{opacity:0;transform:translateY(14px)}12%,86%{opacity:1;transform:translateY(0)}97%,100%{opacity:0;transform:translateY(14px)}}
@keyframes dropIn{0%{opacity:0;transform:translateY(-34px)}12%,86%{opacity:1;transform:translateY(0)}97%,100%{opacity:0;transform:translateY(-34px)}}
@keyframes drawY{0%{transform:scaleY(0)}18%,88%{transform:scaleY(1)}97%,100%{transform:scaleY(0)}}
@keyframes sweep{0%{transform:translateX(-190px);opacity:0}24%,60%{opacity:.16}86%,100%{transform:translateX(760px);opacity:0}}
@keyframes pulseOpacity{0%,100%{opacity:.45}50%{opacity:1}}
@keyframes tileIn{0%{opacity:0;transform:rotateX(68deg) scale(.86)}12%{opacity:1;transform:rotateX(-6deg) scale(1.03)}17%,86%{opacity:1;transform:rotateX(0deg) scale(1)}97%,100%{opacity:0;transform:rotateX(68deg) scale(.86)}}
@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
${extra}
@media (prefers-reduced-motion: reduce){*{animation:none!important}.q{opacity:0}.q0{opacity:1}}
`;
}

async function makeCard(theme, width, height, title, body, extraText = '', duration = 12, extraCss = '') {
  const textNodes = [...body.matchAll(/>([^<]+)</g)].map((match) => decodeEntities(match[1])).join(' ');
  const css = (await fontCss(`${title} ${textNodes} ${extraText}`)) + animationCss(extraCss);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}" style="--dur:${duration}s"><title>${esc(title)}</title><style>${css}</style><rect width="${width}" height="${height}" rx="18" fill="${theme.bg}" stroke="${theme.border}" stroke-width="2"/>${body}</svg>\n`;
}

function heading(theme, text, x = 48, y = 58, sample = false, right = 1232) {
  let out = `<text x="${x}" y="${y}" font-size="18" font-weight="700" letter-spacing="3" fill="${theme.text}">${esc(text)}</text>`;
  if (sample) out += `<text x="${right}" y="${y}" font-size="12" fill="${theme.secondary}" text-anchor="end">Sample data</text>`;
  return out;
}

function square(x, y, size, fill, delay = 0, cls = 'pop', opacity = 1, stroke = 'none') {
  const strokeAttrs = stroke === 'none' ? '' : ` stroke="${stroke}" stroke-width="1"`;
  return `<rect class="${cls}" x="${x}" y="${y}" width="${size}" height="${size}" rx="${Math.max(2, size * 0.22)}" fill="${fill}" opacity="${opacity}"${strokeAttrs} style="animation-delay:${delay.toFixed(2)}s"/>`;
}

function hexLuminance(hex) {
  const channel = (value) => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastRatio(a, b) {
  const l1 = hexLuminance(a);
  const l2 = hexLuminance(b);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

function mixHex(a, b, t) {
  const channel = (i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t);
  return `#${[1, 3, 5].map((i) => channel(i).toString(16).padStart(2, '0')).join('')}`;
}

function ensureContrast(color, background, minimum = 3) {
  if (contrastRatio(color, background) >= minimum) return color;
  const target = hexLuminance(background) < 0.18 ? '#FFFFFF' : '#000000';
  let best = color;
  for (let t = 0.05; t <= 1.0001; t += 0.05) {
    best = mixHex(color, target, t);
    if (contrastRatio(best, background) >= minimum) return best;
  }
  return best;
}

function iconColor(icon, theme) {
  const title = icon?.title || '';
  let color;
  if (title === 'GitHub') color = theme.text;
  else if (title === 'Rust') color = '#DEA584';
  else if (title === 'Unity' && theme.name === 'light') color = '#111111';
  else if (icon?.hex && icon.hex !== '000000') color = `#${icon.hex}`;
  else color = theme.text;
  return ensureContrast(color, theme.squares[0]);
}

function localIconFragment(name, x, y, size, theme) {
  const entry = LOCAL_ICON_FILES[name];
  const asset = entry ? localIcons[name] : null;
  if (!entry || !asset) return null;
  if (entry.type === 'png-theme') {
    const data = asset[theme.name === 'dark' ? 'dark' : 'light'];
    if (!data) return null;
    const w = size * 0.69;
    return `<image href="data:image/png;base64,${data}" x="${(x + (size - w) / 2).toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${size}"/>`;
  }
  const box = (asset.match(/viewBox="([\d.\s-]+)"/)?.[1] || '0 0 24 24').trim().split(/\s+/).map(Number);
  const scale = size / Math.max(box[2], box[3]);
  let inner = asset.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  inner = inner.replace(/fill="(#[0-9A-Fa-f]{3,6})"/g, (match, color) => {
    const hex = color.length === 4 ? `#${color.slice(1).split('').map((c) => c + c).join('')}` : color;
    if (hex.toLowerCase() === '#ffffff') return `fill="${hex}"`;
    return `fill="${ensureContrast(hex, theme.squares[0], 3)}"`;
  });
  if (name === 'GPT') inner = inner.replace(/fill="black"/g, `fill="${theme.text}"`);
  return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})">${inner}</g>`;
}

function iconFragment(name, x, y, size, theme) {
  const local = localIconFragment(name, x, y, size, theme);
  if (local) return local;
  if (name === 'PowerShell') {
    return `<g transform="translate(${x}, ${y})"><rect width="${size}" height="${size}" rx="${size * 0.22}" fill="#5391FE"/><text x="${size / 2}" y="${size * 0.68}" font-family="'ProfileMono',monospace" font-size="${size * 0.44}" font-weight="700" fill="#FFFFFF" text-anchor="middle">&gt;_</text></g>`;
  }
  if (name === 'VS Code') {
    return `<g transform="translate(${x}, ${y})" fill="none" stroke="#58A6FF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5 L3 12 L9 19"/><path d="M15 5 L21 12 L15 19"/></g>`;
  }
  const icon = SIMPLE_ICONS[name];
  if (!icon) return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="6" fill="${theme.squares[1]}"/>`;
  const scale = size / 24;
  return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(3)})" fill="${iconColor(icon, theme)}"><path d="${icon.path}"/></g>`;
}

async function avatarLevels(theme) {
  const avatarPath = path.join(here, 'avatar.jpg');
  const meta = await sharp(avatarPath).metadata();
  const side = Math.floor(Math.min(meta.width, meta.height) * 0.68);
  const left = Math.round((meta.width - side) / 2);
  const top = Math.round((meta.height - side) / 2);
  const { data } = await sharp(avatarPath)
    .extract({ left, top, width: side, height: side })
    .resize(40, 40, { fit: 'fill' })
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const levels = [];
  const sorted = [...data].sort((a, b) => a - b);
  const lo = sorted[Math.floor(sorted.length * 0.05)];
  const hi = sorted[Math.floor(sorted.length * 0.95)];
  const range = Math.max(1, hi - lo);
  for (let i = 0; i < 1600; i++) {
    const normalized = Math.min(1, Math.max(0, (data[i] - lo) / range));
    levels.push(theme.name === 'dark' ? Math.round(normalized * 4) : Math.round((1 - normalized) * 4));
  }
  return levels;
}

function headerCard(theme, avatar) {
  const width = 1280;
  const height = 420;
  const parts = [];
  const cell = 7;
  const gap = 2;
  const ax = 48;
  const ay = 42;
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const level = avatar[y * 40 + x];
      parts.push(square(ax + x * (cell + gap), ay + y * (cell + gap), cell, theme.squares[level], 0));
    }
  }
  parts.push(`<line x1="430" y1="42" x2="430" y2="378" stroke="${theme.border}" stroke-width="2"/>`);
  const name = config.headerName.toUpperCase();
  const cols = name.length * 6 - 1;
  const rows = 7;
  const nCell = 11;
  const nGap = 2;
  const nx = 470;
  const ny = 72;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const r = seeded(x * 3 + 11, y * 7 + 5);
      const level = r < 0.58 ? 0 : r < 0.8 ? 1 : 2;
      parts.push(square(nx + x * (nCell + nGap), ny + y * (nCell + nGap), nCell, theme.squares[level], 0, 'rand'));
    }
  }
  for (let i = 0; i < name.length; i++) {
    const glyph = GLYPHS[name[i]] || ['00000', '00000', '00000', '00000', '00000', '00000', '00000'];
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 5; x++) {
        if (glyph[y][x] !== '1') continue;
        const gx = i * 6 + x;
        parts.push(square(nx + gx * (nCell + nGap), ny + y * (nCell + nGap), nCell, theme.squares[4], 0));
      }
    }
  }
  parts.push(`<clipPath id="nameClip"><rect x="${nx}" y="${ny}" width="${cols * (nCell + nGap)}" height="${rows * (nCell + nGap)}"/></clipPath>`);
  parts.push(`<rect class="sweep" x="${nx}" y="${ny}" width="76" height="${rows * (nCell + nGap)}" fill="${theme.text}" opacity="0.07" clip-path="url(#nameClip)"/>`);
  const today = new Date().toISOString().slice(0, 10);
  const orderedQuotes = seededShuffle(quotes, today);
  orderedQuotes.forEach((quote, i) => {
    const lines = wrap(quote.text, 46);
    if (lines.length > 2) throw new Error(`Quote needs more than 2 lines, shorten it: "${quote.text}"`);
    parts.push(`<g class="q q${i}" style="animation-delay:${i * 12}s">`);
    lines.forEach((line, li) => {
      parts.push(`<text x="470" y="${252 + li * 28}" font-size="19" fill="${theme.text}">${esc(line)}</text>`);
    });
    parts.push(`<text x="470" y="314" font-size="15" fill="${theme.secondary}">- ${esc(quote.author)}</text>`);
    parts.push('</g>');
  });
  parts.push(`<text class="fade" x="470" y="358" font-size="15" fill="${theme.secondary}">${esc(config.location)} // ${esc(config.fullName)}</text>`);
  for (let i = 0; i < 26; i++) {
    const v = seeded(i * 5 + 2, 11);
    if (v < 0.3) continue;
    const level = v < 0.6 ? 1 : v < 0.85 ? 2 : 3;
    parts.push(square(470 + i * 15, 392, 9, theme.squares[level], 0));
  }
  return { width, height, title: `${config.headerName} profile header`, body: parts.join(''), extraCss: quoteCss(orderedQuotes.length) };
}

function aboutCard(theme) {
  const entries = config.about;
  const parts = [heading(theme, 'ABOUT')];
  const xLine = 92;
  const y0 = 92;
  const step = 46;
  const prefixBase = { learn: '#6CB6FF', explore: '#B58CFF', build: '#5FD38D', ship: theme.accent, start: theme.secondary };
  parts.push(`<path class="draw" d="M${xLine} ${y0 - 12} V${y0 + step * (entries.length - 1) + 10}" stroke="${theme.accent}" stroke-width="3" fill="none"/>`);
  entries.forEach((item, i) => {
    const y = y0 + i * step;
    const prefixColor = ensureContrast(prefixBase[item.prefix] || theme.secondary, theme.bg, 4.5);
    const suffix = i === 0 ? ' (HEAD -> main)' : '';
    parts.push(`<circle class="fade" cx="${xLine}" cy="${y}" r="7" fill="${theme.bg}" stroke="${theme.accent}" stroke-width="3"/>`);
    parts.push(`<text class="fade" x="124" y="${y + 5}" font-size="17" fill="${theme.accent}">${hash(item.message)}</text>`);
    parts.push(`<text class="fade" x="222" y="${y + 5}" font-size="17" fill="${theme.text}"><tspan fill="${prefixColor}">${esc(item.prefix)}:</tspan> ${esc(item.message)}${suffix}</text>`);
    parts.push(`<text class="fade" x="1232" y="${y + 5}" font-size="14" fill="${theme.secondary}" text-anchor="end">${esc(item.date)}</text>`);
  });
  return { width: 1280, height: y0 + step * (entries.length - 1) + 40, title: 'About', body: parts.join('') };
}

function stackCard(theme) {
  const tools = config.stack.slice(0, 22);
  const rows = [tools.slice(0, 11), tools.slice(11, 22)];
  const tile = 100;
  const tileH = 108;
  const gap = 12;
  const period = rows[0].length * (tile + gap);
  const y0 = 76;
  const parts = [heading(theme, 'STACK')];
  rows.forEach((row, ri) => {
    const y = y0 + ri * (tileH + gap);
    const items = row;
    parts.push(`<clipPath id="stackClip${ri}"><rect x="0" y="${y}" width="1280" height="${tileH}"/></clipPath>`);
    parts.push(`<g clip-path="url(#stackClip${ri})"><g class="marquee${ri}">`);
    for (let copy = 0; copy < 3; copy++) {
      items.forEach((tool, i) => {
        const x = copy * period + i * (tile + gap);
        parts.push(`<g transform="translate(${x}, ${y})"><rect width="${tile}" height="${tileH}" rx="18" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="2"/>${iconFragment(tool, tile / 2 - 22, 16, 44, theme)}<text x="${tile / 2}" y="90" font-size="13" fill="${theme.text}" text-anchor="middle">${esc(tool)}</text></g>`);
      });
    }
    parts.push('</g></g>');
  });
  return {
    width: 1280,
    height: 318,
    title: 'Stack',
    body: parts.join(''),
    extraCss: `.marquee0{animation:marqueeRight 36s linear infinite}.marquee1{animation:marqueeLeft 36s linear infinite}@keyframes marqueeRight{from{transform:translateX(-${period}px)}to{transform:translateX(0)}}@keyframes marqueeLeft{from{transform:translateX(0)}to{transform:translateX(-${period}px)}}`
  };
}

function eyeIcon(x, y, size, theme) {
  const path = 'M8 2c1.981 0 3.671.992 4.933 2.078 1.27 1.091 2.187 2.345 2.637 3.023a1.62 1.62 0 0 1 0 1.798c-.45.678-1.367 1.932-2.637 3.023C11.67 13.008 9.981 14 8 14c-1.98 0-3.671-.992-4.933-2.078C1.797 10.83.88 9.576.43 8.898a1.62 1.62 0 0 1 0-1.798c.45-.677 1.367-1.931 2.637-3.022C4.33 2.992 6.02 2 8 2ZM1.679 7.932a.12.12 0 0 0 0 .136c.411.622 1.241 1.75 2.366 2.717C5.176 11.758 6.527 12.5 8 12.5c1.473 0 2.825-.742 3.955-1.715 1.124-.967 1.954-2.096 2.366-2.717a.12.12 0 0 0 0-.136c-.412-.621-1.242-1.75-2.366-2.717C10.824 4.242 9.473 3.5 8 3.5c-1.473 0-2.825.742-3.955 1.715-1.124.967-1.954 2.095-2.366 2.717ZM8 10a2 2 0 1 1-.001-3.999A2 2 0 0 1 8 10Z';
  return `<g transform="translate(${x}, ${y}) scale(${(size / 16).toFixed(3)})" fill="${theme.secondary}"><path fill-rule="evenodd" d="${path}"/></g>`;
}

function metaCard(theme, data) {
  const top = [...(data.languages || [])].sort((a, b) => b.size - a.size)[0]?.name || '-';
  const joined = data.createdAt
    ? new Date(data.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
    : '-';
  const chips = [
    { label: 'Profile Views', value: Number.isFinite(data.profileViews) ? data.profileViews.toLocaleString('en-US') : '-', icon: 'eye' },
    { label: 'Followers', value: String(data.followers ?? '-'), icon: 'GitHub' },
    { label: 'Repos', value: String(data.stats?.repos ?? '-'), icon: 'GitHub' },
    { label: 'Joined', value: joined, icon: 'GitHub' },
    { label: 'Top Lang', value: top, icon: top }
  ];
  const charW = 13 * 0.6;
  const iconSize = 14;
  const iconGap = 7;
  const labelGap = 9;
  const chipWidths = chips.map(({ label, value }) => 20 + iconSize + iconGap + label.length * charW + labelGap + value.length * charW + 20);
  const gap = 14;
  const total = chipWidths.reduce((sum, w) => sum + w, 0) + gap * (chips.length - 1);
  const y = 30;
  const parts = [];
  let x = (1280 - total) / 2;
  chips.forEach(({ label, value, icon }, i) => {
    const w = chipWidths[i];
    parts.push(`<rect x="${x}" y="${y}" width="${w}" height="36" rx="18" fill="${theme.squares[0]}" stroke="${theme.border}"/>`);
    if (icon === 'eye') parts.push(eyeIcon(x + 20, y + 11, iconSize, theme));
    else parts.push(iconFragment(icon, x + 20, y + 11, iconSize, theme));
    const labelX = x + 20 + iconSize + iconGap;
    parts.push(`<text x="${labelX}" y="${y + 23}" font-size="13" fill="${theme.secondary}">${esc(label)}</text>`);
    parts.push(`<text x="${labelX + label.length * charW + labelGap}" y="${y + 23}" font-size="13" font-weight="700" fill="${theme.text}">${esc(value)}</text>`);
    x += w + gap;
  });
  return { width: 1280, height: 96, title: 'Profile overview', body: parts.join('') };
}

function aiOrbitCard(theme) {
  const cx = 640;
  const cy = 215;
  const ring = 150;
  const tools = ['OpenCode', 'Claude', 'GPT', 'Gemini', 'Hermes', 'DeepSeek'];
  const parts = [heading(theme, 'AI TOOL', 44, 54)];
  for (let gx = 30; gx < 1280; gx += 26) {
    for (let gy = 110; gy < 424; gy += 26) {
      const nearOrbit = Math.abs(Math.hypot(gx - cx, gy - cy) - ring) < 62;
      const nearCenter = Math.hypot(gx - cx, gy - cy) < 130;
      if (nearOrbit || nearCenter) continue;
      if ((gx < 180 || gx > 1100) && gy > 110) continue;
      parts.push(`<rect x="${gx}" y="${gy}" width="2.5" height="2.5" fill="${theme.squares[1]}" opacity="0.6"/>`);
    }
  }
  const mosaic = (x0, y0, cols, rows, step, seed, mirror = false) => {
    const out = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const v = seeded(seed + c, seed + r);
        if (v < 0.22) continue;
        const level = v < 0.5 ? 1 : v < 0.76 ? 2 : v < 0.92 ? 3 : 4;
        const x = mirror ? x0 - c * step : x0 + c * step;
        out.push(square(x, y0 + r * step, 12, theme.squares[level], 0));
      }
    }
    return out.join('');
  };
  parts.push(mosaic(40, 118, 4, 12, 18, 3));
  parts.push(mosaic(1240, 118, 4, 12, 18, 9, true));
  parts.push(mosaic(40, 322, 3, 4, 18, 17));
  parts.push(mosaic(1240, 322, 3, 4, 18, 23, true));
  for (const [bx, by, dx, dy] of [[36, 96, 1, 1], [1244, 96, -1, 1], [36, 424, 1, -1], [1244, 424, -1, -1]]) {
    parts.push(`<path d="M${bx} ${by + 24 * dy} L${bx} ${by} L${bx + 24 * dx} ${by}" stroke="${theme.border}" stroke-width="2" fill="none"/>`);
  }
  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * Math.PI * 2;
    const r = 88;
    const level = i % 5 === 0 ? 3 : i % 3 === 0 ? 2 : 1;
    parts.push(square(cx + r * Math.cos(angle) - 4, cy + r * Math.sin(angle) - 4, 8, theme.squares[level], 0));
  }
  parts.push(`<text x="44" y="408" font-size="12" fill="${theme.secondary}">agents, automation, open models</text>`);
  parts.push(`<circle class="spin" cx="${cx}" cy="${cy}" r="${ring}" fill="none" stroke="${theme.border}" stroke-width="2" stroke-dasharray="4 8"/>`);
  parts.push(`<circle class="pop" cx="${cx}" cy="${cy}" r="${ring - 36}" fill="none" stroke="${theme.border}" stroke-width="1" stroke-dasharray="2 6"/>`);
  parts.push(`<g class="pop"><circle cx="${cx}" cy="${cy}" r="64" fill="${theme.squares[1]}" stroke="${theme.accent}" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="52" fill="none" stroke="${theme.accent}" stroke-width="1" opacity="0.5"/><text x="${cx}" y="${cy + 13}" font-size="42" font-weight="700" fill="${theme.text}" text-anchor="middle" letter-spacing="2">AI</text></g>`);
  parts.push('<g class="orbit">');
  tools.forEach((tool, i) => {
    const angle = ((-90 + i * 60) * Math.PI) / 180;
    const x = cx + ring * Math.cos(angle);
    const y = cy + ring * Math.sin(angle);
    parts.push(`<g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)})"><g class="sat"><rect x="-50" y="-50" width="100" height="100" rx="20" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="2"/>${iconFragment(tool, -20, -34, 40, theme)}<text y="30" font-size="11" fill="${theme.text}" text-anchor="middle">${esc(tool)}</text></g></g>`);
  });
  parts.push('</g>');
  return {
    width: 1280,
    height: 430,
    title: 'AI tool',
    body: parts.join(''),
    extraCss: '.orbit{transform-origin:640px 215px;animation:orbitSpin 36s linear infinite}.sat{transform-box:fill-box;transform-origin:center;animation:orbitSpin 36s linear infinite reverse}@keyframes orbitSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}'
  };
}

function tower(theme, x, baseline, value, label, metricIndex, maxValue) {
  const height = 26 + (Math.log10(value + 1) / Math.log10(maxValue + 1)) * 140;
  const blockH = 18;
  const gap = 5;
  const count = value === 0 ? 0 : Math.max(1, Math.round(height / (blockH + gap)));
  const parts = [];
  parts.push(`<text x="${x}" y="${baseline - count * (blockH + gap) - 22}" font-size="22" font-weight="700" fill="${theme.text}" text-anchor="middle">${value.toLocaleString('en-US')}</text>`);
  for (let i = 0; i < count; i++) {
    const level = Math.min(4, 1 + i);
    parts.push(square(x - 22, baseline - (i + 1) * blockH - i * gap, 44, theme.squares[level], 0, 'pop'));
  }
  parts.push(`<text x="${x}" y="${baseline + 34}" font-size="12" letter-spacing="0.5" fill="${theme.secondary}" text-anchor="middle">${esc(label)}</text>`);
  return parts.join('');
}

function statsCard(theme, data) {
  const stats = data.stats;
  const metrics = [
    ['Commits', stats.commits],
    ['PRs', stats.pullRequests],
    ['Issues', stats.issues],
    ['Stars', stats.stars],
    ['Repos', stats.repos]
  ];
  const maxValue = Math.max(...metrics.map(([, value]) => value), 1);
  const parts = [heading(theme, 'STATS', 44, 54, data.sample, 586)];
  metrics.forEach(([label, value], i) => {
    parts.push(tower(theme, 92 + i * 110, 300, value, label, i, maxValue));
  });
  parts.push(`<line x1="44" y1="300" x2="586" y2="300" stroke="${theme.border}" stroke-width="2" stroke-linecap="round"/>`);
  return { width: 630, height: 360, title: 'GitHub stats', body: parts.join('') };
}

function languagesCard(theme, data) {
  const sorted = [...(data.languages || [])].sort((a, b) => b.size - a.size);
  const total = sorted.reduce((sum, lang) => sum + lang.size, 0) || 1;
  const rows = sorted.slice(0, 6);
  const rest = sorted.slice(6);
  if (rest.length) rows.push({ name: 'Other', size: rest.reduce((sum, lang) => sum + lang.size, 0), color: theme.secondary });
  const percentages = rows.map((lang) => Math.round((lang.size / total) * 1000) / 10);
  const residual = Math.round((100 - percentages.reduce((sum, pct) => sum + pct, 0)) * 10) / 10;
  if (percentages.length) {
    const largest = percentages.indexOf(Math.max(...percentages));
    percentages[largest] = Math.round((percentages[largest] + residual) * 10) / 10;
  }
  const parts = [heading(theme, 'LANGUAGES', 32, 54, data.sample)];
  const meterX = 170;
  const meterSize = 10;
  const meterGap = 3;
  rows.forEach((lang, ri) => {
    const y = 92 + ri * 40;
    const pct = percentages[ri];
    const pctText = pct.toFixed(1).replace(/\.0$/, '');
    const color = ensureContrast(lang.color || LANGUAGE_COLORS[lang.name] || theme.accent, theme.bg, 3);
    const filled = Math.max(pct > 0 ? 1 : 0, Math.round((pct / 100) * 25));
    parts.push(`<text x="32" y="${y}" font-size="14" fill="${theme.text}">${esc(lang.name)}</text>`);
    for (let i = 0; i < 25; i++) {
      const on = i < filled;
      parts.push(square(meterX + i * (meterSize + meterGap), y - 11, meterSize, on ? color : theme.squares[0], 0, 'pop', 1, on ? 'none' : theme.border));
    }
    parts.push(`<text x="598" y="${y}" font-size="14" fill="${theme.secondary}" text-anchor="end">${pctText}%</text>`);
  });
  return { width: 630, height: statsCard(theme, data).height, title: 'Languages', body: parts.join('') };
}

function streakCard(theme, data) {
  const days = data.calendar.days;
  const computed = streaksFor(days);
  const max = Math.max(...days.map((day) => day.contributionCount), 1);
  const levelFor = (count) => count === 0 ? 0 : Math.min(4, Math.max(1, Math.ceil((Math.log10(count + 1) / Math.log10(max + 1)) * 4)));
  const parts = [heading(theme, 'STREAK', 44, 54, data.sample)];
  const cell = 12;
  const gap = 3;
  const x0 = 44;
  const y0 = 110;
  const rowStep = cell + 10;
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  const months = [];
  const currentMonth = new Date().toISOString().slice(0, 7);
  weeks.forEach((week, wi) => {
    const first = week[0];
    if (!first) return;
    const key = first.date.slice(0, 7);
    let month = months.find((entry) => entry.key === key);
    if (!month) {
      month = {
        key,
        label: new Date(`${first.date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }),
        firstWeek: wi,
        weeks: 0,
        count: 0
      };
      months.push(month);
    }
    month.weeks += 1;
    month.count += week.reduce((sum, day) => sum + day.contributionCount, 0);
  });
  months.forEach((month, mi) => {
    if (mi === 0 && month.weeks < 3) return;
    const lx = x0 + month.firstWeek * (cell + gap);
    const isCurrent = month.key === currentMonth;
    parts.push(`<text x="${lx}" y="88" font-size="11" fill="${theme.secondary}">${month.label}</text>`);
    parts.push(`<circle cx="${lx + 3}" cy="98" r="2.5" fill="${isCurrent ? theme.accent : theme.secondary}" opacity="${isCurrent ? 1 : 0.45}"/>`);
  });
  weeks.forEach((week, wi) => {
    week.forEach((day, di) => {
      const inStreak = computed.inLongest(day.date);
      const level = levelFor(day.contributionCount);
      const fill = inStreak ? theme.squares[4] : theme.squares[level];
      const stroke = level === 0 && !inStreak ? theme.border : 'none';
      parts.push(square(x0 + wi * (cell + gap), y0 + di * rowStep, cell, fill, 0, 'pop', 1, stroke));
    });
  });
  const baseline = 336;
  const maxBar = 44;
  const maxCount = Math.max(...months.map((month) => month.count), 1);
  parts.push(`<line x1="44" y1="${baseline}" x2="839" y2="${baseline}" stroke="${theme.border}" stroke-width="2" stroke-linecap="round"/>`);
  months.forEach((month, mi) => {
    const w = month.weeks * (cell + gap) - 3;
    const h = month.count === 0 ? 2 : Math.max(2, Math.round((month.count / maxCount) * maxBar));
    const isCurrent = month.key === currentMonth;
    const bx = x0 + month.firstWeek * (cell + gap);
    parts.push(`<rect class="pop" x="${bx}" y="${baseline - h}" width="${w}" height="${h}" rx="4" fill="${isCurrent ? theme.accent : theme.squares[3]}"/>`);
    if (w >= 24) parts.push(`<text x="${bx + w / 2}" y="${baseline - h - 6}" font-size="11" fill="${theme.secondary}" text-anchor="middle">${month.count}</text>`);
  });
  parts.push(`<text x="709" y="368" font-size="12" fill="${theme.secondary}" text-anchor="end">Less</text>`);
  for (let i = 0; i < 5; i++) parts.push(square(717 + i * 14, 359, 10, theme.squares[i]));
  parts.push(`<text x="820" y="368" font-size="12" fill="${theme.secondary}" text-anchor="end">More</text>`);
  const sx = 892;
  parts.push(`<line x1="862" y1="92" x2="862" y2="376" stroke="${theme.border}" stroke-width="2"/>`);
  const rows = [
    ['Total contributions', data.calendar.totalContributions.toLocaleString('en-US'), `${fmtDate(days[0]?.date || '')} - Present`],
    ['Current streak', `${computed.current.length} days`, `${computed.current.start ? fmtDate(computed.current.start) : '-'} - ${computed.current.end ? fmtDate(computed.current.end) : '-'}`],
    ['Longest streak', `${computed.longest.length} days`, `${computed.longest.start ? fmtDate(computed.longest.start) : '-'} - ${computed.longest.end ? fmtDate(computed.longest.end) : '-'}`]
  ];
  let y = 106;
  for (const [label, value, range] of rows) {
    if (y > 110) parts.push(`<line x1="892" y1="${y - 30}" x2="1232" y2="${y - 30}" stroke="${theme.border}" stroke-width="1" opacity="0.6"/>`);
    parts.push(`<text x="${sx}" y="${y}" font-size="13" fill="${theme.secondary}">${esc(label)}</text>`);
    parts.push(`<text x="${sx}" y="${y + 34}" font-size="30" font-weight="700" fill="${theme.text}">${esc(value)}</text>`);
    parts.push(`<text x="${sx}" y="${y + 62}" font-size="12" fill="${theme.secondary}">${esc(range)}</text>`);
    y += 100;
  }
  return { width: 1280, height: 396, title: 'Streak', body: parts.join('') };
}

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function rhythmCard(theme, data) {
  const days = data.calendar.days;
  const months = [];
  for (const day of days) {
    const key = day.date.slice(0, 7);
    let month = months.find((entry) => entry.key === key);
    if (!month) {
      month = {
        key,
        label: new Date(`${key}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }),
        weekdays: Array(7).fill(0),
        count: 0
      };
      months.push(month);
    }
    const weekday = (new Date(`${day.date}T00:00:00Z`).getUTCDay() + 6) % 7;
    month.weekdays[weekday] += day.contributionCount;
    month.count += day.contributionCount;
  }
  const parts = [heading(theme, 'RHYTHM', 44, 54, data.sample)];
  const cell = 26;
  const step = 34;
  const x0 = 104;
  const y0 = 118;
  const maxCell = Math.max(1, ...months.flatMap((month) => month.weekdays));
  const levelFor = (value) => value === 0 ? 0 : Math.min(4, Math.max(1, Math.ceil((Math.log10(value + 1) / Math.log10(maxCell + 1)) * 4)));
  months.forEach((month, mi) => {
    parts.push(`<text x="${x0 + mi * step + cell / 2}" y="102" font-size="10" fill="${theme.secondary}" text-anchor="middle">${month.label}</text>`);
  });
  WEEKDAY_LABELS.forEach((label, wi) => {
    parts.push(`<text x="${x0 - 12}" y="${y0 + wi * step + 18}" font-size="12" fill="${theme.secondary}" text-anchor="end">${label}</text>`);
    months.forEach((month, mi) => {
      const value = month.weekdays[wi];
      const level = levelFor(value);
      parts.push(square(x0 + mi * step, y0 + wi * step, cell, theme.squares[level], 0, 'pop', 1, level === 0 ? theme.border : 'none'));
    });
  });
  const busiestDay = WEEKDAY_LABELS[WEEKDAY_LABELS.map((_, wi) => months.reduce((sum, month) => sum + month.weekdays[wi], 0)).indexOf(Math.max(...WEEKDAY_LABELS.map((_, wi) => months.reduce((sum, month) => sum + month.weekdays[wi], 0))))];
  const topMonth = months.reduce((best, month) => month.count > best.count ? month : best, months[0] || { label: '-', count: 0 });
  parts.push(`<text x="44" y="378" font-size="12" fill="${theme.secondary}">Busiest ${esc(busiestDay)} // Top month ${esc(topMonth.label)}</text>`);

  parts.push(`<line x1="600" y1="92" x2="600" y2="356" stroke="${theme.border}" stroke-width="2"/>`);
  const activity = data.activity || { windowDays: 90, events: 0, hours: Array(24).fill(0) };
  const hours = activity.hours.length === 24 ? activity.hours : Array(24).fill(0);
  const maxHour = Math.max(1, ...hours);
  const peak = hours.indexOf(Math.max(...hours));
  const base = 320;
  const maxBar = 160;
  const slot = 25;
  parts.push(`<text x="632" y="96" font-size="11" fill="${theme.secondary}">RECENT ACTIVITY // ${activity.windowDays} DAYS // WIB</text>`);
  hours.forEach((count, hour) => {
    const h = count === 0 ? 2 : Math.max(4, Math.round((count / maxHour) * maxBar));
    const x = 632 + hour * slot + 5;
    const fill = hour === peak && count > 0 ? theme.accent : theme.squares[count === 0 ? 0 : 3];
    parts.push(`<rect class="grow" x="${x}" y="${base - h}" width="15" height="${h}" rx="4" fill="${fill}"/>`);
  });
  if (hours[peak] > 0) {
    const h = Math.max(4, Math.round((hours[peak] / maxHour) * maxBar));
    parts.push(`<text x="${632 + peak * slot + 12}" y="${base - h - 8}" font-size="12" font-weight="700" fill="${theme.accent}" text-anchor="middle">${hours[peak]}</text>`);
  }
  for (const hour of [0, 6, 12, 18, 23]) {
    parts.push(`<text x="${632 + hour * slot + 12}" y="342" font-size="10" fill="${theme.secondary}" text-anchor="middle">${String(hour).padStart(2, '0')}</text>`);
  }
  parts.push(`<text x="1232" y="378" font-size="12" fill="${theme.secondary}" text-anchor="end">Peak ${String(peak).padStart(2, '0')}:00 // ${activity.events} events</text>`);
  return {
    width: 1280,
    height: 400,
    title: 'Rhythm',
    body: parts.join(''),
    extraCss: '.grow{transform-box:fill-box;transform-origin:bottom center;animation:growY var(--dur,12s) cubic-bezier(.22,1,.36,1) infinite both}@keyframes growY{0%{transform:scaleY(0)}18%,88%{transform:scaleY(1)}97%,100%{transform:scaleY(0)}}'
  };
}

const PROJECT_DESC_LINES = Math.min(3, Math.max(1, ...config.projects.slice(0, 4).map((project) => wrap(project.description, 60).length)));

function projectCard(theme, project) {
  const parts = [];
  parts.push(`<text x="36" y="54" font-size="26" font-weight="700" fill="${theme.text}">${esc(project.name)}</text>`);
  const color = ensureContrast(LANGUAGE_COLORS[project.language] || theme.accent, theme.bg, 3);
  parts.push(`<circle cx="44" cy="86" r="7" fill="${color}"/>`);
  parts.push(`<text x="60" y="92" font-size="14" fill="${theme.secondary}">${esc(project.language)}</text>`);
  const lines = wrap(project.description, 60).slice(0, PROJECT_DESC_LINES);
  let y = 128;
  for (const line of lines) {
    parts.push(`<text x="36" y="${y}" font-size="15" fill="${theme.text}">${esc(line)}</text>`);
    y += 26;
  }
  const tagsY = 128 + PROJECT_DESC_LINES * 26 + 8;
  let x = 36;
  for (const tag of project.tags.slice(0, 3)) {
    const w = 30 + tag.length * 8;
    parts.push(`<rect x="${x}" y="${tagsY}" width="${w}" height="26" rx="13" fill="${theme.squares[0]}" stroke="${theme.border}"/>`);
    parts.push(`<text x="${x + w / 2}" y="${tagsY + 17}" font-size="12" fill="${theme.secondary}" text-anchor="middle">${esc(tag)}</text>`);
    x += w + 10;
  }
  return { width: 630, height: tagsY + 26 + 20, title: `Project ${project.name}`, body: parts.join('') };
}

function projectsHeading(theme) {
  const parts = [heading(theme, 'PROJECTS')];
  for (let i = 0; i < 18; i++) {
    parts.push(square(900 + i * 18, 38, 11, theme.squares[1 + (i % 4)], 0));
  }
  return { width: 1280, height: 90, title: 'Projects heading', body: parts.join('') };
}

function linkCard(theme, link) {
  const icon = SIMPLE_ICONS[link.icon] || SIMPLE_ICONS[link.label];
  const parts = [];
  parts.push(`<rect x="8" y="8" width="284" height="94" rx="18" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="2"/>`);
  if (icon) {
    const raw = link.label === 'GitHub' || icon.hex === '000000' ? theme.text : `#${icon.hex}`;
    const color = ensureContrast(raw, theme.squares[0], 3);
    parts.push(`<g transform="translate(36, 36) scale(1.58)" fill="${color}"><path d="${icon.path}"/></g>`);
  }
  parts.push(`<text x="96" y="68" font-size="21" font-weight="700" fill="${theme.text}">${esc(link.label)}</text>`);
  parts.push(`<text x="252" y="68" font-size="20" fill="${theme.secondary}">-&gt;</text>`);
  return { width: 300, height: 110, title: `${link.label} link`, body: parts.join('') };
}

function footerCard(theme) {
  const parts = [];
  parts.push(`<text x="48" y="62" font-size="21" fill="${theme.text}">$ git push origin main</text>`);
  for (let i = 0; i < 24; i++) {
    parts.push(square(48 + i * 38, 82, 26, theme.squares[Math.min(4, 1 + Math.floor(i / 6))], 0));
  }
  parts.push(`<text class="fade" x="980" y="104" font-size="18" fill="${theme.accent}">Everything up-to-date</text>`);
  return { width: 1280, height: 150, title: 'Footer', body: parts.join('') };
}

function picture(name, width, alt) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/cards/dark/${name}.svg"><img src="./profile/cards/light/${name}.svg" width="${width}%" alt="${esc(alt)}"></picture>`;
}

function readme() {
  const projects = config.projects.slice(0, 4);
  const projectPictures = projects.map((project) => `<a href="${project.url}">${picture(`project-${project.name}`, 49, `${project.name}: ${project.description}`)}</a>`);
  const linkWidth = Math.min(23, Math.floor(100 / config.links.length) - 1);
  const links = config.links.map((link, i) => `<a href="${link.href}">${picture(`link-${i}`, linkWidth, `${link.label}: ${link.href}`)}</a>`).join(' ');
  return `${picture('header', 100, `${config.fullName} profile header`)}

${picture('meta', 100, 'Profile views, followers, repos, joined and top language')}

${picture('about', 100, 'About me as a git log')}

${picture('stack', 100, 'Tech stack')}

${picture('ai-orbit', 100, 'AI tool')}

<p align="center">${picture('stats', 49, 'GitHub stats')} ${picture('languages', 49, 'Languages')}</p>

${picture('streak', 100, 'Contribution streak')}

${picture('rhythm', 100, 'Contribution rhythm: weekdays by month and hours of the day')}

${picture('projects-heading', 100, 'Projects')}

<p align="center">${projectPictures[0]} ${projectPictures[1]}</p>

<p align="center">${projectPictures[2]} ${projectPictures[3]}</p>

<p align="center">${links}</p>

${picture('footer', 100, 'Everything up-to-date')}
`;
}

function previewHtml() {
  const names = [
    'header', 'meta', 'about', 'stack', 'ai-orbit', 'stats', 'languages', 'streak', 'rhythm', 'projects-heading',
    ...config.projects.slice(0, 4).map((project) => `project-${project.name}`),
    ...config.links.map((_, i) => `link-${i}`),
    'footer'
  ];
  const section = (theme) => names.map((name) => `<img src="./cards/${theme}/${name}.svg" alt="${name}">`).join('\n');
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Profile cards preview</title>
<style>body{margin:0;font-family:monospace}.wrap{max-width:852px;margin:0 auto;padding:24px}.dark{background:#0d1117;color:#FBF3EC}.light{background:#ffffff;color:#1E0B0C}img{display:block;width:100%;height:auto;margin:0 0 18px}</style></head>
<body>
<section class="light"><div class="wrap"><h1>Light</h1>${section('light')}</div></section>
<section class="dark"><div class="wrap"><h1>Dark</h1>${section('dark')}</div></section>
</body></html>
`;
}

async function main() {
  const data = await loadData();
  await fs.mkdir(path.join(cardsDir, 'dark'), { recursive: true });
  await fs.mkdir(path.join(cardsDir, 'light'), { recursive: true });
  const avatarByTheme = {
    light: await avatarLevels(THEMES.light),
    dark: await avatarLevels(THEMES.dark)
  };

  for (const theme of Object.values(THEMES)) {
    const cards = [
      ['header', headerCard(theme, avatarByTheme[theme.name])],
      ['meta', metaCard(theme, data)],
      ['about', aboutCard(theme)],
      ['stack', stackCard(theme)],
      ['ai-orbit', aiOrbitCard(theme)],
      ['stats', statsCard(theme, data)],
      ['languages', languagesCard(theme, data)],
      ['streak', streakCard(theme, data)],
      ['rhythm', rhythmCard(theme, data)],
      ['projects-heading', projectsHeading(theme)],
      ...config.projects.slice(0, 4).map((project) => [`project-${project.name}`, projectCard(theme, project)]),
      ...config.links.map((link, i) => [`link-${i}`, linkCard(theme, link)]),
      ['footer', footerCard(theme)]
    ];
    for (const [name, card] of cards) {
      const svg = await makeCard(theme, card.width, card.height, card.title, card.body, '', 12, card.extraCss || '');
      await fs.writeFile(path.join(cardsDir, theme.name, `${name}.svg`), svg);
    }
  }

  await fs.writeFile(path.join(root, 'README.md'), readme());
  await fs.writeFile(path.join(here, 'preview.html'), previewHtml());
  console.log('Rendered profile cards and README.md');
}

await main();
