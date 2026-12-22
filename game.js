'use strict';
// TG_Racoon.py 를 브라우저용으로 옮긴 버전.
// 크기, 속도, 스테이지 배치, 충돌 판정은 원본과 같다.

const SCREEN_WIDTH = 800, SCREEN_HEIGHT = 600, FPS = 60;
const GRAVITY = 0.8, JUMP_POWER = -14, MOVE_SPEED = 5;

const STAGES = [
  { obstacles: [[300, 530, 60, 50], [550, 480, 60, 100]],
    acorns: [[400, 400]], goal: [720, 530] },
  { obstacles: [[200, 530, 40, 50], [400, 530, 40, 50], [600, 450, 60, 130]],
    acorns: [[250, 400], [500, 350]], goal: [720, 530] },
];

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

class Player {
  constructor() {
    this.w = this.h = 40;
    this.x = 100;
    this.y = SCREEN_HEIGHT - 100;
    this.changeX = 0;
    this.changeY = 0;
    this.jumpCount = 0;
    this.isBig = false;
  }
  update() {
    this.changeY += GRAVITY;
    // pygame.Rect 는 좌표를 정수로 반올림한다. 점프 높이가 같아지려면 똑같이 해야 한다.
    this.y = Math.round(this.y + this.changeY);
    if (this.y + this.h > SCREEN_HEIGHT - 20) {
      this.y = SCREEN_HEIGHT - 20 - this.h;
      this.changeY = 0;
      this.jumpCount = 0;
    }
    this.x += this.changeX;
    if (this.x < 0) this.x = 0;
    if (this.x + this.w > SCREEN_WIDTH) this.x = SCREEN_WIDTH - this.w;
  }
  jump() {
    if (this.jumpCount < 2) {
      this.changeY = JUMP_POWER;
      this.jumpCount++;
    }
  }
  grow() {
    if (this.isBig) return;
    const cx = this.x + this.w / 2, cy = this.y + this.h / 2;
    this.w = this.h = 70;
    this.x = cx - 35;
    this.y = cy - 35;
    this.isBig = true;
  }
}

let stageLevel = 1, cleared = false, facing = 1;
let playFrames = 0; // 1스테이지 시작부터 센 시간. 다시 도전해도 계속 흐른다.
let player, obstacles, acorns, goal;
const held = { ArrowLeft: false, ArrowRight: false };

const toRect = ([x, y, w, h]) => ({ x, y, w, h });

function loadStage() {
  const s = STAGES[stageLevel - 1];
  if (!s) {
    cleared = true;
    // Teo Games 홈페이지 랭킹용: 전체 완주 시간(ms)
    dispatchEvent(new CustomEvent('teogames:score', { detail: { board: 'clear', value: Math.round(playFrames * 1000 / FPS) } }));
    return;
  }
  player = new Player();
  obstacles = s.obstacles.map(toRect);
  acorns = s.acorns.map(([x, y]) => ({ x, y, w: 20, h: 20 }));
  goal = { x: s.goal[0], y: s.goal[1], w: 50, h: 50 };
}

function restart() {
  stageLevel = 1;
  cleared = false;
  playFrames = 0;
  loadStage();
}

function step() {
  if (cleared) return;
  playFrames++;
  player.changeX = (held.ArrowRight - held.ArrowLeft) * MOVE_SPEED;
  if (player.changeX) facing = Math.sign(player.changeX);
  player.update();

  if (obstacles.some(o => hit(player, o))) loadStage();

  const before = acorns.length;
  acorns = acorns.filter(a => !hit(player, a));
  if (acorns.length < before) player.grow();

  if (hit(player, goal)) {
    stageLevel++;
    loadStage();
  }
}

// ---------- 그리기 ----------
function ellipse(x, y, rx, ry, color, rot = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
}

function drawBackground() {
  ctx.fillStyle = '#b0e0e6';
  ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
  ellipse(180, 640, 330, 190, '#94cdbd');
  ellipse(640, 660, 380, 250, '#86c2ac');
  for (const [x, y, s] of [[130, 110, 1], [440, 70, .7], [660, 150, 1.1]]) {
    ellipse(x, y, 46 * s, 20 * s, '#e6f6f8');
    ellipse(x + 26 * s, y - 14 * s, 26 * s, 20 * s, '#e6f6f8');
  }
  ctx.fillStyle = '#646464';
  ctx.fillRect(0, SCREEN_HEIGHT - 20, SCREEN_WIDTH, 20);
  ctx.fillStyle = '#4f9a57';
  ctx.fillRect(0, SCREEN_HEIGHT - 20, SCREEN_WIDTH, 6);
}

