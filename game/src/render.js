// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Flat shapes and canvas text for the HUD, the word slots and the panels. Text that
// holds a number is rebuilt only when the number changes, so a frame allocates nothing.

import { FIELD, FONT, PALETTE, SPARKS } from './config.js';
import { KIND_STAR } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The panel's width; its height grows with its lines: room for the title, the lines and the prompt. */
const PANEL = { width: 780, top: 128, line: 32, bottom: 64 };
const SLOT = { size: 62, gap: 12 };
const TILE_FONT = 28;

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

function formatTime(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const chainLabel = cachedLabel('CHAIN x');
  const levelLabel = cachedLabel('LV ');
  const finalLabel = cachedLabel('SCORE ');
  const wordsLabel = cachedLabel('WORDS FORGED ');
  const streakLabel = cachedLabel('BEST STREAK ');
  const bestLabel = cachedLabel('BEST ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function box(x, y, width, height, radius, fill, edge) {
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
    context.fillStyle = fill;
    context.fill();
    if (edge) {
      context.strokeStyle = edge;
      context.lineWidth = 2;
      context.stroke();
    }
  }

  function drawField(state) {
    context.fillStyle = PALETTE.sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);

    for (const tile of state.tiles) {
      if (!tile.active) continue;
      if (tile.kind === KIND_STAR) {
        box(tile.x, tile.y, tile.width, tile.height, 10, PALETTE.star, PALETTE.starEdge);
        text('★', tile.x + tile.width / 2, tile.y + tile.height / 2 + 11, 30, '#5a3d00', 'center');
      } else {
        box(tile.x, tile.y, tile.width, tile.height, 10, PALETTE.tile, PALETTE.tileEdge);
        context.textBaseline = 'middle';
        text(tile.letter, tile.x + tile.width / 2, tile.y + tile.height / 2 + 1, TILE_FONT, PALETTE.text, 'center');
        context.textBaseline = 'alphabetic';
      }
    }

    // The forge tray, with raised prongs at each end so it reads as something that catches.
    const tray = state.tray;
    box(tray.x, tray.y, tray.width, tray.height, 8, PALETTE.tray, PALETTE.trayEdge);
    context.fillStyle = PALETTE.trayEdge;
    context.fillRect(tray.x + 2, tray.y - 10, 8, 12);
    context.fillRect(tray.x + tray.width - 10, tray.y - 10, 8, 12);
  }

  function drawWordSlots(state, now) {
    const word = state.target;
    const total = word.length * SLOT.size + (word.length - 1) * SLOT.gap;
    let x = (FIELD.width - total) / 2;
    const y = 92;
    const pulse = 0.5 + 0.5 * Math.sin(now / 280);
    context.textBaseline = 'middle';
    for (let index = 0; index < word.length; index += 1) {
      const filled = index < state.filled;
      const next = index === state.filled;
      box(
        x, y, SLOT.size, SLOT.size, 10,
        filled ? PALETTE.slotFilled : PALETTE.slot,
        next ? PALETTE.accent : PALETTE.panelEdge,
      );
      if (next) {
        context.strokeStyle = PALETTE.accent;
        context.globalAlpha = 0.45 + 0.55 * pulse;
        context.lineWidth = 3;
        context.beginPath();
        context.roundRect(x - 3, y - 3, SLOT.size + 6, SLOT.size + 6, 12);
        context.stroke();
        context.globalAlpha = 1;
      }
      if (filled) text(word[index], x + SLOT.size / 2, y + SLOT.size / 2 + 1, 34, '#241c13', 'center');
      else if (next) text(word[index], x + SLOT.size / 2, y + SLOT.size / 2 + 1, 34, PALETTE.accent, 'center');
      x += SLOT.size + SLOT.gap;
    }
    context.textBaseline = 'alphabetic';
    text(
      'Each new word starts with the last letter of the last word — that is the chain.',
      FIELD.width / 2, y + SLOT.size + 28, 19, PALETTE.muted, 'center',
    );
  }

  function drawSparks(state) {
    const size = 16;
    const gap = 8;
    const total = SPARKS * (size + gap) - gap;
    let x = FIELD.width - 24 - total;
    const y = 30;
    for (let index = 0; index < SPARKS; index += 1) {
      context.fillStyle = index < state.sparks ? PALETTE.accent : PALETTE.panelEdge;
      context.beginPath();
      context.moveTo(x + size / 2, y);
      context.lineTo(x + size, y + size / 2);
      context.lineTo(x + size / 2, y + size);
      context.lineTo(x, y + size / 2);
      context.closePath();
      context.fill();
      x += size + gap;
    }
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text(scoreLabel(state.score), 24, 18, 28, PALETTE.text, 'left');
    text(chainLabel(state.chain), 24, 52, 20, PALETTE.accent, 'left');
    text(levelLabel(state.level), FIELD.width / 2, 18, 28, PALETTE.text, 'center');
    const low = state.timeLeft <= 10;
    text(`TIME ${formatTime(state.timeLeft)}`, FIELD.width / 2, 52, 20, low ? PALETTE.bad : PALETTE.muted, 'center');
    text('SPARKS', FIELD.width - 24 - (SPARKS * 24 - 8) - 12, 18, 28, PALETTE.text, 'right');
    drawSparks(state);
  }

  function drawMessage(state) {
    const color = state.messageKind === 'good' ? PALETTE.good : state.messageKind === 'bad' ? PALETTE.bad : PALETTE.muted;
    context.textBaseline = 'alphabetic';
    text(state.message, FIELD.width / 2, 612, 28, color, 'center');
  }

  function drawPanel(title, lines, prompt, accentTitle) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    box(x, y, PANEL.width, height, 16, PALETTE.panel, PALETTE.panelEdge);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 76, 52, accentTitle ? PALETTE.accent : PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 24, PALETTE.accent, 'center');
  }

  const TITLE_LINES = [
    'Catch the falling letters IN ORDER to forge the word in the slots.',
    'Only one needed letter falls at a time — catch it before it lands!',
    'Let the needed letter hit the ground and you lose a spark — you have 3.',
    'Other letters pass through your tray. A golden ★ pays +25 and +3s.',
    'Each new word must start with the last letter of the last word.',
    'Forging a word pays 10 × its length × your chain, and adds +5s.',
    '90 seconds on the clock. How many words can you forge?',
    'Move: ← → or A D, or move the mouse · Pause: P · Sound: M',
    '',
  ];
  const PAUSED_LINES = ['The letters will wait for you.'];
  const OVER_LINES = ['', '', '', ''];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, now) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[8] = bestLabel(best);
      drawPanel('LETTERFALL FORGE', TITLE_LINES, 'Press Space or click to play', true);
      return;
    }
    drawHud(state);
    drawWordSlots(state, now);
    drawMessage(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume', false);
    else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = state.timeLeft <= 0 ? "Time's up!" : 'Out of sparks!';
      OVER_LINES[1] = finalLabel(state.score);
      OVER_LINES[2] = wordsLabel(state.wordsDone);
      OVER_LINES[3] = `${streakLabel(state.bestStreak)}  ·  ${bestLabel(best)}`;
      drawPanel('Game over', OVER_LINES, 'Press Space or click to play again', false);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
