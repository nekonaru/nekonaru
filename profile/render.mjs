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
let guestbook = { entries: [] };
try {
  guestbook = JSON.parse(await fs.readFile(path.join(here, 'guestbook.json'), 'utf8'));
} catch {
  guestbook = { entries: [] };
}

const LOCAL_ICON_FILES = {
  'C#': { file: 'csharp.svg', type: 'svg' },
  Java: { file: 'java.svg', type: 'svg' },
  ChatGPT: { file: 'openai.svg', type: 'svg' },
  C: { file: 'c.svg', type: 'svg' },
  Hermes: { file: 'hermes', type: 'png-theme' },
  Blade: { file: 'blade', type: 'png-theme', aspect: 1 },
  Batchfile: { file: 'batchfile', type: 'png-theme', aspect: 1 },
  Codex: { file: 'codex', type: 'png-theme', aspect: 1 },
  GDScript: { file: 'gdscript', type: 'png-theme', aspect: 1 },
  'Gemini CLI': { file: 'gemini-cli', type: 'png-theme', aspect: 1 },
  Grok: { file: 'grok', type: 'png-theme', aspect: 1 },
  Nix: { file: 'nix', type: 'png-theme', aspect: 1 },
  PowerShell: { file: 'powershell', type: 'png-theme', aspect: 1 },
  Shell: { file: 'shell', type: 'png-theme', aspect: 1 },
  'Objective-C': { file: 'objective-c', type: 'png-theme', aspect: 1 },
  Pi: { file: 'pi', type: 'png-theme', aspect: 1 }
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
  Astro: icons.siAstro,
  Svelte: icons.siSvelte,
  HTML: icons.siHtml5,
  CSS: icons.siCss,
  PLpgSQL: icons.siPostgresql,
  CMake: icons.siCmake,
  Makefile: icons.siMake,
  Dockerfile: icons.siDocker,
  Perplexity: icons.siPerplexity,
  'GitHub Copilot': icons.siGithubcopilot,
  Cursor: icons.siCursor,
  Ollama: icons.siOllama,
  'Hugging Face': icons.siHuggingface,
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
    repositories: [
      { name: 'swara', stars: 12 },
      { name: 'talos', stars: 8 },
      { name: 'morfa', stars: 5 },
      { name: 'nocxur', stars: 3 }
    ],
    calendar: {
      totalContributions: days.reduce((sum, day) => sum + day.contributionCount, 0),
      days
    },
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
.pop{transform-box:fill-box;transform-origin:center;animation:popIn var(--dur,12s) cubic-bezier(.22,1,.36,1) both}
.rand{animation:randFade var(--dur,12s) ease-in-out infinite both}
.spin{transform-box:fill-box;transform-origin:center;animation:spin 36s linear infinite}
.fade{animation:fadeInUp var(--dur,12s) cubic-bezier(.22,1,.36,1) both}
.drop{animation:dropOnce var(--dur,12s) cubic-bezier(.22,1,.36,1) both}
.draw{transform-box:fill-box;transform-origin:top center;animation:drawOnce var(--dur,12s) ease-in-out both}
.sweep{animation:sweep var(--dur,12s) ease-in-out infinite both}
.pulse{animation:pulseOpacity var(--dur,12s) ease-in-out infinite both}
.tile{transform-box:fill-box;transform-origin:center;animation:tileOnce var(--dur,12s) cubic-bezier(.22,1,.36,1) both}
@keyframes popIn{0%{opacity:0;transform:scale(.55)}10%{opacity:1;transform:scale(1.08)}16%,100%{opacity:1;transform:scale(1)}}
@keyframes randFade{0%,10%{opacity:.45}26%,86%{opacity:.04}97%,100%{opacity:.45}}
@keyframes fadeInUp{0%{opacity:0;transform:translateY(14px)}12%,100%{opacity:1;transform:translateY(0)}}
@keyframes dropOnce{0%{opacity:0;transform:translateY(-34px)}12%,100%{opacity:1;transform:translateY(0)}}
@keyframes drawOnce{0%{transform:scaleY(0)}18%,100%{transform:scaleY(1)}}
@keyframes sweep{0%{transform:translateX(-190px);opacity:0}24%,60%{opacity:.16}86%,100%{transform:translateX(760px);opacity:0}}
@keyframes pulseOpacity{0%,100%{opacity:.45}50%{opacity:1}}
@keyframes tileOnce{0%{opacity:0;transform:rotateX(68deg) scale(.86)}12%{opacity:1;transform:rotateX(-6deg) scale(1.03)}17%,100%{opacity:1;transform:rotateX(0deg) scale(1)}}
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
  const clsAttr = cls ? ` class="${cls}"` : '';
  return `<rect${clsAttr} x="${x}" y="${y}" width="${size}" height="${size}" rx="${Math.max(2, size * 0.22)}" fill="${fill}" opacity="${opacity}"${strokeAttrs} style="animation-delay:${delay.toFixed(2)}s"/>`;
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

function aboutPrefixColor(theme, prefix) {
  const base = { now: '#F2B84B', learn: '#6CB6FF', explore: '#B58CFF', build: '#5FD38D', ship: theme.accent, start: theme.secondary };
  return ensureContrast(base[prefix] || theme.secondary, theme.bg, 4.5);
}

function catFigure(theme) {
  return `<g class="catWalk" fill="${theme.squares[3]}"><path class="catTail" d="M16 40 C4 36 2 24 8 16" fill="none" stroke="${theme.squares[3]}" stroke-width="5" stroke-linecap="round"/><ellipse cx="42" cy="44" rx="28" ry="17"/><g class="legA"><rect x="22" y="54" width="5" height="18" rx="2.5"/></g><g class="legB"><rect x="32" y="54" width="5" height="18" rx="2.5"/></g><g class="legB"><rect x="48" y="54" width="5" height="18" rx="2.5"/></g><g class="legA"><rect x="58" y="54" width="5" height="18" rx="2.5"/></g><circle cx="70" cy="28" r="14"/><path d="M58 20 L54 5 L66 15 Z"/><path d="M80 20 L84 5 L72 15 Z"/></g>`;
}

function pawFigure(theme, x, y, rotation, opacity, className = '') {
  return `<g${className ? ` class="${className}"` : ''} transform="translate(${x}, ${y}) rotate(${rotation})" fill="${theme.squares[2]}" opacity="${opacity}"><ellipse cx="-6" cy="-4" rx="2.2" ry="3"/><ellipse cx="-2" cy="-7" rx="2.2" ry="3"/><ellipse cx="3" cy="-7" rx="2.2" ry="3"/><ellipse cx="7" cy="-4" rx="2.2" ry="3"/><ellipse cx="0.5" cy="1" rx="4.4" ry="3.4"/></g>`;
}

function localIconFragment(name, x, y, size, theme) {
  const entry = LOCAL_ICON_FILES[name];
  const asset = entry ? localIcons[name] : null;
  if (!entry || !asset) return null;
  if (entry.type === 'png-theme') {
    const data = asset[theme.name === 'dark' ? 'dark' : 'light'];
    if (!data) return null;
    const w = size * (entry.aspect || 0.69);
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
  return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})">${inner}</g>`;
}

function monogramFragment(name, x, y, size, theme, round = false) {
  const initials = name.split(/[\s-]+/).filter(Boolean).map((word) => word[0]).join('').slice(0, 2).toUpperCase();
  const radius = round ? size / 2 : size * 0.24;
  return `<g transform="translate(${x}, ${y})"><rect width="${size}" height="${size}" rx="${radius.toFixed(1)}" fill="${theme.squares[1]}"/><text x="${size / 2}" y="${(size * 0.67).toFixed(1)}" font-size="${(size * 0.42).toFixed(1)}" font-weight="700" fill="${theme.text}" text-anchor="middle">${esc(initials)}</text></g>`;
}

