const $ = s => document.querySelectorAll(s);
const EXT = ['jpg', 'jpeg', 'png', 'webp'];
// Finds images/<name>.jpg (or .jpeg / .png / .webp) and gives back its path, or null
const online = location.protocol.startsWith('http');
// Checks that a file exists without downloading it (a light HEAD request online, an image probe when opened from a folder)
const exists = src => online
  ? fetch(src, { method: 'HEAD' }).then(r => r.ok).catch(() => false)
  : new Promise(done => { const im = new Image(); im.onload = () => done(true); im.onerror = () => done(false); im.src = src; });
const findImage = async name => {
  for (const e of EXT) { const src = `images/${name}.${e}`; if (await exists(src)) return src; }
  return null;
};

const box = document.getElementById('box'), big = box.querySelector('img');
let list = [], at = 0;
const view = i => { at = (i + list.length) % list.length; big.src = list[at]; };
box.addEventListener('click', e => {
  const d = e.target.dataset.d;
  if (d === '0' || e.target === box) box.close(); else if (d) view(at + +d);
});
box.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') view(at - 1);
  if (e.key === 'ArrowRight') view(at + 1);
});

// 3D galleries: reads images/<folder>/1.jpg, 2.jpg, 3.jpg ... until one is missing
$('.project').forEach(p => {
  const stage = document.createElement('div'), ctl = document.createElement('div');
  stage.className = 'stage'; ctl.className = 'ctl';
  ctl.innerHTML = '<button aria-label="Previous">‹</button><span></span><button aria-label="Next">›</button>';
  p.append(stage, ctl);
  const cards = [], photos = [];
  let cur = 0;
  const draw = () => {
    const n = cards.length;
    cards.forEach((c, i) => {
      let o = (i - cur + n) % n; if (o > n / 2) o -= n;
      const a = Math.abs(o);
      c.style.transform = `translateX(calc(-50% + ${o * 48}%)) translateZ(${-a * 220}px) rotateY(${-Math.sign(o) * 38}deg)`;
      c.style.opacity = a > 2 ? 0 : 1;
      c.style.pointerEvents = a > 2 ? 'none' : 'auto';
      c.style.filter = `brightness(${o ? .5 : 1})`;
      c.style.zIndex = 99 - a;
    });
    ctl.children[1].textContent = `${cur + 1} / ${n}`;
  };
  const go = d => { cur = (cur + d + cards.length) % cards.length; draw(); };
  const add = src => {
    const c = document.createElement('div'), i = cards.length;
    c.className = 'card';
    if (src) { c.innerHTML = `<img loading="lazy" decoding="async" src="${src}" alt="${p.querySelector('h3').textContent}, photo ${i + 1}">`; photos.push(src); }
    else c.textContent = 'Photo coming soon';
    c.onclick = () => {
      if (i !== cur) { cur = i; draw(); }
      else if (src) { list = photos; view(i); box.showModal(); }
    };
    cards.push(c); stage.append(c); draw();
  };
  // Project photos: <prefix>1, <prefix>2 ... up to 20, in order with no gaps (e.g. c1 ... c8)
  const start = async () => {
    let any = false;
    for (let k = 1; k <= 20; k++) {
      const src = await findImage(p.dataset.prefix + k);
      if (!src) break;
      add(src); any = true;
    }
    if (!any) for (let k = 0; k < 5; k++) add();
  };
  // only start loading this project's photos when it is close to the screen
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); start(); } }, { rootMargin: '500px' }).observe(p);
  ctl.firstChild.onclick = () => go(-1);
  ctl.lastChild.onclick = () => go(1);
  let x = null;
  stage.onpointerdown = e => x = e.clientX;
  stage.onpointerup = e => { if (x !== null && Math.abs(e.clientX - x) > 40) go(e.clientX < x ? 1 : -1); x = null; };
});

document.documentElement.classList.add('js');
const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('seen')), { threshold: .15 });
$('.rise').forEach(el => io.observe(el));

$('.tilt').forEach(c => {
  c.onpointermove = e => {
    const r = c.getBoundingClientRect();
    c.style.transform = `perspective(700px) rotateY(${((e.clientX - r.left) / r.width - .5) * 16}deg) rotateX(${(.5 - (e.clientY - r.top) / r.height) * 16}deg)`;
  };
  c.onpointerleave = () => c.style.transform = '';
});

// Homepage slider: reads images/home1, home2 ... home6
const slides = [], dots = [];
let s = 0, timer;
const show = i => {
  s = (i + slides.length) % slides.length;
  slides.forEach((d, k) => d.classList.toggle('on', k === s));
  dots.forEach((d, k) => d.classList.toggle('on', k === s));
  clearInterval(timer);
  if (slides.length > 1 && !matchMedia('(prefers-reduced-motion:reduce)').matches) timer = setInterval(() => show(s + 1), 5000);
};
(async () => {
  for (let k = 1; k <= 6; k++) {
    const src = await findImage('home' + k);
    if (!src) continue;
    const d = document.createElement('div'), img = new Image();
    d.className = 'slide'; img.alt = 'CONIT project photo ' + k; d.append(img);
    // the first photo loads straight away, the others a little later
    if (!slides.length) img.src = src; else setTimeout(() => img.src = src, 2500);
    document.getElementById('slides').append(d); slides.push(d);
    const b = document.createElement('button');
    b.setAttribute('aria-label', 'Show photo ' + k); b.onclick = () => show(slides.indexOf(d));
    dots.push(b); document.getElementById('dots').append(b);
  }
  if (!slides.length) { const d = document.createElement('div'); d.className = 'slide'; document.getElementById('slides').append(d); slides.push(d); }
  show(0);
})();

// Logo: uses images/logo.png (or .jpg / .webp) when it exists, otherwise the drawn mark
findImage('logo').then(src => {
  if (!src) return;
  const im = document.getElementById('logoimg');
  im.src = src; im.hidden = false;
  document.querySelector('.logo svg').style.display = 'none';
  document.querySelector('.logo b').style.display = 'none';
});

$('.cc').forEach(c => c.onpointermove = e => {
  const r = c.getBoundingClientRect();
  c.style.setProperty('--mx', e.clientX - r.left + 'px');
  c.style.setProperty('--my', e.clientY - r.top + 'px');
});

// Header turns solid once the page is scrolled past the top
const head = document.querySelector('header');
addEventListener('scroll', () => head.classList.toggle('solid', scrollY > 80), { passive: true });
