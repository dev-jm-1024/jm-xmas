#!/usr/bin/env node
// 벽난로 앞 가족의 크리스마스 저녁. 외부 의존성 없음.
//   node xmas-tree.mjs              실행 (종료: q 또는 Ctrl+C)
//   node xmas-tree.mjs --no-intro   설치 화면과 로고 없이 바로 장면으로
//   node xmas-tree.mjs --snapshot 300 --size 80x24   300프레임 뒤의 화면 한 장만 출력

import { LIGHTS, PixelScene, SNOW, clamp, hash, mix, pack, rand, scale, start } from './common.mjs';

const MESSAGES = [
  '$ git stash work && git checkout home',
  'await Promise.all(family.map(eat));',
  'while (fire.isWarm()) { stay(); }',
  '$ npm run dinner  # 0 leftovers',
];

// ───────────────────────── 색 ─────────────────────────
const WALL = [[78, 34, 42], [86, 38, 46]];
const PANEL = [104, 70, 52];
const PANEL_DARK = [80, 52, 40];
const FLOOR = [[122, 78, 48], [112, 70, 44], [132, 86, 54]];
const CREAM = [226, 208, 180];
const BRICK = [[142, 66, 52], [128, 58, 46], [154, 76, 58]];
const MORTAR = [88, 44, 40];
const WOOD = [112, 68, 40];
const PINE = [34, 100, 62];
const GOLD = [255, 210, 100];
const FIRE_LIGHT = [255, 150, 60];
// 식어 가는 순서: 어둠 → 빨강 → 주황 → 노랑 → 흰 노랑
const FIRE = [[26, 14, 16], [110, 24, 14], [206, 62, 18], [246, 132, 30], [255, 204, 80], [255, 244, 190]];

// ───────────────────────── 스프라이트 ─────────────────────────
// h 머리  s 얼굴  e 눈  m 입  c 스웨터  d 팔  p 바지  b 신발  k 의자  r 산타 모자  w 흰 털  f 포크  g 잔  . 투명
const HEAD = {
  short: ['..hhhh..', '..hhhhh.'],
  santa: ['.wrrr...', '..rrrr..', '..wwwww.'],
};
const LEGS = ['k.cccc..', 'k.cccc..', 'k.cccc..', 'kkpppppp', 'kkkkkkpp', 'k....kpp', 'k....kpp', 'k....kbb'];
// 옆모습으로 앉은 어른 (오른쪽을 본다)
const SIDE = {
  rest: ['..hsses.', '..hssss.', '...sss..', 'k.cccc..', 'k.cdddds', ...LEGS],
  eat: ['..hsses.', '..hssssf', '...sssds', 'k.cccdd.', 'k.cccc..', ...LEGS],
  toast: ['..hssesg', '..hssssg', '...sss.s', 'k.cccddd', 'k.cccc..', ...LEGS],
};
// 식탁 뒤에 앉아 앞을 보는 가족
const FRONT = {
  santa: ['...rr.', '..rrrw', '.rrrr.', 'wwwwww', 'ssssss', 'sesses', 'ssmmss', '.ssss.', 'cccccc', 'cccccc'],
  bob: ['......', '.hhhh.', 'hhhhhh', 'hhhhhh', 'hssssh', 'hesseh', 'hsmmsh', 'hssssh', 'cccccc', 'cccccc'],
  bun: ['..hh..', '..hh..', '.hhhh.', 'hhhhhh', 'hssssh', 'sesses', 'ssmmss', '.ssss.', 'cwwwwc', 'cccccc'],
};
const TURKEY = ['..tttt..', '.ttTTttt', 'wwwwwwww'];
const DOG = [
  ['...............', '..........bb...', '...bbbbb.dbbb..', '.bbbbbbbbdbebb.', 'bbbbbbbbrdbbbbn', 'bbbbbbbbrbbbbb.', '.qqqqqqqqqqqqq.'],
  ['...............', '...bbbbb..bb...', '..bbbbbbbdbbb..', '.bbbbbbbbdbebb.', 'bbbbbbbbrdbbbbn', 'bbbbbbbbrbbbbb.', '.qqqqqqqqqqqqq.'],
];
const STOCKING = ['www.', '.cc.', '.cc.', '.ccc'];

