/**
 * MEGAMANIA REMAKE - Atari 2600 Inspired
 * Versão Final Corrigida - Estabilidade Máxima
 */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// UI Elements
const scoreElement = document.getElementById('score');
const levelElement = document.getElementById('level');
const livesElement = document.getElementById('lives');
const energyFill = document.getElementById('energy-bar-fill');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const startButton = document.getElementById('start-button');

// Game Config
const CONFIG = {
    BASE_WIDTH: 320,
    BASE_HEIGHT: 480,
    PLAYER_SPEED: 4.5,
    BULLET_SPEED: 8,
    INITIAL_ENERGY: 100,
    ENERGY_DECREASE_RATE: 0.045,
    MAX_LIVES: 3,
    COLORS: {
        PLAYER: '#00ffff',
        LASER: '#ffffff',
        WAVES: ['#ff00ff', '#00ffff', '#ffff00', '#00ff00', '#ffffff', '#ff8800']
    }
};

// Game State
let gameState = {
    running: false,
    score: 0,
    level: 1,
    lives: CONFIG.MAX_LIVES,
    energy: CONFIG.INITIAL_ENERGY,
    player: { x: 150, y: 430, w: 20, h: 12 },
    bullets: [],
    enemies: [],
    input: { left: false, right: false, shoot: false },
    lastShotTime: 0
};

// --- AUDIO ---
let audioCtx = null;
function playLaser() {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1000, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.1);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.1);
}

function playExplode() {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(100, audioCtx.currentTime);
    osc.frequency.linearRampToValueAtTime(1, audioCtx.currentTime + 0.2);
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.2);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.2);
}

// --- SPRITES ---
const SPRITES = {
    player: [[0,0,1,0,0],[0,1,1,1,0],[1,1,1,1,1],[1,1,1,1,1],[1,0,1,0,1]],
    hamburguer: [[0,1,1,1,0],[1,1,1,1,1],[1,0,0,0,1],[1,1,1,1,1],[0,1,1,1,0]],
    cookie: [[0,1,1,1,0],[1,1,0,1,1],[1,0,1,0,1],[1,1,0,1,1],[0,1,1,1,0]],
    iron: [[0,0,1,1,0],[0,1,0,0,1],[1,1,1,1,1],[1,1,1,1,1],[1,1,1,1,1]],
    bowtie: [[1,1,0,1,1],[1,1,1,1,1],[0,0,1,0,0],[1,1,1,1,1],[1,1,0,1,1]],
    diamond: [[0,0,1,0,0],[0,1,1,1,0],[1,1,1,1,1],[0,1,1,1,0],[0,0,1,0,0]],
    meteor: [[0,1,1,0,0],[1,1,1,1,0],[1,1,1,1,1],[0,1,1,1,1],[0,0,1,1,0]]
};

function drawPixelSprite(sprite, x, y, size, color) {
    const pSize = size / 5;
    ctx.fillStyle = color;
    for (let r = 0; r < sprite.length; r++) {
        for (let c = 0; c < sprite[r].length; c++) {
            if (sprite[r][c]) ctx.fillRect(x + c * pSize, y + r * pSize, pSize + 0.1, pSize + 0.1);
        }
    }
}

// --- LOGIC ---
function initLevel() {
    gameState.enemies = [];
    gameState.bullets = [];
    gameState.energy = CONFIG.INITIAL_ENERGY;
    const types = ['hamburguer', 'cookie', 'iron', 'bowtie', 'diamond', 'meteor'];
    const type = types[(gameState.level - 1) % types.length];
    const color = CONFIG.COLORS.WAVES[(gameState.level - 1) % CONFIG.COLORS.WAVES.length];
    for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 8; c++) {
            gameState.enemies.push({
                x: 45 + c * 30, y: 50 + r * 25, w: 20, h: 18,
                baseX: 45 + c * 30, timer: Math.random() * 10,
                type: type, color: color
            });
        }
    }
    updateUI();
}

function playerHit() {
    gameState.lives--;
    playExplode();
    updateUI();
    if (gameState.lives <= 0) {
        gameState.running = false;
        overlayTitle.innerText = "GAME OVER";
        overlay.classList.add('visible');
    } else {
        gameState.player.x = 150;
        gameState.energy = CONFIG.INITIAL_ENERGY;
    }
}

function updateUI() {
    scoreElement.innerText = gameState.score.toString().padStart(6, '0');
    livesElement.innerText = gameState.lives;
    levelElement.innerText = gameState.level;
    energyFill.style.width = gameState.energy + "%";
}

