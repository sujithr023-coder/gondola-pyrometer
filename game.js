/**
 * Game Configuration
 */
const CONFIG = {
  WIDTH: 960,
  HEIGHT: 540,
  TARGET_FPS: 60,
  get FRAME_DURATION() {
    return 1000 / this.TARGET_FPS;
  },
  BACKGROUND_COLOR: '#1b1f2a',
};

/**
 * Canvas & Rendering Context Setup
 */
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = CONFIG.WIDTH;
canvas.height = CONFIG.HEIGHT;

/**
 * Game Loop State
 */
let lastTimestamp = 0;
let accumulator = 0;
let currentFps = 0;
let frameCount = 0;
let fpsTimer = 0;

/**
 * Update game state.
 * @param {number} dt - Fixed delta time in seconds.
 */
function update(dt) {
  // Phase 1: Game logic will be added in upcoming phases.
  void dt;
}

/**
 * Render the current frame to the canvas.
 * @param {CanvasRenderingContext2D} context
 */
function render(context) {
  // Clear canvas
  context.fillStyle = CONFIG.BACKGROUND_COLOR;
  context.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

  // Debug / Setup overlay
  context.fillStyle = '#e6e8ec';
  context.font = '16px monospace';
  context.textAlign = 'left';
  context.textBaseline = 'top';
  context.fillText(`Resolution: ${CONFIG.WIDTH}x${CONFIG.HEIGHT}`, 16, 16);
  context.fillText(`FPS: ${currentFps} / ${CONFIG.TARGET_FPS}`, 16, 40);
}

/**
 * Main game loop using requestAnimationFrame with fixed-timestep updates.
 * @param {number} timestamp
 */
function gameLoop(timestamp) {
  if (!lastTimestamp) {
    lastTimestamp = timestamp;
  }

  const elapsed = Math.min(timestamp - lastTimestamp, 100);
  lastTimestamp = timestamp;
  accumulator += elapsed;

  // Fixed-timestep update
  const fixedDt = CONFIG.FRAME_DURATION / 1000;
  while (accumulator >= CONFIG.FRAME_DURATION) {
    update(fixedDt);
    accumulator -= CONFIG.FRAME_DURATION;
  }

  // Render frame
  render(ctx);

  // Track actual FPS once per second
  frameCount += 1;
  fpsTimer += elapsed;
  if (fpsTimer >= 1000) {
    currentFps = frameCount;
    frameCount = 0;
    fpsTimer -= 1000;
  }

  requestAnimationFrame(gameLoop);
}

// Start the game loop
requestAnimationFrame(gameLoop);
