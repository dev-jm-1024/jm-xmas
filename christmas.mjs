#!/usr/bin/env node
// 터미널 크리스마스. 외부 의존성 없음.
//   node christmas.mjs              실행 (종료: q 또는 Ctrl+C)
//   node christmas.mjs --no-intro   설치 화면과 로고 없이 바로 장면으로
//   node christmas.mjs --snapshot 300 --size 80x24   300프레임 뒤의 화면 한 장만 출력

import { LIGHTS, PixelScene, SNOW, clamp, hash, mix, pack, pick, rand, scale, start } from './common.mjs';

const MESSAGES = [
  '$ git commit -m "Merry Christmas"',
  '$ git push origin santa --force-with-love',
  'while (snowing) { relax(); }',
  '$ npm run holiday  # 0 errors, 0 warnings',
];

// ───────────────────────── 색 ─────────────────────────
const SKY_TOP = [9, 13, 34];
const SKY_LOW = [38, 46, 82];
const GROUND_FAR = [120, 136, 176];
const GROUND_NEAR = [176, 190, 220];
const WARM = [255, 196, 110];
const COATS = [[200, 48, 56], [44, 120, 92], [52, 88, 168], [196, 132, 44], [128, 64, 140], [70, 74, 92]];
const HATS = [[232, 232, 240], [220, 60, 60], [60, 140, 110], [240, 190, 70], [60, 70, 110]];

// ───────────────────────── 사람 스프라이트 ─────────────────────────
// h 모자  s 얼굴  f 목도리  c 코트  d 코트 그늘(팔)  p 바지  g 선물  r 리본  b 강아지  . 투명 (오른쪽을 보는 모습)
const ADULT = [
  ['..hh..', '.hhhh.', '..sss.', '.ffff.', '.cccc.', '.cdcc.', '.cdcc.', '.ccdc.', '.cccc.', '..pp..', '.p..p.', '.p...p'],
  ['..hh..', '.hhhh.', '..sss.', '.ffff.', '.cccc.', '.cdcc.', '.cdcc.', '.cdcc.', '.cccc.', '..pp..', '..pp..', '..pp..'],
];
const GIFT = [
  ['..hh.....', '.hhhh....', '..sss....', '.ffff....', '.cccc.r..', '.cdccgrg.', '.ccdddrd.', '.ccccgrg.', '.cccc....', '..pp.....', '.p..p....', '.p...p...'],
  ['..hh.....', '.hhhh....', '..sss....', '.ffff....', '.cccc.r..', '.cdccgrg.', '.ccdddrd.', '.ccccgrg.', '.cccc....', '..pp.....', '..pp.....', '..pp.....'],
];
const KID = [
  ['..h..', '.hhh.', '..ss.', '.fff.', '.ccc.', '.cdc.', '.ccc.', '.p.p.'],
  ['..h..', '.hhh.', '..ss.', '.fff.', '.ccc.', '.cdc.', '.ccc.', '..p..'],
];
const DOG = [
  ['.....b.', 'b....bb', '.bbbbb.', '.bbbb..', '.b..b..'],
  ['b....b.', '.b...bb', '.bbbbb.', '.bbbb..', '..bb...'],
];

// ───────────────────────── 장면 ─────────────────────────
class Scene extends PixelScene {
  constructor(cols, rows) {
    super(cols, rows, MESSAGES);
    this.horizon = this.PH - clamp(Math.round(this.PH * 0.27), 11, 20);
    this.base = this.horizon + 2; // 나무, 가로등, 벤치가 서 있는 줄
    this.surfaces = []; // 눈이 쌓이는 면
    this.lampPos = [];
    this.prints = []; // 발자국
    this.people = [];
    this.nextPerson = 0;

    this.layout();
    this.buildStatic();

    this.flakes = Array.from({ length: Math.round((this.W * this.PH) / 34) }, () => this.newFlake(true));
    this.spawnGroup(this.W * 0.2);
    this.spawnGroup(this.W * 0.75);
  }

  layout() {
    const { W, PH, base } = this;
    const treeH = Math.round(clamp(PH * 0.62, 22, Math.min(56, base - 7)));
    this.tree = { x: Math.round(W * 0.3), h: treeH, base, top: base - treeH, half: Math.round(treeH * 0.4) };
    const lampH = Math.round(clamp(PH * 0.5, 18, 34));
    const lampXs = [Math.round(W * 0.6)];
    if (W >= 110) lampXs.push(Math.round(W * 0.92));
    if (W >= 130) lampXs.push(Math.round(W * 0.07));
    this.lampPos = lampXs.map((x) => ({ x, top: base - lampH, h: lampH }));
    this.benches = [{ x: lampXs[0] + 6, w: 18 }];
  }

