// christmas.mjs 와 xmas-tree.mjs 가 같이 쓰는 부분: 픽셀 화면, 트리, 설치 화면, 로고, 실행.
// 글자 한 칸을 ▀ 로 그려 위/아래 2픽셀로 쓴다 (전경색 = 위, 배경색 = 아래).

const FPS = 15;

// ───────────────────────── 유틸 ─────────────────────────
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const scale = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
export const pack = (c) =>
  (clamp(Math.round(c[0]), 0, 255) << 16) | (clamp(Math.round(c[1]), 0, 255) << 8) | clamp(Math.round(c[2]), 0, 255);
// 좌표로 정해지는 난수. 배경을 다시 만들어도 같은 모양이 나온다.
export const hash = (x, y = 0) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

export const SNOW = [232, 240, 252];
export const LIGHTS = [[255, 70, 70], [255, 205, 70], [80, 170, 255], [255, 120, 220], [120, 255, 150]];

// ───────────────────────── 장면의 바탕 클래스 ─────────────────────────
export class PixelScene {
  constructor(cols, rows, messages) {
    this.W = cols;
    this.H = rows;
    this.PH = rows * 2;
    this.time = 0;
    this.px = new Array(this.W * this.PH);
    this.messages = messages;
    this.msg = { i: 0, t: 0 };
  }