class Scene extends PixelScene {
  constructor(cols, rows) {
    super(cols, rows, MESSAGES);
    this.layout();
    this.buildStatic();
    this.heat = new Float32Array(this.fire.w * this.fire.h);
    this.fireClock = 0;
    this.flicker = 1;
    for (let i = 0; i < 40; i++) this.stepFire();
  }

  // 왼쪽부터 트리, 벽난로, 식탁
  layout() {
    const { W, PH } = this;
    this.floorY = PH - clamp(Math.round(PH * 0.26), 12, 22);
    const { floorY } = this;

    const base = floorY + 4;
    const treeH = Math.round(clamp(PH * 0.62, 26, Math.min(54, base - 8, (W * 0.16 - 1) / 0.4)));
    const half = Math.round(treeH * 0.4);
    const fw = 2 * Math.floor(clamp(W * 0.27, 21, 35) / 2) + 1;
    const tw = 2 * Math.floor(clamp(W * 0.23, 18, 28) / 2);
    const gap = Math.max(0, (W - (half * 2 + 1 + fw + tw + 14)) / 4);

    this.tree = { x: Math.round(gap + half), h: treeH, base, top: base - treeH, half };
    const fx = Math.round(this.tree.x + half + 1 + gap);
    const fh = clamp(Math.round(PH * 0.36), 17, 26);
    this.hearth = { x: fx, w: fw, base: floorY, mantel: floorY - fh };
    this.fire = { x: fx + 4, w: fw - 8, h: fh - 7, y: floorY - (fh - 7) + 1 };

    const foot = Math.min(PH - 4, floorY + 11);
    const tx = Math.round(fx + fw + gap + 7);
    this.table = { x: tx, w: tw, foot, top: foot - 7, mid: tx + tw / 2 };
    const winTop = Math.max(8, this.table.top - 35);
    this.window = { x: Math.round(this.table.mid - 8), y: winTop, w: 17, h: Math.min(20, this.table.top - 14 - winTop) };
    this.gap = gap;

    const people = tw >= 24 ? ['santa', 'bun', 'bob'] : ['santa', 'bob'];
    const looks = {
      santa: { h: [90, 56, 36], c: [60, 132, 92] },
      bob: { h: [206, 146, 70], c: [214, 92, 120] },
      bun: { h: [214, 214, 222], c: [122, 88, 160] },
    };
    this.behind = people.map((kind, i) => ({
      kind,
      x: Math.round(this.table.mid - 3 + (i - (people.length - 1) / 2) * (people.length === 3 ? 8 : 10)),
      phase: i * 2.1,
      colors: looks[kind],
    }));
  }

  rect(s, x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(s, x + i, y + j, typeof c === 'function' ? c(i, j) : c);
  }

