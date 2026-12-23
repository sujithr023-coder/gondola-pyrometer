/**
 * G0244: Room 13
 * A 2D HTML5 top-down horror game.
 * Identify which version of Room 13 is real before the building timer resets.
 */

const CONFIG = {
  WIDTH: 960,
  HEIGHT: 540,
  TARGET_FPS: 60,
  get FRAME_DURATION() {
    return 1000 / this.TARGET_FPS;
  },
  PLAYER_SPEED: 185,
  PLAYER_RADIUS: 13,
  INTERACT_DIST: 56,
  FLASHLIGHT_RANGE: 330,
  FLASHLIGHT_SPREAD: Math.PI / 4.2,
  PENALTY_SECONDS: 15,
};

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.WIDTH;
canvas.height = CONFIG.HEIGHT;

// Offscreen lighting canvas for darkness & flashlight cone
const lightCanvas = document.createElement('canvas');
lightCanvas.width = CONFIG.WIDTH;
lightCanvas.height = CONFIG.HEIGHT;
const lightCtx = lightCanvas.getContext('2d');

/**
 * Procedural Web Audio Synthesizer (zero external assets)
 */
class HorrorAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.droneGain = null;
    this.initialized = false;
    this.lastStepTime = 0;
    this.lastHeartbeatTime = 0;
  }

  init() {
    if (this.initialized) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.initialized = true;
    this.startDrone();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.droneGain && this.ctx) {
      this.droneGain.gain.setTargetAtTime(
        this.muted ? 0 : 0.045,
        this.ctx.currentTime,
        0.1
      );
    }
  }

  startDrone() {
    if (!this.ctx) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    this.droneGain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.value = 48;
    osc2.type = 'sine';
    osc2.frequency.value = 51.5;

    filter.type = 'lowpass';
    filter.frequency.value = 140;

    this.droneGain.gain.value = this.muted ? 0 : 0.045;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(this.droneGain);
    this.droneGain.connect(this.ctx.destination);

    osc1.start();
    osc2.start();
  }

  playClick() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(900, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.04);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  playFootstep(nowMs) {
    if (this.muted || !this.ctx) return;
    if (nowMs - this.lastStepTime < 310) return;
    this.lastStepTime = nowMs;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(110 + Math.random() * 25, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.07);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  playDoor() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.linearRampToValueAtTime(85, now + 0.25);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  playHeartbeat(nowMs, intervalMs) {
    if (this.muted || !this.ctx) return;
    if (nowMs - this.lastHeartbeatTime < intervalMs) return;
    this.lastHeartbeatTime = nowMs;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(62, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.14);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playScare() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 0.45;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.4));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1100;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }

  playVictory() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [261.63, 329.63, 392.0, 523.25].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, now + idx * 0.08);
      gain.gain.linearRampToValueAtTime(0.08, now + idx * 0.08 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.9);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.95);
    });
  }
}

const audio = new HorrorAudio();

/**
 * Input State
 */
const keys = {};
const mouse = {
  x: CONFIG.WIDTH / 2,
  y: CONFIG.HEIGHT / 2,
  active: false,
};

/**
 * Baseline rules for the Real Room 13
 */
const BASELINE_RULES = [
  '1. Wall Clock is stopped at 03:15.',
  '2. Oil Painting hangs straight (no eyes).',
  '3. Floor Lamp is turned OFF.',
  '4. Wooden Chair faces the center table.',
  '5. Radio is completely silent.',
  '6. The northeast corner is empty.',
];

const ROOM_IDS = ['13-A', '13-B', '13-C', '13-D'];

/**
 * Game State
 */
const state = {
  screen: 'title', // 'title' | 'playing' | 'victory' | 'gameover'
  cycle: 1,
  timer: 90,
  maxTimer: 90,
  location: 'hallway', // 'hallway' | '13-A' | '13-B' | '13-C' | '13-D'
  realRoomId: '13-A',
  rooms: {},
  showNotes: false,
  message: '',
  messageTimer: 0,
  scareFlash: 0,
  shakeTime: 0,
  flickerAlpha: 0,
  dustMotes: [],
  player: {
    x: CONFIG.WIDTH / 2,
    y: 360,
    angle: -Math.PI / 2,
    flashlightOn: true,
  },
};