  set(buf, x, y, c) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && x < this.W && y >= 0 && y < this.PH) buf[y * this.W + x] = c;
  }
  blend(buf, x, y, c, a) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || x >= this.W || y < 0 || y >= this.PH) return;
    const i = y * this.W + x;
    buf[i] = mix(buf[i], c, a);
  }

  // snow: 가지 끝의 눈, shadow: 바닥 그림자 색
  buildTree(s, { snow, shadow }) {
    const t = this.tree;
    const trunk = 3;
    const body = t.h - trunk;
    const tiers = t.h > 34 ? 5 : 4;
    // 바닥 그림자
    for (let dx = -t.half; dx <= t.half; dx++) {
      const a = 0.45 * (1 - (dx / (t.half + 1)) ** 2);
      this.blend(s, t.x + dx, t.base, shadow, a);
      this.blend(s, t.x + dx, t.base + 1, shadow, a * 0.6);
    }
    for (let y = 0; y < trunk + 1; y++)
      for (let dx = -1; dx <= 1; dx++) this.set(s, t.x + dx, t.base - y, [92, 60, 40]);
    const halfAt = (y) => {
      const k = (y / body) * tiers;
      const i = Math.min(tiers - 1, Math.floor(k));
      return Math.round((t.half * (i * 0.82 + 0.15 + (k - i) * 1.25)) / (tiers * 0.82 + 0.4));
    };
    for (let y = 0; y < body; y++) {
      const hw = halfAt(y);
      const lastOfTier = y === body - 1 || halfAt(y + 1) < hw;
      for (let dx = -hw; dx <= hw; dx++) {
        const shade = 0.72 + 0.4 * hash(dx + 50, y) - (dx / (t.half + 1)) * 0.2;
        let c = scale([30, 104, 62], shade);
        if (lastOfTier) c = scale(c, 0.62);
        const rim = hw - Math.abs(dx);
        // 가지 끝에 얹힌 눈
        if (snow && hw > 1 && rim < 2 && hash(dx, y + 9) > (rim ? 0.6 : 0.2)) c = mix(c, SNOW, rim ? 0.6 : 0.85);
        this.set(s, t.x + dx, t.top + y, c);
      }
    }
    // 전구: 줄을 두른 것처럼 비스듬하게 배치
    this.bulbs = [];
    for (let y = 3, row = 0; y < body - 1; y += 3, row++) {
      const hw = halfAt(y) - 1;
      for (let dx = -hw + (row % 2); dx <= hw; dx += 4) {
        const yy = clamp(y + Math.round((dx / (hw + 1)) * 1.2), 1, body - 1);
        if (Math.abs(dx) > halfAt(yy)) continue;
        const n = this.bulbs.length;
        this.bulbs.push({ x: t.x + dx, y: t.top + yy, row, n, c: LIGHTS[(n * 3 + row) % LIGHTS.length], phase: rand(0, 6.28), speed: rand(2.2, 5) });
      }
    }
  }

  // 전구 밝기. 8초마다 깜빡이는 방식이 바뀐다.
  bulbLevel(b) {
    const t = this.time;
    const mode = Math.floor(t / 8) % 3;
    if (mode === 0) return Math.sin(t * b.speed + b.phase) > -0.1 ? 1 : 0.15; // 제각각
    if (mode === 1) return (Math.floor(t * 1.8) + b.n) % 2 ? 1 : 0.15; // 번갈아
    return (Math.floor(t * 5) - b.row + 600) % 4 < 2 ? 1 : 0.15; // 위에서 아래로 흐르기
  }

  // 트리 전구와 꼭대기 별
  drawTreeLights(px) {
    for (const b of this.bulbs) {
      const v = this.bulbLevel(b);
      if (v > 0.5) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) this.blend(px, b.x + dx, b.y + dy, b.c, 0.28);
      this.set(px, b.x, b.y, v > 0.5 ? mix(b.c, [255, 255, 255], 0.2) : scale(b.c, 0.35));
    }
    const { x: tx, top } = this.tree;
    const glow = 0.5 + 0.5 * Math.sin(this.time * 3);
    const gold = mix([255, 196, 60], [255, 246, 190], glow);
    for (let dy = -3; dy <= 3; dy++)
      for (let dx = -4; dx <= 4; dx++) this.blend(px, tx + dx, top - 2 + dy, gold, (0.12 + 0.14 * glow) * Math.max(0, 1 - Math.hypot(dx, dy) / 4.5));
    for (const [dx, dy] of [[0, -4], [-2, -2], [-1, -2], [0, -2], [1, -2], [2, -2], [-1, -3], [0, -3], [1, -3], [-1, -1], [0, -1], [1, -1]]) this.set(px, tx + dx, top + dy, gold);
  }

  toCells(px) {
    const { W, H } = this;
    const cells = new Array(W * H);
    for (let r = 0; r < H; r++)
      for (let c = 0; c < W; c++) {
        const a = pack(px[r * 2 * W + c]);
        const b = pack(px[(r * 2 + 1) * W + c]);
        cells[r * W + c] = a === b ? [' ', 0, b] : ['▀', a, b];
      }
    return cells;
  }

  stepMessage(dt) {
    this.msg.t += dt;
    if (this.msg.t > this.messages[this.msg.i].length / 14 + 6) this.msg = { i: (this.msg.i + 1) % this.messages.length, t: 0 };
  }

  renderMessage(cells, px, row) {
    const full = this.messages[this.msg.i];
    const text = full.slice(0, Math.floor(this.msg.t * 14));
    const x0 = this.W - full.length - 4;
    const put = (x, ch, fg) => {
      const i = row * this.W + x;
      if (x >= 0 && x < this.W) cells[i] = [ch, pack(fg), pack(px[2 * row * this.W + x])];
    };
    [...text].forEach((ch, k) => put(x0 + k, ch, ch === '$' && k === 0 ? [120, 230, 150] : [206, 216, 240]));
    if (text.length < full.length || Math.floor(this.time * 2) % 2) put(x0 + text.length, '_', [120, 230, 150]);
  }
}

// ───────────────────────── 출력 ─────────────────────────
// 윈도우 터미널은 COLORTERM 을 안 주는 경우가 많아서 Node 가 판단한 색 깊이도 같이 본다
const TRUECOLOR =
  /truecolor|24bit/i.test(process.env.COLORTERM ?? '') ||
  Boolean(process.env.WT_SESSION) ||
  (process.stdout.isTTY && process.stdout.getColorDepth?.() >= 24);