  addSurface(x0, x1, y, cap) {
    // 시작할 때부터 어느 정도 쌓여 있고, 눈송이가 닿을 때마다 cap 까지 늘어난다
    const h = [];
    for (let x = x0; x <= x1; x++) {
      const edge = x === x0 || x === x1 ? 0.5 : 1;
      h.push(cap * edge * (0.45 + 0.2 * hash(x, y)));
    }
    this.surfaces.push({ x0, x1, y, cap, h });
  }

  // 가로등 불빛의 세기 0..1
  light(x, y) {
    let sum = 0;
    for (const l of this.lampPos) {
      const dx = x - l.x;
      const dy = y - (l.top + 4);
      const d = Math.hypot(dx, dy * 0.9);
      sum += 0.75 * Math.exp(-(d * d) / 90);
      if (dy > 0) {
        // 아래로 퍼지는 원뿔
        const spread = 3 + dy * 0.6;
        sum += 0.3 * Math.exp(-(dx * dx) / (spread * spread)) * clamp(1.15 - dy / (l.h * 1.5), 0, 1);
      }
    }
    return clamp(sum, 0, 1);
  }

  buildStatic() {
    const { W, PH, horizon } = this;
    const s = (this.bg = new Array(W * PH));
    for (let y = 0; y < PH; y++) {
      for (let x = 0; x < W; x++) {
        s[y * W + x] =
          y < horizon
            ? mix(SKY_TOP, SKY_LOW, (y / horizon) ** 1.5)
            : mix(GROUND_FAR, GROUND_NEAR, (y - horizon) / (PH - horizon));
      }
    }
    this.buildHouses(s);
    // 지평선의 눈 언덕
    for (let x = 0; x < W; x++) {
      const bump = Math.round(1 + Math.sin(x * 0.13) + 0.6 * Math.sin(x * 0.31 + 2));
      for (let k = 1; k <= bump; k++) this.set(s, x, horizon - k, GROUND_FAR);
    }
    // 불빛은 배경에 먼저 입히고, 물체는 그 위에 그린다
    for (let y = 0; y < PH; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        s[i] = mix(s[i], WARM, this.light(x, y) * (y < horizon ? 0.5 : 0.42));
      }
    }
    this.buildTree(s, { snow: true, shadow: [60, 72, 112] });
    for (const b of this.benches) this.buildBench(s, b);
    for (const l of this.lampPos) this.buildLamp(s, l);
  }

  buildHouses(s) {
    const { W, horizon } = this;
    this.windows = [];
    let x = -3;
    for (let n = 0; x < W; n++) {
      const w = 11 + 2 * Math.floor(hash(n, 3) * 4);
      const h = 5 + Math.floor(hash(n, 7) * 5);
      const wall = mix([24, 28, 54], [36, 34, 60], hash(n, 9));
      const top = horizon - h;
      const mid = x + (w - 1) / 2;
      for (let yy = top; yy < horizon; yy++) for (let xx = x; xx < x + w; xx++) this.set(s, xx, yy, wall);
      const roofH = Math.ceil(w / 4);
      for (let r = 0; r <= roofH; r++) {
        const half = Math.round(((r + 0.5) / (roofH + 0.5)) * (w / 2 + 0.5));
        for (let xx = mid - half; xx <= mid + half; xx++) {
          const edge = Math.abs(xx - mid) > half - 2;
          this.set(s, xx, top - roofH + r, edge ? [128, 142, 182] : wall);
        }
      }
      for (let wx = x + 2; wx < x + w - 2; wx += 3)
        for (let wy = top + 2; wy < horizon - 2; wy += 3)
          if (hash(wx, wy) > 0.45) this.windows.push({ x: wx, y: wy, p: hash(wy, wx) * 50 });
      x += w + 1 + Math.floor(hash(n, 5) * 6);
    }
    // 나무, 가로등, 벤치에 가리는 창문은 뺀다
    const hidden = (q) =>
      Math.abs(q.x - this.tree.x) <= this.tree.half + 1 ||
      this.lampPos.some((l) => Math.abs(q.x - l.x) <= 4) ||
      this.benches.some((b) => q.x >= b.x - 1 && q.x <= b.x + b.w && q.y >= this.base - 13);
    this.windows = this.windows.filter((q) => !hidden(q));
  }

  buildLamp(s, l) {
    const iron = [34, 36, 48];
    const { base } = this;
    for (let y = l.top + 7; y <= base; y++) {
      this.set(s, l.x, y, iron);
      this.set(s, l.x + 1, y, [58, 60, 76]);
    }
    for (let dx = -1; dx <= 2; dx++) this.set(s, l.x + dx, base, iron);
    for (let dx = -2; dx <= 3; dx++) this.set(s, l.x + dx, l.top + 7, iron);
    for (let y = 0; y < 5; y++) {
      for (let dx = -2; dx <= 3; dx++) {
        const frame = dx === -2 || dx === 3;
        this.set(s, l.x + dx, l.top + 2 + y, frame ? iron : mix([255, 214, 130], [255, 250, 225], 1 - Math.abs(y - 2) / 3));
      }
    }
    for (let dx = -3; dx <= 4; dx++) this.set(s, l.x + dx, l.top + 1, iron);
    this.addSurface(l.x - 3, l.x + 4, l.top + 1, 2.6);
    // 기둥 밑에 모인 눈
    this.addSurface(l.x - 3, l.x + 4, base + 1, 1.6);
  }

  buildBench(s, b) {
    const { base } = this;
    const wood = [150, 92, 52];
    const dark = [104, 62, 38];
    const iron = [34, 36, 48];
    const x1 = b.x + b.w - 1;
    for (let x = b.x; x <= x1; x++) {
      this.blend(s, x, base + 1, [60, 72, 112], 0.4);
      this.set(s, x, base - 10, wood);
      this.set(s, x, base - 8, wood);
      this.set(s, x, base - 4, wood);
      this.set(s, x, base - 3, dark);
    }
    for (const x of [b.x + 1, x1 - 1]) {
      for (let y = base - 9; y < base - 4; y++) this.set(s, x, y, iron);
      for (let y = base - 2; y <= base; y++) this.set(s, x, y, iron);
    }
    this.addSurface(b.x, x1, base - 10, 2.4); // 등받이 위
    this.addSurface(b.x, x1, base - 4, 2.4); // 앉는 자리
  }

  // ───── 움직이는 것들 ─────
  newFlake(anywhere = false) {
    const near = Math.random() < 0.35;
    return {
      x: rand(0, this.W),
      y: anywhere ? rand(0, this.horizon) : rand(-4, 0),
      v: near ? rand(7, 11) : rand(3, 6),
      near,
      sway: rand(0, 6.28),
      land: rand(this.horizon, this.PH + 2),
    };
  }

  spawnGroup(atX) {
    const dir = Math.random() < 0.5 ? 1 : -1;
    const speed = rand(4.5, 8);
    const y = Math.round(rand(this.base + 3, this.PH - 2));
    let x = atX ?? (dir > 0 ? -10 : this.W + 10);
    const add = (frames, gap) => {
      this.people.push({
        frames, dir, speed, y, x,
        step: rand(0, 1),
        colors: {
          h: pick(HATS), s: [240, 196, 160], f: pick(LIGHTS), c: pick(COATS), p: [44, 46, 66],
          g: pick([[214, 50, 60], [50, 150, 100]]), r: [255, 220, 110], b: pick([[150, 98, 58], [222, 196, 160], [60, 52, 54]]),
        },
      });
      x -= dir * gap;
    };
    const kind = Math.random();
    if (kind < 0.2) { add(DOG, 9); add(ADULT, 0); }
    else if (kind < 0.4) { add(ADULT, 6); add(KID, 0); }
    else if (kind < 0.6) { add(ADULT, 7); add(ADULT, 0); }
    else if (kind < 0.8) add(GIFT, 0);
    else add(ADULT, 0);
    this.people.sort((a, b) => a.y - b.y);
  }

  step(dt) {
    this.time += dt;
    const wind = Math.sin(this.time * 0.25) * 1.6;

    for (let i = 0; i < this.flakes.length; i++) {
      const f = this.flakes[i];
      const prev = f.y;
      f.y += f.v * dt;
      f.x += (wind * (f.near ? 1.4 : 0.8) + Math.sin(this.time * 1.5 + f.sway) * 1.2) * dt;
      if (f.x < 0) f.x += this.W;
      if (f.x >= this.W) f.x -= this.W;
      let landed = f.y >= f.land;
      const col = Math.floor(f.x);
      for (const sf of this.surfaces) {
        if (col < sf.x0 || col > sf.x1) continue;
        const k = col - sf.x0;
        const top = sf.y - sf.h[k];
        if (prev <= top && f.y >= top) {
          // 높은 칸에 떨어지면 낮은 이웃으로 굴러 평평해진다
          let t = k;
          for (const q of [k - 1, k + 1]) if (q >= 0 && q < sf.h.length && sf.h[q] < sf.h[t] - 0.4) t = q;
          const edge = t === 0 || t === sf.h.length - 1 ? 0.6 : 1;
          sf.h[t] = Math.min(sf.cap * edge, sf.h[t] + 0.15);
          landed = true;
          break;
        }
      }
      if (landed) this.flakes[i] = this.newFlake();
    }

    for (const p of this.people) {
      p.x += p.dir * p.speed * dt;
      const before = Math.floor(p.step);
      p.step += (p.speed * dt) / 2.5;
      if (Math.floor(p.step) !== before) this.prints.push({ x: Math.round(p.x), y: p.y + (Math.floor(p.step) % 2), t: this.time });
    }
    this.people = this.people.filter((p) => (p.dir > 0 ? p.x < this.W + 24 : p.x > -24));
    this.prints = this.prints.filter((p) => this.time - p.t < 14);
    if (this.time > this.nextPerson) {
      if (this.people.length < Math.max(5, this.W / 14)) this.spawnGroup();
      this.nextPerson = this.time + rand(2.5, 6);
    }

    this.stepMessage(dt);
  }

  // 결과: cells[i] = [글자, 전경색, 배경색]
  render() {
    const { W, PH } = this;
    const px = this.px;
    for (let i = 0; i < px.length; i++) px[i] = this.bg[i];

    for (const w of this.windows) {
      const on = Math.sin(this.time * 0.15 + w.p) > -0.75;
      this.set(px, w.x, w.y, on ? [226, 172, 88] : [40, 42, 70]);
    }
    for (const p of this.prints) this.blend(px, p.x, p.y, [84, 98, 142], 0.6 * (1 - (this.time - p.t) / 14));

    for (const sf of this.surfaces) {
      for (let k = 0; k < sf.h.length; k++) {
        const full = Math.floor(sf.h[k]);
        for (let j = 1; j <= full; j++) this.set(px, sf.x0 + k, sf.y - j, SNOW);
        this.blend(px, sf.x0 + k, sf.y - full - 1, SNOW, sf.h[k] - full);
      }
    }

    this.drawTreeLights(px);

    for (const p of this.people) {
      const spr = p.frames[Math.floor(p.step) % 2];
      const w = spr[0].length;
      const lit = 0.85 + 0.35 * this.light(p.x, p.y - 5);
      const left = Math.round(p.x - w / 2);
      for (let dx = 0; dx < w - 1; dx++) this.blend(px, left + dx, p.y + 1, [60, 72, 112], 0.35);
      spr.forEach((line, r) => {
        for (let k = 0; k < w; k++) {
          const ch = line[p.dir > 0 ? k : w - 1 - k];
          if (ch === '.') continue;
          const c = ch === 'd' ? scale(p.colors.c, 0.65) : p.colors[ch];
          this.set(px, left + k, p.y - spr.length + 1 + r, scale(c, lit));
        }
      });
    }

    const cells = this.toCells(px);

    // 눈송이: 바탕이 고른 칸에서는 글자로, 물체의 경계에서는 픽셀로
    for (const f of this.flakes) {
      const x = Math.floor(f.x);
      const y = Math.floor(f.y);
      if (y < 0 || y >= PH) continue;
      const r = y >> 1;
      const up = px[r * 2 * W + x];
      const dn = px[(r * 2 + 1) * W + x];
      const color = mix(f.near ? [255, 255, 255] : [168, 182, 216], [255, 236, 200], this.light(x, y) * 0.6);
      const diff = Math.abs(up[0] - dn[0]) + Math.abs(up[1] - dn[1]) + Math.abs(up[2] - dn[2]);
      if (diff < 40) {
        cells[r * W + x] = [f.near ? '*' : y % 2 ? '.' : "'", pack(color), pack(mix(up, dn, 0.5))];
      } else {
        const a = f.near ? 0.9 : 0.5;
        cells[r * W + x] = y % 2 ? ['▀', pack(up), pack(mix(dn, color, a))] : ['▀', pack(mix(up, color, a)), pack(dn)];
      }
    }

    this.renderMessage(cells, this.bg, 1);
    return cells;
  }
}

start({
  Scene,
  minW: 60,
  minH: 20,
  logo: ['X-MAS'],
  install: {
    name: 'xmas',
    table: 'christmas',
    packages: [
      ['snowflakes', '12.25.0', '8.2 MB'],
      ['pine-tree', '4.0.1', '5.1 MB'],
      ['twinkle-lights', '2.4.0', '3.7 MB'],
      ['street-lamp', '1.9.3', '2.4 MB'],
      ['cozy-bench', '1.2.0', '1.8 MB'],
      ['people-and-dogs', '3.1.4', '2.9 MB'],
    ],
  },
});