function iconFragment(name, x, y, size, theme, round = false) {
  const local = localIconFragment(name, x, y, size, theme);
  if (local) return local;
  const icon = SIMPLE_ICONS[name];
  if (!icon) return monogramFragment(name, x, y, size, theme, round);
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
  const entries = config.about.map((item, i) => i === 0 ? { ...item, prefix: 'now' } : item);
  const parts = [heading(theme, 'ABOUT', 44, 50)];
  const xLine = 92;
  const y0 = 92;
  const step = 46;
  parts.push(`<path class="draw" d="M${xLine} ${y0 - 12} V${y0 + step * (entries.length - 1) + 10}" stroke="${theme.accent}" stroke-width="3" fill="none"/>`);
  entries.forEach((item, i) => {
    const y = y0 + i * step;
    const prefixColor = aboutPrefixColor(theme, item.prefix);
    const suffix = i === 0 ? ' (HEAD -> main)' : '';
    parts.push(`<circle class="fade" cx="${xLine}" cy="${y}" r="7" fill="${theme.bg}" stroke="${theme.accent}" stroke-width="3"/>`);
    parts.push(`<text class="fade" x="124" y="${y + 5}" font-size="17" fill="${theme.accent}">${hash(item.message)}</text>`);
    parts.push(`<text class="fade" x="222" y="${y + 5}" font-size="17" fill="${theme.text}"><tspan fill="${prefixColor}">${esc(item.prefix)}:</tspan> ${esc(item.message)}${suffix}</text>`);
    if (item.date) parts.push(`<text class="fade" x="1232" y="${y + 5}" font-size="14" fill="${theme.secondary}" text-anchor="end">${esc(item.date)}</text>`);
  });
  return {
    width: 1280,
    height: y0 + step * (entries.length - 1) + 40,
    title: 'About',
    body: parts.join('')
  };
}

