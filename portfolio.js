// เคอร์เซอร์จำลองที่มาประกอบหน้าเว็บทีละชิ้น และภาพจุด 1,113 -> 425
// ถ้าเครื่องตั้งค่า "ลดการเคลื่อนไหว" ไว้ จะแสดงหน้าสำเร็จทันที

const TOTAL = 1113, KEPT = 425, COLS = 53;
const stage = document.getElementById('stage');
const skip = document.getElementById('skip');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const small = matchMedia('(max-width: 60rem)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));
let finished = false;

/* ---------- ภาพจุด ---------- */

const canvas = document.getElementById('dots');
const count = document.getElementById('count');

// ลำดับการดับ: สุ่มแบบคงที่ เปิดกี่ครั้งก็ได้ภาพเดิม
const order = Array.from({ length: TOTAL }, (_, i) => i);
for (let i = TOTAL - 1, seed = 425; i > 0; i--) {
  seed = (seed * 16807) % 2147483647;
  const j = seed % (i + 1);
  [order[i], order[j]] = [order[j], order[i]];
}
let alive = KEPT;

function drawDots() {
  const width = canvas.clientWidth;
  if (!width) return;
  const ratio = devicePixelRatio || 1;
  const cell = width / COLS;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(cell * (TOTAL / COLS) * ratio);
  const g = canvas.getContext('2d');
  g.scale(ratio, ratio);
  order.forEach((index, rank) => {
    const on = rank < alive;
    g.fillStyle = on ? '#ff453a' : '#3a2a30';
    g.beginPath();
    g.arc((index % COLS + .5) * cell, (Math.floor(index / COLS) + .5) * cell, cell * (on ? .34 : .16), 0, 7);
    g.fill();
  });
}

function setAlive(n) {
  alive = n;
  count.textContent = n.toLocaleString('en-US');
  drawDots();
}

function shrink() {
  const start = performance.now(), duration = 2600;
  (function frame(now) {
    if (finished) return setAlive(KEPT);
    const t = Math.min(1, Math.max(0, (now - start) / duration));
    const eased = t * t * (3 - 2 * t);
    setAlive(Math.round(TOTAL - (TOTAL - KEPT) * eased));
    if (t < 1) requestAnimationFrame(frame);
  })(start);
}

new ResizeObserver(drawDots).observe(canvas);

/* ---------- เคอร์เซอร์ ---------- */

const COLORS = ['#ff453a', '#3fb6ff', '#7be0a4', '#ffd166', '#c39bff', '#ff9ecb'];
const pool = [];

function addCursor(i) {
  stage.insertAdjacentHTML('beforeend',
    `<svg class="cursor" viewBox="0 0 16 19" style="--c:${COLORS[i % COLORS.length]}"><path d="M1 1l4.6 16 3-6.4L15 8z"/></svg>`);
  const cursor = { el: stage.lastElementChild, x: 0, y: 0, busy: false };
  pool.push(cursor);
  return cursor;
}

function place(cursor, x, y) {
  cursor.x = x; cursor.y = y;
  cursor.el.style.transform = `translate(${x}px, ${y}px)`;
}

function fly(cursor, x, y, duration) {
  const from = cursor.el.style.transform;
  place(cursor, x, y);
  return cursor.el.animate([{ transform: from }, { transform: cursor.el.style.transform }],
    { duration, easing: 'cubic-bezier(.4, 0, .2, 1)' }).finished;
}

// ตำแหน่งเทียบกับทั้งหน้า จึงเลื่อนตามเนื้อหาเองโดยไม่ต้องคำนวณใหม่
function rectOf(el) {
  const r = el.getBoundingClientRect(), base = stage.getBoundingClientRect();
  return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height };
}

function reveal(el) {
  if (el.classList.contains('built')) return;
  el.classList.add('built');
  if (el === canvas) shrink();
}