  // ───── 움직이지 않는 배경 ─────
  buildStatic() {
    const { W, PH, floorY, hearth, fire, table } = this;
    const s = (this.bg = new Array(W * PH));
    this.bulbsExtra = []; // 천장과 벽난로 장식의 전구
    const addBulb = (x, y) => {
      const n = this.bulbsExtra.length;
      this.bulbsExtra.push({ x, y, n, c: LIGHTS[n % LIGHTS.length] });
    };

    this.rect(s, 0, 0, W, floorY + 1, (x, y) => {
      if (y === 0) return CREAM;
      if (y === floorY) return PANEL_DARK;
      if (y === floorY - 8) return scale(PANEL, 1.25);
      if (y > floorY - 8) return x % 9 === 0 ? PANEL_DARK : PANEL;
      return WALL[Math.floor(x / 3) % 2];
    });
    this.rect(s, 0, floorY + 1, W, PH - floorY - 1, (x, y) => {
      const board = Math.floor(y / 2);
      const seam = (x + Math.floor(hash(board, 4) * 17)) % 17 === 0;
      return seam ? scale(FLOOR[1], 0.8) : FLOOR[board % 3];
    });

    this.buildWindow(s);
    if (this.gap >= 6) {
      for (const x of [this.tree.x + this.tree.half + this.gap / 2, hearth.x + hearth.w + this.gap / 2]) this.buildPicture(s, Math.round(x));
    }
    this.buildHearth(s, addBulb);

    // 천장에 늘어뜨린 가랜드
    for (let x = 0; x < W; x++) {
      const y = Math.round(1 + 3 * Math.abs(Math.sin((x * Math.PI) / 20)));
      this.set(s, x, y, scale(PINE, 0.8 + 0.4 * hash(x, 1)));
      if (x % 4 === 2) addBulb(x, y + 1);
    }

    // 식탁 밑 러그
    for (let j = 0; j < 4; j++) {
      const w = table.w + 12 + j * 2;
      this.rect(s, table.mid - w / 2, table.foot - 2 + j, w, 1, (i) => (i < 2 || i > w - 3 ? CREAM : j === 3 || i % 6 === 2 ? [58, 92, 104] : [40, 68, 82]));
    }

    this.buildTree(s, { snow: false, shadow: [48, 28, 24] });
    const gifts = [
      { dx: -0.8, w: 6, h: 5, y: 2, c: [196, 48, 56], r: GOLD },
      { dx: 0.28, w: 7, h: 4, y: 2, c: [60, 110, 180], r: [240, 240, 245] },
      { dx: -0.3, w: 5, h: 3, y: 3, c: [232, 226, 214], r: [206, 50, 60] },
    ];
    for (const g of gifts) {
      const x = Math.max(0, Math.round(this.tree.x + g.dx * this.tree.half));
      const y = this.tree.base + g.y - g.h;
      const mid = Math.floor(g.w / 2);
      this.rect(s, x, y + 1, g.w, g.h, (i, j) => (i === mid || j === Math.floor(g.h / 2) ? g.r : scale(g.c, i === g.w - 1 ? 0.8 : 1)));
      this.set(s, x + mid - 1, y, g.r);
      this.set(s, x + mid + 1, y, g.r);
    }

    // 벽난로 불빛이 닿는 정도. 깜빡이는 세기는 render 에서 곱한다.
    this.glow = new Float32Array(W * PH);
    const cx = fire.x + (fire.w - 1) / 2;
    const cy = fire.y + fire.h * 0.6;
    for (let y = 0; y < PH; y++)
      for (let x = 0; x < W; x++) {
        const inside = x >= fire.x && x < fire.x + fire.w && y >= fire.y && y <= floorY;
        const d = Math.hypot(x - cx, (y - cy) * 1.15) / (fire.w * 1.5);
        const g = Math.exp(-d * d);
        this.glow[y * W + x] = inside || g < 0.05 ? 0 : g;
      }
  }

  buildWindow(s) {
    const { x, y, w, h } = this.window;
    const green = [38, 92, 66];
    const midX = Math.floor(w / 2);
    const midY = Math.floor(h / 2);
    this.rect(s, x, y, w, h, (i, j) => {
      if (i === 0 || j === 0 || i === w - 1 || j === h - 1 || i === midX || j === midY) return CREAM;
      return mix([12, 18, 46], [44, 56, 98], j / h);
    });
    // 창턱과 창살에 쌓인 눈
    for (let i = 1; i < w - 1; i++) {
      if (i === midX) continue;
      this.set(s, x + i, y + h - 2, SNOW);
      if (hash(i, 8) > 0.45) this.set(s, x + i, y + h - 3, SNOW);
      if (hash(i, 5) > 0.5) this.set(s, x + i, y + midY - 1, SNOW);
    }
    this.rect(s, x - 1, y + h, w + 2, 1, scale(CREAM, 0.8));
    for (const side of [-1, 1])
      for (let j = -1; j < h + 1; j++) {
        const wide = j < midY ? 3 : 2;
        for (let i = 0; i < wide; i++) this.set(s, side < 0 ? x - 1 + i : x + w - i, y + j, scale(green, i % 2 ? 0.8 : 1));
      }
    this.rect(s, x - 2, y - 2, w + 4, 1, GOLD);
    this.windowFlakes = Array.from({ length: 16 }, (_, n) => ({ x: hash(n, 1) * w, y: hash(n, 2) * h, v: 2.5 + 3 * hash(n, 3) }));
  }

  buildPicture(s, cx) {
    const y = Math.max(7, this.hearth.mantel - 8);
    this.rect(s, cx - 4, y, 9, 10, (i, j) => (i === 0 || i === 8 || j === 0 || j === 9 ? scale(GOLD, 0.7) : j > 6 ? SNOW : [60, 84, 136]));
    // 액자 속 눈사람
    this.rect(s, cx - 1, y + 5, 3, 3, SNOW);
    this.rect(s, cx - 1, y + 3, 3, 1, SNOW);
    this.rect(s, cx - 1, y + 4, 3, 1, [214, 60, 60]);
    this.rect(s, cx - 1, y + 2, 3, 1, [36, 34, 44]);
  }

