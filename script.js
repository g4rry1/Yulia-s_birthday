const canvas = document.getElementById("celebration");
const button = document.getElementById("giftButton");
const message = document.getElementById("giftMessage");
const context = canvas.getContext("2d");
const scroller = document.querySelector(".scroller");
const pages = Array.from(document.querySelectorAll(".page"));
const dots = Array.from(document.querySelectorAll(".dot"));
const firstWall = document.querySelector(".first-wall");
const photoThread = document.querySelector(".photo-thread");
const photoThreadPath = document.querySelector(".photo-thread path");
const hangerPins = Array.from(document.querySelectorAll(".hanging-photo .hanger-pin"));

let particles = [];
let animationFrame = 0;
let activePageIndex = 0;
let isPaging = false;

function resizeCanvas() {
  const ratio = window.devicePixelRatio || 1;
  const bounds = canvas.getBoundingClientRect();
  canvas.width = Math.floor(bounds.width * ratio);
  canvas.height = Math.floor(bounds.height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function pointToPath(point) {
  return `${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
}

function createThreadSegment(from, to, wallWidth) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;

  if (dx >= 0) {
    const sag = clamp(Math.abs(dx) * 0.16, 18, 42);
    const firstControl = {
      x: from.x + dx * 0.35,
      y: from.y + sag,
    };
    const secondControl = {
      x: from.x + dx * 0.65,
      y: to.y + sag,
    };

    return `C ${pointToPath(firstControl)}, ${pointToPath(secondControl)}, ${pointToPath(to)}`;
  }

  const sideX = wallWidth - 8;
  const firstControl = {
    x: sideX,
    y: from.y + dy * 0.24,
  };
  const secondControl = {
    x: sideX,
    y: from.y + dy * 0.78,
  };

  return `C ${pointToPath(firstControl)}, ${pointToPath(secondControl)}, ${pointToPath(to)}`;
}

function updatePhotoThread() {
  if (!firstWall || !photoThread || !photoThreadPath || hangerPins.length < 2) return;

  const wallBounds = firstWall.getBoundingClientRect();

  if (wallBounds.width === 0 || wallBounds.height === 0) return;

  const points = hangerPins.map((pin) => {
    const pinBounds = pin.getBoundingClientRect();

    return {
      x: pinBounds.left + pinBounds.width / 2 - wallBounds.left,
      y: pinBounds.top + pinBounds.height / 2 - wallBounds.top,
    };
  });

  const path = points.slice(1).reduce(
    (threadPath, point, index) =>
      `${threadPath} ${createThreadSegment(points[index], point, wallBounds.width)}`,
    `M ${pointToPath(points[0])}`,
  );

  photoThread.setAttribute("viewBox", `0 0 ${wallBounds.width} ${wallBounds.height}`);
  photoThreadPath.setAttribute("d", path);
}

function createBurst() {
  const bounds = canvas.getBoundingClientRect();
  const colors = ["#fff8fb", "#f5d47a", "#a9dcc8", "#f3a9c2", "#ffffff"];
  const origins = [
    { x: bounds.width * 0.28, y: bounds.height * 0.43 },
    { x: bounds.width * 0.5, y: bounds.height * 0.36 },
    { x: bounds.width * 0.72, y: bounds.height * 0.44 },
  ];

  origins.forEach((origin) => {
    for (let index = 0; index < 70; index += 1) {
      const angle = randomBetween(0, Math.PI * 2);
      const speed = randomBetween(2.2, 7.2);
      particles.push({
        x: origin.x,
        y: origin.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - randomBetween(0.8, 2.4),
        size: randomBetween(4, 9),
        spin: randomBetween(-0.22, 0.22),
        rotation: randomBetween(0, Math.PI),
        color: colors[Math.floor(Math.random() * colors.length)],
        life: randomBetween(74, 118),
        maxLife: 118,
      });
    }
  });
}

function drawParticle(particle) {
  context.save();
  context.translate(particle.x, particle.y);
  context.rotate(particle.rotation);
  context.globalAlpha = Math.max(particle.life / particle.maxLife, 0);
  context.fillStyle = particle.color;
  context.fillRect(-particle.size / 2, -particle.size / 3, particle.size, particle.size * 0.66);
  context.restore();
}

function animate() {
  const bounds = canvas.getBoundingClientRect();
  context.clearRect(0, 0, bounds.width, bounds.height);

  particles = particles.filter((particle) => particle.life > 0);
  particles.forEach((particle) => {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += 0.075;
    particle.vx *= 0.992;
    particle.rotation += particle.spin;
    particle.life -= 1;
    drawParticle(particle);
  });

  if (particles.length > 0) {
    animationFrame = requestAnimationFrame(animate);
  } else {
    animationFrame = 0;
  }
}

function celebrate() {
  message.classList.add("is-visible");
  createBurst();

  if (animationFrame === 0) {
    animationFrame = requestAnimationFrame(animate);
  }
}

function scrollToPage(target, behavior = "smooth") {
  const pageIndex = pages.indexOf(target);
  const targetTop =
    pageIndex >= 0
      ? pageIndex * scroller.clientHeight
      : target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;

  scroller.scrollTo({
    top: targetTop,
    behavior,
  });
}

function updateActivePage(index) {
  activePageIndex = index;
  dots.forEach((dot, dotIndex) => {
    dot.classList.toggle("is-active", dotIndex === index);
  });
}

function pageByStep(step) {
  if (isPaging) return;

  const nextIndex = Math.min(Math.max(activePageIndex + step, 0), pages.length - 1);
  if (nextIndex === activePageIndex) return;

  isPaging = true;
  scrollToPage(pages[nextIndex]);
  window.setTimeout(() => {
    isPaging = false;
  }, 680);
}

const pageObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      updateActivePage(pages.indexOf(entry.target));
    });
  },
  { root: scroller, threshold: 0.62 },
);

pages.forEach((page) => pageObserver.observe(page));

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const target = document.querySelector(link.getAttribute("href"));

    if (!target) return;
    event.preventDefault();
    scrollToPage(target);
  });
});

scroller.addEventListener(
  "wheel",
  (event) => {
    if (Math.abs(event.deltaY) < 18) return;
    event.preventDefault();
    pageByStep(event.deltaY > 0 ? 1 : -1);
  },
  { passive: false },
);

window.addEventListener("keydown", (event) => {
  const tagName = event.target.tagName;
  const isInteractiveTarget = ["A", "BUTTON", "INPUT", "TEXTAREA", "SELECT"].includes(tagName);

  if (isInteractiveTarget) return;

  if (event.key === "ArrowDown" || event.key === "PageDown" || event.key === " ") {
    event.preventDefault();
    pageByStep(1);
  }

  if (event.key === "ArrowUp" || event.key === "PageUp") {
    event.preventDefault();
    pageByStep(-1);
  }
});

function scrollToCurrentHash() {
  if (!window.location.hash) return;

  const target = document.querySelector(window.location.hash);

  if (target) {
    scrollToPage(target, "auto");
    requestAnimationFrame(() => scrollToPage(target, "auto"));
    window.setTimeout(() => scrollToPage(target, "auto"), 300);
    window.setTimeout(() => scrollToPage(target, "auto"), 900);
  }
}

function handleResize() {
  resizeCanvas();
  updatePhotoThread();
  requestAnimationFrame(updatePhotoThread);
}

function handleLoad() {
  updatePhotoThread();
  requestAnimationFrame(updatePhotoThread);
  window.setTimeout(updatePhotoThread, 300);
  scrollToCurrentHash();
}

resizeCanvas();
updatePhotoThread();
requestAnimationFrame(updatePhotoThread);
window.addEventListener("resize", handleResize);
window.addEventListener("load", handleLoad);
window.addEventListener("hashchange", scrollToCurrentHash);

if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", updatePhotoThread);
}

if (window.location.hash) {
  scrollToCurrentHash();
}

button.addEventListener("click", celebrate);