async function build(el) {
  if (finished || el.classList.contains('built')) return reveal(el);
  const target = rectOf(el);
  const free = pool.filter(c => !c.busy);
  if (!free.length) return reveal(el);
  const cursor = free.reduce((a, b) =>
    Math.hypot(a.x - target.x, a.y - target.y) < Math.hypot(b.x - target.x, b.y - target.y) ? a : b);
  cursor.busy = true;
  const safety = setTimeout(() => reveal(el), 1800);   // เนื้อหาต้องขึ้นเสมอ แม้แอนิเมชันสะดุด
  const box = document.createElement('div');
  try {
    await fly(cursor, target.x, target.y, 190);
    if (finished) throw 0;
    const r = rectOf(el);
    box.className = 'box';
    box.innerHTML = `<i></i><i></i><i></i><i></i>${r.w < 110 ? '' : `<b>${Math.round(r.w)} × ${Math.round(r.h)}</b>`}`;
    box.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`;
    stage.prepend(box);
    const drag = box.animate([{ width: 0, height: 0 }, { width: r.w + 'px', height: r.h + 'px' }],
      { duration: 210, easing: 'ease-out' });
    await Promise.all([drag.finished, fly(cursor, r.x + r.w, r.y + r.h, 210)]);
    reveal(el);
    await box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, delay: 60, fill: 'forwards' }).finished;
  } catch { /* ถูกข้าม */ }
  clearTimeout(safety);
  box.remove();
  reveal(el);
  cursor.busy = false;
}

/* ---------- ฉากเปิด ---------- */

function guides() {
  const name = rectOf(document.querySelector('h1'));
  const hero = rectOf(document.querySelector('.hero'));
  const lines = [
    ['red', name.x - 10, hero.y, 1, hero.h],
    ['', hero.x, name.y, hero.w, 1],
    ['', rectOf(document.querySelector('.icons')).x, hero.y, 1, hero.h],
  ];
  for (const [tone, x, y, w, h] of lines) {
    const line = document.createElement('div');
    line.className = 'guide ' + tone;
    line.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
    stage.prepend(line);
    const flat = w === 1 ? 'scaleY(0)' : 'scaleX(0)';
    line.animate([{ transform: flat }, { transform: 'none' }], { duration: 500, easing: 'ease-out' });
    line.animate([{ opacity: 0 }], { duration: 500, delay: 520, fill: 'forwards' }).finished.then(() => line.remove(), () => {});
  }
}

function orbit(duration) {
  const cx = innerWidth / 2, cy = innerHeight / 2 - 60, start = performance.now();
  return new Promise(done => (function frame(now) {
    const t = Math.max(0, now - start);
    pool.forEach((c, i) => {
      const half = i % 2, angle = t / 260 + half * Math.PI + i * .11;
      const radius = 70 + (i % 5) * 12;
      place(c, cx + Math.cos(angle) * radius * 1.3, cy + Math.sin(angle) * radius);
    });
    if (t < duration && !finished) requestAnimationFrame(frame); else done();
  })(start));
}

function finish() {
  finished = true;
  watcher.disconnect();
  document.querySelectorAll('[data-build]').forEach(el => el.classList.add('built'));
  setAlive(KEPT);
  stage.replaceChildren();
  skip.hidden = true;
}

const watcher = new IntersectionObserver(entries => {
  entries.filter(e => e.isIntersecting).forEach((e, i) => {
    watcher.unobserve(e.target);
    setTimeout(build, i * 110, e.target);
  });
}, { rootMargin: '0px 0px -8% 0px' });

async function start() {
  try {
    if (sessionStorage.getItem('portfolio-seen')) return finish();
    sessionStorage.setItem('portfolio-seen', '1');
  } catch { /* Storage may be disabled. */ }
  await Promise.race([document.fonts.ready, wait(150)]);
  if (finished || calm.matches) return finish();

  setAlive(TOTAL);
  document.querySelectorAll('.icons li').forEach((li, i) => li.style.setProperty('--i', i % 3 + Math.floor(i / 3)));

  const hero = [...document.querySelectorAll('.hero [data-build]')];
  const rest = [...document.querySelectorAll('[data-build]')].filter(el => !hero.includes(el));
  for (let i = 0; i < (small ? 7 : 16); i++) addCursor(i);

  // เปิดมากลางหน้า (เช่น กดลิงก์ #journey) ไม่ต้องเล่นฉากเปิด
  if (scrollY < 80 && !location.hash) {
    skip.hidden = false;
    await orbit(150);
    if (finished) return;
    guides();
    await Promise.all(hero.map((el, i) => wait(i * 18).then(() => build(el))));
    if (finished) return;
    skip.hidden = true;
  } else {
    hero.forEach(el => el.classList.add('built'));
  }

  // เหลือไว้ 4 ตัวสำหรับช่วงเลื่อนหน้า ตัวอื่นจางออก
  pool.splice(small ? 2 : 4).forEach(c =>
    c.el.animate([{ opacity: 0 }], { duration: 500, fill: 'forwards' }).finished.then(() => c.el.remove(), () => {}));
  rest.forEach(el => watcher.observe(el));
}

skip.addEventListener('click', finish);
calm.addEventListener('change', e => { if (e.matches) finish(); });
addEventListener('beforeprint', finish);
start().catch(finish);
