import './style.css';

const canvasEl = document.getElementById('game');
if (!(canvasEl instanceof HTMLCanvasElement)) {
  throw new Error('Missing #game canvas');
}
const canvas: HTMLCanvasElement = canvasEl;

// Placeholder boot: replaced by Game in later tasks.
const ctx = canvas.getContext('2d');
function drawPlaceholder() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#9be7ff';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#7ed957';
  ctx.fillRect(0, h * 0.72, w, h * 0.28);
  ctx.fillStyle = '#2b2b2b';
  ctx.font = 'bold 28px Trebuchet MS, sans-serif';
  ctx.fillText('Belt Creatures: Picnic Panic', 24, 48);
  ctx.font = '18px Trebuchet MS, sans-serif';
  ctx.fillText('Scaffold ready...', 24, 80);
}

window.addEventListener('resize', drawPlaceholder);
drawPlaceholder();