function drawRacoon(p) {
  const running = p.changeX && p.jumpCount === 0;
  const stride = running ? Math.sin(p.x / 9) * 3 : 0;
  ctx.save();
  ctx.translate(p.x + p.w / 2, p.y);
  ctx.scale(p.w / 40 * facing, p.h / 40);
  // 줄무늬 꼬리
  ctx.lineCap = 'butt';
  [['#8b4513', 0], ['#3b2314', .33], ['#8b4513', .55], ['#3b2314', .8]].forEach(([c, t]) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(-12, 22, 10, Math.PI * (.6 + t * .8), Math.PI * 1.4);
    ctx.stroke();
  });
  ellipse(-6 + stride, 37, 5, 3, '#3b2314');
  ellipse(7 - stride, 37, 5, 3, '#3b2314');
  ellipse(0, 28, 12, 10, '#8b4513');
  ellipse(1, 30, 7, 7, '#d8b48a');
  for (const x of [-9, 11]) { ellipse(x, 4, 5, 4.5, '#3b2314'); ellipse(x, 5, 2.5, 2.5, '#d8b48a'); }
  ellipse(1, 13, 16, 12, '#8b4513');
  ellipse(1, 18, 9, 6, '#f1dfc6');
  ellipse(-5, 12, 6, 4.5, '#3b2314', -.3);
  ellipse(8, 12, 6, 4.5, '#3b2314', .3);
  ellipse(-4, 12, 2.2, 2.4, '#fff');
  ellipse(9, 12, 2.2, 2.4, '#fff');
  ellipse(-3.3, 12, 1.2, 1.4, '#111');
  ellipse(9.7, 12, 1.2, 1.4, '#111');
  ellipse(3, 17, 2.4, 1.7, '#111');
  ctx.restore();
}

function drawObstacle(o) {
  ctx.fillStyle = '#dc143c';
  ctx.fillRect(o.x, o.y, o.w, o.h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(o.x, o.y, o.w, o.h);
  ctx.clip();
  ctx.strokeStyle = '#ffffff';
  ctx.globalAlpha = .75;
  ctx.lineWidth = 9;
  for (let y = o.y - o.w; y < o.y + o.h + o.w; y += 28) {
    ctx.beginPath();
    ctx.moveTo(o.x - 5, y + o.w + 5);
    ctx.lineTo(o.x + o.w + 5, y - 5);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#8e0b26';
  ctx.lineWidth = 3;
  ctx.strokeRect(o.x + 1.5, o.y + 1.5, o.w - 3, o.h - 3);
}

function drawAcorn(a) {
  ellipse(a.x + 10, a.y + 12, 7.5, 8, '#b9732f');
  ellipse(a.x + 10, a.y + 6, 9.5, 5, '#228b22');
  ctx.fillStyle = '#228b22';
  ctx.fillRect(a.x + 9, a.y - 1, 2.5, 5);
}

function drawGoal(g) {
  ctx.fillStyle = '#ffd700';
  ctx.fillRect(g.x, g.y + 12, 50, 38);
  ctx.fillStyle = '#e0a800';
  ctx.beginPath();
  ctx.roundRect(g.x, g.y, 50, 20, [12, 12, 0, 0]);
  ctx.fill();
  ctx.fillStyle = '#8a6200';
  ctx.fillRect(g.x, g.y + 18, 50, 4);
  ctx.fillRect(g.x + 20, g.y + 15, 10, 13);
}

function text(str, x, y, size, align = 'center') {
  ctx.font = `800 ${size}px "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = '#24413a';
  ctx.fillText(str, x, y);
}

function draw() {
  drawBackground();
  if (cleared) {
    text('모든 스테이지를 클리어했습니다!', 400, 250, 40);
    text(`기록 ${(playFrames / FPS).toFixed(2)}초`, 400, 195, 30);
    text('Space 키를 누르거나 화면을 눌러 다시 시작', 400, 305, 22);
    ctx.save();
    ctx.translate(400 - 60, 380);
    ctx.scale(3, 3);
    drawRacoon({ x: 0, y: 0, w: 40, h: 40, changeX: 0, jumpCount: 0 });
    ctx.restore();
    return;
  }
  drawGoal(goal);
  obstacles.forEach(drawObstacle);
  acorns.forEach(drawAcorn);
  drawRacoon(player);
  text(`스테이지 ${stageLevel} / ${STAGES.length}`, 20, 40, 22, 'left');
  text(`${(playFrames / FPS).toFixed(1)}초`, 780, 40, 22, 'right');
}

// ---------- 입력 ----------
// 한글 입력 상태에서도 되도록 글자(key)가 아니라 자판 위치(code)를 본다.
function press(code) {
  if (code in held) held[code] = true;
  if (code === 'Space') cleared ? restart() : player.jump();
}
function release(code) {
  if (code in held) held[code] = false;
}
addEventListener('keydown', e => {
  if (isGameKey(e.code)) e.preventDefault();
  if (!e.repeat) press(e.code);
});
addEventListener('keyup', e => release(e.code));
function isGameKey(code) { return code in held || code === 'Space'; }
addEventListener('blur', () => { held.ArrowLeft = held.ArrowRight = false; });
canvas.addEventListener('pointerdown', () => { if (cleared) restart(); });
document.querySelectorAll('[data-key]').forEach(b => {
  b.addEventListener('pointerdown', e => { e.preventDefault(); press(b.dataset.key); });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave'])
    b.addEventListener(t, () => release(b.dataset.key));
});

// ---------- 루프: 모니터 주사율과 상관없이 초당 60번 계산 ----------
let last = performance.now(), acc = 0;
function frame(now) {
  acc = Math.min(acc + now - last, 100);
  last = now;
  while (acc >= 1000 / FPS) { step(); acc -= 1000 / FPS; }
  draw();
  requestAnimationFrame(frame);
}
restart();
requestAnimationFrame(frame);