// 안전 모드: ▀ █ ╗ 같은 글자를 두 칸으로 그리는 콘솔(한국어 윈도우의 cmd 등)을 위해
// 모든 칸을 배경색만 칠한 공백으로 내보낸다. 세로 해상도는 절반이 되지만 줄이 밀리지 않는다.
let SAFE = process.argv.includes('--safe') || process.env.JM_XMAS_SAFE === '1';
const avg = (a, b) => (((((a >> 16) + (b >> 16)) >> 1) << 16) | (((((a >> 8) & 255) + ((b >> 8) & 255)) >> 1) << 8) | (((a & 255) + (b & 255)) >> 1));
const safeCell = (c) => {
  const ch = c[0];
  if (ch.charCodeAt(0) < 128) return c;
  if (ch === '▀') return [' ', 0, avg(c[1], c[2])];
  if (ch === '█') return [' ', 0, c[1]];
  return [' ', 0, c[2]]; // 로고 그림자 같은 선 글자는 뺀다
};
const sgr = (kind, c) => {
  const r = c >> 16, g = (c >> 8) & 255, b = c & 255;
  if (TRUECOLOR) return kind + ';2;' + r + ';' + g + ';' + b;
  const q = (v) => Math.round((v / 255) * 5);
  return kind + ';5;' + (16 + 36 * q(r) + 6 * q(g) + q(b));
};

// 지난 프레임과 달라진 칸만 내보내서 깜빡임과 출력량을 줄인다
function encode(cells, prev, W) {
  let out = '';
  let fg = -1, bg = -1, at = -1;
  for (let i = 0; i < cells.length; i++) {
    const c = SAFE ? safeCell(cells[i]) : cells[i];
    const p = prev?.[i] && (SAFE ? safeCell(prev[i]) : prev[i]);
    if (p && p[0] === c[0] && p[1] === c[1] && p[2] === c[2]) continue;
    if (at !== i || i % W === 0) out += '\x1b[' + (Math.floor(i / W) + 1) + ';' + ((i % W) + 1) + 'H';
    const codes = [];
    if (c[0] !== ' ' && c[1] !== fg) codes.push(sgr(38, (fg = c[1])));
    if (c[2] !== bg) codes.push(sgr(48, (bg = c[2])));
    if (codes.length) out += '\x1b[' + codes.join(';') + 'm';
    out += c[0];
    at = i + 1;
  }
  return out && out + '\x1b[0m';
}

// ───────────────────────── 인트로: 설치하는 시늉 + 로고 ─────────────────────────
// 전부 화면 연출이다. 실제로 내려받거나 설치하는 것은 없다.
const GLYPHS = {
  X: ['██╗  ██╗', '╚██╗██╔╝', ' ╚███╔╝ ', ' ██╔██╗ ', '██╔╝ ██╗', '╚═╝  ╚═╝'],
  '-': ['      ', '      ', '█████╗', '╚════╝', '      ', '      '],
  M: ['███╗   ███╗', '████╗ ████║', '██╔████╔██║', '██║╚██╔╝██║', '██║ ╚═╝ ██║', '╚═╝     ╚═╝'],
  A: [' █████╗ ', '██╔══██╗', '███████║', '██╔══██║', '██║  ██║', '╚═╝  ╚═╝'],
  S: ['███████╗', '██╔════╝', '███████╗', '╚════██║', '███████║', '╚══════╝'],
  T: ['████████╗', '╚══██╔══╝', '   ██║   ', '   ██║   ', '   ██║   ', '   ╚═╝   '],
  R: ['██████╗ ', '██╔══██╗', '██████╔╝', '██╔══██╗', '██║  ██║', '╚═╝  ╚═╝'],
  E: ['███████╗', '██╔════╝', '█████╗  ', '██╔══╝  ', '███████╗', '╚══════╝'],
};
const RED = [232, 56, 62];
const GREEN = [46, 176, 98];
const GOLD = [255, 205, 90];
const GRAY = [140, 148, 168];
const LOGO_COLORS = { X: [RED], '-': [GOLD], M: [GREEN], A: [RED], S: [GREEN], T: [RED], R: [GREEN], E: [RED, GREEN] };
const lineWidth = (word) => [...word].reduce((n, ch) => n + GLYPHS[ch][0].length + 1, -1);
const LOGO_SEC = 4.5;