function stackCard(theme) {
  const groups = config.stackGroups;
  const all = groups.flatMap((group) => group.items);
  const half = Math.ceil(all.length / 2);
  const stripRows = [all.slice(0, half), all.slice(half)];
  const parts = [heading(theme, 'STACK', 44, 50)];
  parts.push(`<text x="1236" y="50" font-size="11" fill="${theme.secondary}" text-anchor="end"><tspan fill="${theme.accent}">&gt;</tspan> stack --scroll</text>`);
  const strip = 60;
  const step = 68;
  const stripGap = 8;
  const stripY = 66;
  const css = [];
  parts.push(`<defs><linearGradient id="stackEdge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="black"/><stop offset="0.05" stop-color="white"/><stop offset="0.95" stop-color="white"/><stop offset="1" stop-color="black"/></linearGradient><mask id="stackMask"><rect x="0" y="${stripY}" width="1280" height="${2 * strip + stripGap}" fill="url(#stackEdge)"/></mask></defs>`);
  parts.push('<g mask="url(#stackMask)">');
  stripRows.forEach((items, ri) => {
    const y = stripY + ri * (strip + stripGap);
    const period = items.length * step;
    parts.push(`<clipPath id="stackStrip${ri}"><rect x="0" y="${y}" width="1280" height="${strip}"/></clipPath>`);
    parts.push(`<g clip-path="url(#stackStrip${ri})"><g class="stackStrip${ri}">`);
    const copies = Math.max(2, Math.ceil((1280 + period) / period));
    for (let copy = 0; copy < copies; copy++) {
      items.forEach((tool, i) => {
        const x = copy * period + i * step;
        parts.push(`<g transform="translate(${x}, ${y})"><rect width="${strip}" height="${strip}" rx="12" fill="${theme.squares[0]}" stroke="${theme.border}"/>${iconFragment(tool, 15, 15, 30, theme)}</g>`);
      });
    }
    parts.push('</g></g>');
    const motion = ri === 0
      ? `from{transform:translateX(-${period}px)}to{transform:translateX(0)}`
      : `from{transform:translateX(0)}to{transform:translateX(-${period}px)}`;
    css.push(`.stackStrip${ri}{animation:stackStrip${ri} 36s linear infinite}@keyframes stackStrip${ri}{${motion}}`);
  });
  parts.push('</g>');
  const tile = 48;
  const tgap = 8;
  const pad = 18;
  const headerH = 34;
  const panelGap = 16;
  const panelW = (1280 - 88 - panelGap) / 2;
  const glyphs = ['{}', '&lt;/&gt;', '[]', '&gt;_'];
  const perRow = Math.max(1, Math.floor((panelW - pad * 2 + tgap) / (tile + tgap)));
  const rowsFor = (group) => Math.ceil(group.items.length / perRow);
  const heightFor = (rows) => pad + headerH + rows * (tile + tgap) - tgap + pad;
  const groupColors = [theme.accent, '#6CB6FF', '#5FD38D', '#B58CFF'];
  const panel = (group, px, py, glyph, h, color) => {
    const out = [`<rect x="${px}" y="${py}" width="${panelW}" height="${h}" rx="14" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1.5"/>`];
    out.push(`<rect x="${px + pad}" y="${py + pad}" width="20" height="20" rx="6" fill="${theme.squares[1]}"/>`);
    out.push(`<text x="${px + pad + 10}" y="${py + pad + 14}" font-size="9" font-weight="700" fill="${ensureContrast(color, theme.squares[1], 4.5)}" text-anchor="middle">${glyph}</text>`);
    out.push(`<text x="${px + pad + 30}" y="${py + pad + 15}" font-size="13" font-weight="700" fill="${theme.text}">${esc(group.label)}</text>`);
    out.push(`<text x="${px + panelW - pad}" y="${py + pad + 15}" font-size="11" fill="${theme.secondary}" text-anchor="end">${group.items.length} tools</text>`);
    out.push(`<line x1="${px + pad}" y1="${py + pad + 27}" x2="${px + panelW - pad}" y2="${py + pad + 27}" stroke="${theme.border}" stroke-width="1" opacity="0.7"/>`);
    group.items.forEach((item, i) => {
      const tx = px + pad + (i % perRow) * (tile + tgap);
      const ty = py + pad + headerH + Math.floor(i / perRow) * (tile + tgap);
      out.push(`<g transform="translate(${tx}, ${ty})"><rect width="${tile}" height="${tile}" rx="12" fill="${theme.bg}" stroke="${theme.border}"/>${iconFragment(item, 11, 11, 26, theme)}</g>`);
    });
    return out.join('');
  };
  const colX = [44, 44 + panelW + panelGap];
  let py = stripY + 2 * strip + stripGap + 20;
  const panelH = Math.max(...groups.map((group) => heightFor(rowsFor(group))));
  parts.push(panel(groups[0], colX[0], py, glyphs[0], panelH, groupColors[0]));
  parts.push(panel(groups[1], colX[1], py, glyphs[1], panelH, groupColors[1]));
  py += panelH + panelGap;
  parts.push(panel(groups[2], colX[0], py, glyphs[2], panelH, groupColors[2]));
  parts.push(panel(groups[3], colX[1], py, glyphs[3], panelH, groupColors[3]));
  py += panelH;
  return { width: 1280, height: py + 22, title: 'Stack', body: parts.join(''), extraCss: css.join('') };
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
  const cy = 230;
  const groups = config.aiGroups.map((group) => group.items);
  const rings = [
    { items: groups[0] || [], radius: 96, tile: 64, sat: 'satInner', orbit: 'orbitInner' },
    { items: groups[1] || [], radius: 176, tile: 64, sat: 'satOuter', orbit: 'orbitOuter' }
  ];
  const parts = [heading(theme, 'AI TOOL', 44, 50)];
  for (let gx = 30; gx < 1280; gx += 26) {
    for (let gy = 110; gy < 420; gy += 26) {
      const d = Math.hypot(gx - cx, gy - cy);
      if (d < 58) continue;
      if (rings.some((ring) => Math.abs(d - ring.radius) < ring.tile * 0.8)) continue;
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
  parts.push(mosaic(40, 342, 3, 4, 18, 17));
  parts.push(mosaic(1240, 342, 3, 4, 18, 23, true));
  for (const [bx, by, dx, dy] of [[36, 96, 1, 1], [1244, 96, -1, 1], [36, 404, 1, -1], [1244, 404, -1, -1]]) {
    parts.push(`<path d="M${bx} ${by + 24 * dy} L${bx} ${by} L${bx + 24 * dx} ${by}" stroke="${theme.border}" stroke-width="2" fill="none"/>`);
  }
  parts.push(`<circle class="spin" cx="${cx}" cy="${cy}" r="${rings[1].radius}" fill="none" stroke="#6CB6FF" stroke-width="2" stroke-dasharray="4 8" opacity="0.5"/>`);
  parts.push(`<circle class="spin" cx="${cx}" cy="${cy}" r="${rings[0].radius}" fill="none" stroke="${theme.accent}" stroke-width="1.5" stroke-dasharray="2 7" opacity="0.5"/>`);
  parts.push(`<g class="pop"><circle cx="${cx}" cy="${cy}" r="44" fill="${theme.squares[1]}" stroke="${theme.accent}" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="34" fill="none" stroke="${theme.accent}" stroke-width="1" opacity="0.5"/><text x="${cx}" y="${cy + 10}" font-size="30" font-weight="700" fill="${theme.text}" text-anchor="middle" letter-spacing="2">AI</text></g>`);
  for (const ring of rings) {
    parts.push(`<g class="${ring.orbit}">`);
    ring.items.forEach((tool, i) => {
      const angle = ((-90 + (i * 360) / ring.items.length) * Math.PI) / 180;
      const x = cx + ring.radius * Math.cos(angle);
      const y = cy + ring.radius * Math.sin(angle);
      const half = ring.tile / 2;
      const iconSize = ring.tile * 0.4;
      parts.push(`<g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)})"><g class="${ring.sat}"><circle r="${half}" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="2"/>${iconFragment(tool, -iconSize / 2, -half + 6, iconSize, theme, true)}${tool.length > 10 && tool.includes(" ") ? `<text font-size="7.5" fill="${theme.text}" text-anchor="middle">${tool.split(" ").map((line, li) => `<tspan x="0" y="${half - 14 + li * 9}">${esc(line)}</tspan>`).join("")}</text>` : `<text y="${half - 10}" font-size="8.5" fill="${theme.text}" text-anchor="middle">${esc(tool)}</text>`}</g></g>`);
    });
    parts.push('</g>');
  }
  parts.push(`<circle cx="44" cy="452" r="4" fill="${theme.accent}"/><text x="54" y="456" font-size="11" fill="${theme.secondary}">assistants ${groups[0].length}</text>`);
  parts.push(`<circle cx="1108" cy="452" r="4" fill="#6CB6FF"/><text x="1118" y="456" font-size="11" fill="${theme.secondary}">agents &amp; tools ${groups[1].length}</text>`);
  return {
    width: 1280,
    height: 470,
    title: 'AI tool',
    body: parts.join(''),
    extraCss: '.orbitOuter{transform-origin:640px 230px;animation:orbitSpin 36s linear infinite}.orbitInner{transform-origin:640px 230px;animation:orbitSpin 36s linear infinite reverse}.satOuter{transform-box:fill-box;transform-origin:center;animation:orbitSpin 36s linear infinite reverse}.satInner{transform-box:fill-box;transform-origin:center;animation:orbitSpin 36s linear infinite}@keyframes orbitSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}'
  };
}

function statsCard(theme, data) {
  const stats = data.stats;
  const metrics = [
    ['Commits', stats.commits, theme.accent],
    ['PR', stats.pullRequests, '#6CB6FF'],
    ['Issues', stats.issues, '#B58CFF'],
    ['Stars', stats.stars, '#5FD38D'],
    ['Repos', stats.repos, '#F2B84B']
  ];
  const maxValue = Math.max(...metrics.map(([, value]) => value), 1);
  const parts = [heading(theme, 'STATS', 32, 50, data.sample, 586)];
  const xLine = 44;
  const y0 = 100;
  const step = 48;
  parts.push(`<path class="draw" d="M${xLine} ${y0 - 12} V${y0 + step * (metrics.length - 1) + 12}" stroke="${theme.accent}" stroke-width="3" fill="none"/>`);
  metrics.forEach(([label, value, color], i) => {
    const y = y0 + i * step;
    const prefixColor = ensureContrast(color, theme.bg, 4.5);
    parts.push(`<circle class="fade" cx="${xLine}" cy="${y}" r="7" fill="${theme.bg}" stroke="${theme.accent}" stroke-width="3"/>`);
    parts.push(`<text class="fade" x="${xLine + 32}" y="${y + 5}" font-size="17" fill="${theme.accent}">${hash(label)}</text>`);
    parts.push(`<text class="fade" x="${xLine + 132}" y="${y + 5}" font-size="17" fill="${theme.text}"><tspan fill="${prefixColor}">${esc(label)}:</tspan> ${value.toLocaleString('en-US')}</text>`);
    const filled = Math.max(value > 0 ? 1 : 0, Math.round((value / maxValue) * 10));
    for (let j = 0; j < 10; j++) {
      const on = j < filled;
      parts.push(square(404 + j * 15, y - 8, 12, on ? prefixColor : theme.squares[0], 0, 'pop', 1, on ? 'none' : theme.border));
    }
  });
  parts.push(`<text x="32" y="340" font-size="12" fill="${theme.secondary}"><tspan fill="${theme.accent}">$</tspan> git shortlog -sn --no-merges</text>`);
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
  const parts = [heading(theme, 'LANGUAGES', 32, 50, data.sample)];
  if (!data.sample) parts.push(`<text x="598" y="54" font-size="12" fill="${theme.secondary}" text-anchor="end">${sorted.length} tracked</text>`);
  const meterX = 170;
  const meterSize = 10;
  const meterGap = 3;
  rows.forEach((lang, ri) => {
    const y = 92 + ri * 40;
    const pct = percentages[ri];
    const pctText = pct.toFixed(1).replace(/\.0$/, '');
    const color = ensureContrast(lang.color || LANGUAGE_COLORS[lang.name] || theme.accent, theme.bg, 3);
    const filled = Math.max(pct > 0 ? 1 : 0, Math.round((pct / 100) * 25));
    parts.push(`<circle cx="36" cy="${y - 5}" r="5" fill="${color}"/>`);
    parts.push(`<text x="48" y="${y}" font-size="14" font-weight="${ri === 0 ? 700 : 400}" fill="${theme.text}">${esc(lang.name)}</text>`);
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
  const active = days.map((day) => day.contributionCount).filter((count) => count > 0).sort((a, b) => a - b);
  const quantile = (p) => active.length ? active[Math.min(active.length - 1, Math.round((active.length - 1) * p))] : 0;
  const thresholds = [quantile(0.25), quantile(0.5), quantile(0.75)];
  const levelFor = (count) => count === 0 ? 0 : Math.min(4, 1 + thresholds.filter((threshold) => count > threshold).length);
  const parts = [heading(theme, 'STREAK', 44, 50, data.sample)];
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
      parts.push(square(x0 + wi * (cell + gap), y0 + di * rowStep, cell, fill, 0, 'pop'));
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
    ['total', data.calendar.totalContributions.toLocaleString('en-US'), 'last 12 months', theme.squares[3]],
    ['current', `${computed.current.length} days`, `${computed.current.start ? fmtDate(computed.current.start) : '-'} - ${computed.current.end ? fmtDate(computed.current.end) : '-'}`, theme.accent],
    ['longest', `${computed.longest.length} days`, `${computed.longest.start ? fmtDate(computed.longest.start) : '-'} - ${computed.longest.end ? fmtDate(computed.longest.end) : '-'}`, '#6CB6FF']
  ];
  let y = 106;
  for (const [label, value, range, color] of rows) {
    const prefixColor = ensureContrast(color, theme.bg, 4.5);
    parts.push(`<circle class="fade" cx="862" cy="${y}" r="7" fill="${theme.bg}" stroke="${theme.accent}" stroke-width="3"/>`);
    parts.push(`<text class="fade" x="${sx}" y="${y}" font-size="14" fill="${theme.accent}">${hash(label)}</text>`);
    parts.push(`<text class="fade" x="${sx + 84}" y="${y}" font-size="14" fill="${prefixColor}">${esc(label)}:</text>`);
    parts.push(`<text class="fade" x="1232" y="${y}" font-size="12" fill="${theme.secondary}" text-anchor="end">${esc(range)}</text>`);
    parts.push(`<text x="${sx}" y="${y + 36}" font-size="30" font-weight="700" fill="${theme.text}">${esc(value)}</text>`);
    y += 100;
  }
  return { width: 1280, height: 396, title: 'Streak', body: parts.join('') };
}

const PROJECT_DESC_LINES = Math.min(3, Math.max(1, ...config.projects.slice(0, 4).map((project) => wrap(project.description, 60).length)));

function projectCard(theme, project, data) {
  const parts = [];
  parts.push(`<text x="36" y="54" font-size="26" font-weight="700" fill="${theme.text}">${esc(project.name)}</text>`);
  const repo = (data.repositories || []).find((entry) => entry.name.toLowerCase() === project.name.toLowerCase());
  if (repo) {
    parts.push(`<g transform="translate(546, 41) scale(0.8)" fill="${theme.secondary}"><path d="M8 1l2.06 4.18 4.61.67-3.34 3.25.79 4.6L8 11.53l-4.12 2.17.79-4.6L1.33 5.85l4.61-.67z"/></g>`);
    parts.push(`<text x="594" y="54" font-size="14" fill="${theme.secondary}" text-anchor="end">${repo.stars.toLocaleString('en-US')}</text>`);
  }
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
  const parts = [heading(theme, 'PROJECTS', 44, 50)];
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
  parts.push(`<text x="96" y="60" font-size="21" font-weight="700" fill="${theme.text}">${esc(link.label)}</text>`);
  parts.push(`<text x="96" y="84" font-size="11" fill="${theme.secondary}">${esc(link.handle || link.href)}</text>`);
  parts.push(`<text x="252" y="68" font-size="20" fill="${theme.accent}">-&gt;</text>`);
  return { width: 300, height: 110, title: `${link.label} link`, body: parts.join('') };
}

function footerCard(theme, data) {
  const parts = [];
  parts.push(`<text x="48" y="44" font-size="21" fill="${theme.text}"><tspan fill="${theme.accent}">$</tspan> git push origin main</text>`);
  parts.push(`<rect class="blink" x="318" y="25" width="12" height="22" rx="2" fill="${theme.accent}"/>`);
  const at = data.fetchedAt ? new Date(data.fetchedAt) : null;
  const stamp = data.sample || !at
    ? 'sample data'
    : `rendered ${at.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'Asia/Jakarta' })} ${at.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Jakarta' })} WIB`;
  parts.push(`<text x="1232" y="44" font-size="12" fill="${theme.secondary}" text-anchor="end">${esc(stamp)}</text>`);
  parts.push(`<text class="fade" x="48" y="68" font-size="14" fill="${theme.accent}"><tspan fill="${theme.secondary}">${hash('footer')}</tspan> Everything up-to-date <tspan fill="${theme.secondary}">(HEAD -&gt; main)</tspan></text>`);
  parts.push(`<line x1="48" y1="150" x2="1232" y2="150" stroke="${theme.border}" stroke-width="2" stroke-linecap="round"/>`);

  const start = -120;
  const end = 1290;
  const travel = end - start;
  const duration = 16;
  const css = [];
  for (let i = 0; i < 25; i++) {
    const x = 50 + i * 45;
    const y = i % 2 === 0 ? 140 : 144;
    const appear = Math.max(0, ((x + 10 - start) / travel) * 100);
    const fadeIn = appear + 1.2;
    const hold = Math.min(96, fadeIn + 6);
    const fadeOut = Math.min(99, hold + 2);
    const gone = Math.min(100, fadeOut + 2);
    css.push(`@keyframes pawFade${i}{0%,${appear.toFixed(2)}%{opacity:0}${(appear + 0.6).toFixed(2)}%{opacity:0.35}${fadeIn.toFixed(2)}%{opacity:0.7}${hold.toFixed(2)}%{opacity:0.7}${fadeOut.toFixed(2)}%{opacity:0.4}${gone.toFixed(2)}%{opacity:0}100%{opacity:0}}`);
    css.push(`.paw${i}{animation:pawFade${i} ${duration}s linear infinite}`);
    parts.push(pawFigure(theme, x, y, i % 2 === 0 ? -8 : 8, 0, `paw${i}`));
  }
  css.push(`.catTraverse{animation:catTraverse ${duration}s linear infinite}`);
  css.push(`@keyframes catTraverse{from{transform:translateX(${start}px)}to{transform:translateX(${end}px)}}`);
  css.push(CAT_CSS);
  parts.push(`<g class="catTraverse"><g transform="translate(0, 78)">${catFigure(theme)}</g></g>`);

  return {
    width: 1280,
    height: 170,
    title: 'Footer',
    body: parts.join(''),
    extraCss: '.blink{animation:blink 1s steps(1) infinite}@keyframes blink{0%,49%{opacity:1}50%,100%{opacity:0}}' + css.join('')
  };
}

function arcadeCard(theme, data, compact = false) {
  const days = data.calendar.days;
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  const cols = weeks.length;
  const cell = compact ? 6 : 18;
  const gap = compact ? 1 : 4;
  const pitch = cell + gap;
  const width = compact ? 420 : 1280;
  const x0 = Math.max(compact ? 22 : 44, Math.round((width - (cols * pitch - gap)) / 2));
  const y0 = compact ? 72 : 104;
  const duration = 72;
  const activeDays = days.filter((day) => day.contributionCount > 0).length;
  const totalContribs = (data.calendar.totalContributions || 0).toLocaleString("en-US");
  const parts = compact
    ? [`<text x="${x0}" y="32" font-size="15" font-weight="700" letter-spacing="2" fill="${theme.text}">ARCADE</text>`, `<text x="${width - 22}" y="32" font-size="10" fill="${theme.secondary}" text-anchor="end"><tspan fill="${theme.accent}">//</tspan> ${activeDays} squares, ${totalContribs} contributions</text>`]
    : [heading(theme, 'ARCADE', x0, 50), `<text x="${width - 44}" y="50" font-size="11" fill="${theme.secondary}" text-anchor="end"><tspan fill="${theme.accent}">//</tspan> ${activeDays} squares, ${totalContribs} contributions</text>`];
  const months = [];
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
        weeks: 0
      };
      months.push(month);
    }
    month.weeks += 1;
  });
  months.forEach((month, mi) => {
    if (mi === 0 && month.weeks < 3) return;
    parts.push(`<text x="${x0 + month.firstWeek * pitch}" y="${y0 - 14}" font-size="${compact ? 7 : 11}" fill="${theme.secondary}">${esc(month.label)}</text>`);
  });
  const pathCells = [];
  for (let row = 0; row < 7; row++) {
    if (row % 2 === 0) for (let c = 0; c < cols; c++) pathCells.push([c, row]);
    else for (let c = cols - 1; c >= 0; c--) pathCells.push([c, row]);
  }
  const indexOf = new Map(pathCells.map(([c, r], i) => [`${c},${r}`, i]));
  const steps = pathCells.length;
  const pathLen = (steps - 1) * pitch;
  const bodyLen = pitch * (compact ? 7 : 8);
  const max = Math.max(...days.map((day) => day.contributionCount), 1);
  const levelFor = (count) => count === 0 ? 0 : Math.min(4, Math.max(1, Math.ceil((Math.log10(count + 1) / Math.log10(max + 1)) * 4)));
  weeks.forEach((week, wi) => {
    week.forEach((day, di) => {
      const index = indexOf.get(`${wi},${di}`);
      const level = levelFor(day.contributionCount);
      const eaten = index !== undefined && day.contributionCount > 0;
      const eatenAt = eaten ? ((((index * pitch - bodyLen) / pathLen) % 1) + 1) % 1 * duration : 0;
      const delay = eaten ? -((duration - eatenAt) % duration) : 0;
      parts.push(square(x0 + wi * pitch, y0 + di * pitch, cell, theme.squares[level], delay, eaten ? 'eaten' : '', 1, 'none'));
    });
  });
  const d = pathCells.map(([c, r], i) => `${i === 0 ? 'M' : 'L'}${x0 + c * pitch + cell / 2} ${y0 + r * pitch + cell / 2}`).join(' ');
  const headLen = pitch * 1.7;
  const tailLen = pitch * (compact ? 2 : 2.2);
  const midEnd = bodyLen * 0.62;
  const coreEnd = bodyLen - headLen;
  const glintLen = pitch * 1.05;
  const segmentPath = (cls, length, strokeWidth, color, opacity) =>
    `<path class="${cls}" d="${d}" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
  parts.push('<g class="snakeWrap">');
  parts.push(segmentPath('snakeHalo', bodyLen, cell * 1.5, theme.squares[3], 0.13));
  parts.push(segmentPath('snakeTail', tailLen, Math.max(2, cell * 0.3), theme.squares[2], 0.8));
  parts.push(segmentPath('snakeMid', midEnd - tailLen, Math.max(3, cell * 0.52), mixHex(theme.squares[3], theme.squares[2], 0.45), 0.92));
  parts.push(segmentPath('snakeCore', coreEnd - midEnd, Math.max(4, cell * 0.74), theme.squares[3], 1));
  parts.push(segmentPath('snakeHead', headLen, Math.max(5, cell * 0.98), theme.squares[4], 1));
  parts.push(segmentPath('snakeGlint', glintLen, Math.max(1, cell * 0.12), theme.text, 0.45));
  parts.push('</g>');
  const segmentCss = (cls, length, width, shift = 0) =>
    `.${cls}{stroke-dasharray:${length.toFixed(1)} ${(pathLen - length).toFixed(1)};stroke-width:${width};animation:snakeMove ${duration}s linear infinite;animation-delay:${(-((shift / pathLen) * duration)).toFixed(2)}s}`;
  return {
    width,
    height: y0 + 7 * pitch - gap + (compact ? 18 : 24),
    title: 'Arcade',
    body: parts.join(''),
    extraCss:
      `.eaten{transform-box:fill-box;transform-origin:center;animation:eaten ${duration}s linear infinite}` +
      `@keyframes eaten{0%{opacity:1;transform:scale(1)}0.4%{opacity:0.16;transform:scale(0.68)}6%{opacity:0.16;transform:scale(0.68)}14%{opacity:1;transform:scale(1)}100%{opacity:1;transform:scale(1)}}` +
      `.snakeWrap{animation:snakeFade ${duration}s linear infinite}@keyframes snakeFade{0%{opacity:0}2%,98%{opacity:1}100%{opacity:0}}` +
      segmentCss('snakeHalo', bodyLen, cell * 1.5, 0) +
      segmentCss('snakeTail', tailLen, Math.max(2, cell * 0.3), 0) +
      segmentCss('snakeMid', midEnd - tailLen, Math.max(3, cell * 0.52), tailLen) +
      segmentCss('snakeCore', coreEnd - midEnd, Math.max(4, cell * 0.74), midEnd) +
      segmentCss('snakeHead', headLen, Math.max(5, cell * 0.98), coreEnd) +
      segmentCss('snakeGlint', glintLen, Math.max(1, cell * 0.12), bodyLen - glintLen) +
      `@keyframes snakeMove{from{stroke-dashoffset:0}to{stroke-dashoffset:-${pathLen}}}`
  };
}

function guestbookCard(theme) {
  const entries = guestbook.entries || [];
  const parts = [heading(theme, 'GUESTBOOK', 44, 50)];
  const xLine = 92;
  const y0 = 92;
  const step = 46;
  if (!entries.length) {
    parts.push(`<path class="draw" d="M${xLine} ${y0 - 12} V${y0 + 10}" stroke="${theme.accent}" stroke-width="3" fill="none"/>`);
    parts.push(`<circle class="fade" cx="${xLine}" cy="${y0}" r="7" fill="${theme.bg}" stroke="${theme.accent}" stroke-width="3"/>`);
    parts.push(`<text class="fade" x="124" y="${y0 + 5}" font-size="17" fill="${theme.accent}">${hash('guestbook')}</text>`);
    parts.push(`<text class="fade" x="222" y="${y0 + 5}" font-size="17" fill="${theme.text}"><tspan fill="${theme.secondary}">guestbook:</tspan> no messages yet, open an issue to say hi</text>`);
    for (let i = 0; i < 20; i++) {
      const v = seeded(i, 13);
      if (v < 0.3) continue;
      parts.push(square(222 + i * 15, y0 + 30, 9, theme.squares[v < 0.6 ? 1 : v < 0.85 ? 2 : 3], 0));
    }
    return { width: 1280, height: 160, title: 'Guestbook', body: parts.join('') };
  }
  parts.push(`<path class="draw" d="M${xLine} ${y0 - 12} V${y0 + step * (entries.length - 1) + 10}" stroke="${theme.accent}" stroke-width="3" fill="none"/>`);
  entries.forEach((entry, i) => {
    const y = y0 + i * step;
    const dateW = entry.date.length * 8.4 + 24;
    const authorW = (entry.author.length + 2) * 10.2;
    const room = Math.max(16, Math.floor((1232 - dateW - (222 + authorW) - 12) / 10.2));
    const message = entry.message.length > room ? `${entry.message.slice(0, room - 3)}...` : entry.message;
    parts.push(`<circle class="fade" cx="${xLine}" cy="${y}" r="7" fill="${theme.bg}" stroke="${theme.accent}" stroke-width="3"/>`);
    parts.push(`<text class="fade" x="124" y="${y + 5}" font-size="17" fill="${theme.accent}">${hash(entry.author + entry.date)}</text>`);
    parts.push(`<text class="fade" x="222" y="${y + 5}" font-size="17" fill="${theme.text}"><tspan fill="${ensureContrast('#6CB6FF', theme.bg, 4.5)}">${esc(entry.author)}:</tspan> ${esc(message)}</text>`);
    parts.push(`<text class="fade" x="1232" y="${y + 5}" font-size="14" fill="${theme.secondary}" text-anchor="end">${esc(entry.date)}</text>`);
  });
  return { width: 1280, height: y0 + step * (entries.length - 1) + 40, title: 'Guestbook', body: parts.join('') };
}

const MOBILE_CARDS = ['header', 'meta', 'about', 'stack', 'ai-orbit', 'stats', 'languages', 'streak', 'arcade', 'projects-heading', 'guestbook', 'footer', ...config.projects.slice(0, 4).map((project) => `project-${project.name}`), ...config.links.map((_, i) => `link-${i}`)];

const CAT_CSS = '.catWalk{animation:catBob 12s ease-in-out infinite}@keyframes catBob{0%,50%,100%{transform:translateY(0)}25%,75%{transform:translateY(-2px)}}.catTail{transform-box:fill-box;transform-origin:100% 100%;animation:tailSway 12s ease-in-out infinite}@keyframes tailSway{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(8deg)}}.legA,.legB{transform-box:fill-box;transform-origin:top center;animation:legSwing 12s ease-in-out infinite}.legB{animation-direction:reverse}@keyframes legSwing{0%,100%{transform:rotate(-12deg)}50%{transform:rotate(12deg)}65%{transform:rotate(6deg) translateY(-3px)}85%{transform:rotate(-6deg) translateY(-3px)}}';

function mobileCard(theme, title, blocks) {
  const width = 420;
  const pad = 22;
  const right = width - pad;
  const parts = [];
  let y = 32;
  parts.push(`<text x="${pad}" y="${y}" font-size="15" font-weight="700" letter-spacing="2" fill="${theme.text}">${esc(title)}</text>`);
  y += 14;
  parts.push(`<line x1="${pad}" y1="${y}" x2="${right}" y2="${y}" stroke="${theme.border}" stroke-width="1.5"/>`);
  y += 20;
  for (const block of blocks) {
    if (block.kind === 'row') {
      parts.push(`<text x="${pad}" y="${y}" font-size="11" fill="${theme.accent}">${hash(block.text)}</text>`);
      parts.push(`<text x="${pad + 66}" y="${y}" font-size="11" font-weight="700" fill="${block.color || theme.accent}">${esc(block.prefix)}:</text>`);
      if (block.right) parts.push(`<text x="${right}" y="${y}" font-size="10" fill="${theme.secondary}" text-anchor="end">${esc(block.right)}</text>`);
      y += 16;
      for (const line of wrap(block.text, Math.floor((right - pad - 10) / 7.2)).slice(0, 3)) {
        parts.push(`<text x="${pad + 10}" y="${y}" font-size="12" fill="${theme.text}">${esc(line)}</text>`);
        y += 16;
      }
      y += 10;
    } else if (block.kind === 'label') {
      parts.push(`<text x="${pad}" y="${y}" font-size="10" font-weight="700" letter-spacing="1.5" fill="${theme.secondary}">${esc(block.text.toUpperCase())}</text>`);
      if (block.right) parts.push(`<text x="${right}" y="${y}" font-size="9" fill="${theme.secondary}" text-anchor="end">${esc(block.right)}</text>`);
      y += 15;
    } else if (block.kind === 'chips') {
      let x = pad;
      for (const item of block.items) {
        const w = Math.round(16 + item.length * 5.7 + 8);
        if (x + w > right) { x = pad; y += 25; }
        parts.push(`<g transform="translate(${x}, ${y - 11})"><rect width="${w}" height="20" rx="6" fill="${theme.squares[0]}" stroke="${theme.border}"/><circle cx="8" cy="10" r="2.5" fill="${block.color || theme.accent}"/><text x="15" y="13.5" font-size="9.5" fill="${theme.text}">${esc(item)}</text></g>`);
        x += w + 6;
      }
      y += 25;
    } else if (block.kind === 'kv') {
      parts.push(`<text x="${pad}" y="${y}" font-size="11" fill="${theme.secondary}">${esc(block.label)}</text>`);
      parts.push(`<text x="${right}" y="${y}" font-size="12" font-weight="700" fill="${theme.text}" text-anchor="end">${esc(block.value)}</text>`);
      y += 21;
    } else if (block.kind === 'meter') {
      parts.push(`<text x="${pad}" y="${y}" font-size="11" fill="${theme.text}">${esc(block.label)}</text>`);
      parts.push(`<text x="${right}" y="${y}" font-size="10" fill="${theme.secondary}" text-anchor="end">${esc(block.value)}</text>`);
      const filled = Math.max(block.pct > 0 ? 1 : 0, Math.round((block.pct / 100) * 20));
      for (let i = 0; i < 20; i++) parts.push(square(pad + i * 18, y + 5, 10, i < filled ? block.color : theme.squares[0], 0, 'pop', 1, i < filled ? 'none' : theme.border));
      y += 28;
    }
  }
  return { width, height: y + 8, title, body: parts.join('') };
}

function mobileFooterCard(theme, data) {
  const at = data.fetchedAt ? new Date(data.fetchedAt) : null;
  const stamp = data.sample || !at
    ? 'sample data'
    : `${at.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Jakarta' })} WIB`;
  const parts = [];
  parts.push(`<text x="22" y="32" font-size="14" fill="${theme.text}"><tspan fill="${theme.accent}">$</tspan> git push origin main</text>`);
  parts.push(`<rect class="blink" x="198" y="21" width="8" height="15" rx="1.5" fill="${theme.accent}"/>`);
  parts.push(`<text x="22" y="52" font-size="9" fill="${theme.accent}"><tspan fill="${theme.secondary}">${hash('footer')}</tspan> Everything up-to-date</text>`);
  parts.push(`<text x="398" y="52" font-size="9" fill="${theme.secondary}" text-anchor="end">${esc(stamp)}</text>`);
  parts.push(`<line x1="22" y1="120" x2="398" y2="120" stroke="${theme.border}" stroke-width="2" stroke-linecap="round"/>`);
  for (let i = 0; i < 8; i++) {
    parts.push(pawFigure(theme, 300 - i * 38, 112 + (i % 2 === 0 ? 0 : 4), i % 2 === 0 ? -8 : 8, Math.max(0.08, 0.7 - i * 0.07)));
  }
  parts.push(`<g transform="translate(320, 48)">${catFigure(theme)}</g>`);
  return {
    width: 420,
    height: 140,
    title: 'Footer',
    body: parts.join(''),
    extraCss: '.blink{animation:blink 1s steps(1) infinite}@keyframes blink{0%,49%{opacity:1}50%,100%{opacity:0}}' + CAT_CSS
  };
}