function initDustMotes() {
  state.dustMotes = [];
  for (let i = 0; i < 45; i++) {
    state.dustMotes.push({
      x: Math.random() * CONFIG.WIDTH,
      y: Math.random() * CONFIG.HEIGHT,
      r: 0.8 + Math.random() * 1.5,
      vx: (Math.random() - 0.5) * 12,
      vy: (Math.random() - 0.5) * 10,
      alpha: 0.15 + Math.random() * 0.35,
    });
  }
}

function generateCycle(cycleNum) {
  state.cycle = cycleNum;
  state.maxTimer = Math.max(60, 90 - (cycleNum - 1) * 10);
  state.timer = state.maxTimer;
  state.location = 'hallway';
  state.showNotes = false;
  state.message = 'Find the REAL Room 13 before the building resets.';
  state.messageTimer = 4.5;
  state.player.x = CONFIG.WIDTH / 2;
  state.player.y = 360;
  state.player.angle = -Math.PI / 2;

  // Pick one real room
  state.realRoomId = ROOM_IDS[Math.floor(Math.random() * ROOM_IDS.length)];

  const anomalyKeys = ['clock', 'painting', 'lamp', 'chair', 'radio', 'shadow'];

  state.rooms = {};
  ROOM_IDS.forEach((id) => {
    const isReal = id === state.realRoomId;
    const anomalies = {
      clock: false,
      painting: false,
      lamp: false,
      chair: false,
      radio: false,
      shadow: false,
    };

    if (!isReal) {
      // Fake rooms get 1-3 anomalies (fewer on higher cycles = harder)
      const count = cycleNum === 1 ? 2 + Math.floor(Math.random() * 2) : 1 + Math.floor(Math.random() * 2);
      const shuffled = [...anomalyKeys].sort(() => Math.random() - 0.5);
      for (let i = 0; i < count; i++) {
        anomalies[shuffled[i]] = true;
      }
    }

    state.rooms[id] = {
      id,
      isReal,
      anomalies,
      visited: false,
    };
  });
}

function showMessage(text, duration = 3.2) {
  state.message = text;
  state.messageTimer = duration;
}

/**
 * Hallway & Room Geometry
 */
const HALLWAY_BOUNDS = { x: 60, y: 110, w: 840, h: 340 };
const ROOM_BOUNDS = { x: 180, y: 80, w: 600, h: 380 };

const HALLWAY_DOORS = [
  { id: '13-A', x: 170, y: 110, w: 64, h: 18, label: 'ROOM 13-A' },
  { id: '13-B', x: 365, y: 110, w: 64, h: 18, label: 'ROOM 13-B' },
  { id: '13-C', x: 560, y: 110, w: 64, h: 18, label: 'ROOM 13-C' },
  { id: '13-D', x: 755, y: 110, w: 64, h: 18, label: 'ROOM 13-D' },
];

const HALLWAY_TERMINAL = {
  x: CONFIG.WIDTH / 2,
  y: 410,
  label: 'MANIFEST TERMINAL',
};

function getRoomInteractables(roomData) {
  const { anomalies } = roomData;
  return [
    {
      id: 'exit',
      x: CONFIG.WIDTH / 2,
      y: ROOM_BOUNDS.y + ROOM_BOUNDS.h - 10,
      label: 'RETURN TO HALLWAY',
      inspectText: null,
    },
    {
      id: 'confirm',
      x: ROOM_BOUNDS.x + ROOM_BOUNDS.w - 28,
      y: CONFIG.HEIGHT / 2 + 40,
      label: 'CLAIM REAL ROOM',
      inspectText: null,
    },
    {
      id: 'clock',
      x: 270,
      y: ROOM_BOUNDS.y + 22,
      label: 'Wall Clock',
      inspectText: anomalies.clock
        ? 'The clock hands are spinning backwards... 13:47.'
        : 'The wall clock is stopped at 03:15.',
    },
    {
      id: 'painting',
      x: CONFIG.WIDTH / 2,
      y: ROOM_BOUNDS.y + 22,
      label: 'Oil Painting',
      inspectText: anomalies.painting
        ? 'The painting is crooked. Two red eyes stare back.'
        : 'A calm, straight landscape painting.',
    },
    {
      id: 'lamp',
      x: 220,
      y: 380,
      label: 'Floor Lamp',
      inspectText: anomalies.lamp
        ? 'The floor lamp hums with an unnatural red glow.'
        : 'The floor lamp is switched OFF. Bulb is cold.',
    },
    {
      id: 'chair',
      x: 430,
      y: 265,
      label: 'Wooden Chair',
      inspectText: anomalies.chair
        ? 'The chair has been dragged to face the corner.'
        : 'The wooden chair sits neatly facing the table.',
    },
    {
      id: 'radio',
      x: 485,
      y: 245,
      label: 'Old Radio',
      inspectText: anomalies.radio
        ? 'Static hisses: "...wrong room... get out..."'
        : 'The old radio is unplugged and silent.',
    },
    {
      id: 'shadow',
      x: 720,
      y: 125,
      label: 'Northeast Corner',
      inspectText: anomalies.shadow
        ? 'A tall, motionless silhouette stands in the dark!'
        : 'Just peeling wallpaper and dust.',
    },
  ];
}