function update() {
    if (!gameState.running) return;

    if (gameState.input.left && gameState.player.x > 0) gameState.player.x -= CONFIG.PLAYER_SPEED;
    if (gameState.input.right && gameState.player.x < CONFIG.BASE_WIDTH - 20) gameState.player.x += CONFIG.PLAYER_SPEED;

    if (gameState.input.shoot) {
        const now = Date.now();
        if (now - gameState.lastShotTime > 180) {
            gameState.bullets.push({ x: gameState.player.x + 9, y: gameState.player.y, w: 2, h: 6 });
            playLaser();
            gameState.lastShotTime = now;
        }
    }

    gameState.energy -= CONFIG.ENERGY_DECREASE_RATE;
    if (gameState.energy <= 0) playerHit();

    for (let i = gameState.bullets.length - 1; i >= 0; i--) {
        gameState.bullets[i].y -= CONFIG.BULLET_SPEED;
        if (gameState.bullets[i].y < -20) gameState.bullets.splice(i, 1);
    }

    let resetWave = false;
    for (let i = gameState.enemies.length - 1; i >= 0; i--) {
        const e = gameState.enemies[i];
        e.timer += 0.04;
        e.x = e.baseX + Math.sin(e.timer) * 15;
        e.y += 0.08 + (gameState.level * 0.02);
        
        for (let j = gameState.bullets.length - 1; j >= 0; j--) {
            const b = gameState.bullets[j];
            if (b.x < e.x + e.w && b.x + b.w > e.x && b.y < e.y + e.h && b.y + b.h > e.y) {
                gameState.enemies.splice(i, 1);
                gameState.bullets.splice(j, 1);
                gameState.score += 100;
                playExplode();
                break;
            }
        }
        
        if (e.x < gameState.player.x + 18 && e.x + 18 > gameState.player.x && e.y < gameState.player.y + 12 && e.y + 12 > gameState.player.y) {
            playerHit(); resetWave = true; break;
        }
        if (e.y > CONFIG.BASE_HEIGHT - 40) { playerHit(); resetWave = true; break; }
    }

    if (resetWave) initLevel();
    else if (gameState.enemies.length === 0) { gameState.level++; initLevel(); }

    draw();
    requestAnimationFrame(update);
}

function draw() {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    const scale = canvas.width / CONFIG.BASE_WIDTH;
    ctx.scale(scale, scale);
    ctx.fillStyle = "#444";
    for(let i=0; i<15; i++) ctx.fillRect((i*23)%320, (Date.now()/30 + i*60)%480, 1, 1);
    drawPixelSprite(SPRITES.player, gameState.player.x, gameState.player.y, 20, CONFIG.COLORS.PLAYER);
    ctx.fillStyle = "#fff";
    for (const b of gameState.bullets) ctx.fillRect(b.x, b.y, b.w, b.h);
    for (const e of gameState.enemies) drawPixelSprite(SPRITES[e.type], e.x, e.y, e.w, e.color);
    ctx.restore();
}

// --- SYSTEM ---
function resizeCanvas() {
    const width = Math.min(window.innerWidth, 600);
    canvas.width = width;
    canvas.height = width * (CONFIG.BASE_HEIGHT / CONFIG.BASE_WIDTH);
}

function startGame() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    
    gameState.score = 0;
    gameState.level = 1;
    gameState.lives = CONFIG.MAX_LIVES;
    gameState.running = true;
    overlay.classList.remove('visible');
    initLevel();
    requestAnimationFrame(update);
}

const handle = (action, state) => {
    if (action === 'left') gameState.input.left = state;
    if (action === 'right') gameState.input.right = state;
    if (action === 'shoot') {
        gameState.input.shoot = state;
        if (state && !gameState.running && overlay.classList.contains('visible')) startGame();
    }
};

window.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'a') handle('left', true);
    if (e.key === 'ArrowRight' || e.key === 'd') handle('right', true);
    if (e.key === ' ' || e.key === 'ArrowUp') handle('shoot', true);
});
window.addEventListener('keyup', e => {
    if (e.key === 'ArrowLeft' || e.key === 'a') handle('left', false);
    if (e.key === 'ArrowRight' || e.key === 'd') handle('right', false);
    if (e.key === ' ' || e.key === 'ArrowUp') handle('shoot', false);
});

const bind = (id, act) => {
    const el = document.getElementById(id);
    el.addEventListener('touchstart', e => { e.preventDefault(); handle(act, true); if(audioCtx) audioCtx.resume(); });
    el.addEventListener('touchend', e => { e.preventDefault(); handle(act, false); });
    el.addEventListener('mousedown', () => handle(act, true));
    el.addEventListener('mouseup', () => handle(act, false));
};

bind('btn-left', 'left'); bind('btn-right', 'right'); bind('btn-shoot', 'shoot');
startButton.onclick = startGame;
window.onload = () => { resizeCanvas(); window.addEventListener('resize', resizeCanvas); };