function mobileHeaderCard(theme, avatar) {
  const orderedQuotes = seededShuffle(quotes, new Date().toISOString().slice(0, 10));
  const parts = [];
  const cell = 3;
  const gap = 1;
  for (let y = 0; y < 20; y++) {
    for (let x = 0; x < 20; x++) {
      const level = avatar[(y * 2) * 40 + x * 2];
      parts.push(square(22 + x * (cell + gap), 24 + y * (cell + gap), cell, theme.squares[level], 0));
    }
  }
  parts.push(`<text x="94" y="42" font-size="20" font-weight="700" fill="${theme.text}">${esc(config.headerName)}</text>`);
  const roleLines = wrap(config.role, 40).slice(0, 2);
  roleLines.forEach((line, i) => parts.push(`<text x="94" y="${62 + i * 14}" font-size="11" fill="${theme.secondary}">${esc(line)}</text>`));
  parts.push(`<text x="94" y="${62 + roleLines.length * 14}" font-size="11" fill="${theme.secondary}">${esc(config.location)} // ${esc(config.fullName)}</text>`);
  const y0 = 112;
  orderedQuotes.forEach((quote, i) => {
    parts.push(`<g class="q q${i}" style="animation-delay:${i * 12}s">`);
    wrap(quote.text, 50).slice(0, 3).forEach((line, li) => parts.push(`<text x="22" y="${y0 + li * 15}" font-size="12" fill="${theme.text}">${esc(line)}</text>`));
    parts.push(`<text x="22" y="${y0 + 45}" font-size="10" fill="${theme.secondary}">- ${esc(quote.author)}</text>`);
    parts.push('</g>');
  });
  return { width: 420, height: y0 + 62, title: 'Header', body: parts.join(''), extraCss: quoteCss(orderedQuotes.length) };
}