function getNearestInteractable() {
  const px = state.player.x;
  const py = state.player.y;
  let best = null;
  let bestDist = CONFIG.INTERACT_DIST;

  if (state.location === 'hallway') {
    for (const door of HALLWAY_DOORS) {
      const cx = door.x + door.w / 2;
      const cy = door.y + door.h / 2 + 12;
      const d = Math.hypot(px - cx, py - cy);
      if (d < bestDist) {
        bestDist = d;
        best = { type: 'door', target: door, label: `Enter ${door.label}` };
      }
    }
    const td = Math.hypot(px - HALLWAY_TERMINAL.x, py - HALLWAY_TERMINAL.y);
    if (td < bestDist) {
      best = { type: 'terminal', target: HALLWAY_TERMINAL, label: 'Read Room 13 Manifest' };
    }
  } else {
    const roomData = state.rooms[state.location];
    const items = getRoomInteractables(roomData);
    for (const item of items) {
      const d = Math.hypot(px - item.x, py - item.y);
      if (d < bestDist) {
        bestDist = d;
        best = { type: 'room_item', target: item, label: item.label };
      }
    }
  }
  return best;
}

function handleInteract() {
  if (state.screen !== 'playing') return;
  if (state.showNotes) {
    state.showNotes = false;
    audio.playClick();
    return;
  }

  const nearest = getNearestInteractable();
  if (!nearest) return;

  if (nearest.type === 'door') {
    audio.playDoor();
    state.location = nearest.target.id;
    state.rooms[state.location].visited = true;
    state.player.x = CONFIG.WIDTH / 2;
    state.player.y = ROOM_BOUNDS.y + ROOM_BOUNDS.h - 42;
    state.player.angle = -Math.PI / 2;
    showMessage(`Entered ${nearest.target.label}. Inspect carefully.`);
  } else if (nearest.type === 'terminal') {
    audio.playClick();
    state.showNotes = true;
  } else if (nearest.type === 'room_item') {
    const item = nearest.target;
    if (item.id === 'exit') {
      audio.playDoor();
      const door = HALLWAY_DOORS.find((d) => d.id === state.location);
      state.location = 'hallway';
      state.player.x = door ? door.x + door.w / 2 : CONFIG.WIDTH / 2;
      state.player.y = HALLWAY_BOUNDS.y + 42;
      state.player.angle = Math.PI / 2;
    } else if (item.id === 'confirm') {
      const roomData = state.rooms[state.location];
      if (roomData.isReal) {
        audio.playVictory();
        state.screen = 'victory';
      } else {
        audio.playScare();
        state.scareFlash = 0.65;
        state.shakeTime = 0.45;
        state.timer = Math.max(0, state.timer - CONFIG.PENALTY_SECONDS);
        state.location = 'hallway';
        state.player.x = CONFIG.WIDTH / 2;
        state.player.y = 320;
        showMessage(`WRONG ROOM! -${CONFIG.PENALTY_SECONDS}s PENALTY!`, 3.5);
        if (state.timer <= 0) {
          state.screen = 'gameover';
        }
      }
    } else if (item.inspectText) {
      audio.playClick();
      showMessage(item.inspectText, 3.8);
    }
  }
}

/**
 * Input Listeners
 */
