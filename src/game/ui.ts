import { loadBest } from './storage';
import type { Game } from './game';
import type { GameSnapshot } from './game';

export function createUI(root: HTMLElement, game: Game) {
  root.innerHTML = `
    <div id="hud" class="hud hidden">
      <div class="hud-left">
        <button id="btn-map" class="btn small">Map</button>
        <div id="level-name" class="pill"></div>
      </div>
      <div class="hud-right">
        <div id="crew-left" class="pill"></div>
        <div id="grumpies-left" class="pill"></div>
      </div>
    </div>
    <div id="message" class="message hidden"></div>
    <div id="overlay" class="overlay"></div>
  `;

  const hud = root.querySelector('#hud') as HTMLDivElement;
  const levelName = root.querySelector('#level-name') as HTMLDivElement;
  const crewLeft = root.querySelector('#crew-left') as HTMLDivElement;
  const grumpiesLeft = root.querySelector('#grumpies-left') as HTMLDivElement;
  const overlay = root.querySelector('#overlay') as HTMLDivElement;
  const btnMap = root.querySelector('#btn-map') as HTMLButtonElement;
  const message = root.querySelector('#message') as HTMLDivElement;

  btnMap.addEventListener('click', () => game.showMap());

  function starsText(n: number) {
    return '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n));
  }

  function renderMap() {
    hud.classList.add('hidden');
    message.classList.add('hidden');
    const levels = game.getLevels();
    overlay.className = 'overlay show';
    overlay.innerHTML = `
      <div class="panel map-panel">
        <h1>Belt Creatures</h1>
        <p class="subtitle">Picnic Panic</p>
        <p class="tagline">Fling your belt crew. Knock every Grumpy off the picnic table to win. Beat your best score!</p>
        <div class="level-grid">
          ${levels
            .map((l) => {
              const best = loadBest(l.id);
              return `
              <button class="level-card" data-level="${l.index}">
                <div class="level-num">${l.index + 1}</div>
                <div class="level-card-name">${l.name.replace(/^\d+\.\s*/, '')}</div>
                <div class="level-stars">${best ? starsText(best.stars) : '☆☆☆'}</div>
                <div class="level-best">${best ? `Best: ${best.score}` : 'New!'}</div>
              </button>`;
            })
            .join('')}
        </div>
        <p class="hint">Tip: horizontal belts skid. Vertical belts roll!</p>
      </div>
    `;
    overlay.querySelectorAll<HTMLButtonElement>('[data-level]').forEach((btn) => {
      btn.addEventListener('click', () => {
        game.startLevel(Number(btn.dataset.level));
      });
    });
  }

  function renderHud(snap: GameSnapshot) {
    hud.classList.remove('hidden');
    levelName.textContent = snap.level.name;
    crewLeft.textContent = `Crew: ${snap.creaturesLeft}`;
    grumpiesLeft.textContent = `Grumpies: ${snap.grumpiesLeft}`;
    const msg = snap.message || (snap.status === 'aiming' ? 'Drag to aim, release to fling!' : '');
    message.textContent = msg;
    message.classList.toggle('hidden', !msg);
  }

  function renderEnd(snap: GameSnapshot) {
    renderHud(snap);
    message.classList.add('hidden');
    overlay.className = 'overlay show';
    const won = snap.status === 'won';
    overlay.innerHTML = `
      <div class="panel end-panel">
        <h2>${won ? 'Picnic Saved!' : 'Grumpies Win!'}</h2>
        <p class="subtitle">${snap.level.name}</p>
        ${won ? `<div class="stars-big">${starsText(snap.stars)}</div><p class="score">Score: ${snap.score}</p>` : `<p class="score">Grumpies left: ${snap.grumpiesLeft}</p>`}
        <p class="msg">${snap.message}</p>
        <div class="actions">
          <button id="btn-retry" class="btn">Retry</button>
          ${won && snap.levelIndex < 5 ? '<button id="btn-next" class="btn primary">Next Level</button>' : ''}
          <button id="btn-map2" class="btn">Map</button>
        </div>
      </div>
    `;
    overlay.querySelector('#btn-retry')?.addEventListener('click', () => game.restart());
    overlay.querySelector('#btn-next')?.addEventListener('click', () => game.nextLevel());
    overlay.querySelector('#btn-map2')?.addEventListener('click', () => game.showMap());
  }

  function renderPlaying(snap: GameSnapshot) {
    renderHud(snap);
    overlay.className = 'overlay';
    overlay.innerHTML = '';
  }

  return {
    update(snap: GameSnapshot) {
      if (snap.status === 'map') {
        renderMap();
        return;
      }
      if (snap.status === 'won' || snap.status === 'lost') {
        renderEnd(snap);
        return;
      }
      renderPlaying(snap);
    },
  };
}