function mobileMetaCard(theme, data) {
  const top = [...(data.languages || [])].sort((a, b) => b.size - a.size)[0]?.name || '-';
  const joined = data.createdAt ? new Date(data.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }) : '-';
  const rows = [
    ['Profile Views', Number.isFinite(data.profileViews) ? data.profileViews.toLocaleString('en-US') : '-'],
    ['Followers', String(data.followers ?? '-')],
    ['Repos', String(data.stats?.repos ?? '-')],
    ['Joined', joined],
    ['Top Lang', top]
  ];
  return mobileCard(theme, 'Profile', rows.map(([label, value]) => ({ kind: 'kv', label, value })));
}

function mobileGuestbookCard(theme) {
  const entries = guestbook.entries || [];
  if (!entries.length) {
    return mobileCard(theme, 'Guestbook', [{ kind: 'row', prefix: 'guestbook', color: theme.secondary, text: 'no messages yet, open an issue to say hi' }]);
  }
  return mobileCard(theme, 'Guestbook', entries.map((entry) => ({ kind: 'row', prefix: entry.author, color: '#6CB6FF', text: entry.message, right: entry.date })));
}

function miniProjectCard(theme, project, data) {
  const width = 170;
  const lines = wrap(project.description, 27).slice(0, 4);
  const height = 56 + lines.length * 11;
  const parts = [];
  parts.push(`<text x="10" y="22" font-size="14" font-weight="700" fill="${theme.text}">${esc(project.name)}</text>`);
  const repo = (data.repositories || []).find((entry) => entry.name.toLowerCase() === project.name.toLowerCase());
  if (repo) {
    parts.push(`<g transform="translate(132, 12) scale(0.5)" fill="${theme.secondary}"><path d="M8 1l2.06 4.18 4.61.67-3.34 3.25.79 4.6L8 11.53l-4.12 2.17.79-4.6L1.33 5.85l4.61-.67z"/></g>`);
    parts.push(`<text x="160" y="22" font-size="9" fill="${theme.secondary}" text-anchor="end">${repo.stars}</text>`);
  }
  const color = ensureContrast(LANGUAGE_COLORS[project.language] || theme.accent, theme.bg, 3);
  parts.push(`<circle cx="14" cy="35" r="3.5" fill="${color}"/><text x="22" y="38" font-size="8" fill="${theme.secondary}">${esc(project.language)}</text>`);
  lines.forEach((line, i) => parts.push(`<text x="10" y="${52 + i * 11}" font-size="8.5" fill="${theme.text}">${esc(line)}</text>`));
  return { width, height, title: `Project ${project.name}`, body: parts.join('') };
}