window.addEventListener('keydown', (e) => {
  audio.init();
  const key = e.key.toLowerCase();
  keys[key] = true;

  if (state.screen === 'title' && (key === 'enter' || key === ' ')) {
    e.preventDefault();
    audio.playClick();
    generateCycle(1);
    state.screen = 'playing';
    return;
  }

  if ((state.screen === 'victory' || state.screen === 'gameover') && key === 'enter') {
    e.preventDefault();
    audio.playClick();
    const nextCycle = state.screen === 'victory' ? state.cycle + 1 : 1;
    generateCycle(nextCycle);
    state.screen = 'playing';
    return;
  }

  if (state.screen === 'playing') {
    if (key === 'e' || key === ' ') {
      e.preventDefault();
      handleInteract();
    } else if (key === 'f') {
      state.player.flashlightOn = !state.player.flashlightOn;
      audio.playClick();
    } else if (key === 'tab' || key === 'c') {
      e.preventDefault();
      state.showNotes = !state.showNotes;
      audio.playClick();
    } else if (key === 'm') {
      audio.toggleMute();
    }
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.key.toLowerCase()] = false;
});

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = CONFIG.WIDTH / rect.width;
  const scaleY = CONFIG.HEIGHT / rect.height;
  mouse.x = (e.clientX - rect.left) * scaleX;
  mouse.y = (e.clientY - rect.top) * scaleY;
  mouse.active = true;
});

canvas.addEventListener('click', () => {
  audio.init();
  if (state.screen === 'title') {
    audio.playClick();
    generateCycle(1);
    state.screen = 'playing';
  }
});

/**
 * Update Loop
 */
function update(dt) {
  // Update dust motes
  for (const m of state.dustMotes) {
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    if (m.x < 0) m.x = CONFIG.WIDTH;
    if (m.x > CONFIG.WIDTH) m.x = 0;
    if (m.y < 0) m.y = CONFIG.HEIGHT;
    if (m.y > CONFIG.HEIGHT) m.y = 0;
  }

  if (state.screen !== 'playing') return;

  // Timer countdown
  state.timer -= dt;
  if (state.timer <= 0) {
    state.timer = 0;
    audio.playScare();
    state.screen = 'gameover';
    return;
  }

  // Heartbeat when timer is low
  if (state.timer < 20) {
    const interval = state.timer < 10 ? 480 : 760;
    audio.playHeartbeat(performance.now(), interval);
  }

  // Message & effects timers
  if (state.messageTimer > 0) state.messageTimer -= dt;
  if (state.scareFlash > 0) state.scareFlash -= dt;
  if (state.shakeTime > 0) state.shakeTime -= dt;

  // Subtle light flicker
  state.flickerAlpha = Math.random() < 0.04 ? 0.12 + Math.random() * 0.18 : 0;

  if (state.showNotes) return;

  // Player movement
  let dx = 0;
  let dy = 0;
  if (keys['w'] || keys['arrowup']) dy -= 1;
  if (keys['s'] || keys['arrowdown']) dy += 1;
  if (keys['a'] || keys['arrowleft']) dx -= 1;
  if (keys['d'] || keys['arrowright']) dx += 1;

  if (dx !== 0 || dy !== 0) {
    const len = Math.hypot(dx, dy);
    dx /= len;
    dy /= len;
    state.player.x += dx * CONFIG.PLAYER_SPEED * dt;
    state.player.y += dy * CONFIG.PLAYER_SPEED * dt;
    audio.playFootstep(performance.now());

    if (!mouse.active) {
      state.player.angle = Math.atan2(dy, dx);
    }
  }

  if (mouse.active) {
    state.player.angle = Math.atan2(
      mouse.y - state.player.y,
      mouse.x - state.player.x
    );
  }

  // Clamp to current room bounds
  const bounds = state.location === 'hallway' ? HALLWAY_BOUNDS : ROOM_BOUNDS;
  const r = CONFIG.PLAYER_RADIUS;
  state.player.x = Math.max(bounds.x + r, Math.min(bounds.x + bounds.w - r, state.player.x));
  state.player.y = Math.max(bounds.y + r, Math.min(bounds.y + bounds.h - r, state.player.y));
}

/**
 * Rendering
 */