  buildHearth(s, addBulb) {
    const { floorY, hearth: h, fire } = this;
    const brick = (x, y) => {
      const row = Math.floor(y / 2);
      if (y % 2 === 1 && hash(x, y) > 0.35) return MORTAR;
      if ((x + (row % 2) * 2) % 5 === 0) return MORTAR;
      return BRICK[Math.floor(hash(Math.floor((x + (row % 2) * 2) / 5), row) * 3)];
    };
    const mid = h.x + (h.w - 1) / 2;
    this.rect(s, h.x + 2, 1, h.w - 4, h.mantel, (i, j) => scale(brick(i, j), 0.72)); // 굴뚝
    this.rect(s, h.x, h.mantel, h.w, floorY - h.mantel + 1, brick);
    this.rect(s, h.x - 1, h.mantel, h.w + 2, 1, scale(WOOD, 1.5)); // 선반
    this.rect(s, h.x, h.mantel + 1, h.w, 1, WOOD);
    this.rect(s, fire.x - 1, fire.y - 1, fire.w + 2, fire.h + 1, [70, 60, 62]);
    this.rect(s, fire.x, fire.y, fire.w, fire.h, FIRE[0]);
    this.rect(s, h.x - 1, floorY + 1, h.w + 2, 2, (i, j) => (j ? [92, 86, 88] : [134, 126, 124])); // 바닥 돌

    // 벽에 건 리스
    const cy = Math.round((h.mantel + 4) / 2);
    const r = clamp(Math.floor((h.mantel - 7) / 3), 3, 5);
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        const d = Math.hypot(dx, dy);
        if (d <= r + 0.3 && d > r - 1.8) this.set(s, mid + dx, cy + dy, hash(dx, dy) > 0.82 ? [220, 60, 60] : scale(PINE, 0.85 + 0.5 * hash(dy, dx)));
      }
    for (const [dx, dy] of [[-2, r - 1], [2, r - 1], [-1, r], [0, r], [1, r], [-1, r + 1], [1, r + 1]]) this.set(s, mid + dx, cy + dy, [226, 52, 58]);