function miniLinkCard(theme, link) {
  const width = 72;
  const height = 92;
  const icon = SIMPLE_ICONS[link.icon] || SIMPLE_ICONS[link.label];
  const parts = [`<rect x="4" y="4" width="${width - 8}" height="${height - 8}" rx="10" fill="${theme.squares[0]}" stroke="${theme.border}"/>`];
  if (icon) {
    const raw = link.label === 'GitHub' || icon.hex === '000000' ? theme.text : `#${icon.hex}`;
    const color = ensureContrast(raw, theme.squares[0], 3);
    parts.push(`<g transform="translate(26, 22) scale(0.833)" fill="${color}"><path d="${icon.path}"/></g>`);
  }
  parts.push(`<text x="${width / 2}" y="72" font-size="7.5" fill="${theme.text}" text-anchor="middle">${esc(link.label)}</text>`);
  return { width, height, title: `${link.label} link`, body: parts.join('') };
}

function mobileCards(theme, data, avatar) {
  const cards = {};
  cards.header = mobileHeaderCard(theme, avatar);
  cards.meta = mobileMetaCard(theme, data);
  const entries = config.about.map((item, i) => i === 0 ? { ...item, prefix: 'now' } : item);
  cards.about = mobileCard(theme, 'About', entries.map((item) => ({ kind: 'row', prefix: item.prefix, color: aboutPrefixColor(theme, item.prefix), text: item.message, right: item.date })));
  const groupColors = [theme.accent, '#6CB6FF', '#5FD38D', '#B58CFF'];
  const stackBlocks = [];
  config.stackGroups.forEach((group, i) => {
    stackBlocks.push({ kind: 'label', text: group.label, right: `${group.items.length} tools` });
    stackBlocks.push({ kind: 'chips', items: group.items, color: groupColors[i % groupColors.length] });
  });
  cards.stack = mobileCard(theme, 'Stack', stackBlocks);
  const aiBlocks = [];
  config.aiGroups.forEach((group, i) => {
    aiBlocks.push({ kind: 'label', text: group.label, right: `${group.items.length} tools` });
    aiBlocks.push({ kind: 'chips', items: group.items, color: i === 0 ? theme.accent : '#6CB6FF' });
  });
  cards['ai-orbit'] = mobileCard(theme, 'AI tool', aiBlocks);
  const stats = data.stats;
  const metrics = [['Commits', stats.commits, theme.accent], ['PR', stats.pullRequests, '#6CB6FF'], ['Issues', stats.issues, '#B58CFF'], ['Stars', stats.stars, '#5FD38D'], ['Repos', stats.repos, '#F2B84B']];
  const maxMetric = Math.max(...metrics.map(([, value]) => value), 1);
  cards.stats = mobileCard(theme, 'Stats', metrics.map(([label, value, color]) => ({ kind: 'meter', label, value: value.toLocaleString('en-US'), pct: (value / maxMetric) * 100, color: ensureContrast(color, theme.bg, 3) })));
  const sorted = [...(data.languages || [])].sort((a, b) => b.size - a.size);
  const total = sorted.reduce((sum, lang) => sum + lang.size, 0) || 1;
  const rows = sorted.slice(0, 6);
  const rest = sorted.slice(6);
  if (rest.length) rows.push({ name: 'Other', size: rest.reduce((sum, lang) => sum + lang.size, 0), color: theme.secondary });
  const pcts = rows.map((lang) => Math.round((lang.size / total) * 1000) / 10);
  const residual = Math.round((100 - pcts.reduce((a, b) => a + b, 0)) * 10) / 10;
  if (pcts.length) { const top = pcts.indexOf(Math.max(...pcts)); pcts[top] = Math.round((pcts[top] + residual) * 10) / 10; }
  cards.languages = mobileCard(theme, 'Languages', rows.map((lang, i) => ({ kind: 'meter', label: lang.name, value: `${pcts[i]}%`, pct: pcts[i], color: ensureContrast(lang.color || LANGUAGE_COLORS[lang.name] || theme.accent, theme.bg, 3) })));
  const days = data.calendar.days;
  const computed = streaksFor(days);
  cards.streak = mobileCard(theme, 'Streak', [
    { kind: 'row', prefix: 'total', color: theme.squares[3], text: `${data.calendar.totalContributions.toLocaleString('en-US')} contributions`, right: 'last 12 months' },
    { kind: 'row', prefix: 'current', color: theme.accent, text: `${computed.current.length} days`, right: `${computed.current.start ? fmtDate(computed.current.start) : '-'} - ${computed.current.end ? fmtDate(computed.current.end) : '-'}` },
    { kind: 'row', prefix: 'longest', color: '#6CB6FF', text: `${computed.longest.length} days`, right: `${computed.longest.start ? fmtDate(computed.longest.start) : '-'} - ${computed.longest.end ? fmtDate(computed.longest.end) : '-'}` }
  ]);
  for (const project of config.projects.slice(0, 4)) cards[`project-${project.name}`] = miniProjectCard(theme, project, data);
  config.links.forEach((link, i) => { cards[`link-${i}`] = miniLinkCard(theme, link); });
  cards.arcade = arcadeCard(theme, data, true);
  cards['projects-heading'] = mobileCard(theme, 'Projects', []);
  cards.guestbook = mobileGuestbookCard(theme);
  cards.footer = mobileFooterCard(theme, data);
  return cards;
}