function renderHallway(c) {
  const b = HALLWAY_BOUNDS;
  // Floor
  c.fillStyle = '#181a20';
  c.fillRect(b.x, b.y, b.w, b.h);

  // Floorboards
  c.strokeStyle = '#121318';
  c.lineWidth = 1;
  for (let y = b.y; y < b.y + b.h; y += 28) {
    c.beginPath();
    c.moveTo(b.x, y);
    c.lineTo(b.x + b.w, y);
    c.stroke();
  }

  // Walls
  c.strokeStyle = '#3a3f4b';
  c.lineWidth = 6;
  c.strokeRect(b.x, b.y, b.w, b.h);

  // Doors
  for (const door of HALLWAY_DOORS) {
    const visited = state.rooms[door.id]?.visited;
    c.fillStyle = visited ? '#3b2424' : '#2c221e';
    c.fillRect(door.x, door.y - 6, door.w, door.h);
    c.strokeStyle = '#6b5344';
    c.lineWidth = 2;
    c.strokeRect(door.x, door.y - 6, door.w, door.h);

    // Door plaque
    c.fillStyle = '#c8cdd6';
    c.font = 'bold 12px monospace';
    c.textAlign = 'center';
    c.fillText(door.label, door.x + door.w / 2, door.y + 28);
  }

  // Manifest Terminal
  c.fillStyle = '#1f2d28';
  c.fillRect(HALLWAY_TERMINAL.x - 24, HALLWAY_TERMINAL.y - 16, 48, 32);
  c.strokeStyle = '#48a878';
  c.lineWidth = 2;
  c.strokeRect(HALLWAY_TERMINAL.x - 24, HALLWAY_TERMINAL.y - 16, 48, 32);
  c.fillStyle = '#7be0ad';
  c.font = '11px monospace';
  c.textAlign = 'center';
  c.fillText('MANIFEST', HALLWAY_TERMINAL.x, HALLWAY_TERMINAL.y + 4);
}