    // 선반 위 가랜드와 초, 아래에 매단 양말
    for (let i = 0; i < h.w; i++) {
      this.set(s, h.x + i, h.mantel - 1, scale(PINE, 0.8 + 0.5 * hash(i, 3)));
      if (i % 3 === 1) addBulb(h.x + i, h.mantel - 1);
    }
    this.candles = [];
    for (const x of [h.x + 1, h.x + h.w - 2]) {
      this.rect(s, x, h.mantel - 4, 1, 3, CREAM);
      this.candles.push({ x, y: h.mantel - 5 });
    }
    const n = h.w >= 29 ? 5 : 4;
    const colors = [[214, 48, 54], [52, 140, 90], [230, 170, 60], [74, 118, 196], [190, 80, 150]];
    for (let i = 0; i < n; i++)
      this.sprite(s, STOCKING, Math.round(h.x + 1 + (i * (h.w - 6)) / (n - 1)), h.mantel + 5, { w: [244, 244, 248], c: colors[i] });
  }

  // 아래쪽 기준으로 스프라이트를 그린다
  sprite(buf, rows, x, bottom, colors, flip = false, lit = 1) {
    rows.forEach((line, r) => {
      for (let k = 0; k < line.length; k++) {
        const ch = line[flip ? line.length - 1 - k : k];
        if (ch !== '.') this.set(buf, x + k, bottom - rows.length + 1 + r, scale(colors[ch], lit));
      }
    });
  }

  // ───── 움직이는 것들 ─────
  stepFire() {
    const { w, h } = this.fire;
    const heat = this.heat;
    for (let x = 0; x < w; x++) {
      const edge = 1 - (Math.abs(x - (w - 1) / 2) / (w / 2)) ** 2 * 0.55;
      heat[(h - 1) * w + x] = edge * rand(0.75, 1.1);
    }
    for (let y = 0; y < h - 1; y++)
      for (let x = 0; x < w; x++) {
        const from = clamp(x + Math.floor(rand(-1, 2)), 0, w - 1);
        heat[y * w + x] = Math.max(0, heat[(y + 1) * w + from] - rand(0, 2.1 / h));
      }
  }

  step(dt) {
    this.time += dt;
    this.fireClock += dt;
    if (this.fireClock > 0.1) {
      this.fireClock = 0;
      this.stepFire();
    }
    // 방 전체가 함께 바뀌므로 1초에 3번만, 몇 단계로 나눠서 바꾼다 (출력량 절약)
    const tick = Math.floor(this.time * 3);
    this.flicker = 0.85 + 0.05 * Math.floor(hash(tick, 12) * 5);

    const { w, h } = this.window;
    for (const f of this.windowFlakes) {
      f.y += f.v * dt;
      f.x += Math.sin(this.time + f.v * 9) * dt;
      if (f.y > h) {
        f.y = 0;
        f.x = rand(0, w);
      }
    }
    this.stepMessage(dt);
  }

  render() {
    const { W, window: win, fire, glow } = this;
    const px = this.px;
    for (let i = 0; i < px.length; i++) px[i] = this.bg[i];

    for (const f of this.windowFlakes) {
      const i = Math.floor(f.x);
      const j = Math.floor(f.y);
      if (i < 3 || i > win.w - 4 || j < 1 || j > win.h - 4 || i === Math.floor(win.w / 2) || j === Math.floor(win.h / 2)) continue;
      this.set(px, win.x + i, win.y + j, f.v > 4 ? [240, 246, 255] : [150, 166, 208]);
    }
    for (let i = 0; i < px.length; i++) if (glow[i]) px[i] = mix(px[i], FIRE_LIGHT, glow[i] * this.flicker * 0.3);

    this.renderFire(px, fire);
    for (const b of this.bulbsExtra) {
      const on = (Math.floor(this.time * 1.5) + b.n) % 3 !== 0;
      this.set(px, b.x, b.y, on ? b.c : scale(b.c, 0.35));
    }
    this.drawTreeLights(px);
    for (const c of this.candles) this.flame(px, c.x, c.y);
    const nose = this.renderDog(px);
    this.renderDinner(px);

    const cells = this.toCells(px);
    // 강아지 코 위로 떠오르는 z
    const t = (this.time * 0.8) % 4;
    if (t < 3) {
      const col = nose.x + Math.floor(t);
      const row = (nose.y >> 1) + 1 - Math.floor(t);
      const i = row * W + col;
      const under = mix(px[row * 2 * W + col], px[(row * 2 + 1) * W + col], 0.5);
      cells[i] = [t < 2 ? 'z' : 'Z', pack([240, 240, 255]), pack(under)];
    }
    this.renderMessage(cells, px, this.H - 1);
    return cells;
  }

  renderFire(px, fire) {
    for (let y = 0; y < fire.h; y++)
      for (let x = 0; x < fire.w; x++) {
        const v = clamp(this.heat[y * fire.w + x], 0, 0.999) * (FIRE.length - 1);
        const i = Math.floor(v);
        this.set(px, fire.x + x, fire.y + y, mix(FIRE[i], FIRE[i + 1], v - i));
      }
    // 장작과 잔불
    const bottom = fire.y + fire.h - 1;
    for (let x = 1; x < fire.w - 1; x++) {
      const ember = Math.sin(this.time * 2 + x * 1.9) > 0.55;
      this.set(px, fire.x + x, bottom, ember ? [236, 96, 30] : [74, 40, 28]);
      if (x > 2 && x < fire.w - 3 && x % 4) this.set(px, fire.x + x, bottom - 1, [98, 54, 32]);
    }
  }

  flame(px, x, y) {
    const sway = Math.sin(this.time * 7 + x) > 0.3;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) this.blend(px, x + dx, y + dy, GOLD, sway ? 0.3 : 0.2);
    this.set(px, x, y, sway ? [255, 236, 160] : [255, 190, 80]);
  }

  // 벽난로 앞에서 자는 강아지
  renderDog(px) {
    const breathe = Math.sin(this.time * 1.6) > 0 ? 1 : 0;
    const x = Math.round(this.hearth.x + this.hearth.w / 2 - 8);
    const y = Math.min(this.PH - 4, this.floorY + 9);
    for (let i = 0; i < 15; i++) this.blend(px, x + i, y + 1, [48, 28, 24], 0.4);
    const tan = [222, 178, 122];
    this.sprite(px, DOG[breathe], x, y, { b: tan, d: [140, 88, 54], e: [70, 44, 34], r: [214, 48, 54], n: [40, 30, 30], q: [70, 96, 140] });
    return { x: x + 15, y: y - 5 };
  }

  renderDinner(px) {
    const { table: t, time } = this;
    const skin = { s: [242, 198, 162], e: [44, 32, 36], r: [214, 44, 50], w: [246, 246, 250] };
    const laughing = time % 9 > 6.5;

    for (const p of this.behind) {
      const bob = Math.sin(time * (laughing ? 8 : 1.7) + p.phase) > (laughing ? 0 : 0.6) ? 1 : 0;
      const blink = (time + p.phase) % 3.7 < 0.15;
      const colors = { ...skin, ...p.colors, m: laughing ? [150, 40, 48] : [214, 130, 118] };
      if (blink) colors.e = [206, 156, 128];
      this.sprite(px, FRONT[p.kind], p.x, t.top - 3 - bob, colors);
      this.rect(px, p.x, t.top - 3, 6, 3, p.colors.c);
    }

    // 양끝의 어른: 먹다가 12초마다 함께 건배
    const toast = time % 12 > 9.5;
    const pose = (phase) => (toast ? 'toast' : Math.sin(time * 1.3 + phase) > 0.35 ? 'eat' : 'rest');
    const tools = { f: [214, 220, 232], g: [255, 214, 110], k: [52, 30, 26], p: [50, 54, 78], b: [36, 28, 30] };
    const dad = { ...skin, ...tools, h: [92, 60, 40], c: [52, 96, 160], d: [40, 76, 130] };
    const mom = { ...skin, ...tools, h: [150, 74, 40], c: [228, 168, 72], d: [190, 130, 50] };
    this.sprite(px, [...HEAD.santa, ...SIDE[pose(0)]], t.x - 7, t.foot, dad);
    const long = SIDE[pose(2.4)].map((row, i) => (i === 2 ? '..h' + row.slice(3) : i === 3 ? 'k.hh' + row.slice(4) : row));
    this.sprite(px, [...HEAD.short, ...long], t.x + t.w - 1, t.foot, mom, true);

    // 식탁
    for (let y = t.top + 4; y < t.foot; y++) for (let i = 2; i < t.w - 2; i++) this.blend(px, t.x + i, y, [20, 12, 16], 0.5);
    for (const x of [t.x + 2, t.x + t.w - 3]) this.rect(px, x, t.top + 4, 1, t.foot - t.top - 3, WOOD);
    this.rect(px, t.x, t.top, t.w, 4, (i, j) => (j === 0 ? [246, 240, 230] : j === 3 && i % 2 ? [246, 240, 230] : [186, 40, 48]));

    // 칠면조, 초, 접시, 잔
    const mid = t.mid;
    const tall = t.w < 24; // 좁은 식탁에서는 아이들 사이에 긴 초 하나
    for (const dx of tall ? [-1] : [-5, 4]) {
      const h = tall ? 6 : 4;
      this.rect(px, mid + dx, t.top - h, 1, h, [236, 226, 206]);
      this.flame(px, mid + dx, t.top - h - 1);
    }
    this.sprite(px, TURKEY, mid - 4, t.top - 1, { t: [184, 104, 48], T: [226, 154, 84], w: [236, 236, 242] });
    if (t.w >= 24)
      for (const dx of [-9, 8]) {
        this.rect(px, mid + dx - 1, t.top - 1, 3, 1, [236, 236, 242]);
        this.set(px, mid + dx, t.top - 2, dx < 0 ? [96, 170, 84] : [236, 184, 90]);
      }
    // 김
    for (let i = 0; i < 3; i++) {
      const k = (time * 0.5 + i / 3) % 1;
      this.blend(px, mid - 1 + i + Math.sin(time * 2 + i * 2), t.top - 5 - k * 6, [255, 250, 240], 0.45 * (1 - k));
    }
  }
}

start({
  Scene,
  minW: 78,
  minH: 22,
  logo: ['X-MAS', 'TREE'],
  install: {
    name: 'xmas-tree',
    table: 'family_dinner',
    packages: [
      ['pine-tree', '4.0.1', '5.1 MB'],
      ['twinkle-lights', '2.4.0', '3.7 MB'],
      ['fireplace', '1.8.0', '6.4 MB'],
      ['roast-turkey', '3.2.1', '4.8 MB'],
      ['family', '12.25.0', '9.9 MB'],
      ['sleepy-dog', '1.0.2', '2.2 MB'],
    ],
  },
});