const ASSET_BASE = `https://raw.githubusercontent.com/${config.username}/${config.username}/output/profile/cards`;
const ASSET_VERSION = Date.now().toString(36);

function assetUrl(theme, name) {
  return `${ASSET_BASE}/${theme}/${name}.svg?v=${ASSET_VERSION}`;
}

function picture(name, width, alt) {
  const mobile = MOBILE_CARDS.includes(name);
  const sources = [];
  if (mobile) sources.push(`<source media="(prefers-color-scheme: dark) and (max-width: 768px)" srcset="${assetUrl('mobile/dark', name)}">`);
  sources.push(`<source media="(prefers-color-scheme: dark)" srcset="${assetUrl('dark', name)}">`);
  if (mobile) sources.push(`<source media="(max-width: 768px)" srcset="${assetUrl('mobile/light', name)}">`);
  return `<picture>${sources.join('')}<img src="${assetUrl('light', name)}" width="${width}%" alt="${esc(alt)}"></picture>`;
}

function readme() {
  const projects = config.projects.slice(0, 4);
  const projectPictures = projects.map((project) => `<a href="${project.url}">${picture(`project-${project.name}`, 49, `${project.name}: ${project.description}`)}</a>`);
  const linkWidth = Math.min(23, Math.floor(100 / config.links.length) - 1);
  const links = config.links.map((link, i) => `<a href="${link.href}">${picture(`link-${i}`, linkWidth, `${link.label}: ${link.href}`)}</a>`).join(' ');
  const guestbookLink = `<a href="https://github.com/${config.username}/${config.username}/issues/new?template=guestbook.yml">${picture('guestbook', 100, 'Guestbook messages from visitors, open an issue to sign it')}</a>`;
  return `${picture('header', 100, `${config.fullName} profile header`)}

${picture('meta', 100, 'Profile views, followers, repos, joined and top language')}

${picture('about', 100, 'About me as a git log')}

${picture('stack', 100, 'Tech stack grouped by category: languages, web and markup, frameworks and runtime, tools and infra')}

${picture('ai-orbit', 100, 'AI tools: assistants and agents orbiting the AI center')}

<p align="center">${picture('stats', 49, 'GitHub stats: commits, pull requests, issues, stars and repos')} ${picture('languages', 49, 'Language breakdown by repository size')}</p>

${picture('streak', 100, 'Contribution calendar with the current and longest streak')}

${picture('arcade', 100, 'Contribution arcade: a snake eating contribution squares')}

${picture('projects-heading', 100, 'Projects')}

<p align="center">${projectPictures[0]} ${projectPictures[1]}</p>

<p align="center">${projectPictures[2]} ${projectPictures[3]}</p>

<p align="center">${links}</p>

${guestbookLink}

${picture('footer', 100, 'Terminal footer: everything up-to-date, with a cat walking across')}
`;
}