const paint = (c, s) => '\x1b[' + sgr(38, pack(c)) + 'm' + s + '\x1b[0m';

function christmasInfo(now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let year = now.getFullYear();
  if (today > new Date(year, 11, 25)) year++;
  const days = Math.round((new Date(year, 11, 25) - today) / 86400000);
  return { year, label: days ? 'D-' + days : 'D-DAY' };
}

// wait(ms) 는 건너뛰기를 누르면 false 를 돌려준다
async function playInstall({ name, table, packages }, write, wait) {
  const { year } = christmasInfo();
  const ok = paint(GREEN, 'Done');
  const line = async (s, ms) => {
    write(s + '\r\n');
    return wait(ms);
  };
  const steps = async (label, ms) => {
    write(label);
    for (let i = 0; i < 3; i++) {
      write('.');
      if (!(await wait(ms / 3))) return false;
    }
    return line(' ' + ok, 60);
  };

  if (!(await line(paint(GREEN, '$') + ' sudo install ' + name, 350))) return;
  if (!(await steps('Reading package lists', 300))) return;
  if (!(await steps('Building dependency tree', 300))) return;
  if (!(await steps('Connecting to santa-db://northpole:1225', 600))) return;
  if (!(await line(paint(GRAY, 'santa-db> ') + 'SELECT * FROM ' + table + ' WHERE year = ' + year + ';', 450))) return;
  if (!(await line(paint(GRAY, '1 row in set (0.25 sec)'), 250))) return;
  if (!(await line('The following NEW packages will be installed:', 80))) return;
  if (!(await line('  ' + packages.slice(0, 3).map((p) => p[0]).join(' '), 40))) return;
  if (!(await line('  ' + packages.slice(3).map((p) => p[0]).join(' '), 250))) return;

  for (let n = 0; n < packages.length; n++) {
    const [pkg, , size] = packages[n];
    const barColor = n % 2 ? GREEN : RED;
    for (let pct = 0; ; pct = Math.min(100, pct + rand(6, 22))) {
      const fill = Math.round((pct / 100) * 20);
      write(
        '\r\x1b[KGet:' + (n + 1) + ' ' + pkg.padEnd(16) + ' [' + paint(barColor, '#'.repeat(fill)) +
          paint(GRAY, '.'.repeat(20 - fill)) + '] ' + String(Math.round(pct)).padStart(3) + '% ' + size,
      );
      if (!(await wait(35))) return;
      if (pct >= 100) break;
    }
    write('\r\n');
  }
  for (const [pkg, ver] of packages) if (!(await line('Setting up ' + pkg + ' (' + ver + ') ...', 70))) return;
  await line(paint(GREEN, 'Successfully installed ' + name + '-' + year + '.12.25'), 900);
}