function renderRoom(c, roomData) {
  const b = ROOM_BOUNDS;
  const { anomalies } = roomData;

  // Floor
  c.fillStyle = '#1a1716';
  c.fillRect(b.x, b.y, b.w, b.h);

  // Rug in center
  c.fillStyle = '#291c1c';
  c.fillRect(CONFIG.WIDTH / 2 - 90, CONFIG.HEIGHT / 2 - 60, 180, 120);
  c.strokeStyle = '#3d2828';
  c.lineWidth = 2;
  c.strokeRect(CONFIG.WIDTH / 2 - 90, CONFIG.HEIGHT / 2 - 60, 180, 120);

  // Walls
  c.strokeStyle = '#423c3a';
  c.lineWidth = 6;
  c.strokeRect(b.x, b.y, b.w, b.h);

  // Center Table
  c.fillStyle = '#382a22';
  c.fillRect(455, 230, 55, 40);

  // 1. Wall Clock
  c.fillStyle = '#d4d0c5';
  c.beginPath();
  c.arc(270, b.y + 16, 13, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = anomalies.clock ? '#b83232' : '#222';
  c.lineWidth = 2;
  c.stroke();

  // 2. Oil Painting
  c.save();
  c.translate(CONFIG.WIDTH / 2, b.y + 14);
  if (anomalies.painting) c.rotate(0.22);
  c.fillStyle = '#2a382e';
  c.fillRect(-26, -10, 52, 20);
  c.strokeStyle = '#7a6343';
  c.lineWidth = 2;
  c.strokeRect(-26, -10, 52, 20);
  if (anomalies.painting) {
    c.fillStyle = '#ff2a2a';
    c.fillRect(-8, -2, 4, 4);
    c.fillRect(4, -2, 4, 4);
  }
  c.restore();

  // 3. Floor Lamp
  c.fillStyle = anomalies.lamp ? '#ff5e3a' : '#4a4e57';
  c.beginPath();
  c.arc(220, 380, 12, 0, Math.PI * 2);
  c.fill();
  if (anomalies.lamp) {
    c.fillStyle = 'rgba(255, 70, 40, 0.16)';
    c.beginPath();
    c.arc(220, 380, 55, 0, Math.PI * 2);
    c.fill();
  }

  // 4. Wooden Chair
  c.save();
  c.translate(430, 265);
  if (anomalies.chair) c.rotate(Math.PI);
  c.fillStyle = '#4f3a2d';
  c.fillRect(-10, -10, 20, 20);
  c.fillStyle = '#6b4e3d';
  c.fillRect(-10, -10, 4, 20);
  c.restore();

  // 5. Radio
  c.fillStyle = anomalies.radio ? '#592828' : '#2f3238';
  c.fillRect(475, 240, 20, 12);

  // 6. Corner Shadow
  if (anomalies.shadow) {
    c.fillStyle = 'rgba(5, 5, 8, 0.92)';
    c.beginPath();
    c.arc(720, 125, 16, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#d92626';
    c.fillRect(715, 121, 3, 3);
    c.fillRect(722, 121, 3, 3);
  }

  // Return Door (Bottom)
  c.fillStyle = '#2c221e';
  c.fillRect(CONFIG.WIDTH / 2 - 30, b.y + b.h - 10, 60, 14);

  // Claim Terminal (Right Wall)
  c.fillStyle = '#1f2b33';
  c.fillRect(b.x + b.w - 28, CONFIG.HEIGHT / 2 + 24, 22, 32);
  c.strokeStyle = '#4aa8d8';
  c.lineWidth = 2;
  c.strokeRect(b.x + b.w - 28, CONFIG.HEIGHT / 2 + 24, 22, 32);
}

function renderLighting() {
  lightCtx.clearRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
  lightCtx.fillStyle = `rgba(3, 4, 7, ${0.93 + state.flickerAlpha})`;
  lightCtx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

  lightCtx.globalCompositeOperation = 'destination-out';

  // Faint personal aura
  const aura = lightCtx.createRadialGradient(
    state.player.x,
    state.player.y,
    8,
    state.player.x,
    state.player.y,
    68
  );
  aura.addColorStop(0, 'rgba(0,0,0,0.9)');
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  lightCtx.fillStyle = aura;
  lightCtx.beginPath();
  lightCtx.arc(state.player.x, state.player.y, 68, 0, Math.PI * 2);
  lightCtx.fill();

  // Flashlight cone
  if (state.player.flashlightOn) {
    const grad = lightCtx.createRadialGradient(
      state.player.x,
      state.player.y,
      10,
      state.player.x,
      state.player.y,
      CONFIG.FLASHLIGHT_RANGE
    );
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.65, 'rgba(0,0,0,0.75)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');

    lightCtx.fillStyle = grad;
    lightCtx.beginPath();
    lightCtx.moveTo(state.player.x, state.player.y);
    lightCtx.arc(
      state.player.x,
      state.player.y,
      CONFIG.FLASHLIGHT_RANGE,
      state.player.angle - CONFIG.FLASHLIGHT_SPREAD,
      state.player.angle + CONFIG.FLASHLIGHT_SPREAD
    );
    lightCtx.closePath();
    lightCtx.fill();
  }

  lightCtx.globalCompositeOperation = 'source-over';
  ctx.drawImage(lightCanvas, 0, 0);
}

function renderHUD() {
  // Top bar
  ctx.fillStyle = 'rgba(10, 12, 16, 0.78)';
  ctx.fillRect(0, 0, CONFIG.WIDTH, 42);

  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#c8cdd6';
  const locName = state.location === 'hallway' ? 'SECTOR G0244 // HALLWAY' : `ROOM ${state.location}`;
  ctx.fillText(`CYCLE ${state.cycle}  |  ${locName}`, 18, 26);

  // Timer
  const mins = Math.floor(state.timer / 60);
  const secs = (state.timer % 60).toFixed(1).padStart(4, '0');
  ctx.textAlign = 'right';
  ctx.fillStyle = state.timer < 20 ? '#ff3b3b' : '#e6e8ec';
  ctx.fillText(`RESET IN ${String(mins).padStart(2, '0')}:${secs}`, CONFIG.WIDTH - 18, 26);

  // Interact prompt
  const nearest = getNearestInteractable();
  if (nearest && !state.showNotes) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f0d878';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`[E] ${nearest.label}`, CONFIG.WIDTH / 2, CONFIG.HEIGHT - 46);
  }

  // Status message
  if (state.messageTimer > 0 && state.message) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e6e8ec';
    ctx.font = '14px monospace';
    ctx.fillText(state.message, CONFIG.WIDTH / 2, 72);
  }

  // Controls footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7b8290';
  ctx.font = '12px monospace';
  ctx.fillText(
    `[WASD] Move  |  [Mouse] Aim  |  [E] Interact  |  [F] Flashlight  |  [TAB] Notes  |  [M] ${audio.muted ? 'Unmute' : 'Mute'}`,
    CONFIG.WIDTH / 2,
    CONFIG.HEIGHT - 16
  );

  // Notes Overlay
  if (state.showNotes) {
    ctx.fillStyle = 'rgba(8, 10, 14, 0.92)';
    ctx.fillRect(180, 95, 600, 340);
    ctx.strokeStyle = '#48a878';
    ctx.lineWidth = 2;
    ctx.strokeRect(180, 95, 600, 340);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#7be0ad';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('G0244 // REAL ROOM 13 MANIFEST', CONFIG.WIDTH / 2, 132);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#d8dce3';
    ctx.font = '14px monospace';
    BASELINE_RULES.forEach((rule, i) => {
      ctx.fillText(rule, 220, 180 + i * 32);
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#8b94a3';
    ctx.font = '13px monospace';
    ctx.fillText('Press [TAB] or [E] to close', CONFIG.WIDTH / 2, 405);
  }
}

function renderOverlayScreen(title, subtitle, prompt, accentColor) {
  ctx.fillStyle = '#090a0d';
  ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

  ctx.textAlign = 'center';
  ctx.fillStyle = accentColor;
  ctx.font = 'bold 42px monospace';
  ctx.fillText(title, CONFIG.WIDTH / 2, 195);

  ctx.fillStyle = '#b4bac4';
  ctx.font = '16px monospace';
  ctx.fillText(subtitle, CONFIG.WIDTH / 2, 248);

  ctx.fillStyle = '#e6e8ec';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(prompt, CONFIG.WIDTH / 2, 340);
}

function render(c) {
  c.save();
  if (state.shakeTime > 0) {
    c.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
  }

  if (state.screen === 'title') {
    renderOverlayScreen(
      'G0244: ROOM 13',
      'Four versions of Room 13 exist. Only one is real.',
      '[ PRESS ENTER OR CLICK TO BEGIN ]',
      '#c93838'
    );
    c.restore();
    return;
  }

  if (state.screen === 'victory') {
    renderOverlayScreen(
      'ESCAPED ROOM 13',
      `You identified the real Room 13 with ${state.timer.toFixed(1)}s left (Cycle ${state.cycle}).`,
      '[ PRESS ENTER FOR NEXT CYCLE ]',
      '#48a878'
    );
    c.restore();
    return;
  }

  if (state.screen === 'gameover') {
    renderOverlayScreen(
      'BUILDING RESET',
      `The timer reached 00:00. Room ${state.realRoomId} was the real room.`,
      '[ PRESS ENTER TO TRY AGAIN ]',
      '#c93838'
    );
    c.restore();
    return;
  }

  // Playing state
  c.fillStyle = '#0a0b0e';
  c.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

  if (state.location === 'hallway') {
    renderHallway(c);
  } else {
    renderRoom(c, state.rooms[state.location]);
  }

  // Player
  c.fillStyle = '#c8cdd6';
  c.beginPath();
  c.arc(state.player.x, state.player.y, CONFIG.PLAYER_RADIUS, 0, Math.PI * 2);
  c.fill();

  // Dust motes
  for (const m of state.dustMotes) {
    c.fillStyle = `rgba(210, 215, 225, ${m.alpha})`;
    c.beginPath();
    c.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    c.fill();
  }

  // Darkness & Flashlight
  renderLighting();

  // Jumpscare red flash
  if (state.scareFlash > 0) {
    c.fillStyle = `rgba(180, 15, 15, ${state.scareFlash * 0.65})`;
    c.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
  }

  renderHUD();
  c.restore();
}

/**
 * Main Game Loop
 */
let lastTimestamp = 0;
let accumulator = 0;

function gameLoop(timestamp) {
  if (!lastTimestamp) lastTimestamp = timestamp;
  const elapsed = Math.min(timestamp - lastTimestamp, 100);
  lastTimestamp = timestamp;
  accumulator += elapsed;

  const fixedDt = CONFIG.FRAME_DURATION / 1000;
  while (accumulator >= CONFIG.FRAME_DURATION) {
    update(fixedDt);
    accumulator -= CONFIG.FRAME_DURATION;
  }

  render(ctx);
  requestAnimationFrame(gameLoop);
}

initDustMotes();
requestAnimationFrame(gameLoop);
