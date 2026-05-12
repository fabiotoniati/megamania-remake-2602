/**
 * MEGAMANIA REMAKE - Atari 2600 Inspired
 * Versão Ultra-Estável com Correção de Escala e Áudio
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
const overlayMessage = document.getElementById('overlay-message');
const startButton = document.getElementById('start-button');

// Game Config
const CONFIG = {
    BASE_WIDTH: 320,
    BASE_HEIGHT: 480,
    PLAYER_SPEED: 4.5,
    BULLET_SPEED: 8,
    INITIAL_ENERGY: 100,
    ENERGY_DECREASE_RATE: 0.04,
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
    enemyBullets: [],
    particles: [],
    stars: [],
    input: { left: false, right: false, shoot: false },
    lastShotTime: 0
};

// --- AUDIO SYSTEM (Ultra Lightweight) ---
let audioCtx = null;
const sounds = {};

function initAudio() {
    if (audioCtx) return;
    try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch(e) { console.error("Audio failed", e); }
}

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

// --- GAME LOGIC ---
function initLevel() {
    gameState.enemies = [];
    gameState.bullets = [];
    gameState.enemyBullets = [];
    gameState.energy = CONFIG.INITIAL_ENERGY;
    const types = ['hamburguer', 'cookie', 'iron', 'bowtie', 'diamond', 'meteor'];
    const type = types[(gameState.level - 1) % types.length];
    const color = CONFIG.COLORS.WAVES[(gameState.level - 1) % CONFIG.COLORS.WAVES.length];
    
    for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 8; c++) {
            gameState.enemies.push({
                x: 45 + c * 30,
                y: 50 + r * 25,
                w: 20, h: 18,
                baseX: 45 + c * 30,
                timer: Math.random() * 10,
                type: type,
                color: color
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

    // Movement
    if (gameState.input.left && gameState.player.x > 0) gameState.player.x -= CONFIG.PLAYER_SPEED;
    if (gameState.input.right && gameState.player.x < CONFIG.BASE_WIDTH - 20) gameState.player.x += CONFIG.PLAYER_SPEED;

    // Shooting
    if (gameState.input.shoot) {
        const now = Date.now();
        if (now - gameState.lastShotTime > 180) {
            gameState.bullets.push({ x: gameState.player.x + 9, y: gameState.player.y, w: 2, h: 6, active: true });
            playLaser();
            gameState.lastShotTime = now;
        }
    }

    // Energy
    gameState.energy -= CONFIG.ENERGY_DECREASE_RATE;
    if (gameState.energy <= 0) playerHit();

    // Update Entities (Safe loops)
    for (let i = gameState.bullets.length - 1; i >= 0; i--) {
        const b = gameState.bullets[i];
        b.y -= CONFIG.BULLET_SPEED;
        if (b.y < -20) gameState.bullets.splice(i, 1);
    }

    let needResetWave = false;
    for (let i = gameState.enemies.length - 1; i >= 0; i--) {
        const e = gameState.enemies[i];
        e.timer += 0.04;
        e.x = e.baseX + Math.sin(e.timer) * 15;
        e.y += 0.08 + (gameState.level * 0.02);
        
        // Colisão Bala-Inimigo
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
        
        // Colisão Inimigo-Jogador
        if (e.x < gameState.player.x + 18 && e.x + 18 > gameState.player.x && e.y < gameState.player.y + 12 && e.y + 12 > gameState.player.y) {
            playerHit();
            needResetWave = true;
            break;
        }

        if (e.y > CONFIG.BASE_HEIGHT - 40) {
            playerHit();
            needResetWave = true;
            break;
        }
    }

    if (needResetWave) initLevel();
    else if (gameState.enemies.length === 0) {
        gameState.level++;
        initLevel();
    }

    draw();
    requestAnimationFrame(update);
}

function draw() {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.save();
    const scale = canvas.width / CONFIG.BASE_WIDTH;
    ctx.scale(scale, scale);

    // Starfield simples
    ctx.fillStyle = "#444";
    for(let i=0; i<20; i++) {
        ctx.fillRect((i*17)%320, (Date.now()/20 + i*40)%480, 1, 1);
    }

    // Player
    drawPixelSprite(SPRITES.player, gameState.player.x, gameState.player.y, 20, CONFIG.COLORS.PLAYER);

    // Bullets
    ctx.fillStyle = "#fff";
    for (const b of gameState.bullets) ctx.fillRect(b.x, b.y, b.w, b.h);

    // Enemies
    for (const e of gameState.enemies) drawPixelSprite(SPRITES[e.type], e.x, e.y, e.w, e.color);

    ctx.restore();
}

// --- EVENTS ---
function resizeCanvas() {
    const container = document.getElementById('game-container');
    const width = Math.min(container.clientWidth, 600);
    canvas.width = width;
    canvas.height = width * (CONFIG.BASE_HEIGHT / CONFIG.BASE_WIDTH);
}

function setupEvents() {
    const handle = (action, state) => {
        if (action === 'left') gameState.input.left = state;
        if (action === 'right') gameState.input.right = state;
        if (action === 'shoot') {
            gameState.input.shoot = state;
            if (state && !gameState.running && overlay.classList.contains('visible')) startGame();
        }
    };

    // Keyboard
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
    
    // Universal Button Handler (Touch + Mouse)
    const bindButton = (id, action) => {
        const el = document.getElementById(id);
        const start = (e) => {
            e.preventDefault();
            initAudio();
            if (audioCtx) audioCtx.resume();
            handle(action, true);
        };
        const end = (e) => {
            e.preventDefault();
            handle(action, false);
        };
        el.addEventListener('touchstart', start, { passive: false });
        el.addEventListener('touchend', end, { passive: false });
        el.addEventListener('mousedown', start);
        el.addEventListener('mouseup', end);
        el.addEventListener('mouseleave', end);
    };

    bindButton('btn-left', 'left');
    bindButton('btn-right', 'right');
    bindButton('btn-shoot', 'shoot');
    
    // Start Button (Universal)
    const handleStart = (e) => {
        e.preventDefault();
        initAudio();
        if (audioCtx) audioCtx.resume();
        if (!gameState.running) startGame();
    };
    startButton.addEventListener('touchstart', handleStart, { passive: false });
    startButton.addEventListener('click', handleStart);
    
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
}

function startGame() {
    initAudio();
    if (audioCtx) audioCtx.resume();
    gameState.score = 0;
    gameState.level = 1;
    gameState.lives = CONFIG.MAX_LIVES;
    gameState.running = true;
    overlay.classList.remove('visible');
    initLevel();
    requestAnimationFrame(update);
}

setupEvents();