// 로고 화면. Scene.render() 와 같은 모양의 cells 를 돌려준다.
function renderLogo(words, t, W, H) {
  const bg = pack([10, 12, 24]);
  const cells = Array.from({ length: W * H }, () => [' ', 0, bg]);
  const put = (x, y, ch, c) => {
    if (x >= 0 && x < W && y >= 0 && y < H) cells[y * W + x] = [ch, pack(c), bg];
  };
  const text = (y, s, c) => [...s].forEach((ch, k) => put(Math.floor((W - s.length) / 2) + k, y, ch, c));

  for (let i = 0; i < (W * H) / 40; i++) {
    const y = Math.floor((hash(i, 2) * H + t * (2 + 3 * hash(i, 3))) % H);
    put(Math.floor(hash(i, 1) * W), y, i % 3 ? '.' : '*', i % 3 ? [96, 108, 144] : [190, 200, 224]);
  }

  const top = Math.floor((H - words.length * 6 - 5) / 2);
  const width = Math.max(...words.map(lineWidth));
  const left = Math.floor((W - width) / 2);
  const shine = ((t - 1) * 45) % 110; // 글자를 훑고 지나가는 빛
  let g = 0;
  words.forEach((word, w) => {
    let x = Math.floor((W - lineWidth(word)) / 2);
    const seen = {};
    for (const letter of word) {
      const colors = LOGO_COLORS[letter];
      const color = colors[(seen[letter] = (seen[letter] ?? -1) + 1) % colors.length];
      const age = t - g++ * 0.14; // 글자가 하나씩 위에서 내려온다
      const drop = Math.round(Math.max(0, 1 - age / 0.3) * 6);
      if (age > 0)
        GLYPHS[letter].forEach((row, r) =>
          [...row].forEach((ch, k) => {
            if (ch === ' ') return;
            let c = color;
            if (ch !== '█') c = scale(c, 0.5);
            else if (t > 1 && Math.abs(x - left + k + r - shine) < 3) c = mix(c, [255, 255, 255], 0.75);
            put(x + k, top + w * 6 + r - drop, ch, c);
          }),
        );
      x += GLYPHS[letter][0].length + 1;
    }
  });

  const under = top + words.length * 6 + 1;
  const { year, label } = christmasInfo();
  if (t > 1.1) {
    for (let k = 0; k < width; k += 2) {
      const on = (Math.floor(t * 4) + k / 2) % 2;
      const c = LIGHTS[(k / 2) % LIGHTS.length];
      put(left + k, under, 'o', on ? c : scale(c, 0.35));
    }
  }
  if (t > 1.4) text(under + 2, 'Merry Christmas ' + year + '  (' + label + ')', GOLD);
  if (t > 1.9) text(under + 3, 'press any key to start', GRAY);
  return cells;
}

function snapshot(Scene, frames, cols, rows) {
  const scene = new Scene(cols, rows);
  for (let i = 0; i < frames; i++) scene.step(1 / FPS);
  process.stdout.write('\x1b[2J' + encode(scene.render(), null, cols) + '\x1b[' + rows + ';1H\n');
}