function previewHtml() {
  const names = [
    'header', 'meta', 'about', 'stack', 'ai-orbit', 'stats', 'languages', 'streak', 'arcade', 'projects-heading',
    ...config.projects.slice(0, 4).map((project) => `project-${project.name}`),
    ...config.links.map((_, i) => `link-${i}`),
    'guestbook',
    'footer'
  ];
  const section = (theme) => names.map((name) => `<img src="./cards/${theme}/${name}.svg" alt="${name}">`).join('\n');
  const mobileSection = (theme) => MOBILE_CARDS.map((name) => `<img src="./cards/mobile/${theme}/${name}.svg" alt="${name}-mobile">`).join('\n');
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Profile cards preview</title>
<style>body{margin:0;font-family:monospace}.wrap{max-width:852px;margin:0 auto;padding:24px}.wrap.mobile{max-width:420px}.dark{background:#0d1117;color:#FBF3EC}.light{background:#ffffff;color:#1E0B0C}img{display:block;width:100%;height:auto;margin:0 0 18px}</style></head>
<body>
<section class="light"><div class="wrap"><h1>Light</h1>${section('light')}</div></section>
<section class="dark"><div class="wrap"><h1>Dark</h1>${section('dark')}</div></section>
<section class="light"><div class="wrap mobile"><h1>Mobile light</h1>${mobileSection('light')}</div></section>
<section class="dark"><div class="wrap mobile"><h1>Mobile dark</h1>${mobileSection('dark')}</div></section>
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
      ['arcade', arcadeCard(theme, data)],
      ['projects-heading', projectsHeading(theme)],
      ...config.projects.slice(0, 4).map((project) => [`project-${project.name}`, projectCard(theme, project, data)]),
      ...config.links.map((link, i) => [`link-${i}`, linkCard(theme, link)]),
      ['guestbook', guestbookCard(theme)],
      ['footer', footerCard(theme, data)]
    ];
    for (const [name, card] of cards) {
      const svg = await makeCard(theme, card.width, card.height, card.title, card.body, '', 12, card.extraCss || '');
      await fs.writeFile(path.join(cardsDir, theme.name, `${name}.svg`), svg);
    }
    const mobileDir = path.join(cardsDir, 'mobile', theme.name);
    await fs.mkdir(mobileDir, { recursive: true });
    for (const [name, card] of Object.entries(mobileCards(theme, data, avatarByTheme[theme.name]))) {
      const svg = await makeCard(theme, card.width, card.height, card.title, card.body, '', 12, card.extraCss || '');
      await fs.writeFile(path.join(mobileDir, `${name}.svg`), svg);
    }
  }

  await fs.writeFile(path.join(root, 'README.md'), readme());
  await fs.writeFile(path.join(here, 'preview.html'), previewHtml());
  console.log('Rendered profile cards and README.md');
}

await main();