// ▀ 한 글자를 찍고 커서 위치를 물어봐서 몇 칸을 차지하는지 잰다.
// 답이 없으면: 윈도우의 옛 콘솔이면 2(안전 모드), 그 밖에는 1 로 본다.
function probeWidth(out, stdin) {
  return new Promise((resolve) => {
    let buf = '';
    const done = (w) => {
      clearTimeout(timer);
      stdin.off('data', onData);
      out.write('\x1b[2J\x1b[H');
      resolve(w);
    };
    const onData = (d) => {
      buf += d.toString();
      const m = buf.match(/\x1b\[(\d+);(\d+)R/);
      if (m) done(Number(m[2]) - 1);
    };
    const legacy = process.platform === 'win32' && !process.env.WT_SESSION && !process.env.TERM_PROGRAM;
    const timer = setTimeout(() => done(legacy ? 2 : 1), 400);
    stdin.on('data', onData);
    out.write('\x1b[H\x1b[2K▀\x1b[6n');
  });
}

async function run({ Scene, minW, minH, intro, install, logo }) {
  const out = process.stdout;
  const stdin = process.stdin;
  let scene = null;
  let prev = null;
  let blocked = false;
  let restored = false;
  let phase = 'scene'; // install → logo → scene
  let skip = null; // 인트로에서 기다리는 중이면 건너뛰는 함수

  const restore = () => {
    if (restored) return;
    restored = true;
    if (stdin.isTTY) stdin.setRawMode(false);
    out.write('\x1b[0m\x1b[?7h\x1b[?25h\x1b[?1049l');
  };
  // 윈도우에서는 터미널 쓰기가 비동기라 바로 exit 하면 화면 복구 코드가 안 나갈 수 있다
  const quit = (code = 0) => {
    if (restored) process.exit(code);
    restored = true;
    if (stdin.isTTY) stdin.setRawMode(false);
    out.write('\x1b[0m\x1b[?7h\x1b[?25h\x1b[?1049l', () => process.exit(code));
    setTimeout(() => process.exit(code), 500).unref();
  };
  process.on('exit', restore);
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => quit());
  process.on('uncaughtException', (err) => {
    restore();
    console.error(err);
    process.exit(1);
  });

  const reset = () => {
    if (phase === 'install') return; // 로그는 그대로 흘려보낸다
    const { columns: w, rows: h } = out;
    prev = null;
    out.write('\x1b[0m\x1b[2J');
    const fits = w >= minW && h >= minH;
    scene = fits && phase === 'scene' ? new Scene(w, h) : null;
    if (!fits) out.write('\x1b[H터미널을 ' + minW + 'x' + minH + ' 이상으로 키워 주세요 (지금 ' + w + 'x' + h + ')');
  };

  out.write('\x1b[?1049h\x1b[?25l\x1b[?7l');
  if (stdin.isTTY) {
    stdin.setRawMode(true);
    if (!SAFE) SAFE = (await probeWidth(out, stdin)) !== 1;
    stdin.on('data', (d) => {
      const k = d.toString();
      if (k === 'q' || k === 'Q' || k === 'ㅂ' || k === '\x03') quit();
      else skip?.();
    });
  }
  out.on('resize', reset);
  out.on('drain', () => (blocked = false));

  const draw = (cells, W) => {
    if (blocked) return; // 터미널이 못 따라오면 그리기를 건너뛴다
    const frame = encode(cells, prev, W);
    prev = cells;
    if (frame) blocked = !out.write(frame);
  };

  if (intro) {
    // 아무 키나 누르면 지금 단계를 건너뛴다: 설치 화면 → 로고 → 장면
    const stage = (name) => {
      phase = name;
      let skipped = false;
      let wake = null;
      skip = () => {
        skipped = true;
        wake?.();
      };
      return async (ms) => {
        if (skipped) return false;
        await new Promise((resolve) => {
          const timer = setTimeout(resolve, ms);
          wake = () => {
            clearTimeout(timer);
            resolve();
          };
        });
        return !skipped;
      };
    };
    out.write('\x1b[2J\x1b[H');
    await playInstall(install, (s) => out.write(s), stage('install'));
    const wait = stage('logo');
    reset();
    const start = performance.now();
    for (let t = 0; t < LOGO_SEC; t = (performance.now() - start) / 1000) {
      const { columns: w, rows: h } = out;
      if (w >= minW && h >= minH) draw(renderLogo(logo, t, w, h), w);
      if (!(await wait(1000 / FPS))) break;
    }
    skip = null;
    phase = 'scene';
  }
  reset();

  let last = performance.now();
  setInterval(() => {
    const now = performance.now();
    const dt = Math.min(0.2, (now - last) / 1000);
    last = now;
    if (!scene) return;
    scene.step(dt);
    if (!blocked) draw(scene.render(), scene.W);
  }, 1000 / FPS);
}

// app: { Scene, minW, minH, install: { name, table, packages }, logo }
export function start(app) {
  const args = process.argv.slice(2);
  const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
  if (args.includes('--snapshot')) {
    const [w, h] = (opt('--size') ?? '80x24').split('x').map(Number);
    snapshot(app.Scene, Number(opt('--snapshot')) || 0, w, h);
  } else if (!process.stdout.isTTY) {
    console.error('터미널에서 직접 실행해 주세요');
    process.exitCode = 1;
  } else {
    run({ ...app, intro: !args.includes('--no-intro') });
  }
}
