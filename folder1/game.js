// Key mapping for Russian layout support
const keyMap = {
    'ц': 'w', 'Ц': 'W', 'ы': 's', 'Ы': 'S',
    'ф': 'a', 'Ф': 'A', 'в': 'd', 'В': 'D',
    'у': 'e', 'У': 'E', 'ь': 'm', 'Ь': 'M'
};

// Get normalized key (convert Russian to English if needed)
function getNormalizedKey(key) {
    return keyMap[key] || key;
}

// Game State
const gameState = {
    started: false,
    paused: false,
    gameOver: false,
    health: 100,
    maxHealth: 100,
    coins: 0,
    buffs: {},
    enemies: [],
    bullets: [],
    particles: [],
    shopOpen: false,
    minimapVisible: true,
    currentWave: 0,
    nextWaveTime: 0,
    waveAnnouncementTime: 0,
    currentQuest: null,
    questProgress: 0,
    questTarget: 0,
    waveEnemiesKilled: 0, // Убитых врагов в текущей волне
    waveEnemyCount: 0, // Всего врагов в текущей волне
    protectedObject: null, // Объект для защиты
    protectedObjectHealth: 100,
    protectedObjectMaxHealth: 100,
    waveStartTime: 0,
    playerDamageNumbers: [], // Числа урона игроку
    crystals: [] // Кристаллы для анимации
};

// Escape key handler - РЕГИСТРИРУЕМ СРАЗУ ПОСЛЕ gameState ДЛЯ МАКСИМАЛЬНОГО ПРИОРИТЕТА
(function() {
    function handleEscapeKey(e) {
        // Проверяем ESC в первую очередь (все возможные варианты)
        if (e.key === 'Escape' || e.code === 'Escape' || e.keyCode === 27) {
            // Если игра запущена и не завершена
            if (gameState.started && !gameState.gameOver && !gameState.shopOpen) {
                if (gameState.paused) {
                    resumeGame();
                } else {
                    pauseGame();
                }
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                return false;
            }
        }
    }
    
    // Регистрируем обработчик ESC с максимальным приоритетом (capture phase)
    // Регистрируем на document и window для надежности
    document.addEventListener('keydown', handleEscapeKey, { capture: true, passive: false });
    window.addEventListener('keydown', handleEscapeKey, { capture: true, passive: false });
})();

// Player
const player = {
    x: 3.5,
    y: 3.5,
    angle: 0,
    pitch: 0,
    speed: 0.035,
    rotationSpeed: 0.03
};

// Weapon system
const weaponSystem = {
    weapons: [{ type: 'bat', name: 'Дубинка', nameKey: 'weaponBat', damage: 25 }], // Начальное оружие
    currentWeaponIndex: 0
};

function getCurrentWeapon() {
    return weaponSystem.weapons[weaponSystem.currentWeaponIndex] || weaponSystem.weapons[0];
}

// Map (1 = wall, 0 = empty, 2 = safe zone/убежище, 3 = door/дверь) - расширенная карта 40x34
// Убежище в верхнем левом углу (координаты примерно 2-4 по X, 2-4 по Y)
// Дверь (код 3) - игрок может проходить, враги нет
const map = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,2,2,2,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,2,2,2,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,2,2,2,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,3,3,3,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,1,1,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,1,1,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,1,1,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,1,1,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,1,1,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,1,1,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,1,1,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,1,1,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,1,1,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,1,1,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,1,1,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,1,1,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,1,1,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,1,1,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,1,1,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,1,1,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];

const mapWidth = map[0].length;
const mapHeight = map.length;

// Three.js Setup
let scene, camera, renderer, raycaster;
let walls = [];
let pillars = []; // Массив позиций столбов для коллизии
let coins = [];
let keys = {}; // Старый объект для совместимости
let activeKeys = new Set(); // Set для надежного отслеживания нажатых клавиш
let mouse = { x: 0, y: 0 };
let lastShot = 0;
const shotCooldown = 300;
let weapon3D = null; // 3D модель текущего оружия
let enemiesKilled = 0;
let startTime = 0;
let weaponSwingProgress = 0;
let weaponSwingDuration = 0;
let weaponRecoil = 0; // Отдача для огнестрельного оружия
let vignetteTimeout = null;
let weaponBatElement = null; // HTML элемент биты
let isMouseDown = false; // Флаг зажатия ЛКМ для автомата

// Canvas for minimap
const minimapCanvas = document.getElementById('minimapCanvas');
const minimapCtx = minimapCanvas.getContext('2d');
minimapCanvas.width = 200;
minimapCanvas.height = 200;

// Canvas for enemy UI (HP bars and damage numbers)
let enemyUICanvas, enemyUICtx;

// Initialize Three.js
function initThreeJS() {
    if (typeof THREE === 'undefined') {
        console.error('THREE is not defined! Cannot initialize Three.js');
        throw new Error('THREE is not defined');
    }
    
    const canvas = document.getElementById('gameCanvas');
    
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2a2a20);
    scene.fog = new THREE.Fog(0x2a2a20, 20, 50);
    
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.3, 1000); // near = 0.3 чтобы не видеть сквозь стены
    camera.position.set(0, 1.6, 0);
    camera.rotation.order = 'YXZ'; // Important for proper rotation
    
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    
    // Backrooms style lighting - dimmer, more atmospheric
    const ambientLight = new THREE.AmbientLight(0xffeecc, 0.4);
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffeedd, 0.5);
    directionalLight.position.set(10, 15, 5);
    directionalLight.castShadow = true;
    scene.add(directionalLight);
    
    // Additional fluorescent light (dimmer)
    const fillLight = new THREE.DirectionalLight(0xddddaa, 0.3);
    fillLight.position.set(-5, 10, -5);
    scene.add(fillLight);
    
    // Subtle pulsing light for atmosphere
    const pulseLight = new THREE.PointLight(0xffeeaa, 0.3, 30);
    pulseLight.position.set(mapWidth / 2, 2, mapHeight / 2);
    scene.add(pulseLight);
    window.gamePulseLight = pulseLight;
    
    // Дополнительные источники света для атмосферы
    const light1 = new THREE.PointLight(0xffeeaa, 0.25, 25);
    light1.position.set(mapWidth * 0.3, 2.5, mapHeight * 0.3);
    scene.add(light1);
    window.gameLight1 = light1;
    
    const light2 = new THREE.PointLight(0xffeeaa, 0.25, 25);
    light2.position.set(mapWidth * 0.7, 2.5, mapHeight * 0.7);
    scene.add(light2);
    window.gameLight2 = light2;
    
    // Animate pulsing lights
    setInterval(() => {
        const time = Date.now() * 0.003;
        if (window.gamePulseLight) {
            window.gamePulseLight.intensity = 0.15 + Math.sin(time) * 0.12;
        }
        if (window.gameLight1) {
            window.gameLight1.intensity = 0.15 + Math.sin(time + 1) * 0.1;
        }
        if (window.gameLight2) {
            window.gameLight2.intensity = 0.15 + Math.sin(time + 2) * 0.1;
        }
    }, 50);
    
    // Create walls
    createWalls();
    
    // Weapon is now HTML/CSS based, no need to create 3D model
    
    // Добавляем дополнительные декоративные объекты
    createEnvironmentDecorations();
    
    // Spawn coins only (enemies will spawn in waves)
    spawnCoins();
}

// Create solid wall texture (детский стиль - яркие и веселые стены)
function createPixelBrickTexture(size = 64) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    // Яркий детский цвет стены - розовый/фиолетовый
    const wallColor = '#FFB6E1'; // Светло-розовый
    const accentColor = '#C8A2E8'; // Фиолетовый
    const patternColor = '#FFD700'; // Золотой для узоров
    
    // Заполняем основным цветом
    ctx.fillStyle = wallColor;
    ctx.fillRect(0, 0, size, size);
    
    // Добавляем веселые узоры - звездочки и сердечки
    ctx.fillStyle = accentColor;
    // Небольшие квадратики как кирпичики
    for (let y = 0; y < size; y += 8) {
        for (let x = 0; x < size; x += 16) {
            if ((x / 16 + y / 8) % 2 === 0) {
                ctx.fillRect(x, y, 15, 7);
            }
        }
    }
    
    // Добавляем звездочки
    ctx.fillStyle = patternColor;
    ctx.strokeStyle = patternColor;
    ctx.lineWidth = 1;
    
    // Рисуем простые звездочки в некоторых местах
    const starPositions = [
        {x: 16, y: 16},
        {x: 48, y: 32},
        {x: 32, y: 48}
    ];
    
    starPositions.forEach(pos => {
        // Простая звезда
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y - 3);
        ctx.lineTo(pos.x + 1, pos.y);
        ctx.lineTo(pos.x + 3, pos.y);
        ctx.lineTo(pos.x + 1.5, pos.y + 2);
        ctx.lineTo(pos.x + 2, pos.y + 4);
        ctx.lineTo(pos.x, pos.y + 2.5);
        ctx.lineTo(pos.x - 2, pos.y + 4);
        ctx.lineTo(pos.x - 1.5, pos.y + 2);
        ctx.lineTo(pos.x - 3, pos.y);
        ctx.lineTo(pos.x - 1, pos.y);
        ctx.closePath();
        ctx.fill();
    });
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    
    return texture;
}

// Create solid floor texture (детский стиль - яркий пол)
function createPixelFloorTexture(size = 64) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    // Яркий детский цвет пола - светло-голубой
    const floorColor = '#E0F6FF';
    const tileColor = '#B8E6FF';
    
    // Заполняем основным цветом
    ctx.fillStyle = floorColor;
    ctx.fillRect(0, 0, size, size);
    
    // Добавляем плиточный узор
    ctx.fillStyle = tileColor;
    for (let y = 0; y < size; y += 8) {
        for (let x = 0; x < size; x += 8) {
            if ((x / 8 + y / 8) % 2 === 0) {
                ctx.fillRect(x, y, 7, 7);
            }
        }
    }
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(20, 20);
    
    return texture;
}

// Create solid ceiling texture (детский стиль - яркий потолок)
function createPixelCeilingTexture(size = 64) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    // Яркий детский цвет потолка - светло-желтый
    const ceilingColor = '#FFF9C4';
    const accentColor = '#FFE082';
    
    // Заполняем основным цветом
    ctx.fillStyle = ceilingColor;
    ctx.fillRect(0, 0, size, size);
    
    // Добавляем облачный узор
    ctx.fillStyle = accentColor;
    for (let y = 0; y < size; y += 16) {
        for (let x = 0; x < size; x += 16) {
            if (Math.random() > 0.5) {
                ctx.beginPath();
                ctx.arc(x + 8, y + 8, 6, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(20, 20);
    
    return texture;
}

// Create walls from map
function createWalls() {
    // Create pixelated textures
    const brickTexture = createPixelBrickTexture(64);
    const floorTexture = createPixelFloorTexture(64);
    const ceilingTexture = createPixelCeilingTexture(64);
    
    // Настраиваем повторение текстуры для стен (1x3 единицы)
    brickTexture.repeat.set(1, 3); // 1 по ширине, 3 по высоте
    
    // Pixelated wall material with brick texture
    const wallMaterial = new THREE.MeshStandardMaterial({ 
        map: brickTexture,
        color: 0xffffff,
        roughness: 0.9,
        metalness: 0.0,
        emissive: 0x554433,
        emissiveIntensity: 0.05
    });
    
    const floorMaterial = new THREE.MeshStandardMaterial({ 
        map: floorTexture,
        color: 0xffffff,
        roughness: 0.95,
        metalness: 0.0,
        emissive: 0x332211,
        emissiveIntensity: 0.03
    });
    
    const ceilingMaterial = new THREE.MeshStandardMaterial({ 
        map: ceilingTexture,
        color: 0xffffff,
        roughness: 0.9,
        metalness: 0.0,
        emissive: 0x443322,
        emissiveIntensity: 0.04
    });
    
    // Floor
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(mapWidth, mapHeight),
        floorMaterial
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(mapWidth / 2, 0, mapHeight / 2);
    floor.receiveShadow = true;
    scene.add(floor);
    
    // Ceiling
    const ceiling = new THREE.Mesh(
        new THREE.PlaneGeometry(mapWidth, mapHeight),
        ceilingMaterial
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(mapWidth / 2, 3, mapHeight / 2);
    scene.add(ceiling);
    
    // Create door material (slightly different from wall - более темный, с другим свечением)
    const doorTexture = createPixelBrickTexture(64);
    doorTexture.repeat.set(1, 3);
    const doorMaterial = new THREE.MeshStandardMaterial({ 
        map: doorTexture,
        color: 0xffffff,
        roughness: 0.9,
        metalness: 0.0,
        emissive: 0x664422,
        emissiveIntensity: 0.08
    });
    
    // Walls and door - создаем сплошные стены вместо отдельных кубиков
    // Группируем стены по горизонтальным и вертикальным линиям для оптимизации
    const wallGroups = new Map(); // Ключ: "x_y", значение: массив позиций
    
    for (let y = 0; y < mapHeight; y++) {
        for (let x = 0; x < mapWidth; x++) {
            if (map[y][x] === 1) {
                // Создаем сплошную стену без обводки
                const wall = new THREE.Mesh(
                    new THREE.BoxGeometry(1, 3, 1),
                    wallMaterial
                );
                wall.position.set(x + 0.5, 1.5, y + 0.5);
                wall.castShadow = true;
                wall.receiveShadow = true;
                scene.add(wall);
                walls.push({ x: x + 0.5, y: y + 0.5 });
            } else if (map[y][x] === 3) {
                // Door (игрок может пройти, враги нет) - создаем дверной проем с рамой
                const doorGroup = new THREE.Group();
                
                // Определяем, является ли дверь восточной (x=4, y=1,2,3) - нужно повернуть на 90 градусов
                const isEastDoor = (x === 4 && (y === 1 || y === 2 || y === 3));
                
                if (isEastDoor) {
                    // Восточная дверь - повернута на 90 градусов (вертикальная рама)
                    // Верхняя сторона рамы
                    const topFrame = new THREE.Mesh(
                        new THREE.BoxGeometry(0.1, 0.15, 0.7),
                        doorMaterial
                    );
                    topFrame.position.set(0, 1.35, -0.35);
                    doorGroup.add(topFrame);
                    
                    // Нижняя сторона рамы
                    const bottomFrame = new THREE.Mesh(
                        new THREE.BoxGeometry(0.1, 0.15, 0.7),
                        doorMaterial
                    );
                    bottomFrame.position.set(0, -1.35, -0.35);
                    doorGroup.add(bottomFrame);
                    
                    // Левая сторона рамы (относительно направления двери)
                    const leftFrame = new THREE.Mesh(
                        new THREE.BoxGeometry(0.1, 3, 0.15),
                        doorMaterial
                    );
                    leftFrame.position.set(0, 0, -0.35);
                    doorGroup.add(leftFrame);
                    
                    // Правая сторона рамы
                    const rightFrame = new THREE.Mesh(
                        new THREE.BoxGeometry(0.1, 3, 0.15),
                        doorMaterial
                    );
                    rightFrame.position.set(0, 0, 0.35);
                    doorGroup.add(rightFrame);
                    
                    // Центральная горизонтальная планка для видимости
                    const centerBar = new THREE.Mesh(
                        new THREE.BoxGeometry(0.08, 0.08, 2.5),
                        doorMaterial
                    );
                    centerBar.position.set(0, 0, 0);
                    doorGroup.add(centerBar);
                } else {
                    // Обычная дверь (южная) - горизонтальная рама
                    // Левая сторона рамы
                    const leftFrame = new THREE.Mesh(
                        new THREE.BoxGeometry(0.15, 3, 0.1),
                        doorMaterial
                    );
                    leftFrame.position.set(-0.35, 0, 0);
                    doorGroup.add(leftFrame);
                    
                    // Правая сторона рамы
                    const rightFrame = new THREE.Mesh(
                        new THREE.BoxGeometry(0.15, 3, 0.1),
                        doorMaterial
                    );
                    rightFrame.position.set(0.35, 0, 0);
                    doorGroup.add(rightFrame);
                    
                    // Верхняя часть рамы
                    const topFrame = new THREE.Mesh(
                        new THREE.BoxGeometry(0.7, 0.15, 0.1),
                        doorMaterial
                    );
                    topFrame.position.set(0, 1.35, 0);
                    doorGroup.add(topFrame);
                    
                    // Нижняя часть рамы (порог)
                    const bottomFrame = new THREE.Mesh(
                        new THREE.BoxGeometry(0.7, 0.15, 0.1),
                        doorMaterial
                    );
                    bottomFrame.position.set(0, -1.35, 0);
                    doorGroup.add(bottomFrame);
                    
                    // Центральная вертикальная планка для видимости
                    const centerBar = new THREE.Mesh(
                        new THREE.BoxGeometry(0.08, 2.5, 0.08),
                        doorMaterial
                    );
                    centerBar.position.set(0, 0, 0);
                    doorGroup.add(centerBar);
                }
                
                doorGroup.position.set(x + 0.5, 1.5, y + 0.5);
                scene.add(doorGroup);
                // Не добавляем в walls, так как игрок может пройти
            }
        }
    }
    
    // Добавляем декорации на стены (плакаты, таблички)
    createWallDecorations(wallMaterial);
    
    // Добавляем бардак в убежище и табличку
    createShelterDecorations();
}

// Функция для создания декораций на стенах
function createWallDecorations(wallMaterial) {
    // Случайные позиции для плакатов/табличек на стенах
    const decorationPositions = [
        { x: 8, y: 5 }, { x: 15, y: 7 }, { x: 25, y: 10 }, { x: 32, y: 15 },
        { x: 12, y: 20 }, { x: 28, y: 25 }, { x: 18, y: 30 }, { x: 5, y: 12 },
        { x: 20, y: 8 }, { x: 35, y: 12 }, { x: 10, y: 28 }
    ];
    
    decorationPositions.forEach(pos => {
        // Проверяем, что это стена
        if (pos.y < mapHeight && pos.x < mapWidth && map[pos.y][pos.x] === 1) {
            // Создаем плакат/табличку с эмиссией
            const posterGeometry = new THREE.PlaneGeometry(0.5, 0.6);
            const posterMaterial = new THREE.MeshStandardMaterial({
                color: 0x888888,
                roughness: 0.7,
                emissive: 0x444444,
                emissiveIntensity: 0.15
            });
            const poster = new THREE.Mesh(posterGeometry, posterMaterial);
            poster.position.set(pos.x + 0.5, 1.8, pos.y + 0.51);
            poster.rotation.y = Math.PI;
            scene.add(poster);
        }
    });
    
    // Добавляем светящиеся лампы на стенах
    const lampPositions = [
        { x: 10, y: 6 }, { x: 20, y: 10 }, { x: 30, y: 18 }, { x: 15, y: 25 }
    ];
    
    lampPositions.forEach(pos => {
        if (pos.y < mapHeight && pos.x < mapWidth && map[pos.y][pos.x] === 1) {
            // Создаем светящуюся лампу
            const lampGeometry = new THREE.SphereGeometry(0.12, 8, 8);
            const lampMaterial = new THREE.MeshStandardMaterial({
                color: 0xffeeaa,
                emissive: 0xffeeaa,
                emissiveIntensity: 0.8,
                roughness: 0.2
            });
            const lamp = new THREE.Mesh(lampGeometry, lampMaterial);
            lamp.position.set(pos.x + 0.5, 2.5, pos.y + 0.51);
            scene.add(lamp);
            
            // Добавляем точечный свет от лампы
            const lampLight = new THREE.PointLight(0xffeeaa, 0.4, 8);
            lampLight.position.set(pos.x + 0.5, 2.5, pos.y + 0.5);
            scene.add(lampLight);
        }
    });
}

// Функция для создания бардака в убежище и таблички
function createShelterDecorations() {
    // Материал для бардака
    const clutterMaterial = new THREE.MeshStandardMaterial({
        color: 0x664422,
        roughness: 0.8,
        metalness: 0.0
    });
    
    // Создаем красивый стол в центре убежища (координаты 2, 2)
    const tableTopMaterial = new THREE.MeshStandardMaterial({
        color: 0x4a3728,
        roughness: 0.7,
        metalness: 0.1
    });
    
    // Столешница (более детализированная)
    const tableTop = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.08, 0.7),
        tableTopMaterial
    );
    tableTop.position.set(2, 0.76, 2);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    scene.add(tableTop);
    
    // Ножки стола (более толстые и детализированные)
    const legMaterial = new THREE.MeshStandardMaterial({
        color: 0x3d2817,
        roughness: 0.8,
        metalness: 0.0
    });
    
    const legPositions = [
        { x: 1.4, z: 1.75 },
        { x: 2.6, z: 1.75 },
        { x: 1.4, z: 2.25 },
        { x: 2.6, z: 2.25 }
    ];
    
    legPositions.forEach(pos => {
        const leg = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.06, 0.76, 8),
            legMaterial
        );
        leg.position.set(pos.x, 0.38, pos.z);
        leg.castShadow = true;
        scene.add(leg);
    });
    
    // Лежащий автомат на столе
    const weaponMaterial = new THREE.MeshStandardMaterial({
        color: 0x2a2a2a,
        roughness: 0.2,
        metalness: 0.8,
        emissive: 0x111111,
        emissiveIntensity: 0.1
    });
    
    // Автомат лежащий на столе
    const rifle = new THREE.Group();
    const rifleBody = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.12), weaponMaterial);
    const rifleStock = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.12), weaponMaterial);
    rifleStock.position.set(-0.35, 0, 0);
    rifle.add(rifleBody);
    rifle.add(rifleStock);
    rifle.position.set(2, 0.84, 2); // На столешнице
    rifle.rotation.y = Math.PI / 4; // Немного повернут
    scene.add(rifle);
    
    // Табличка на стене убежища (над столом) про магазин оружия
    const signGeometry = new THREE.PlaneGeometry(0.8, 0.4);
    const signMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.5,
        emissive: 0x444433,
        emissiveIntensity: 0.3
    });
    const sign = new THREE.Mesh(signGeometry, signMaterial);
    sign.position.set(2, 1.8, 0.51); // На стене убежища, над столом
    sign.rotation.y = Math.PI;
    scene.add(sign);
    
    // Текст на табличке (создаем через Canvas и текстуру)
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 28px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('МАГАЗИН ОРУЖИЯ', canvas.width / 2, canvas.height / 2 - 25);
    ctx.fillStyle = '#ffffff';
    ctx.font = '18px Arial';
    // Используем локализованную клавишу для русской версии
    const shopKey = currentLanguage === 'ru' ? '[У]' : '[E]';
    ctx.fillText(`Нажми ${shopKey}`, canvas.width / 2, canvas.height / 2 + 5);
    ctx.fillText('для открытия', canvas.width / 2, canvas.height / 2 + 25);
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    signMaterial.map = texture;
    signMaterial.needsUpdate = true;
}

// Функция для создания дополнительных декораций окружения
function createEnvironmentDecorations() {
    // Добавляем случайные колонны/столбы для атмосферы
    const pillarPositions = [
        { x: 12, y: 14 }, { x: 28, y: 20 }, { x: 18, y: 16 }, { x: 35, y: 28 }
    ];
    
    pillarPositions.forEach(pos => {
        if (pos.y < mapHeight && pos.x < mapWidth && map[pos.y][pos.x] === 0) {
            const pillarGeometry = new THREE.CylinderGeometry(0.2, 0.2, 2.8, 8);
            const pillarMaterial = new THREE.MeshStandardMaterial({
                color: 0x5a4a3d,
                roughness: 0.8,
                metalness: 0.1,
                emissive: 0x332211,
                emissiveIntensity: 0.05
            });
            const pillar = new THREE.Mesh(pillarGeometry, pillarMaterial);
            const pillarX = pos.x + 0.5;
            const pillarY = pos.y + 0.5;
            pillar.position.set(pillarX, 1.4, pillarY);
            pillar.castShadow = true;
            pillar.receiveShadow = true;
            scene.add(pillar);
            // Сохраняем позицию столба для коллизии (радиус 0.25 для предотвращения застревания)
            pillars.push({ x: pillarX, y: pillarY, radius: 0.25 });
        }
    });
    
    // Добавляем светящиеся кристаллы/камни на полу
    const crystalPositions = [
        { x: 14, y: 8 }, { x: 22, y: 12 }, { x: 30, y: 22 }, { x: 16, y: 26 }
    ];
    
    crystalPositions.forEach(pos => {
        if (pos.y < mapHeight && pos.x < mapWidth && map[pos.y][pos.x] === 0) {
            const crystalGeometry = new THREE.OctahedronGeometry(0.15, 0);
            const crystalMaterial = new THREE.MeshStandardMaterial({
                color: 0x00ffff,
                emissive: 0x00ffff,
                emissiveIntensity: 0.3,
                roughness: 0.3,
                metalness: 0.7,
                transparent: true,
                opacity: 0.8
            });
            const crystal = new THREE.Mesh(crystalGeometry, crystalMaterial);
            crystal.position.set(pos.x + 0.5, 0.15, pos.y + 0.5);
            crystal.rotation.y = Math.random() * Math.PI * 2;
            scene.add(crystal);
            
            // Анимация кристалла будет в gameLoop (убрали setInterval для оптимизации)
            // Сохраняем ссылку на кристалл для анимации в gameLoop
            if (!gameState.crystals) gameState.crystals = [];
            gameState.crystals.push({ mesh: crystal, baseX: pos.x, baseY: pos.y });
        }
    });
    
    // Добавляем баррели/бочки
    const barrelPositions = [
        { x: 25, y: 15 }, { x: 10, y: 22 }, { x: 32, y: 8 }
    ];
    
    barrelPositions.forEach(pos => {
        if (pos.y < mapHeight && pos.x < mapWidth && map[pos.y][pos.x] === 0) {
            const barrelGeometry = new THREE.CylinderGeometry(0.25, 0.25, 0.5, 8);
            const barrelMaterial = new THREE.MeshStandardMaterial({
                color: 0x654321,
                roughness: 0.9,
                metalness: 0.1
            });
            const barrel = new THREE.Mesh(barrelGeometry, barrelMaterial);
            barrel.position.set(pos.x + 0.5, 0.25, pos.y + 0.5);
            barrel.rotation.z = Math.random() * 0.1;
            barrel.castShadow = true;
            barrel.receiveShadow = true;
            scene.add(barrel);
        }
    });
    
    // Добавляем больше мелких декоративных элементов
    // Камни и обломки
    const rockPositions = [
        { x: 6, y: 8 }, { x: 15, y: 12 }, { x: 22, y: 18 }, { x: 30, y: 10 },
        { x: 8, y: 25 }, { x: 18, y: 22 }, { x: 28, y: 15 }, { x: 14, y: 28 },
        { x: 25, y: 30 }, { x: 32, y: 25 }, { x: 10, y: 16 }, { x: 20, y: 8 }
    ];
    
    const rockMaterial = new THREE.MeshStandardMaterial({
        color: 0x555555,
        roughness: 0.95,
        metalness: 0.0
    });
    
    rockPositions.forEach(pos => {
        if (pos.y < mapHeight && pos.x < mapWidth && map[pos.y][pos.x] === 0) {
            const rockSize = 0.1 + Math.random() * 0.15;
            const rock = new THREE.Mesh(
                new THREE.OctahedronGeometry(rockSize, 0),
                rockMaterial
            );
            rock.position.set(pos.x + 0.5 + (Math.random() - 0.5) * 0.3, rockSize, pos.y + 0.5 + (Math.random() - 0.5) * 0.3);
            rock.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
            rock.castShadow = true;
            scene.add(rock);
        }
    });
    
    // Ящики и коробки
    const boxPositions = [
        { x: 7, y: 6 }, { x: 16, y: 14 }, { x: 24, y: 20 }, { x: 33, y: 12 },
        { x: 9, y: 28 }, { x: 19, y: 24 }, { x: 26, y: 16 }, { x: 12, y: 10 }
    ];
    
    const boxMaterial = new THREE.MeshStandardMaterial({
        color: 0x8b6f47,
        roughness: 0.8,
        metalness: 0.0
    });
    
    boxPositions.forEach(pos => {
        if (pos.y < mapHeight && pos.x < mapWidth && map[pos.y][pos.x] === 0) {
            const boxSize = 0.2 + Math.random() * 0.15;
            const box = new THREE.Mesh(
                new THREE.BoxGeometry(boxSize, boxSize * 0.8, boxSize),
                boxMaterial
            );
            box.position.set(pos.x + 0.5, boxSize * 0.4, pos.y + 0.5);
            box.rotation.y = Math.random() * Math.PI * 0.5;
            box.castShadow = true;
            box.receiveShadow = true;
            scene.add(box);
        }
    });
    
    // Металлические обломки
    const scrapPositions = [
        { x: 11, y: 7 }, { x: 21, y: 11 }, { x: 29, y: 19 }, { x: 17, y: 26 }
    ];
    
    const scrapMaterial = new THREE.MeshStandardMaterial({
        color: 0x888888,
        roughness: 0.5,
        metalness: 0.6
    });
    
    scrapPositions.forEach(pos => {
        if (pos.y < mapHeight && pos.x < mapWidth && map[pos.y][pos.x] === 0) {
            const scrap = new THREE.Mesh(
                new THREE.BoxGeometry(0.15, 0.02, 0.3),
                scrapMaterial
            );
            scrap.position.set(pos.x + 0.5, 0.01, pos.y + 0.5);
            scrap.rotation.y = Math.random() * Math.PI;
            scrap.castShadow = true;
            scene.add(scrap);
        }
    });
}

// Weapon is now HTML/CSS based - no 3D model needed

// Enemy class (Brainrots)
class Enemy {
    constructor(x, y, type, waveNumber = 1) {
        this.x = x;
        this.y = y;
        this.type = type;
        // Прогрессия сложности: увеличиваем здоровье и скорость с каждой волной
        const healthMultiplier = 1 + (waveNumber - 1) * 0.1; // +10% здоровья за каждую волну
        const speedMultiplier = 1 + (waveNumber - 1) * 0.05; // +5% скорости за каждую волну
        
        this.health = Math.floor((type === 'boss' ? 150 : 50) * healthMultiplier);
        this.maxHealth = this.health;
        this.speed = 0.012 * speedMultiplier;
        this.attackCooldown = 0;
        this.attackWindup = 0; // Замах перед атакой (0.5 сек)
        this.waveNumber = waveNumber; // Сохраняем номер волны для скорости атаки
        this.size = type === 'boss' ? 0.8 : 0.5;
        // Оранжевый цвет для обычных мобов, темный для боссов (для партиклов)
        this.color = type === 'boss' ? 0x1a1a1a : 0xFF8C00;
        this.originalY = this.size * 1.5;
        this.damageNumbers = []; // Array of {damage, time, y}
        this.path = []; // Путь к игроку
        this.pathUpdateTime = 0; // Время последнего обновления пути
        this.mesh = this.createMesh();
        scene.add(this.mesh);
    }
    
    createMesh() {
        // Load texture with image
        const textureLoader = new THREE.TextureLoader();
        const spriteName = this.type === 'boss' ? 'brainrot_boss.png' : 'brainrot_normal.png';
        
        // Create plane geometry (billboard)
        const width = this.size * 1.5;
        const height = this.size * 3.0;
        const geometry = new THREE.PlaneGeometry(width, height);
        
        // Create material
        const material = new THREE.MeshBasicMaterial({ 
            color: 0xffffff,
            transparent: true,
            alphaTest: 0.1,
            map: null, // Будет загружена
            side: THREE.DoubleSide
        });
        
        const mesh = new THREE.Mesh(geometry, material);
        
        // Устанавливаем позицию
        mesh.position.set(this.x, this.size * 1.5, this.y);
        
        // Сохраняем ссылку на материал для обновления
        this.spriteMaterial = material;
        
        // Load texture
        textureLoader.load(
            spriteName,
            (texture) => {
                // Texture loaded - apply to material
                texture.flipY = false;
                texture.magFilter = THREE.NearestFilter;
                texture.minFilter = THREE.NearestFilter;
                material.map = texture;
                material.needsUpdate = true;
            },
            undefined,
            (error) => {
                console.error('Failed to load enemy sprite:', spriteName, error);
            }
        );
        
        return mesh;
    }
    
    update() {
        // Обновляем путь к игроку чаще (каждые 200мс) и при застревании
        const now = Date.now();
        const distToPlayer = Math.sqrt((this.x - player.x) ** 2 + (this.y - player.y) ** 2);
        const shouldUpdatePath = (now - this.pathUpdateTime > 200) || 
                                 !this.path || 
                                 this.path.length === 0 ||
                                 (this.path.length > 0 && distToPlayer > 5 && now - this.pathUpdateTime > 100);
        
        if (shouldUpdatePath) {
            this.path = findPathToPlayer(this.x, this.y);
            this.pathUpdateTime = now;
        }
        
        // Движение по пути или напрямую к игроку
        let targetX = player.x;
        let targetY = player.y;
        
        if (this.path && this.path.length > 0) {
            // Берем первую точку пути
            targetX = this.path[0].x;
            targetY = this.path[0].y;
            
            // Если достигли точки пути, удаляем её
            const distToPathPoint = Math.sqrt((this.x - targetX) ** 2 + (this.y - targetY) ** 2);
            if (distToPathPoint < 0.3) {
                this.path.shift();
                if (this.path.length > 0) {
                    targetX = this.path[0].x;
                    targetY = this.path[0].y;
                } else {
                    // Путь закончился, идем напрямую к игроку
                    targetX = player.x;
                    targetY = player.y;
                }
            }
        }
        
        const dx = targetX - this.x;
        const dy = targetY - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist > 0.01) {
            const moveSpeed = this.speed * (gameState.paused ? 0 : 1);
            const newX = this.x + (dx / dist) * moveSpeed;
            const newY = this.y + (dy / dist) * moveSpeed;
            
            // Проверка коллизии с препятствиями (стены и столбы)
            const gridX = Math.floor(newX);
            const gridY = Math.floor(newY);
            let canMove = true;
            
            if (gridX >= 0 && gridX < mapWidth && gridY >= 0 && gridY < mapHeight) {
                if (!canEnemyPass(gridX, gridY, this.size)) {
                    canMove = false;
                }
            }
            
            // Дополнительная проверка столбов с несколькими точками для предотвращения застревания в углах
            if (canMove) {
                const checkPoints = [
                    { x: newX, y: newY },
                    { x: newX + this.size, y: newY },
                    { x: newX - this.size, y: newY },
                    { x: newX, y: newY + this.size },
                    { x: newX, y: newY - this.size },
                    // Диагональные точки
                    { x: newX + this.size * 0.707, y: newY + this.size * 0.707 },
                    { x: newX - this.size * 0.707, y: newY + this.size * 0.707 },
                    { x: newX + this.size * 0.707, y: newY - this.size * 0.707 },
                    { x: newX - this.size * 0.707, y: newY - this.size * 0.707 }
                ];
                
                for (let point of checkPoints) {
                    for (let pillar of pillars) {
                        const dx = point.x - pillar.x;
                        const dy = point.y - pillar.y;
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        if (dist < pillar.radius + this.size) {
                            canMove = false;
                            break;
                        }
                    }
                    if (!canMove) break;
                }
            }
            
            if (canMove) {
                this.x = newX;
                this.y = newY;
            } else {
                // Откатываем движение и принудительно обновляем путь
                this.path = findPathToPlayer(this.x, this.y);
                this.pathUpdateTime = now - 300; // Принудительно обновим в следующем кадре
                
                // Пытаемся обойти препятствие - двигаемся в сторону от стены
                const wallDx = Math.floor(newX) + 0.5 - this.x;
                const wallDy = Math.floor(newY) + 0.5 - this.y;
                const wallDist = Math.sqrt(wallDx * wallDx + wallDy * wallDy);
                if (wallDist > 0.01) {
                    // Двигаемся перпендикулярно стене
                    const perpX = -wallDy / wallDist;
                    const perpY = wallDx / wallDist;
                    const tryX = this.x + perpX * this.speed * 0.5;
                    const tryY = this.y + perpY * this.speed * 0.5;
                    const tryGridX = Math.floor(tryX);
                    const tryGridY = Math.floor(tryY);
                    if (tryGridX >= 0 && tryGridX < mapWidth && tryGridY >= 0 && tryGridY < mapHeight) {
                        if (canEnemyPass(tryGridX, tryGridY, this.size)) {
                            this.x = tryX;
                            this.y = tryY;
                        }
                    }
                }
            }
        }
            
        // Animated floating and rotation (всегда анимируем)
            const floatOffset = Math.sin(Date.now() * 0.004 + this.x * 10 + this.y * 5) * 0.12;
            const pulseScale = 1 + Math.sin(Date.now() * 0.006 + this.x * 7) * 0.05;
            
            // Update position
            this.mesh.position.set(this.x, this.size * 1.5 + floatOffset, this.y);
            
            // Billboard behavior: always face camera
            this.mesh.lookAt(camera.position);
            
            // Масштабируем с пульсацией (только пульсация, базовый размер уже в геометрии)
            // Отрицательный масштаб по Y переворачивает спрайт (исправляет вверх ногами)
            this.mesh.scale.set(pulseScale, -pulseScale, 1);
        
        // Attack player if close (ближний бой - только вблизи!)
        // ВАЖНО: Используем реальное расстояние до игрока, а не до точки пути!
        const attackRange = 1.2; // Очень близко для атаки
        const distToPlayerForAttack = Math.sqrt((this.x - player.x) ** 2 + (this.y - player.y) ** 2);
        
        if (distToPlayerForAttack <= attackRange && this.attackCooldown <= 0) {
            // Проверяем наличие стены или двери между врагом и игроком
            if (hasWallBetween(this.x, this.y, player.x, player.y)) {
                // Есть препятствие - не можем атаковать
                this.attackWindup = 0; // Сбрасываем замах
                return;
            }
            
            // Начинаем замах (0.5 секунды = 30 кадров при 60 FPS)
            if (this.attackWindup === 0) {
                this.attackWindup = 30;
            }
        } else if (distToPlayerForAttack > attackRange) {
            // Сбрасываем замах если слишком далеко
            this.attackWindup = 0;
        }
        
        // Уменьшаем замах
        if (this.attackWindup > 0) {
            this.attackWindup -= 1;
            // Пересчитываем расстояние до игрока перед атакой (игрок мог переместиться)
            const currentDistToPlayer = Math.sqrt((this.x - player.x) ** 2 + (this.y - player.y) ** 2);
            if (this.attackWindup <= 0 && currentDistToPlayer <= attackRange && !hasWallBetween(this.x, this.y, player.x, player.y)) {
                // Замах закончился - атакуем
                let damage = this.type === 'boss' ? 15 : 6;
                // Apply defense buff
                if (gameState.buffs.shield) {
                    damage /= gameState.buffs.shield.defense;
                }
                gameState.health -= damage;
                
                // Add damage number to player
                gameState.playerDamageNumbers.push({
                    damage: Math.round(damage),
                    time: Date.now(),
                    y: 0
                });
                
                // Скорость атаки зависит от волны: на первых волнах бьют чаще
                const baseCooldown = 90;
                let waveMultiplier;
                if (this.waveNumber <= 3) {
                    waveMultiplier = 0.7; // Первые волны бьют чаще
                } else {
                    waveMultiplier = Math.max(0.4, 1.0 - (this.waveNumber - 1) * 0.015);
                }
                this.attackCooldown = Math.max(45, baseCooldown * waveMultiplier);
                
                // Visual attack effect - enemy lunge forward (в сторону игрока!)
                const attackLunge = 0.3;
                const originalX = this.x;
                const originalY = this.y;
                // Используем направление к игроку, а не к точке пути
                const playerDx = player.x - this.x;
                const playerDy = player.y - this.y;
                const playerDist = Math.sqrt(playerDx ** 2 + playerDy ** 2);
                if (playerDist > 0.01) {
                    const lungeX = this.x + (playerDx / playerDist) * attackLunge;
                    const lungeY = this.y + (playerDy / playerDist) * attackLunge;
                    this.x = lungeX;
                    this.y = lungeY;
                }
                setTimeout(() => {
                    this.x = originalX;
                    this.y = originalY;
                }, 100);
                
                // Create blood particles from player
                createBloodParticles(player.x, player.y);
                
                // Activate red vignette
                activateVignette();
                
                updateHealthBar();
                checkGameOver();
            }
        }
        
        if (this.attackCooldown > 0) this.attackCooldown--;
    }
    
    takeDamage(damage) {
        this.health -= damage;
        // Add damage number
        this.damageNumbers.push({
            damage: Math.round(damage),
            time: Date.now(),
            y: 0
        });
        if (this.health <= 0) {
            this.die();
            return true;
        }
        return false;
    }
    
    updateDamageNumbers() {
        const now = Date.now();
        this.damageNumbers = this.damageNumbers.filter(dmg => {
            const elapsed = now - dmg.time;
            dmg.y = elapsed * 0.002; // Float upward
            return elapsed < 1000; // Remove after 1 second
        });
    }
    
    die() {
        // Правильно удаляем mesh и освобождаем память
        if (this.mesh) {
            scene.remove(this.mesh);
            // Освобождаем память
            if (this.mesh.geometry) this.mesh.geometry.dispose();
            if (this.mesh.material) {
                if (this.mesh.material.map) this.mesh.material.map.dispose();
                this.mesh.material.dispose();
            }
            this.mesh = null;
        }
        gameState.coins += this.type === 'boss' ? 50 : 15;
        enemiesKilled++;
        gameState.waveEnemiesKilled++; // Увеличиваем счетчик убитых в текущей волне
        updateCoinDisplay();
        updateQuestDisplay(); // Обновляем отображение прогресса задания
        checkQuestCompletion(); // Проверяем выполнение задания
        createParticles(this.x, this.y, this.color);
    }
}

// Coin class
class Coin {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.collected = false;
        this.mesh = this.createMesh();
        scene.add(this.mesh);
    }
    
    createMesh() {
        const geometry = new THREE.CylinderGeometry(0.1, 0.1, 0.05, 8); // Уменьшено с 16 до 8 сегментов для оптимизации
        const material = new THREE.MeshStandardMaterial({ 
            color: 0xffd700,
            emissive: 0xffd700,
            emissiveIntensity: 0.5
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(this.x, 0.2, this.y);
        mesh.rotation.x = Math.PI / 2;
        return mesh;
    }
    
    update() {
        if (!this.collected) {
            // Animated rotation and floating
            this.mesh.rotation.z += 0.08;
            this.mesh.rotation.x = Math.sin(Date.now() * 0.003 + this.x * 5) * 0.3;
            const floatY = 0.2 + Math.sin(Date.now() * 0.004 + this.x * 3) * 0.08;
            this.mesh.position.y = floatY;
            
            // Pulsing glow effect
            const pulse = 0.5 + Math.sin(Date.now() * 0.005 + this.x * 4) * 0.3;
            if (this.mesh.material) {
                this.mesh.material.emissiveIntensity = pulse;
            }
            
            const dx = player.x - this.x;
            const dy = player.y - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < 0.5) {
                this.collect();
            }
        }
    }
    
    collect() {
        this.collected = true;
        scene.remove(this.mesh);
        gameState.coins += 5;
        updateCoinDisplay();
    }
}

// Bullet class для пуль всех огнестрельных оружий
class Bullet {
    constructor(x, y, angle, damage, speed = 0.5, range = 20) {
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.damage = damage;
        this.speed = speed; // Скорость пули (можно задать разную для разных оружий)
        this.distance = 0;
        this.maxDistance = range; // Дальность пули
        this.active = true;
        this.mesh = this.createMesh();
        scene.add(this.mesh);
    }
    
    createMesh() {
        const geometry = new THREE.SphereGeometry(0.05, 4, 4);
        const material = new THREE.MeshBasicMaterial({ 
            color: 0xffff00,
            emissive: 0xffff00,
            emissiveIntensity: 1.0
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(this.x, 1.5, this.y);
        return mesh;
    }
    
    update() {
        if (!this.active) return;
        
        // Движение пули
        this.x += Math.cos(this.angle) * this.speed;
        this.y += Math.sin(this.angle) * this.speed;
        this.distance += this.speed;
        
        // Обновляем позицию меша
        this.mesh.position.set(this.x, 1.5, this.y);
        
        // Проверка столкновения со стенами
        const gridX = Math.floor(this.x);
        const gridY = Math.floor(this.y);
        if (gridX < 0 || gridX >= mapWidth || gridY < 0 || gridY >= mapHeight || map[gridY][gridX] === 1) {
            this.destroy();
            return;
        }
        
        // Проверка расстояния
        if (this.distance >= this.maxDistance) {
            this.destroy();
            return;
        }
        
        // Проверка столкновения с врагами
        gameState.enemies.forEach(enemy => {
            const dx = enemy.x - this.x;
            const dy = enemy.y - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < 0.5) {
                let damage = this.damage;
                if (gameState.buffs.powerpotion) damage *= gameState.buffs.powerpotion.damage;
                if (gameState.buffs.critgem && Math.random() < 0.3) damage *= 2;
                if (gameState.buffs.stimpack) {
                    damage *= gameState.buffs.stimpack.damage || 1;
                }
                
                if (enemy.takeDamage(damage)) {
                    gameState.enemies = gameState.enemies.filter(e => e !== enemy);
                    if (gameState.enemies.length === 0 && gameState.currentWave >= 40) {
                        gameState.gameOver = true;
                        
                        // КРИТИЧЕСКИ ВАЖНО: Останавливаем gameLoop для оптимизации производительности
                        if (gameLoopAnimationFrame !== null) {
                            cancelAnimationFrame(gameLoopAnimationFrame);
                            gameLoopAnimationFrame = null;
                        }
                        
                        // Останавливаем все движения и анимации
                        clearAllKeys();
                        isMouseDown = false;
                        
                        const gameOverTitle = document.getElementById('gameOverTitle');
                        gameOverTitle.textContent = t('victory');
                        gameOverTitle.style.color = '#00ff00';
                        gameOverTitle.style.textShadow = '4px 4px 0 #000, 0 0 30px #00ff00';
                        document.getElementById('gameOver').classList.remove('hidden');
                        const playTime = startTime > 0 ? Math.floor((Date.now() - startTime) / 1000) : 0;
                        document.getElementById('finalStats').textContent = 
                            `${t('statsEnemies')}: ${enemiesKilled}\n` +
                            `${t('statsCoins')}: ${gameState.coins}\n` +
                            `${t('statsTime')}: ${playTime}${currentLanguage === 'ru' ? 'с' : 's'}`;
                        if (document.pointerLockElement) {
                            document.exitPointerLock();
                        }
                        document.body.style.cursor = 'default';
                    }
                }
                createParticles(enemy.x, enemy.y, enemy.color);
                this.destroy();
            }
        });
    }
    
    destroy() {
        this.active = false;
        if (scene && this.mesh) {
            scene.remove(this.mesh);
            // Освобождаем память
            if (this.mesh.geometry) this.mesh.geometry.dispose();
            if (this.mesh.material) this.mesh.material.dispose();
            this.mesh = null;
        }
    }
}

// Оптимизация: уменьшенное количество частиц крови
// Create blood particles from player
function createBloodParticles(x, y) {
    const particleCount = 12; // Уменьшено с 20 до 12 для оптимизации
    for (let i = 0; i < particleCount; i++) {
        const geometry = new THREE.SphereGeometry(0.03 + Math.random() * 0.02, 4, 4); // Уменьшено с 6 до 4 сегментов
        const material = new THREE.MeshBasicMaterial({ 
            color: 0x8b0000,
            transparent: true,
            opacity: 0.9
        });
        const particle = new THREE.Mesh(geometry, material);
        particle.position.set(
            x + (Math.random() - 0.5) * 0.2, 
            1.4 + Math.random() * 0.3, 
            y + (Math.random() - 0.5) * 0.2
        );
        
        // Blood flies away from center
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.08 + Math.random() * 0.05;
        const velocity = {
            x: Math.cos(angle) * speed,
            y: Math.random() * 0.06 + 0.02,
            z: Math.sin(angle) * speed,
            rotX: (Math.random() - 0.5) * 0.2,
            rotY: (Math.random() - 0.5) * 0.2,
            rotZ: (Math.random() - 0.5) * 0.2
        };
        
        scene.add(particle);
        
        let life = 50;
        const animate = () => {
            if (life > 0 && scene) {
                particle.position.add(new THREE.Vector3(velocity.x, velocity.y, velocity.z));
                particle.rotation.x += velocity.rotX;
                particle.rotation.y += velocity.rotY;
                particle.rotation.z += velocity.rotZ;
                particle.material.opacity = life / 50;
                
                const scale = life / 50;
                particle.scale.set(scale, scale, scale);
                
                velocity.y -= 0.006;
                velocity.x *= 0.97;
                velocity.z *= 0.97;
                life--;
                requestAnimationFrame(animate);
            } else if (scene) {
                scene.remove(particle);
            }
        };
        animate();
    }
}

// Activate red vignette
function activateVignette() {
    const vignette = document.getElementById('vignette');
    if (vignette) {
        vignette.classList.add('active');
        
        // Clear previous timeout
        if (vignetteTimeout) {
            clearTimeout(vignetteTimeout);
        }
        
        // Remove active class after a moment to trigger fade
        vignetteTimeout = setTimeout(() => {
            vignette.classList.remove('active');
        }, 50);
    }
}

// Проверка, находится ли игрок в убежище
function isPlayerInShelter() {
    const gridX = Math.floor(player.x);
    const gridY = Math.floor(player.y);
    if (gridX >= 0 && gridX < mapWidth && gridY >= 0 && gridY < mapHeight) {
        return map[gridY][gridX] === 2;
    }
    return false;
}

// Pathfinding для врагов - проверка, можно ли пройти через клетку
function canEnemyPass(gridX, gridY, enemySize = 0.5) {
    if (gridX < 0 || gridX >= mapWidth || gridY < 0 || gridY >= mapHeight) {
        return false;
    }
    // Враги не могут проходить через стены (1), убежище (2) и дверь (3)
    if (map[gridY][gridX] !== 0) {
        return false;
    }
    
    // Проверяем столбы - используем несколько точек для проверки углов
    const checkPoints = [
        { x: gridX + 0.5, y: gridY + 0.5 }, // центр
        { x: gridX + 0.5 + enemySize, y: gridY + 0.5 },
        { x: gridX + 0.5 - enemySize, y: gridY + 0.5 },
        { x: gridX + 0.5, y: gridY + 0.5 + enemySize },
        { x: gridX + 0.5, y: gridY + 0.5 - enemySize },
        // Диагональные точки для предотвращения застревания в углах
        { x: gridX + 0.5 + enemySize * 0.707, y: gridY + 0.5 + enemySize * 0.707 },
        { x: gridX + 0.5 - enemySize * 0.707, y: gridY + 0.5 + enemySize * 0.707 },
        { x: gridX + 0.5 + enemySize * 0.707, y: gridY + 0.5 - enemySize * 0.707 },
        { x: gridX + 0.5 - enemySize * 0.707, y: gridY + 0.5 - enemySize * 0.707 }
    ];
    
    for (let point of checkPoints) {
        for (let pillar of pillars) {
            const dx = point.x - pillar.x;
            const dy = point.y - pillar.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < pillar.radius + enemySize) {
                return false; // Столб блокирует путь
            }
        }
    }
    
    return true;
}

// Упрощенный поиск пути к игроку (BFS с ограниченной глубиной)
function findPathToPlayer(startX, startY, maxDepth = 15) {
    const startGridX = Math.floor(startX);
    const startGridY = Math.floor(startY);
    const targetGridX = Math.floor(player.x);
    const targetGridY = Math.floor(player.y);
    
    // Если уже в той же клетке, что и игрок
    if (startGridX === targetGridX && startGridY === targetGridY) {
        return [{ x: player.x, y: player.y }];
    }
    
    // Оцениваем размер врага (используем средний размер)
    const enemySize = 0.5;
    
    // Проверяем прямую линию
    if (canEnemyPass(targetGridX, targetGridY, enemySize)) {
        const steps = Math.max(Math.abs(targetGridX - startGridX), Math.abs(targetGridY - startGridY));
        let hasObstacle = false;
        for (let i = 1; i <= steps; i++) {
            const t = i / steps;
            const checkX = Math.floor(startX + (targetGridX - startGridX) * t);
            const checkY = Math.floor(startY + (targetGridY - startGridY) * t);
            if (!canEnemyPass(checkX, checkY, enemySize)) {
                hasObstacle = true;
                break;
            }
        }
        if (!hasObstacle) {
            return [{ x: player.x, y: player.y }];
        }
    }
    
    // BFS поиск пути
    const queue = [{ x: startGridX, y: startGridY, path: [] }];
    const visited = new Set();
    visited.add(`${startGridX},${startGridY}`);
    
    const directions = [
        { dx: 0, dy: -1 }, // вверх
        { dx: 1, dy: 0 },  // вправо
        { dx: 0, dy: 1 },  // вниз
        { dx: -1, dy: 0 }, // влево
        { dx: 1, dy: -1 }, // диагональ вправо-вверх
        { dx: 1, dy: 1 },  // диагональ вправо-вниз
        { dx: -1, dy: 1 }, // диагональ влево-вниз
        { dx: -1, dy: -1 } // диагональ влево-вверх
    ];
    
    while (queue.length > 0 && queue[0].path.length < maxDepth) {
        const current = queue.shift();
        
        for (const dir of directions) {
            const newX = current.x + dir.dx;
            const newY = current.y + dir.dy;
            const key = `${newX},${newY}`;
            
            if (visited.has(key)) continue;
            if (!canEnemyPass(newX, newY, enemySize)) continue;
            
            visited.add(key);
            const newPath = [...current.path, { x: newX + 0.5, y: newY + 0.5 }];
            
            // Если достигли цели
            if (newX === targetGridX && newY === targetGridY) {
                return newPath;
            }
            
            queue.push({ x: newX, y: newY, path: newPath });
        }
    }
    
    // Если путь не найден, возвращаем null (fallback к прямому движению)
    return null;
}

// Particle system
// Оптимизированная функция создания частиц
// Оптимизированная система частиц - все частицы обновляются в gameLoop
function createParticles(x, y, color) {
    const particleCount = 6; // Уменьшено с 10 до 6 для оптимизации
    for (let i = 0; i < particleCount; i++) {
        const geometry = new THREE.SphereGeometry(0.05, 4, 4); // Еще больше уменьшено для производительности
        const material = new THREE.MeshBasicMaterial({ 
            color: color,
            transparent: true,
            opacity: 1.0
        });
        const particle = new THREE.Mesh(geometry, material);
        particle.position.set(x, 0.5, y);
        
        // Добавляем частицу в gameState.particles для обновления в gameLoop
        const particleData = {
            mesh: particle,
            velocity: {
                x: (Math.random() - 0.5) * 0.1,
                y: Math.random() * 0.1,
                z: (Math.random() - 0.5) * 0.1
            },
            life: 30,
            maxLife: 30
        };
        
        scene.add(particle);
        gameState.particles.push(particleData);
    }
}

// Spawn wave of enemies
function spawnWave(waveNumber) {
    // Прогрессия сложности: больше врагов с каждой волной
    const baseEnemyCount = 2 + waveNumber;
    const normalEnemyCount = Math.floor(baseEnemyCount * (1 + waveNumber * 0.1)); // Увеличиваем количество с каждой волной
    
    // После волны 3 добавляем боссов
    let bossCount = 0;
    if (waveNumber > 3) {
        // Количество боссов увеличивается с каждой волной
        bossCount = Math.floor((waveNumber - 3) * 0.5) + 1; // Волна 4 = 1 босс, волна 5 = 1, волна 6 = 2, и т.д.
    }
    
    const totalEnemyCount = normalEnemyCount + bossCount;
    const spawnPoints = [];
    
    // Collect valid spawn points (empty spaces, not too close to player)
    for (let y = 0; y < mapHeight; y++) {
        for (let x = 0; x < mapWidth; x++) {
            if (map[y][x] === 0) {
                const enemyX = x + 0.5;
                const enemyY = y + 0.5;
                const distToPlayer = Math.sqrt((enemyX - player.x) ** 2 + (enemyY - player.y) ** 2);
                if (distToPlayer > 3) {
                    spawnPoints.push({ x: enemyX, y: enemyY });
                }
            }
        }
    }
    
    // Shuffle spawn points
    for (let i = spawnPoints.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [spawnPoints[i], spawnPoints[j]] = [spawnPoints[j], spawnPoints[i]];
    }
    
    // Spawn normal enemies
    const normalCount = Math.min(normalEnemyCount, spawnPoints.length);
    for (let i = 0; i < normalCount; i++) {
        const point = spawnPoints[i];
        const enemy = new Enemy(point.x, point.y, 'normal', waveNumber);
        gameState.enemies.push(enemy);
    }
    
    // Spawn bosses (после волны 3)
    if (bossCount > 0) {
        const bossSpawnPoints = spawnPoints.slice(normalCount);
        const actualBossCount = Math.min(bossCount, bossSpawnPoints.length);
        for (let i = 0; i < actualBossCount; i++) {
            const point = bossSpawnPoints[i];
            const boss = new Enemy(point.x, point.y, 'boss', waveNumber);
            gameState.enemies.push(boss);
        }
    }
    
    const totalSpawned = normalCount + (bossCount > 0 ? Math.min(bossCount, spawnPoints.length - normalCount) : 0);
    
    // Устанавливаем задание для волны
    setQuestForWave(waveNumber, totalSpawned);
    
    // Show wave announcement
    gameState.waveAnnouncementTime = Date.now() + 2000; // Show for 2 seconds
    document.getElementById('waveAnnouncement').textContent = `${t('wave')} ${waveNumber}`;
    document.getElementById('waveAnnouncement').classList.remove('hidden');
    setTimeout(() => {
        document.getElementById('waveAnnouncement').classList.add('hidden');
    }, 2000);
    
    // Устанавливаем время начала волны
    gameState.waveStartTime = Date.now();
}

// Spawn coins
function spawnCoins() {
    for (let y = 0; y < mapHeight; y++) {
        for (let x = 0; x < mapWidth; x++) {
            if (map[y][x] === 0 && Math.random() < 0.15) {
                const coin = new Coin(x + 0.5, y + 0.5);
                coins.push(coin);
            }
        }
    }
}

// Update minimap - исправленная версия с обрезкой
function updateMinimap() {
    if (!gameState.minimapVisible) return;
    
    const scale = 10;
    const centerX = minimapCanvas.width / 2;
    const centerY = minimapCanvas.height / 2;
    
    // Очищаем холст
    minimapCtx.fillStyle = '#000';
    minimapCtx.fillRect(0, 0, minimapCanvas.width, minimapCanvas.height);
    
    // Сохраняем состояние контекста
    minimapCtx.save();
    
    // Квадратная обрезка для мини-карты (без круглой обводки)
    minimapCtx.beginPath();
    minimapCtx.rect(0, 0, minimapCanvas.width, minimapCanvas.height);
    minimapCtx.clip();
    
    // Перемещаем начало координат в центр
    minimapCtx.translate(centerX, centerY);
    
    // Поворачиваем карту на -player.angle - Math.PI/2 (чтобы соответствовать повороту камеры)
    // Камера использует: camera.rotation.y = -player.angle - Math.PI / 2
    // Поэтому для мини-карты нужно добавить Math.PI/2 чтобы направление совпадало
    minimapCtx.rotate(-player.angle - Math.PI / 2);
    
    // Вычисляем смещение для центрирования игрока
    const offsetX = -player.x * scale;
    const offsetY = -player.y * scale;
    
    // Draw walls (все стены видимы в квадратной карте)
    minimapCtx.fillStyle = '#8b4513';
    for (let y = 0; y < mapHeight; y++) {
        for (let x = 0; x < mapWidth; x++) {
            const wallX = x * scale + offsetX;
            const wallY = y * scale + offsetY;
            // Проверяем, находится ли стена в пределах квадратной области карты
            if (wallX > -centerX && wallX < centerX && wallY > -centerY && wallY < centerY) {
            if (map[y][x] === 1) {
                    minimapCtx.fillRect(wallX, wallY, scale, scale);
                } else if (map[y][x] === 3) {
                    // Draw door (более темный цвет для двери)
                    minimapCtx.fillStyle = '#6b3413';
                    minimapCtx.fillRect(wallX, wallY, scale, scale);
                    minimapCtx.fillStyle = '#8b4513'; // Вернуть цвет для стен
                }
            }
        }
    }
    
    // Draw coins (все видимы в квадратной карте)
    minimapCtx.fillStyle = '#ffd700';
    coins.forEach(coin => {
        if (!coin.collected) {
            const coinX = coin.x * scale + offsetX;
            const coinY = coin.y * scale + offsetY;
            // Проверяем, находится ли монета в пределах квадратной области карты
            if (coinX > -centerX && coinX < centerX && coinY > -centerY && coinY < centerY) {
            minimapCtx.beginPath();
                minimapCtx.arc(coinX, coinY, 2, 0, Math.PI * 2);
            minimapCtx.fill();
            }
        }
    });
    
    // Draw enemies (все видимы в квадратной карте)
    gameState.enemies.forEach(enemy => {
        const enemyX = enemy.x * scale + offsetX;
        const enemyY = enemy.y * scale + offsetY;
        // Проверяем, находится ли враг в пределах квадратной области карты
        if (enemyX > -centerX && enemyX < centerX && enemyY > -centerY && enemyY < centerY) {
        minimapCtx.fillStyle = enemy.type === 'boss' ? '#ff0000' : '#00ff00';
        minimapCtx.beginPath();
            minimapCtx.arc(enemyX, enemyY, 3, 0, Math.PI * 2);
        minimapCtx.fill();
        }
    });
    
    // Сбрасываем обрезку для отрисовки игрока
    minimapCtx.restore();
    minimapCtx.save();
    minimapCtx.translate(centerX, centerY);
    
    // Draw player (всегда в центре, координаты 0, 0)
    minimapCtx.fillStyle = '#00ffff';
    minimapCtx.beginPath();
    minimapCtx.arc(0, 0, 4, 0, Math.PI * 2);
    minimapCtx.fill();
    
    // Draw player direction (всегда вверх, координаты 0, -5)
    minimapCtx.strokeStyle = '#00ffff';
    minimapCtx.lineWidth = 2;
    minimapCtx.beginPath();
    minimapCtx.moveTo(0, 0);
    minimapCtx.lineTo(0, -5);
    minimapCtx.stroke();
    
    // Восстанавливаем состояние контекста
    minimapCtx.restore();
}

// Update health bar
function updateHealthBar() {
    const healthPercent = (gameState.health / gameState.maxHealth) * 100;
    document.getElementById('healthFill').style.width = healthPercent + '%';
    document.getElementById('healthText').textContent = Math.max(0, Math.floor(gameState.health)) + '/' + gameState.maxHealth;
    
    if (healthPercent < 30) {
        document.getElementById('healthFill').style.background = 'linear-gradient(90deg, #ff0000 0%, #ff4444 100%)';
    } else if (healthPercent < 60) {
        document.getElementById('healthFill').style.background = 'linear-gradient(90deg, #ff8800 0%, #ffaa44 100%)';
    } else {
        document.getElementById('healthFill').style.background = 'linear-gradient(90deg, #ff4444 0%, #ff8888 100%)';
    }
}

// Update coin display
function updateCoinDisplay() {
    document.getElementById('coinCount').textContent = gameState.coins;
}

// Update wave info display
function updateWaveInfoDisplay() {
    const waveNumberText = document.getElementById('waveNumberText');
    const waveTimeText = document.getElementById('waveTimeText');
    
    if (!waveNumberText || !waveTimeText) return;
    
    // Обновляем номер волны
    waveNumberText.textContent = `${t('wave')} ${gameState.currentWave}`;
    
    // Обновляем время с начала волны
    if (gameState.waveStartTime > 0 && gameState.currentWave > 0) {
        const elapsed = Math.floor((Date.now() - gameState.waveStartTime) / 1000);
        const minutes = Math.floor(elapsed / 60);
        const seconds = elapsed % 60;
        waveTimeText.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    } else {
        waveTimeText.textContent = '00:00';
    }
}

// Quest system
function setQuestForWave(waveNumber, enemyCount) {
    gameState.waveEnemiesKilled = 0;
    gameState.waveEnemyCount = enemyCount;
    gameState.questTarget = enemyCount;
    gameState.questProgress = 0;
    
    // Простое задание - убить всех врагов
    gameState.currentQuest = {
        type: 'kill_all',
        target: enemyCount,
        description: t('questText')
    };
    
    updateQuestDisplay();
}

function updateQuestDisplay() {
    const questText = document.getElementById('questText');
    const questProgress = document.getElementById('questProgress');
    
    if (questText && questProgress) {
        if (gameState.currentQuest) {
            questText.textContent = gameState.currentQuest.description;
            questProgress.textContent = `${gameState.waveEnemiesKilled} / ${gameState.questTarget}`;
        } else {
            questText.textContent = t('questNoQuest');
            questProgress.textContent = '0 / 0';
        }
    }
}

function checkQuestCompletion() {
    if (!gameState.currentQuest) return false;
    
    if (gameState.currentQuest.type === 'kill_all') {
        if (gameState.waveEnemiesKilled >= gameState.questTarget) {
            // Задание выполнено - даем награду
            const reward = gameState.currentWave * 10 + 20; // Базовая награда + бонус за волну
            gameState.coins += reward;
            updateCoinDisplay();
            
            // Сбрасываем задание
            gameState.currentQuest = null;
            gameState.questProgress = 0;
            gameState.questTarget = 0;
            updateQuestDisplay();
            
            return true;
        }
    }
    return false;
}

// Weapon shop items data (магазин оружия)
const weaponShopItems = {
    pistol: { price: 150, nameKey: 'weaponPistol', descKey: 'weaponPistolDesc', damage: 35, range: 12, type: 'pistol', fireRate: 1.0 },
    rifle: { price: 120, nameKey: 'weaponRifle', descKey: 'weaponRifleDesc', damage: 45, range: 15, fireRate: 0.15, type: 'rifle' },
    shotgun: { price: 80, nameKey: 'weaponShotgun', descKey: 'weaponShotgunDesc', damage: 60, range: 8, spread: true, type: 'shotgun' },
    sniper: { price: 150, nameKey: 'weaponSniper', descKey: 'weaponSniperDesc', damage: 100, range: 20, fireRate: 0.5, type: 'sniper' }
};

// Функция для получения локализованного названия оружия
function getWeaponName(weapon) {
    return weapon.nameKey ? t(weapon.nameKey) : weapon.name;
}

// Функция для получения локализованного описания оружия
function getWeaponDesc(weapon) {
    return weapon.descKey ? t(weapon.descKey) : weapon.desc;
}

// Баффы для магазина
const buffShopItems = {
    shield: { price: 40, nameKey: 'buffShield', descKey: 'buffShieldDesc', duration: 30000, defense: 2, type: 'buff' },
    speedboost: { price: 30, nameKey: 'buffSpeedboost', descKey: 'buffSpeedboostDesc', duration: 20000, speed: 1.5, type: 'buff' },
    powerpotion: { price: 50, nameKey: 'buffPowerpotion', descKey: 'buffPowerpotionDesc', duration: 25000, damage: 1.5, type: 'buff' },
    critgem: { price: 60, nameKey: 'buffCritgem', descKey: 'buffCritgemDesc', duration: 30000, type: 'buff' },
    stimpack: { price: 70, nameKey: 'buffStimpack', descKey: 'buffStimpackDesc', duration: 30000, damage: 1.3, speed: 1.3, type: 'buff' },
    energybar: { price: 25, nameKey: 'buffEnergybar', descKey: 'buffEnergybarDesc', heal: 50, type: 'buff' }
};

// Функция для получения локализованного названия баффа
function getBuffName(buff) {
    return buff.nameKey ? t(buff.nameKey) : buff.name;
}

// Функция для получения локализованного описания баффа
function getBuffDesc(buff) {
    return buff.descKey ? t(buff.descKey) : buff.desc;
}

// Показать игровое уведомление (вне магазина)
function showGameNotification(message) {
    // Создаем временное уведомление на экране
    let notification = document.getElementById('gameNotification');
    
    if (!notification) {
        notification = document.createElement('div');
        notification.id = 'gameNotification';
        notification.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(0, 0, 0, 0.9);
            border: 3px solid #ffd700;
            padding: 20px 30px;
            font-size: 14px;
            color: #ffd700;
            text-shadow: 2px 2px 0 #000;
            z-index: 1000;
            pointer-events: none;
            font-family: 'Press Start 2P', cursive;
            text-align: center;
        `;
        document.body.appendChild(notification);
    }
    
    notification.textContent = message;
    notification.style.display = 'block';
    
    // Скрыть через 2 секунды
    setTimeout(() => {
        notification.style.display = 'none';
    }, 2000);
}

// Показать уведомление в магазине
function showShopNotification(message) {
    const shopModal = document.getElementById('shopModal');
    let notification = document.getElementById('shopNotification');
    
    if (!notification) {
        notification = document.createElement('div');
        notification.id = 'shopNotification';
        notification.className = 'shop-notification';
        const modalContent = shopModal.querySelector('.modal-content');
        modalContent.insertBefore(notification, modalContent.firstChild.nextSibling);
    }
    
    notification.textContent = message;
    notification.classList.remove('hidden');
    
    // Скрыть через 2 секунды
    setTimeout(() => {
        notification.classList.add('hidden');
    }, 2000);
}

// Buy weapon
function buyWeapon(weaponName) {
    const weapon = weaponShopItems[weaponName];
    if (!weapon) return;
    
    // Проверяем, есть ли уже такое оружие (по типу)
    if (weaponSystem.weapons.some(w => w.type === weapon.type)) {
        showShopNotification(t('weaponAlreadyBought'));
        return;
    }
    
    if (gameState.coins >= weapon.price) {
        gameState.coins -= weapon.price;
        
        // Добавляем оружие в инвентарь
        const weaponData = {
            type: weapon.type,
            name: getWeaponName(weapon),
            nameKey: weapon.nameKey, // Сохраняем ключ для локализации
            damage: weapon.damage,
            range: weapon.range || 10,
            fireRate: weapon.fireRate || 1
        };
        
        // Для автомата добавляем патроны (50 патронов, 1 обойма)
        if (weapon.type === 'rifle') {
            weaponData.ammo = 50;
            weaponData.maxAmmo = 50;
        }
        
        weaponSystem.weapons.push(weaponData);
        
        updateCoinDisplay();
        updateWeaponsUI();
        updateWeaponDisplay();
        showShopNotification(`${t('bought')}: ${getWeaponName(weapon)}!`);
    } else {
        // Показываем уведомление о нехватке денег
        const needed = weapon.price - gameState.coins;
        showShopNotification(`${t('notEnoughCoins')}: ${needed} 🪙`);
    }
}

// Buy buff
function buyBuff(buffName) {
    const buff = buffShopItems[buffName];
    if (!buff) return;
    
    if (gameState.coins >= buff.price) {
        gameState.coins -= buff.price;
        
        // Специальная обработка для energybar (лечение)
        if (buffName === 'energybar') {
            gameState.health = Math.min(gameState.maxHealth, gameState.health + (buff.heal || 50));
            updateHealthBar();
            showShopNotification(t('healthRestored'));
            updateCoinDisplay();
            return;
        }
        
        // Применяем бафф
        const buffData = {
            startTime: Date.now(),
            duration: buff.duration || 30000
        };
        
        if (buff.defense) buffData.defense = buff.defense;
        if (buff.speed) buffData.speed = buff.speed;
        if (buff.damage) buffData.damage = buff.damage;
        
        gameState.buffs[buffName] = buffData;
        
        updateCoinDisplay();
        updateBuffsDisplay();
        showShopNotification(`${t('bought')}: ${getBuffName(buff)}!`);
    } else {
        const needed = buff.price - gameState.coins;
        showShopNotification(`${t('notEnoughCoins')}: ${needed} 🪙`);
    }
}

// Update player stats based on buffs
function updatePlayerStats() {
    // This would modify player speed, damage, etc.
    // For now, we'll track it in gameState.buffs
}

// Update weapons UI
function updateWeaponsUI() {
    const weaponsUIContainer = document.getElementById('weaponsUI');
    if (!weaponsUIContainer) return;
    
    weaponsUIContainer.innerHTML = '';
    
    weaponSystem.weapons.forEach((weapon, index) => {
        const weaponItem = document.createElement('div');
        weaponItem.className = 'weapon-ui-item';
        if (index === weaponSystem.currentWeaponIndex) {
            weaponItem.classList.add('active');
        }
        weaponItem.innerHTML = `
            <span class="weapon-number">${index + 1}</span>
            <span class="weapon-name">${getWeaponName(weapon)}</span>
        `;
        weaponsUIContainer.appendChild(weaponItem);
    });
}

// Switch weapon
function switchWeapon(index) {
    if (index >= 0 && index < weaponSystem.weapons.length) {
        weaponSystem.currentWeaponIndex = index;
        updateWeaponsUI();
        updateWeaponDisplay();
    }
}

// Создание 3D модели оружия
function createWeapon3D(weaponType) {
    if (!scene || !camera) return null;
    
    // Удаляем старое оружие
    if (weapon3D) {
        camera.remove(weapon3D);
        weapon3D.traverse((child) => {
            if (child.geometry) child.geometry.dispose();
            if (child.material) child.material.dispose();
        });
        weapon3D = null;
    }
    
    const weaponGroup = new THREE.Group();
    
    // Материалы для оружия
    const woodMaterial = new THREE.MeshStandardMaterial({ color: 0x8b6f47, roughness: 0.8, metalness: 0.1 });
    const metalMaterial = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.3, metalness: 0.8 });
    const handMaterial = new THREE.MeshStandardMaterial({ color: 0xd4a574, roughness: 0.6 });
    
    if (weaponType === 'bat') {
        // Деревянная бита
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 8), handMaterial);
        handle.position.set(0, -0.15, -0.1);
        weaponGroup.add(handle);
        
        const club = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.6, 8), woodMaterial);
        club.position.set(0, 0.15, -0.1);
        weaponGroup.add(club);
        
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), woodMaterial);
        head.position.set(0, 0.45, -0.1);
        weaponGroup.add(head);
        
    } else if (weaponType === 'pistol') {
        // Пистолет
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.03), handMaterial);
        handle.position.set(0, -0.05, -0.1);
        weaponGroup.add(handle);
        
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.05, 0.04), metalMaterial);
        body.position.set(0.05, 0.02, -0.1);
        weaponGroup.add(body);
        
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 8), metalMaterial);
        barrel.rotation.z = Math.PI / 2;
        barrel.position.set(0.12, 0.02, -0.1);
        weaponGroup.add(barrel);
        
    } else if (weaponType === 'rifle') {
        // Автомат
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.15, 0.03), handMaterial);
        handle.position.set(0, -0.05, -0.1);
        weaponGroup.add(handle);
        
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.05), metalMaterial);
        body.position.set(0.15, 0.02, -0.1);
        weaponGroup.add(body);
        
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.25, 8), metalMaterial);
        barrel.rotation.z = Math.PI / 2;
        barrel.position.set(0.3, 0.02, -0.1);
        weaponGroup.add(barrel);
        
        const stock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.05), woodMaterial);
        stock.position.set(-0.08, 0.02, -0.1);
        weaponGroup.add(stock);
        
        const magazine = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.04), metalMaterial);
        magazine.position.set(0.15, -0.04, -0.1);
        weaponGroup.add(magazine);
        
    } else if (weaponType === 'shotgun') {
        // Дробовик
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.04), handMaterial);
        handle.position.set(0, -0.05, -0.1);
        weaponGroup.add(handle);
        
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.08, 0.06), metalMaterial);
        body.position.set(0.1, 0.02, -0.1);
        weaponGroup.add(body);
        
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.2, 8), metalMaterial);
        barrel.rotation.z = Math.PI / 2;
        barrel.position.set(0.22, 0.02, -0.1);
        weaponGroup.add(barrel);
        
    } else if (weaponType === 'sniper') {
        // Снайперка
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.03), handMaterial);
        handle.position.set(0, -0.05, -0.1);
        weaponGroup.add(handle);
        
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.04), metalMaterial);
        body.position.set(0.2, 0.02, -0.1);
        weaponGroup.add(body);
        
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.018, 0.4, 8), metalMaterial);
        barrel.rotation.z = Math.PI / 2;
        barrel.position.set(0.4, 0.02, -0.1);
        weaponGroup.add(barrel);
        
        // Прицел
        const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.1, 8), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.2, metalness: 0.9 }));
        scope.rotation.z = Math.PI / 2;
        scope.position.set(0.25, 0.08, -0.1);
        weaponGroup.add(scope);
        
        // Перекрестие прицела
        const crosshair = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.08, 4), new THREE.MeshBasicMaterial({ color: 0x00ffff }));
        crosshair.rotation.z = Math.PI / 2;
        crosshair.position.set(0.25, 0.08, -0.1);
        weaponGroup.add(crosshair);
    }
    
    // Позиционируем оружие перед камерой (viewmodel позиция)
    weaponGroup.position.set(0.3, -0.3, -0.5);
    weaponGroup.rotation.x = 0.1;
    weaponGroup.rotation.y = -0.2;
    
    camera.add(weaponGroup);
    weapon3D = weaponGroup;
    return weaponGroup;
}

// Update weapon display in hands
function updateWeaponDisplay() {
    const weaponContainer = document.getElementById('weaponContainer');
    if (!weaponContainer) return;
    
    const currentWeapon = getCurrentWeapon();
    
    // Скрываем HTML контейнер (3D оружие не нужен)
    weaponContainer.style.display = 'none';
    
    // Создаем 3D модель оружия
    createWeapon3D(currentWeapon.type);
    
    updateAmmoDisplay();
}

// Update ammo display
function updateAmmoDisplay() {
    const ammoDisplay = document.getElementById('ammoDisplay');
    if (!ammoDisplay) return;
    
    const currentWeapon = getCurrentWeapon();
    if (currentWeapon.ammo !== undefined) {
        ammoDisplay.textContent = currentWeapon.ammo;
    } else {
        ammoDisplay.textContent = '∞';
    }
}

// Update buffs display
function updateBuffsDisplay() {
    const buffsContainer = document.getElementById('buffs');
    buffsContainer.innerHTML = '';
    
    const buffNames = {
        shield: 'Щит Защиты',
        speedboost: 'Буст Скорости',
        powerpotion: 'Зелье Силы',
        critgem: 'Крит-Камень',
        energybar: 'Энерго-батончик',
        stimpack: 'Стимпак',
        weapon: 'Оружие'
    };
    
    Object.keys(gameState.buffs).forEach(buffName => {
        const buff = gameState.buffs[buffName];
        
        // Оружие показывается без времени (постоянное)
        if (buffName === 'weapon' && buff.name) {
            const buffElement = document.createElement('div');
            buffElement.className = 'buff-item';
            const weaponName = buff.nameKey ? t(buff.nameKey) : buff.name;
            buffElement.textContent = `${t('controlsShop')}: ${weaponName}`;
            buffsContainer.appendChild(buffElement);
            return;
        }
        
        // Остальные баффы с длительностью
        if (buff.duration && buff.startTime) {
            const elapsed = Date.now() - buff.startTime;
            const remaining = Math.max(0, Math.floor((buff.duration - elapsed) / 1000));
            
            if (remaining > 0) {
                const buffElement = document.createElement('div');
                buffElement.className = 'buff-item';
                const displayName = buffNames[buffName] || buffName.toUpperCase();
                buffElement.textContent = `${displayName}: ${remaining}s`;
                buffsContainer.appendChild(buffElement);
            } else {
                delete gameState.buffs[buffName];
            }
        }
    });
}

// Initialize weapon shop
let currentShopTab = 'weapons'; // 'weapons' or 'buffs'

function initWeaponShop() {
    const shopItemsContainer = document.getElementById('shopItems');
    if (!shopItemsContainer) return;
    
    // Tab buttons
    const tabWeapons = document.getElementById('shopTabWeapons');
    const tabBuffs = document.getElementById('shopTabBuffs');
    
    if (tabWeapons) {
        tabWeapons.addEventListener('click', () => {
            currentShopTab = 'weapons';
            updateShopDisplay();
        });
    }
    
    if (tabBuffs) {
        tabBuffs.addEventListener('click', () => {
            currentShopTab = 'buffs';
            updateShopDisplay();
        });
    }
    
    updateShopDisplay();
}

function updateShopDisplay() {
    const shopItemsContainer = document.getElementById('shopItems');
    if (!shopItemsContainer) return;
    
    // Update tab buttons
    const tabWeapons = document.getElementById('shopTabWeapons');
    const tabBuffs = document.getElementById('shopTabBuffs');
    
    if (tabWeapons && tabBuffs) {
        if (currentShopTab === 'weapons') {
            tabWeapons.classList.add('active');
            tabBuffs.classList.remove('active');
        } else {
            tabWeapons.classList.remove('active');
            tabBuffs.classList.add('active');
        }
    }
    
    shopItemsContainer.innerHTML = '';
    
    if (currentShopTab === 'weapons') {
        // Добавляем оружия
        Object.keys(weaponShopItems).forEach(weaponKey => {
            const weapon = weaponShopItems[weaponKey];
            const shopItem = document.createElement('div');
            shopItem.className = 'shop-item';
            shopItem.dataset.itemType = 'weapon';
            shopItem.dataset.itemName = weaponKey;
            shopItem.innerHTML = `
                <div class="item-name">${getWeaponName(weapon)}</div>
                <div class="item-desc">${getWeaponDesc(weapon)}</div>
                <div class="item-price">🪙 ${weapon.price}</div>
                <button class="buy-button pixel-button">${t('buyButton')}</button>
            `;
            shopItemsContainer.appendChild(shopItem);
        });
    } else {
        // Добавляем баффы
        Object.keys(buffShopItems).forEach(buffKey => {
            const buff = buffShopItems[buffKey];
            const shopItem = document.createElement('div');
            shopItem.className = 'shop-item';
            shopItem.dataset.itemType = 'buff';
            shopItem.dataset.itemName = buffKey;
            shopItem.innerHTML = `
                <div class="item-name">${getBuffName(buff)}</div>
                <div class="item-desc">${getBuffDesc(buff)}</div>
                <div class="item-price">🪙 ${buff.price}</div>
                <button class="buy-button pixel-button">${t('buyButton')}</button>
            `;
            shopItemsContainer.appendChild(shopItem);
        });
    }
    
    // Re-attach event listeners
    document.querySelectorAll('.buy-button').forEach(button => {
        button.addEventListener('click', (e) => {
            const shopItem = e.target.closest('.shop-item');
            const itemType = shopItem.dataset.itemType;
            const itemName = shopItem.dataset.itemName;
            
            if (itemType === 'weapon') {
                buyWeapon(itemName);
            } else if (itemType === 'buff') {
                buyBuff(itemName);
            }
        });
    });
}

// Update weapon animation (3D) - реалистичная анимация размаха с физикой удара
function updateWeaponAnimation() {
    if (!weapon3D) return;
    
    const currentWeapon = getCurrentWeapon();
    const now = Date.now();
    
    // Обработка отдачи для огнестрельного оружия
    if (weaponRecoil > 0) {
        weaponRecoil = Math.max(0, weaponRecoil - 0.15); // Быстро затухающая отдача
    }
    
    if (weaponSwingDuration > 0 && currentWeapon.type === 'bat') {
        // Анимация удара для биты
        const swingTime = 320; // Время анимации удара (мс)
        weaponSwingProgress = (now - weaponSwingDuration) / swingTime;
        const progress = Math.min(weaponSwingProgress, 1);
        
        // Реалистичная физика удара с тремя фазами:
        let easeProgress;
        if (progress < 0.3) {
            // ФАЗА 1: Замах назад (медленно, набираем инерцию)
            const t = progress / 0.3;
            easeProgress = Math.pow(t, 2) * 0.3;
        } else if (progress < 0.6) {
            // ФАЗА 2: Быстрый удар вперед (максимальная скорость)
            const t = (progress - 0.3) / 0.3;
            easeProgress = 0.3 + t * 0.6;
        } else {
            // ФАЗА 3: Отскок и возврат (замедление из-за удара)
            const t = (progress - 0.6) / 0.4;
            easeProgress = 0.9 + (1 - Math.pow(1 - t, 3)) * 0.1;
        }
        
        // Горизонтальный размах (справа налево при ударе)
        const swingAngle = (30 - (easeProgress * 120)) * (Math.PI / 180); // От +30 до -90 градусов
        
        // Вертикальный наклон (вверх при замахе, вниз при ударе)
        const tiltAngle = (10 - Math.sin(easeProgress * Math.PI) * 35) * (Math.PI / 180); // От +10 до -25 градусов
        
        // Вращение вокруг оси Z (закручивание при ударе)
        const twistAngle = Math.sin(easeProgress * Math.PI * 1.8) * 0.4; // В радианах
        
        // Смещение позиции при ударе (в единицах Three.js)
        const offsetX = Math.sin(easeProgress * Math.PI) * 0.15;
        const offsetY = -Math.sin(easeProgress * Math.PI * 0.6) * 0.1;
        const offsetZ = Math.sin(easeProgress * Math.PI) * -0.05;
        
        // Применяем transform к 3D оружию
        weapon3D.position.set(0.3 + offsetX, -0.3 + offsetY, -0.5 + offsetZ);
        weapon3D.rotation.set(0.1 + tiltAngle, -0.2 + swingAngle, twistAngle);
        
        if (progress >= 1) {
            weaponSwingDuration = 0;
        }
    } else {
        // Idle position (спокойная позиция с легким покачиванием)
        const time = now * 0.002;
        const idleBob = Math.sin(time) * 0.02;
        const idleSway = Math.sin(time * 0.7) * 0.01;
        const idleRot = Math.sin(time * 0.5) * 0.05;
        
        // Отдача для огнестрельного оружия
        const recoilOffset = weaponRecoil * 0.05;
        const recoilRot = weaponRecoil * 0.3;
        
        weapon3D.position.set(0.3 + idleSway - recoilOffset, -0.3 + idleBob, -0.5);
        weapon3D.rotation.set(0.1 + recoilRot, -0.2 + idleRot, 0);
    }
}

// Render enemy indicators (arrows pointing to enemies - ОТ ТЕЛА ИГРОКА К ВРАГУ)
// Render enemy UI (HP bars and damage numbers)
function renderEnemyUI() {
    if (!enemyUICtx || !enemyUICanvas) return;
    
    // Clear canvas
    enemyUICtx.clearRect(0, 0, enemyUICanvas.width, enemyUICanvas.height);
    
    // Стрелки удалены
    
    gameState.enemies.forEach(enemy => {
        // Project enemy position to screen
        const enemyPos = new THREE.Vector3(enemy.x, enemy.size * 1.5, enemy.y);
        const screenPos = enemyPos.project(camera);
        
        const x = (screenPos.x * 0.5 + 0.5) * enemyUICanvas.width;
        const y = (-screenPos.y * 0.5 + 0.5) * enemyUICanvas.height;
        
        // Only render if on screen
        if (x >= 0 && x <= enemyUICanvas.width && y >= 0 && y <= enemyUICanvas.height && screenPos.z < 1) {
            // Draw HP bar
            const barWidth = 60;
            const barHeight = 6;
            const barX = x - barWidth / 2;
            const barY = y - 40;
            
            // Background
            enemyUICtx.fillStyle = '#333';
            enemyUICtx.fillRect(barX - 1, barY - 1, barWidth + 2, barHeight + 2);
            
            // Health fill
            const healthPercent = enemy.health / enemy.maxHealth;
            enemyUICtx.fillStyle = healthPercent > 0.5 ? '#0f0' : healthPercent > 0.25 ? '#ff0' : '#f00';
            enemyUICtx.fillRect(barX, barY, barWidth * healthPercent, barHeight);
            
            // Border
            enemyUICtx.strokeStyle = '#fff';
            enemyUICtx.lineWidth = 1;
            enemyUICtx.strokeRect(barX, barY, barWidth, barHeight);
            
            // Draw damage numbers
            enemy.damageNumbers.forEach(dmg => {
                const dmgX = x + (Math.random() * 40 - 20);
                const dmgY = y - 30 - dmg.y * 100;
                const alpha = Math.max(0, 1 - (dmg.y / 2));
                
                enemyUICtx.save();
                enemyUICtx.globalAlpha = alpha;
                enemyUICtx.font = 'bold 20px Arial';
                enemyUICtx.fillStyle = '#ff0';
                enemyUICtx.strokeStyle = '#000';
                enemyUICtx.lineWidth = 3;
                enemyUICtx.strokeText('-' + dmg.damage, dmgX, dmgY);
                enemyUICtx.fillText('-' + dmg.damage, dmgX, dmgY);
                enemyUICtx.restore();
            });
        }
    });
}

// Проверка на наличие стены между двумя точками (raycast)
function hasWallBetween(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const steps = Math.ceil(dist * 10); // Проверяем каждые 0.1 единицы
    
    for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const checkX = x1 + dx * t;
        const checkY = y1 + dy * t;
        const gridX = Math.floor(checkX);
        const gridY = Math.floor(checkY);
        
        // Проверяем границы карты
        if (gridX < 0 || gridX >= mapWidth || gridY < 0 || gridY >= mapHeight) {
            return true; // Выход за границы - считаем стеной
        }
        
        // Проверяем, является ли клетка стеной или дверью
        if (map[gridY][gridX] === 1 || map[gridY][gridX] === 3) {
            return true; // Найдена стена или дверь
        }
    }
    return false; // Стены нет
}

// Shooting
function shoot() {
    const currentWeapon = getCurrentWeapon();
    const now = Date.now();
    
    // Для всех огнестрельных оружий - создаем пули
    if (currentWeapon.type !== 'bat') {
        // Проверяем задержку стрельбы (fireRate)
        const fireRateMs = (currentWeapon.fireRate || 1.0) * 1000;
        if (now - lastShot < fireRateMs) return;
        lastShot = now;
        
        // Определяем скорость и дальность пули в зависимости от оружия
        let bulletSpeed = 0.5;
        let bulletRange = currentWeapon.range || 15;
        
        if (currentWeapon.type === 'rifle') {
            bulletSpeed = 0.9; // Автомат стреляет быстрее (пули быстрее)
            bulletRange = currentWeapon.range || 15;
        } else if (currentWeapon.type === 'pistol') {
            bulletSpeed = 0.6;
            bulletRange = currentWeapon.range || 12;
        } else if (currentWeapon.type === 'shotgun') {
            bulletSpeed = 0.7;
            bulletRange = currentWeapon.range || 8;
            // Для дробовика можно создать несколько пуль (spread)
            if (currentWeapon.spread) {
                for (let i = 0; i < 5; i++) {
                    const spreadAngle = player.angle + (Math.random() - 0.5) * 0.3;
                    const bullet = new Bullet(
                        player.x,
                        player.y,
                        spreadAngle,
                        currentWeapon.damage,
                        bulletSpeed,
                        bulletRange
                    );
                    gameState.bullets.push(bullet);
                }
                weaponSwingDuration = Date.now();
                return;
            }
        } else if (currentWeapon.type === 'sniper') {
            bulletSpeed = 1.2; // Снайперка стреляет очень быстро
            bulletRange = currentWeapon.range || 20;
        }
        
        // Создаем пулю
        const bullet = new Bullet(
            player.x,
            player.y,
            player.angle,
            currentWeapon.damage,
            bulletSpeed,
            bulletRange
        );
        gameState.bullets.push(bullet);
        
        // Для автомата - уменьшаем патроны
        if (currentWeapon.type === 'rifle') {
            if (!currentWeapon.ammo || currentWeapon.ammo <= 0) {
                removeWeaponFromInventory('rifle');
                return;
            }
            currentWeapon.ammo--;
            updateAmmoDisplay();
            if (currentWeapon.ammo <= 0) {
                removeWeaponFromInventory('rifle');
            }
        }
        
        // Анимация выстрела (отдача для огнестрельного оружия)
        weaponRecoil = 1.0; // Максимальная отдача
        weaponSwingDuration = Date.now();
        return;
    }
    
    // Для дубинки - старая логика (raycast)
    if (now - lastShot < shotCooldown) return;
    lastShot = now;
    
    // Raycast to find enemy
    const rayDirection = new THREE.Vector3(
        Math.cos(player.angle),
        0,
        Math.sin(player.angle)
    );
    
    let hitEnemy = null;
    let minDist = Infinity;
    
    gameState.enemies.forEach(enemy => {
        const dx = enemy.x - player.x;
        const dy = enemy.y - player.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const angle = Math.atan2(dy, dx);
        const angleDiff = Math.abs(angle - player.angle);
        const normalizedDiff = Math.min(angleDiff, Math.PI * 2 - angleDiff);
        
        if (dist < 10 && normalizedDiff < 0.3) {
            // Проверяем, нет ли стены между игроком и врагом
            if (!hasWallBetween(player.x, player.y, enemy.x, enemy.y)) {
            if (dist < minDist) {
                minDist = dist;
                hitEnemy = enemy;
                }
            }
        }
    });
    
    // Start weapon swing animation
    weaponSwingDuration = Date.now();
    
    if (hitEnemy) {
        let damage = currentWeapon.damage;
        if (gameState.buffs.powerpotion) damage *= gameState.buffs.powerpotion.damage;
        if (gameState.buffs.critgem && Math.random() < 0.3) damage *= 2;
        if (gameState.buffs.stimpack) {
            damage *= gameState.buffs.stimpack.damage || 1;
        }
        
        if (hitEnemy.takeDamage(damage)) {
            gameState.enemies = gameState.enemies.filter(e => e !== hitEnemy);
            // Win condition: all 40 waves completed
            if (gameState.enemies.length === 0 && gameState.currentWave >= 40) {
                gameState.gameOver = true;
                
                // КРИТИЧЕСКИ ВАЖНО: Останавливаем gameLoop для оптимизации производительности
                if (gameLoopAnimationFrame !== null) {
                    cancelAnimationFrame(gameLoopAnimationFrame);
                    gameLoopAnimationFrame = null;
                }
                
                // Останавливаем все движения и анимации
                clearAllKeys();
                isMouseDown = false;
                
                const gameOverTitle = document.getElementById('gameOverTitle');
                gameOverTitle.textContent = 'ПОБЕДА!';
                gameOverTitle.style.color = '#00ff00';
                gameOverTitle.style.textShadow = '4px 4px 0 #000, 0 0 30px #00ff00';
                document.getElementById('gameOver').classList.remove('hidden');
                const playTime = startTime > 0 ? Math.floor((Date.now() - startTime) / 1000) : 0;
                document.getElementById('finalStats').textContent = 
                    `Убито врагов: ${enemiesKilled}\n` +
                    `Собрано монет: ${gameState.coins}\n` +
                    `Время игры: ${playTime}с`;
                // Unlock pointer on win
                if (document.pointerLockElement) {
                    document.exitPointerLock();
                }
                document.body.style.cursor = 'default';
            }
        }
        createParticles(hitEnemy.x, hitEnemy.y, hitEnemy.color);
    }
}

// Remove weapon from inventory when ammo runs out
function removeWeaponFromInventory(weaponType) {
    const weaponIndex = weaponSystem.weapons.findIndex(w => w.type === weaponType);
    if (weaponIndex === -1) return;
    
    // Удаляем оружие
    weaponSystem.weapons.splice(weaponIndex, 1);
    
    // Если удалили текущее оружие - переключаемся на первое
    if (weaponSystem.currentWeaponIndex >= weaponSystem.weapons.length) {
        weaponSystem.currentWeaponIndex = 0;
    }
    
    // Обновляем UI
    updateWeaponsUI();
    updateWeaponDisplay();
    updateAmmoDisplay();
}

// Player movement
function movePlayer() {
    if (!gameState.started || gameState.paused || gameState.gameOver) return;
    
    // Базовая скорость всегда постоянна
    let moveSpeed = player.speed;
    
    // Проверяем активные баффы (не истекшие)
    const now = Date.now();
    if (gameState.buffs.speedboost) {
        const buff = gameState.buffs.speedboost;
        if (buff.startTime && buff.duration && (now - buff.startTime) < buff.duration) {
            moveSpeed *= buff.speed;
        }
    }
    if (gameState.buffs.stimpack) {
        const buff = gameState.buffs.stimpack;
        if (buff.startTime && buff.duration && (now - buff.startTime) < buff.duration) {
            moveSpeed *= (buff.speed || 1);
        }
    }
    
    let newX = player.x;
    let newY = player.y;
    
    // Use code-based keys для надежности (KeyW, KeyA, KeyS, KeyD) + поддержка русской раскладки
    const keyW = activeKeys.has('keyw') || activeKeys.has('w') || activeKeys.has('ц') || 
                 keys['KeyW'] || keys['keyw'] || keys['w'] || keys['W'] || keys['ц'] || keys['Ц'];
    const keyS = activeKeys.has('keys') || activeKeys.has('s') || activeKeys.has('ы') || 
                 keys['KeyS'] || keys['keys'] || keys['s'] || keys['S'] || keys['ы'] || keys['Ы'];
    const keyA = activeKeys.has('keya') || activeKeys.has('a') || activeKeys.has('ф') || 
                 keys['KeyA'] || keys['keya'] || keys['a'] || keys['A'] || keys['ф'] || keys['Ф'];
    const keyD = activeKeys.has('keyd') || activeKeys.has('d') || activeKeys.has('в') || 
                 keys['KeyD'] || keys['keyd'] || keys['d'] || keys['D'] || keys['в'] || keys['В'];
    
    if (keyW) {
        newX += Math.cos(player.angle) * moveSpeed;
        newY += Math.sin(player.angle) * moveSpeed;
    }
    if (keyS) {
        newX -= Math.cos(player.angle) * moveSpeed;
        newY -= Math.sin(player.angle) * moveSpeed;
    }
    if (keyA) {
        newX += Math.cos(player.angle - Math.PI / 2) * moveSpeed;
        newY += Math.sin(player.angle - Math.PI / 2) * moveSpeed;
    }
    if (keyD) {
        newX += Math.cos(player.angle + Math.PI / 2) * moveSpeed;
        newY += Math.sin(player.angle + Math.PI / 2) * moveSpeed;
    }
    
    // Улучшенная коллизия с скольжением по стенам
    const playerRadius = 0.35; // Радиус игрока
    
    // Функция проверки коллизии в точке (включая столбы)
    function checkCollision(x, y) {
        const gridX = Math.floor(x);
        const gridY = Math.floor(y);
        if (gridX < 0 || gridX >= mapWidth || gridY < 0 || gridY >= mapHeight) {
            return true; // Выход за границы - стена
        }
        // Проверка столбов
        for (let pillar of pillars) {
            const dx = x - pillar.x;
            const dy = y - pillar.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < pillar.radius + playerRadius) {
                return true; // Коллизия со столбом
            }
        }
        return map[gridY][gridX] === 1; // Стена
    }
    
    // Проверяем новую позицию (добавлены диагональные точки для предотвращения застревания в углах столбов)
    const checkPoints = [
        { x: newX, y: newY },
        { x: newX + playerRadius, y: newY },
        { x: newX - playerRadius, y: newY },
        { x: newX, y: newY + playerRadius },
        { x: newX, y: newY - playerRadius },
        // Диагональные точки для предотвращения застревания в углах
        { x: newX + playerRadius * 0.707, y: newY + playerRadius * 0.707 },
        { x: newX - playerRadius * 0.707, y: newY + playerRadius * 0.707 },
        { x: newX + playerRadius * 0.707, y: newY - playerRadius * 0.707 },
        { x: newX - playerRadius * 0.707, y: newY - playerRadius * 0.707 }
    ];
    
    let canMove = true;
    for (let point of checkPoints) {
        if (checkCollision(point.x, point.y)) {
            canMove = false;
            break;
        }
    }
    
    if (canMove) {
        // Можем двигаться в новую позицию
            player.x = newX;
            player.y = newY;
    } else {
        // Не можем двигаться - пробуем скольжение по стенам
        // Пробуем движение только по X
        const testX = newX;
        const testY = player.y;
        let canMoveX = true;
        for (let point of checkPoints) {
            if (checkCollision(testX + (point.x - newX), testY + (point.y - newY))) {
                canMoveX = false;
                break;
            }
        }
        
        // Пробуем движение только по Y
        const testX2 = player.x;
        const testY2 = newY;
        let canMoveY = true;
        for (let point of checkPoints) {
            if (checkCollision(testX2 + (point.x - newX), testY2 + (point.y - newY))) {
                canMoveY = false;
                break;
            }
        }
        
        // Применяем скольжение
        if (canMoveX) {
            player.x = testX;
        }
        if (canMoveY) {
            player.y = testY2;
        }
    }
    
    // Update camera position and rotation
    // In Three.js: X is right, Y is up, Z is forward (camera looks at -Z)
    // Our map uses X and Y, so we map: map X -> Three.js X, map Y -> Three.js Z
    // Camera rotation: match minimap direction
    camera.position.set(player.x, 1.6, player.y);
    camera.rotation.y = -player.angle - Math.PI / 2;
    camera.rotation.x = -player.pitch;
}

// Check game over
function checkGameOver() {
    if (gameState.health <= 0) {
        gameState.gameOver = true;
        
        // КРИТИЧЕСКИ ВАЖНО: Останавливаем gameLoop для оптимизации производительности
        if (gameLoopAnimationFrame !== null) {
            cancelAnimationFrame(gameLoopAnimationFrame);
            gameLoopAnimationFrame = null;
        }
        
        // Останавливаем все движения и анимации
        clearAllKeys();
        isMouseDown = false;
        
        // После смерти все оружия пропадают, кроме дубинки
        weaponSystem.weapons = [{ type: 'bat', name: 'Дубинка', nameKey: 'weaponBat', damage: 25 }];
        weaponSystem.currentWeaponIndex = 0;
        updateWeaponsUI();
        updateWeaponDisplay();
        
        const gameOverTitle = document.getElementById('gameOverTitle');
        gameOverTitle.textContent = t('defeat');
        gameOverTitle.style.color = '#ff0000';
        gameOverTitle.style.textShadow = '4px 4px 0 #000, 0 0 30px #ff0000';
        
        document.getElementById('gameOver').classList.remove('hidden');
        const playTime = startTime > 0 ? Math.floor((Date.now() - startTime) / 1000) : 0;
        document.getElementById('finalStats').textContent = 
            `${t('statsEnemies')}: ${enemiesKilled}\n` +
            `${t('statsCoins')}: ${gameState.coins}\n` +
            `${t('statsTime')}: ${playTime}${currentLanguage === 'ru' ? 'с' : 's'}`;
        // Unlock pointer on game over
        if (document.pointerLockElement) {
            document.exitPointerLock();
        }
        document.body.style.cursor = 'default';
    }
}

// Reset game state
function resetGame() {
    // КРИТИЧЕСКИ ВАЖНО: Останавливаем старый gameLoop перед рестартом
    if (gameLoopAnimationFrame !== null) {
        cancelAnimationFrame(gameLoopAnimationFrame);
        gameLoopAnimationFrame = null;
    }
    
    // Clear enemies
    gameState.enemies.forEach(enemy => {
        if (scene && enemy.mesh) {
            scene.remove(enemy.mesh);
        }
    });
    gameState.enemies = [];
    
    // Clear coins
    coins.forEach(coin => {
        if (scene && coin.mesh) {
            scene.remove(coin.mesh);
        }
    });
    coins = [];
    
    // Reset game state
    gameState.started = false;
    gameState.paused = false;
    gameState.gameOver = false;
    gameState.health = 100;
    gameState.maxHealth = 100;
    gameState.coins = 0;
    gameState.buffs = {};
    gameState.shopOpen = false;
    gameState.currentWave = 0;
    gameState.nextWaveTime = 0;
    gameState.waveAnnouncementTime = 0;
    gameState.currentQuest = null;
    gameState.questProgress = 0;
    gameState.questTarget = 0;
    gameState.waveEnemiesKilled = 0;
    gameState.waveEnemyCount = 0;
    
    // Reset player
    player.x = 3.5;
    player.y = 3.5;
    player.angle = 0;
    player.pitch = 0;
    
    // Reset counters
    enemiesKilled = 0;
    startTime = 0;
    
    // Hide game over screen
    document.getElementById('gameOver').classList.add('hidden');
    
    // Unlock pointer
    if (document.pointerLockElement) {
        document.exitPointerLock();
    }
    document.body.style.cursor = 'default';
    
    // Respawn coins
    spawnCoins();
    
    // Update UI
    updateHealthBar();
    updateCoinDisplay();
    updateBuffsDisplay();
    updateQuestDisplay();
}

// Оптимизация: кеширование времени для редких обновлений
let lastMinimapUpdate = 0;
let lastEnemyUIUpdate = 0;
const MINIMAP_UPDATE_INTERVAL = 16; // Обновляем мини-карту каждые 16мс (60 FPS) для плавности
const ENEMY_UI_UPDATE_INTERVAL = 16; // Обновляем UI врагов каждые 16мс (60 FPS) для плавности

// Game loop - оптимизированная версия
let gameLoopAnimationFrame = null; // Храним ID для возможности отмены
function gameLoop() {
    // КРИТИЧЕСКИ ВАЖНО: Полностью останавливаем gameLoop при геймовере для оптимизации
    if (!gameState.started || gameState.gameOver) {
        // Отменяем следующий кадр анимации
        if (gameLoopAnimationFrame !== null) {
            cancelAnimationFrame(gameLoopAnimationFrame);
            gameLoopAnimationFrame = null;
        }
        return;
    }
    
    const now = Date.now();
    
    movePlayer();
    
    // Check for next wave
    if (gameState.currentWave === 0) {
        // First wave starts immediately
        gameState.currentWave = 1;
        spawnWave(1);
    } else if (gameState.currentWave < 40 && gameState.enemies.length === 0) {
        // All enemies killed - start next wave after 5 seconds
        if (gameState.nextWaveTime === 0) {
            gameState.nextWaveTime = now + 5000; // 5 seconds
        } else if (now >= gameState.nextWaveTime) {
            gameState.currentWave++;
            spawnWave(gameState.currentWave);
            gameState.nextWaveTime = 0; // Reset for next wave
        }
    }
    
    // Update enemies (всегда обновляем, но не если игра на паузе)
    // Оптимизация: фильтруем мертвых врагов и правильно удаляем их mesh
    if (!gameState.paused) {
        gameState.enemies = gameState.enemies.filter(enemy => {
            if (!enemy || !enemy.mesh) {
                // Враг уже удален, пропускаем
                return false;
            }
            enemy.update();
            enemy.updateDamageNumbers();
            return true;
        });
    } else {
        // При паузе только обновляем числа урона (анимация)
        gameState.enemies = gameState.enemies.filter(enemy => {
            if (!enemy || !enemy.mesh) {
                return false;
            }
            enemy.updateDamageNumbers();
            return true;
        });
    }
    
    // Update coins (всегда обновляем)
    coins.forEach(coin => coin.update());
    
    // Update bullets (всегда обновляем)
    gameState.bullets = gameState.bullets.filter(bullet => {
        if (!bullet.active) {
            bullet.destroy();
            return false;
        }
        bullet.update();
        return bullet.active;
    });
    
    // Update particles (оптимизированная система частиц)
    gameState.particles = gameState.particles.filter(particle => {
        if (particle.life <= 0) {
            if (scene && particle.mesh) {
                scene.remove(particle.mesh);
                if (particle.mesh.geometry) particle.mesh.geometry.dispose();
                if (particle.mesh.material) particle.mesh.material.dispose();
            }
            return false;
        }
        particle.mesh.position.add(new THREE.Vector3(particle.velocity.x, particle.velocity.y, particle.velocity.z));
        particle.mesh.material.opacity = particle.life / particle.maxLife;
        particle.velocity.y -= 0.01;
        particle.life--;
        return true;
    });
    
    // Update crystals animation (оптимизированная анимация кристаллов)
    if (gameState.crystals) {
        gameState.crystals.forEach(crystalData => {
            if (crystalData.mesh && crystalData.mesh.rotation) {
                crystalData.mesh.rotation.y += 0.01;
                crystalData.mesh.position.y = 0.15 + Math.sin(Date.now() * 0.005 + crystalData.baseX) * 0.05;
            }
        });
    }
    
    // Автоматическая стрельба для автомата (если зажата ЛКМ)
    if (isMouseDown && !gameState.shopOpen) {
        const currentWeapon = getCurrentWeapon();
        if (currentWeapon.type === 'rifle' && currentWeapon.ammo > 0) {
            shoot();
        }
    }
    
    // Update minimap (реже, для оптимизации)
    if (now - lastMinimapUpdate >= MINIMAP_UPDATE_INTERVAL) {
    updateMinimap();
        lastMinimapUpdate = now;
    }
    
    // Update enemy UI (реже, для оптимизации)
    if (now - lastEnemyUIUpdate >= ENEMY_UI_UPDATE_INTERVAL) {
        renderEnemyUI();
        lastEnemyUIUpdate = now;
    }
    
    // Update buffs (всегда обновляем, так как это UI)
    updateBuffsDisplay();
    
    // Update wave info display (всегда обновляем)
    updateWaveInfoDisplay();
    
    // Update weapon animation (всегда обновляем, критично для анимации)
    updateWeaponAnimation();
    
    // Проверка состояния клавиш (защита от залипания)
    verifyKeysState();
    
    // Render
    renderer.render(scene, camera);
    
    // Сохраняем ID для возможности отмены
    gameLoopAnimationFrame = requestAnimationFrame(gameLoop);
}

// Event listeners - улучшенная обработка клавиатуры с использованием e.code
document.addEventListener('keydown', (e) => {
    // Игнорируем ESC - он обрабатывается отдельным обработчиком с более высоким приоритетом
    if (e.key === 'Escape' || e.code === 'Escape' || e.keyCode === 27) {
        return; // Пропускаем ESC, чтобы не мешать обработчику паузы
    }
    
    // Игнорируем повторяющиеся события (когда клавиша зажата)
    if (e.repeat) return;
    
    const normalizedKey = getNormalizedKey(e.key);
    
    // Используем code для более надежной идентификации (KeyD, KeyW и т.д.)
    const keyCode = e.code || e.key;
    const keyLower = e.key.toLowerCase();
    const normalizedLower = normalizedKey.toLowerCase();
    const codeLower = keyCode.toLowerCase();
    
    // Обработка движения - используем code для надежности - ОБЯЗАТЕЛЬНО добавляем все варианты
    if (keyCode === 'KeyW' || keyCode === 'KeyA' || keyCode === 'KeyS' || keyCode === 'KeyD') {
        // Проверяем, не залипла ли клавиша (если она уже в activeKeys, но событие keyup не пришло)
        const now = Date.now();
        const lastUpdate = keyStateHistory.get(codeLower) || 0;
        // Если клавиша была нажата более 100мс назад и все еще в activeKeys, очищаем её
        if (activeKeys.has(codeLower) && now - lastUpdate > 100) {
            activeKeys.delete(codeLower);
            activeKeys.delete(keyLower);
            activeKeys.delete(normalizedLower);
            delete keys[keyCode];
            delete keys[codeLower];
            delete keys[keyLower];
            delete keys[normalizedLower];
        }
        
        keys[keyCode] = true;
        keys[codeLower] = true;
        keys[keyLower] = true;
        keys[normalizedLower] = true;
        activeKeys.add(codeLower);
        activeKeys.add(keyLower);
        activeKeys.add(normalizedLower);
        // Обновляем историю состояния клавиши
        keyStateHistory.set(codeLower, now);
        keyStateHistory.set(keyLower, now);
        // Также добавляем русские варианты
        const ruMap = { 'KeyW': 'ц', 'KeyA': 'ф', 'KeyS': 'ы', 'KeyD': 'в' };
        if (ruMap[keyCode]) {
            const ruKey = ruMap[keyCode];
            keys[ruKey] = true;
            keys[ruKey.toUpperCase()] = true;
            activeKeys.add(ruKey);
            activeKeys.add(ruKey.toLowerCase());
            keyStateHistory.set(ruKey, now);
        }
    } else {
        // Для остальных клавиш
        activeKeys.add(codeLower);
        activeKeys.add(keyLower);
        activeKeys.add(normalizedLower);
        keys[keyCode] = true;
        keys[e.key] = true;
        keys[normalizedKey] = true;
        keys[keyLower] = true;
        keys[normalizedLower] = true;
        keys[codeLower] = true;
    }
    
    // Обработка Shift для бега (все варианты) - обязательно добавляем все варианты
    if (e.key === 'Shift' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || 
        keyLower === 'shift' || codeLower === 'shiftleft' || codeLower === 'shiftright') {
        keys['Shift'] = true;
        keys['shift'] = true;
        keys['ShiftLeft'] = true;
        keys['ShiftRight'] = true;
        keys['shiftleft'] = true;
        keys['shiftright'] = true;
        activeKeys.add('shift');
        activeKeys.add('shiftleft');
        activeKeys.add('shiftright');
        activeKeys.add(codeLower);
        activeKeys.add(keyLower);
        activeKeys.add(normalizedLower);
        // Обновляем историю состояния Shift
        keyStateHistory.set('shift', Date.now());
        keyStateHistory.set(codeLower, Date.now());
    }
    
    // Предотвращаем стандартное поведение для игровых клавиш
    const gameKeyCodes = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight'];
    const gameKeys = ['w', 'a', 's', 'd', 'W', 'A', 'S', 'D', 'ц', 'ф', 'ы', 'в', 'Ц', 'Ф', 'Ы', 'В', 'Shift'];
    if (gameKeyCodes.includes(e.code) || gameKeys.includes(e.key) || gameKeys.includes(normalizedKey)) {
        e.preventDefault();
    }
    
    if (normalizedKey === 'e' || normalizedKey === 'E' || e.key === 'у' || e.key === 'У') {
        if (gameState.started && !gameState.gameOver) {
            toggleShop();
        }
        e.preventDefault();
    }
    
    if (normalizedKey === 'm' || normalizedKey === 'M' || e.key === 'ь' || e.key === 'Ь') {
        gameState.minimapVisible = !gameState.minimapVisible;
        document.getElementById('minimap').style.display = gameState.minimapVisible ? 'block' : 'none';
        e.preventDefault();
    }
    
    // Переключение оружия на цифрах 1-5
    if (e.key >= '1' && e.key <= '5') {
        const weaponIndex = parseInt(e.key) - 1;
        if (gameState.started && !gameState.gameOver && !gameState.paused && !gameState.shopOpen) {
            switchWeapon(weaponIndex);
        }
        e.preventDefault();
    }
}, { passive: false });

document.addEventListener('keyup', (e) => {
    const normalizedKey = getNormalizedKey(e.key);
    const keyCode = e.code || e.key;
    const keyLower = e.key.toLowerCase();
    const normalizedLower = normalizedKey.toLowerCase();
    const codeLower = keyCode.toLowerCase();
    
    // Обработка движения - используем code для надежности - АГРЕССИВНАЯ ОЧИСТКА ВСЕХ ВАРИАНТОВ
    if (keyCode === 'KeyW' || keyCode === 'KeyA' || keyCode === 'KeyS' || keyCode === 'KeyD') {
        // Удаляем все возможные варианты этой клавиши
        delete keys[keyCode];
        delete keys[codeLower];
        delete keys[keyLower];
        delete keys[normalizedLower];
        activeKeys.delete(codeLower);
        activeKeys.delete(keyLower);
        activeKeys.delete(normalizedLower);
        // Удаляем из истории состояния (если существует)
        if (typeof keyStateHistory !== 'undefined' && keyStateHistory) {
            keyStateHistory.delete(codeLower);
            keyStateHistory.delete(keyLower);
        }
        // Также очищаем русские варианты
        const ruMap = { 'KeyW': 'ц', 'KeyA': 'ф', 'KeyS': 'ы', 'KeyD': 'в' };
        if (ruMap[keyCode]) {
            const ruKey = ruMap[keyCode];
            delete keys[ruKey];
            delete keys[ruKey.toUpperCase()];
            activeKeys.delete(ruKey);
            activeKeys.delete(ruKey.toLowerCase());
            if (typeof keyStateHistory !== 'undefined' && keyStateHistory) {
                keyStateHistory.delete(ruKey);
            }
        }
    } else {
        // Для остальных клавиш
        activeKeys.delete(codeLower);
        activeKeys.delete(keyLower);
        activeKeys.delete(normalizedLower);
        delete keys[keyCode];
        delete keys[e.key];
        delete keys[normalizedKey];
        delete keys[keyLower];
        delete keys[normalizedLower];
        delete keys[codeLower];
    }
    
    // Обработка Shift для бега (все варианты) - АГРЕССИВНАЯ ОЧИСТКА ВСЕХ ВАРИАНТОВ
    if (e.key === 'Shift' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || 
        keyLower === 'shift' || codeLower === 'shiftleft' || codeLower === 'shiftright') {
        // Очищаем ВСЕ варианты Shift
        keys['Shift'] = false;
        keys['shift'] = false;
        keys['ShiftLeft'] = false;
        keys['ShiftRight'] = false;
        keys['shiftleft'] = false;
        keys['shiftright'] = false;
        activeKeys.delete('shift');
        activeKeys.delete('shiftleft');
        activeKeys.delete('shiftright');
        activeKeys.delete(codeLower);
        activeKeys.delete(keyLower);
        activeKeys.delete(normalizedLower);
        // Удаляем из истории состояния
        keyStateHistory.delete('shift');
        keyStateHistory.delete('shiftleft');
        keyStateHistory.delete('shiftright');
        keyStateHistory.delete(codeLower);
    }
    
    // Предотвращаем стандартное поведение для игровых клавиш
    const gameKeyCodes = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight'];
    const gameKeys = ['w', 'a', 's', 'd', 'W', 'A', 'S', 'D', 'ц', 'ф', 'ы', 'в', 'Ц', 'Ф', 'Ы', 'В', 'Shift'];
    if (gameKeyCodes.includes(e.code) || gameKeys.includes(e.key) || gameKeys.includes(normalizedKey)) {
        e.preventDefault();
    }
}, { passive: false });

// Функция для очистки всех клавиш (исправление залипания)
function clearAllKeys() {
    // Очищаем Set
    activeKeys.clear();
    // Очищаем объект - более агрессивная очистка
    for (let key in keys) {
        delete keys[key];
    }
    // Переинициализируем объект
    keys = {};
    // Очищаем все возможные варианты WASD и Shift
    const allGameKeys = [
        'KeyW', 'KeyA', 'KeyS', 'KeyD', 
        'keyw', 'keya', 'keys', 'keyd',
        'ShiftLeft', 'ShiftRight', 'shiftleft', 'shiftright',
        'w', 'a', 's', 'd', 'W', 'A', 'S', 'D', 
        'Shift', 'shift',
        'ц', 'ф', 'ы', 'в', 'Ц', 'Ф', 'Ы', 'В'
    ];
    allGameKeys.forEach(key => {
        keys[key] = false;
        activeKeys.delete(key.toLowerCase());
    });
}

// Очистка клавиш при потере фокуса окна (исправляет залипание)
window.addEventListener('blur', () => {
    clearAllKeys();
    // Ставим игру на паузу при потере фокуса
    if (gameState.started && !gameState.gameOver && !gameState.shopOpen) {
        pauseGame();
    }
});

// Очистка клавиш при потере фокуса документа
let wasPausedBeforeBlur = false;
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        clearAllKeys();
        // Запоминаем, была ли пауза до потери фокуса
        wasPausedBeforeBlur = gameState.paused;
        // Ставим игру на паузу при сворачивании/переключении вкладки
        if (gameState.started && !gameState.gameOver && !gameState.shopOpen) {
            pauseGame();
        }
    } else {
        clearAllKeys();
        // При возврате фокуса - снимаем паузу только если она была установлена автоматически
        if (gameState.started && !gameState.gameOver && !gameState.shopOpen && gameState.paused && !wasPausedBeforeBlur) {
            resumeGame();
        }
    }
});

// Дополнительная защита: периодическая проверка реального состояния клавиш
let lastKeyCheck = 0;
let lastPointerLockCheck = 0;
let keyStateHistory = new Map(); // История состояний клавиш для обнаружения залипания
function verifyKeysState() {
    const now = Date.now();
    // Проверяем каждые 30мс для более агрессивной проверки и очистки
    if (now - lastKeyCheck < 30) return;
    lastKeyCheck = now;
    
    // Если игра не активна, очищаем все клавиши
    if (!gameState.started || gameState.paused || gameState.gameOver || gameState.shopOpen) {
        if (activeKeys.size > 0) {
            clearAllKeys();
            keyStateHistory.clear();
        }
        return;
    }
    
    // Проверяем залипание клавиш: если клавиша в activeKeys, но не обновлялась долго, очищаем
    const movementKeys = ['keyw', 'keya', 'keys', 'keyd', 'shift', 'shiftleft', 'shiftright'];
    movementKeys.forEach(key => {
        if (activeKeys.has(key)) {
            const lastUpdate = keyStateHistory.get(key) || 0;
            // Если клавиша не обновлялась более 200мс, возможно она залипла
            if (now - lastUpdate > 200) {
                // Очищаем залипшую клавишу
                activeKeys.delete(key);
                keys[key] = false;
                const keyUpper = key.charAt(0).toUpperCase() + key.slice(1);
                keys[keyUpper] = false;
                keyStateHistory.delete(key);
            }
        }
    });
    
    // Проверяем pointer lock каждые 1000мс (реже, чтобы не тепать курсор)
    if (now - lastPointerLockCheck > 1000) {
        lastPointerLockCheck = now;
        const isLocked = document.pointerLockElement === document.body;
        if (!isLocked && pointerLocked) {
            // Потеряли lock - перезапрашиваем
            pointerLocked = false;
            if (gameState.started && !gameState.paused && !gameState.gameOver && !gameState.shopOpen) {
                document.body.requestPointerLock();
            }
        } else if (isLocked && !pointerLocked) {
            pointerLocked = true;
            document.body.style.cursor = 'none';
        }
    }
    
    // Проверяем, что pointer lock активен, иначе очищаем клавиши
    if (!pointerLocked && activeKeys.size > 0) {
        clearAllKeys();
        keyStateHistory.clear();
    }
}

// Очистка клавиш при потере pointer lock (оптимизировано для предотвращения тепания)
let pointerLockRequestTimeout = null;
document.addEventListener('pointerlockchange', () => {
    const isLocked = document.pointerLockElement === document.body;
    pointerLocked = isLocked;
    
    if (!isLocked) {
        clearAllKeys(); // Очищаем клавиши при потере pointer lock
        // Unlocked - show cursor (but only if not in gameplay)
        if (!gameState.started || gameState.gameOver || gameState.shopOpen || gameState.paused) {
            document.body.style.cursor = 'default';
        } else {
            // Автоматически перезапрашиваем pointer lock во время игры (с задержкой для предотвращения тепания)
            if (pointerLockRequestTimeout) {
                clearTimeout(pointerLockRequestTimeout);
            }
            pointerLockRequestTimeout = setTimeout(() => {
                if (!pointerLocked && gameState.started && !gameState.paused && !gameState.gameOver && !gameState.shopOpen) {
                    document.body.requestPointerLock();
                }
            }, 200); // Увеличена задержка для предотвращения тепания
        }
    } else {
        // Locked - hide cursor
        document.body.style.cursor = 'none';
        if (pointerLockRequestTimeout) {
            clearTimeout(pointerLockRequestTimeout);
            pointerLockRequestTimeout = null;
        }
    }
});

// Оптимизированная обработка движения мыши
let lastMouseUpdate = 0;
document.addEventListener('mousemove', (e) => {
    if (!gameState.started || gameState.paused || gameState.gameOver) return;
    if (gameState.shopOpen) return;
    if (!pointerLocked) return; // Только если pointer lock активен
    
    // Ограничиваем частоту обновления для плавности
    const now = performance.now();
    if (now - lastMouseUpdate < 8) return; // ~120 FPS для мыши
    lastMouseUpdate = now;
    
    // Используем только movementX/Y для движения (независимо от позиции курсора)
    const sensitivity = 0.002;
    if (e.movementX !== undefined && e.movementY !== undefined) {
    player.angle += e.movementX * sensitivity;
    
    // Vertical look (pitch)
    player.pitch += e.movementY * sensitivity;
    player.pitch = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, player.pitch)); // Limit to -60 to +60 degrees
    }
});

// Mouse down - для автоматической стрельбы автомата
document.addEventListener('mousedown', (e) => {
    if (!gameState.started || gameState.gameOver) return;
    if (gameState.shopOpen) return;
    if (e.target.tagName === 'BUTTON') return;
    if (e.button !== 0) return; // Только левая кнопка мыши
    
    isMouseDown = true;
    
    const currentWeapon = getCurrentWeapon();
    // Для автомата - автоматическая стрельба будет в gameLoop
    // Для остального оружия - одиночный выстрел
    if (currentWeapon.type !== 'rifle') {
        shoot();
    }
});

// Mouse up - останавливаем автоматическую стрельбу
document.addEventListener('mouseup', (e) => {
    if (e.button !== 0) return; // Только левая кнопка мыши
    isMouseDown = false;
});

// Click - для совместимости (одиночные выстрелы для не-автомата)
document.addEventListener('click', (e) => {
    if (!gameState.started || gameState.gameOver) return;
    if (gameState.shopOpen) return;
    if (e.target.tagName === 'BUTTON') return;
    
    const currentWeapon = getCurrentWeapon();
    // Для не-автомата - одиночный выстрел
    if (currentWeapon.type !== 'rifle') {
        shoot();
    }
});

// Pause/Resume functions
function pauseGame() {
    if (!gameState.started || gameState.gameOver || gameState.shopOpen) return;
    
    // Устанавливаем паузу ПЕРЕД показом меню
    gameState.paused = true;
    clearAllKeys();
    isMouseDown = false; // Сбрасываем зажатие мыши
    
    // Unlock pointer when paused (делаем это ПЕРЕД показом меню)
    if (document.pointerLockElement) {
        document.exitPointerLock();
    }
    document.body.style.cursor = 'default';
    
    // Показываем меню паузы - ВСЕГДА, даже если уже было показано
    const pauseScreen = document.getElementById('pauseScreen');
    if (pauseScreen) {
        // Сначала удаляем класс hidden
        pauseScreen.classList.remove('hidden');
        // Затем явно устанавливаем все стили для показа меню
        pauseScreen.style.setProperty('display', 'flex', 'important');
        pauseScreen.style.setProperty('visibility', 'visible', 'important');
        pauseScreen.style.setProperty('opacity', '1', 'important');
        pauseScreen.style.setProperty('pointer-events', 'auto', 'important');
        pauseScreen.style.setProperty('z-index', '1000', 'important');
        
        // Принудительно обновляем DOM для гарантии показа меню
        pauseScreen.offsetHeight; // Force reflow
    } else {
        console.error('pauseScreen element not found!');
    }
}

function resumeGame() {
    if (!gameState.started || gameState.gameOver || gameState.shopOpen) return;
    
    // Скрываем меню паузы
    const pauseScreen = document.getElementById('pauseScreen');
    if (pauseScreen) {
        pauseScreen.classList.add('hidden');
        // Явно скрываем меню
        pauseScreen.style.setProperty('display', 'none', 'important');
        pauseScreen.style.setProperty('visibility', 'hidden', 'important');
        pauseScreen.style.setProperty('opacity', '0', 'important');
        pauseScreen.style.setProperty('pointer-events', 'none', 'important');
    }
    
    // Снимаем паузу
    gameState.paused = false;
    clearAllKeys();
    isMouseDown = false; // Сбрасываем зажатие мыши
    
    // Lock pointer when resumed (с небольшой задержкой для надежности)
    document.body.style.cursor = 'none';
    setTimeout(() => {
        if (gameState.started && !gameState.gameOver && !gameState.shopOpen && !gameState.paused) {
            if (document.body.requestPointerLock) {
                document.body.requestPointerLock();
            }
        }
    }, 100);
}

// Shop functions
function toggleShop() {
    // Магазин открывается только в убежище
    if (!isPlayerInShelter()) {
        // Показываем сообщение, что нужно зайти в убежище
        showGameNotification(t('goToShelter'));
        return;
    }
    
    gameState.shopOpen = !gameState.shopOpen;
    const modal = document.getElementById('shopModal');
    if (gameState.shopOpen) {
        modal.classList.add('active');
        gameState.paused = true;
        clearAllKeys(); // Очищаем клавиши при открытии магазина
        isMouseDown = false; // Сбрасываем зажатие мыши
        // Unlock pointer when shop opens
        if (document.pointerLockElement) {
            document.exitPointerLock();
        }
        document.body.style.cursor = 'default';
    } else {
        modal.classList.remove('active');
        gameState.paused = false;
        clearAllKeys(); // Очищаем клавиши при закрытии магазина
        document.body.style.cursor = 'none';
        // Lock pointer when shop closes
        if (gameState.started && !gameState.gameOver) {
            document.body.requestPointerLock();
        }
        gameLoop();
    }
}

// Event listeners are attached in initWeaponShop

document.getElementById('closeShop').addEventListener('click', () => {
    toggleShop();
});

// Resume button
const resumeButton = document.getElementById('resumeButton');
if (resumeButton) {
    resumeButton.addEventListener('click', () => {
        resumeGame();
    });
}

// Restart from pause button
const restartFromPauseButton = document.getElementById('restartFromPauseButton');
if (restartFromPauseButton) {
    restartFromPauseButton.addEventListener('click', () => {
        // Сначала скрываем меню паузы явно
        const pauseScreen = document.getElementById('pauseScreen');
        if (pauseScreen) {
            pauseScreen.classList.add('hidden');
            // Явно скрываем меню через стили
            pauseScreen.style.setProperty('display', 'none', 'important');
            pauseScreen.style.setProperty('visibility', 'hidden', 'important');
            pauseScreen.style.setProperty('opacity', '0', 'important');
            pauseScreen.style.setProperty('pointer-events', 'none', 'important');
        }
        
        // Скрываем стартовый экран
        const startScreen = document.getElementById('startScreen');
        if (startScreen) {
            startScreen.classList.add('hidden');
            startScreen.style.setProperty('display', 'none', 'important');
        }
        
        // Сбрасываем игру
        resetGame();
        
        // Устанавливаем состояние игры
        gameState.started = true;
        gameState.paused = false;
        gameState.currentWave = 0;
        gameState.nextWaveTime = 0;
        startTime = Date.now();
        updateHealthBar();
        updateCoinDisplay();
        document.body.style.cursor = 'none';
        document.body.requestPointerLock();
        gameLoop();
    });
}

// Escape key handler уже зарегистрирован в начале файла (после gameState)

// Start game button - будет добавлен в window.addEventListener('load')

// Restart game
document.getElementById('restartButton').addEventListener('click', () => {
    resetGame();
    // Start game immediately
    document.getElementById('startScreen').classList.add('hidden');
    gameState.started = true;
    gameState.paused = false;
    gameState.currentWave = 0;
    gameState.nextWaveTime = 0;
    startTime = Date.now();
    updateHealthBar();
    updateCoinDisplay();
    document.body.style.cursor = 'none';
    document.body.requestPointerLock();
    gameLoop();
});

// Lock pointer for mouse look
let pointerLocked = false;

document.addEventListener('click', (e) => {
    // КРИТИЧЕСКИ ВАЖНО: Не запрашиваем pointer lock если игра на паузе или если клик по UI элементу
    const target = e.target;
    const isUIClick = target.closest('#pauseScreen') || 
                      target.closest('#startScreen') || 
                      target.closest('#gameOver') ||
                      target.closest('#shopModal') ||
                      target.closest('button') ||
                      target.closest('.modal');
    
    if (gameState.started && 
        !gameState.gameOver && 
        !gameState.shopOpen && 
        !gameState.paused && 
        !pointerLocked && 
        !isUIClick) {
        document.body.requestPointerLock();
    }
});


document.addEventListener('pointerlockerror', () => {
    console.log('Pointer lock failed');
    // Пытаемся перезапросить через небольшое время
    if (gameState.started && !gameState.paused && !gameState.gameOver && !gameState.shopOpen) {
        setTimeout(() => {
            document.body.requestPointerLock();
        }, 500);
    }
});

// Start game function
let gameStartAttempts = 0;
const MAX_START_ATTEMPTS = 50; // Максимум 5 секунд ожидания (50 * 100ms)

function startGame() {
    console.log('=== startGame() called! ===');
    gameStartAttempts++;
    
    // КРИТИЧЕСКИ ВАЖНО (п. 1.15): Скрываем меню СРАЗУ, до всех проверок
    // Это гарантирует, что меню не будет видно даже при быстром нажатии
    const startScreen = document.getElementById('startScreen');
    if (startScreen) {
        startScreen.style.display = 'none';
        startScreen.classList.add('hidden');
        startScreen.style.visibility = 'hidden';
        startScreen.style.opacity = '0';
        startScreen.style.pointerEvents = 'none';
        console.log('✅ Start screen hidden IMMEDIATELY (before all checks)');
    }
    
    try {
        // Проверяем, что THREE загружен и Three.js инициализирован
        if (typeof THREE === 'undefined') {
            alert('Ошибка: библиотека Three.js не загружена! Проверьте подключение к интернету или обновите страницу.');
            console.error('THREE is not defined! Check if Three.js script is loaded.');
            return;
        }
        
        if (typeof scene === 'undefined' || !scene) {
            if (gameStartAttempts < MAX_START_ATTEMPTS) {
                console.log(`Three.js scene not initialized yet! Waiting... (attempt ${gameStartAttempts})`);
                setTimeout(() => startGame(), 100);
                return;
            } else {
                console.error('Three.js initialization timeout! Attempting to initialize...');
                // Пытаемся инициализировать принудительно, если еще не инициализирован
                if (typeof initThreeJS === 'function' && typeof THREE !== 'undefined') {
                    try {
                        initThreeJS();
                    } catch (error) {
                        console.error('Failed to initialize Three.js:', error);
                        alert('Ошибка при инициализации игры: ' + error.message);
                        return;
                    }
                }
                // Если все равно не инициализирован, показываем ошибку
                if (typeof scene === 'undefined' || !scene) {
                    alert('Ошибка: не удалось инициализировать игру. Перезагрузите страницу.');
                    console.error('WARNING: Starting game without Three.js initialization!');
                    return;
                }
            }
        }
        
        gameStartAttempts = 0; // Сбрасываем счетчик при успешном запуске
        
        console.log('Setting game state...');
        gameState.started = true;
        gameState.paused = false;
        gameState.currentWave = 0;
        gameState.nextWaveTime = 0;
        startTime = Date.now();
        
        console.log('Updating UI...');
        if (typeof updateHealthBar === 'function') {
            updateHealthBar();
        } else {
            console.error('updateHealthBar not found!');
        }
        if (typeof updateCoinDisplay === 'function') {
            updateCoinDisplay();
        } else {
            console.error('updateCoinDisplay not found!');
        }
        
        document.body.style.cursor = 'none';
        console.log('Requesting pointer lock...');
        if (document.body.requestPointerLock) {
            document.body.requestPointerLock();
        }
        
        console.log('Starting game loop...');
        if (typeof gameLoop === 'function') {
            gameLoop();
            console.log('=== Game loop started! ===');
        } else {
            console.error('gameLoop is not defined yet!');
        }
        
        // Вызываем Game Ready API после успешного запуска игры (ОБЯЗАТЕЛЬНО для модерации - п. 1.19)
        // КРИТИЧЕСКИ ВАЖНО: вызываем СРАЗУ и с повторными попытками, даже если SDK еще загружается
        callGameReadyAPI();
    } catch (error) {
        console.error('ERROR in startGame:', error);
        console.error('Error stack:', error.stack);
        alert('Ошибка при запуске игры: ' + error.message);
    }
}

// Делегирование событий - работает даже если элемент еще не загружен
document.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'startButton') {
        console.log('Start button clicked via event delegation!');
        e.preventDefault();
        e.stopPropagation();
        startGame();
    }
});

// Инициализация SDK Яндекс Игр
let ysdk = null;
let currentLanguage = 'ru'; // По умолчанию русский (изменится после автоопределения через SDK)
let gameReadyCalled = false; // Флаг, чтобы не вызывать GameReady дважды

// Глобальная функция для вызова Game Ready API (п. 1.19)
// Вызывается при инициализации SDK и при startGame
window.callGameReadyAPI = function callGameReadyAPI() {
    // Если уже вызвали, не вызываем повторно (но можно переопределить через параметр)
    if (gameReadyCalled && arguments.length === 0) {
        console.log('GameReady API already called, skipping...');
        return;
    }
    
    // Сначала проверяем, доступен ли SDK
    if (ysdk && ysdk.game && typeof ysdk.game.gameReady === 'function') {
        try {
            ysdk.game.gameReady();
            gameReadyCalled = true;
            console.log('✅ Game Ready API called successfully');
            return true;
        } catch (error) {
            console.error('Error calling gameReady:', error);
        }
    }
    
    // Проверяем альтернативный способ через LoadingAPI
    if (ysdk && ysdk.features && ysdk.features.LoadingAPI && typeof ysdk.features.LoadingAPI.ready === 'function') {
        try {
            ysdk.features.LoadingAPI.ready();
            gameReadyCalled = true;
            console.log('✅ Game Ready API called via LoadingAPI.ready()');
            return true;
        } catch (error) {
            console.error('Error calling LoadingAPI.ready():', error);
        }
    }
    
    // Если SDK еще не загружен, ждем его инициализации
    // Используем агрессивную стратегию повторных попыток
    let retryCount = 0;
    const maxRetries = 100; // Увеличиваем до 100 попыток (10 секунд)
    const retryInterval = setInterval(() => {
        retryCount++;
        
        // Проверяем основной способ
        if (ysdk && ysdk.game && typeof ysdk.game.gameReady === 'function') {
            clearInterval(retryInterval);
            try {
                ysdk.game.gameReady();
                gameReadyCalled = true;
                console.log('✅ Game Ready API called (after wait, attempt ' + retryCount + ')');
                return true;
            } catch (error) {
                console.error('Error calling gameReady (after wait):', error);
            }
        }
        
        // Проверяем альтернативный способ через LoadingAPI
        if (ysdk && ysdk.features && ysdk.features.LoadingAPI && typeof ysdk.features.LoadingAPI.ready === 'function') {
            clearInterval(retryInterval);
            try {
                ysdk.features.LoadingAPI.ready();
                gameReadyCalled = true;
                console.log('✅ Game Ready API called via LoadingAPI.ready() (after wait, attempt ' + retryCount + ')');
                return true;
            } catch (error) {
                console.error('Error calling LoadingAPI.ready() (after wait):', error);
            }
        }
        
        // Если превысили лимит попыток
        if (retryCount >= maxRetries) {
            clearInterval(retryInterval);
            console.warn('⚠️ Game Ready API not called after ' + maxRetries + ' attempts. SDK may not be loaded.');
            // Пытаемся еще раз через YaGames напрямую, если доступен
            if (typeof YaGames !== 'undefined') {
                YaGames.init().then(ysdkInstance => {
                    if (ysdkInstance && ysdkInstance.game && typeof ysdkInstance.game.gameReady === 'function') {
                        try {
                            ysdkInstance.game.gameReady();
                            gameReadyCalled = true;
                            console.log('✅ Game Ready API called via direct YaGames.init()');
                        } catch (error) {
                            console.error('Error calling gameReady via direct init:', error);
                        }
                    }
                }).catch(err => {
                    console.error('Failed to initialize SDK for gameReady:', err);
                });
            }
        }
    }, 100); // Проверяем каждые 100мс
    
    return false;
};

// Локализация текстов
const translations = {
    ru: {
        title: 'БРЕЙНРОТ ДУМ',
        subtitle: 'Уничтожьте всех брейнротов!',
        startButton: 'НАЧАТЬ ИГРУ',
        pauseTitle: 'ПАУЗА',
        pauseSubtitle: 'Игра приостановлена',
        resumeButton: 'Продолжить',
        restartButton: 'Начать заново',
        questTitle: 'ЗАДАНИЕ',
        questText: 'Убейте всех врагов',
        questNoQuest: 'Нет задания',
        weaponAlreadyBought: 'Оружие уже куплено!',
        bought: 'Куплено',
        notEnoughCoins: 'Недостаточно монет! Нужно ещё',
        healthRestored: 'Здоровье восстановлено!',
        controlsTitle: 'УПРАВЛЕНИЕ',
        controlsMovement: 'Движение',
        controlsCamera: 'Поворот камеры',
        controlsAttack: 'Атака',
        controlsShop: 'Магазин',
        controlsMinimap: 'Мини-карта',
        shopTitle: 'МАГАЗИН',
        shopClose: 'Закрыть [У]',
        shopWeapons: 'ОРУЖИЕ',
        shopBuffs: 'БАФФЫ',
        shopButton: 'МАГАЗИН [У]',
        wave: 'ВОЛНА',
        victory: 'ПОБЕДА!',
        defeat: 'ПОРАЖЕНИЕ!',
        buyButton: 'Купить',
        statsEnemies: 'Убито врагов',
        statsCoins: 'Собрано монет',
        statsTime: 'Время игры',
        goToShelter: 'Зайдите в убежище, чтобы открыть магазин!',
        // Названия оружия
        weaponPistol: 'Пистолет',
        weaponPistolDesc: 'Базовая пушка',
        weaponRifle: 'Автомат',
        weaponRifleDesc: 'Быстрая стрельба',
        weaponShotgun: 'Дробовик',
        weaponShotgunDesc: 'Высокий урон вблизи',
        weaponSniper: 'Снайперка',
        weaponSniperDesc: 'Мощный дальний бой',
        weaponBat: 'Дубинка',
        // Названия баффов
        buffShield: 'Щит Защиты',
        buffShieldDesc: 'Уменьшает урон',
        buffSpeedboost: 'Буст Скорости',
        buffSpeedboostDesc: 'Увеличивает скорость',
        buffPowerpotion: 'Зелье Силы',
        buffPowerpotionDesc: 'Увеличивает урон',
        buffCritgem: 'Крит-Камень',
        buffCritgemDesc: 'Шанс критического урона',
        buffStimpack: 'Стимпак',
        buffStimpackDesc: 'Урон + Скорость',
        buffEnergybar: 'Энерго-батончик',
        buffEnergybarDesc: 'Восстанавливает здоровье'
    },
    en: {
        title: 'BRAINROT DOOM',
        subtitle: 'Destroy all brainrots!',
        startButton: 'START GAME',
        pauseTitle: 'PAUSED',
        pauseSubtitle: 'Game paused',
        resumeButton: 'Resume',
        restartButton: 'Restart',
        questTitle: 'QUEST',
        questText: 'Kill all enemies',
        questNoQuest: 'No quest',
        weaponAlreadyBought: 'Weapon already bought!',
        bought: 'Bought',
        notEnoughCoins: 'Not enough coins! Need',
        healthRestored: 'Health restored!',
        controlsTitle: 'CONTROLS',
        controlsMovement: 'Movement',
        controlsCamera: 'Camera rotation',
        controlsAttack: 'Attack',
        controlsShop: 'Shop',
        controlsMinimap: 'Minimap',
        shopTitle: 'SHOP',
        shopClose: 'Close [E]',
        shopWeapons: 'WEAPONS',
        shopBuffs: 'BUFFS',
        shopButton: 'SHOP [E]',
        wave: 'WAVE',
        victory: 'VICTORY!',
        defeat: 'DEFEAT!',
        buyButton: 'Buy',
        statsEnemies: 'Enemies killed',
        statsCoins: 'Coins collected',
        statsTime: 'Play time',
        goToShelter: 'Go to the shelter to open the shop!',
        // Weapon names
        weaponPistol: 'Pistol',
        weaponPistolDesc: 'Basic weapon',
        weaponRifle: 'Assault Rifle',
        weaponRifleDesc: 'Fast firing',
        weaponShotgun: 'Shotgun',
        weaponShotgunDesc: 'High damage at close range',
        weaponSniper: 'Sniper Rifle',
        weaponSniperDesc: 'Powerful long-range combat',
        weaponBat: 'Bat',
        // Buff names
        buffShield: 'Shield of Protection',
        buffShieldDesc: 'Reduces damage',
        buffSpeedboost: 'Speed Boost',
        buffSpeedboostDesc: 'Increases speed',
        buffPowerpotion: 'Power Potion',
        buffPowerpotionDesc: 'Increases damage',
        buffCritgem: 'Crit Gem',
        buffCritgemDesc: 'Critical damage chance',
        buffStimpack: 'Stimpack',
        buffStimpackDesc: 'Damage + Speed',
        buffEnergybar: 'Energy Bar',
        buffEnergybarDesc: 'Restores health'
    }
};

function t(key) {
    return translations[currentLanguage][key] || translations['ru'][key] || key;
}

// Глобальная функция для переключения языка (доступна из консоли сразу)
// Объявляем функцию сразу, чтобы она была доступна до загрузки страницы
window.updateLanguage = function updateLanguage(locale) {
    // Определяем язык из locale (например, 'ru', 'en', 'ru-RU', 'en-US')
    let lang = 'ru'; // По умолчанию русский
    if (locale) {
        // Поддерживаем форматы: 'ru', 'en', 'ru-RU', 'en-US', 'en_US' и т.д.
        const localeParts = locale.toString().split(/[-_]/);
        lang = localeParts[0].toLowerCase();
    }
    
    // Проверяем, что переменные определены
    if (typeof currentLanguage === 'undefined') {
        console.error('currentLanguage not defined yet. Game may not be fully loaded.');
        return;
    }
    
    currentLanguage = (lang === 'en' || lang === 'ru') ? lang : 'ru';
    console.log('Language set to:', currentLanguage, '(from locale:', locale, ')');
    
    // Обновляем тексты в интерфейсе
    const startScreen = document.getElementById('startScreen');
    if (startScreen) {
        const title = startScreen.querySelector('.title');
        if (title) title.textContent = t('title');
        const subtitle = startScreen.querySelector('.subtitle');
        if (subtitle) subtitle.textContent = t('subtitle');
        const startBtn = document.getElementById('startButton');
        if (startBtn) startBtn.textContent = t('startButton');
        
        // Обновляем инструкции управления
        const controlsInfo = startScreen.querySelector('.controls-info');
        if (controlsInfo) {
            const keys = currentLanguage === 'ru' ? ['ЦФЫВ', 'Мышь', 'ЛКМ', 'У', 'Ь'] : ['WASD', 'Mouse', 'LMB', 'E', 'M'];
            controlsInfo.innerHTML = `
                <p>${keys[0]} - ${t('controlsMovement')}</p>
                <p>${keys[1]} - ${t('controlsCamera')}</p>
                <p>${keys[2]} - ${t('controlsAttack')}</p>
                <p>${keys[3]} - ${t('controlsShop')}</p>
                <p>${keys[4]} - ${t('controlsMinimap')}</p>
            `;
        }
    }
    
    const pauseScreen = document.getElementById('pauseScreen');
    if (pauseScreen) {
        const pauseTitle = pauseScreen.querySelector('h1');
        if (pauseTitle) pauseTitle.textContent = t('pauseTitle');
        const pauseSubtitle = pauseScreen.querySelector('.subtitle');
        if (pauseSubtitle) pauseSubtitle.textContent = t('pauseSubtitle');
        const resumeBtn = document.getElementById('resumeButton');
        if (resumeBtn) resumeBtn.textContent = t('resumeButton');
        const restartPauseBtn = document.getElementById('restartFromPauseButton');
        if (restartPauseBtn) restartPauseBtn.textContent = t('restartButton');
    }
    
    const questPanel = document.getElementById('questPanel');
    if (questPanel) {
        const questTitle = questPanel.querySelector('.panel-title');
        if (questTitle) questTitle.textContent = t('questTitle');
        const questTextEl = document.getElementById('questText');
        if (questTextEl) questTextEl.textContent = t('questText');
    }
    
    const instructionsPanel = document.getElementById('instructionsPanel');
    if (instructionsPanel) {
        const controlsTitle = instructionsPanel.querySelector('.panel-title');
        if (controlsTitle) controlsTitle.textContent = t('controlsTitle');
        const instructionsContent = document.getElementById('instructionsContent');
        if (instructionsContent) {
            const keys = currentLanguage === 'ru' ? ['ЦФЫВ', 'Мышь', 'ЛКМ', 'У', 'Ь'] : ['WASD', 'Mouse', 'LMB', 'E', 'M'];
            instructionsContent.innerHTML = `
                <div class="instructions-list">
                    <div class="instruction-item"><span class="key">${keys[0]}</span> - ${t('controlsMovement')}</div>
                    <div class="instruction-item"><span class="key">${keys[1]}</span> - ${t('controlsCamera')}</div>
                    <div class="instruction-item"><span class="key">${keys[2]}</span> - ${t('controlsAttack')}</div>
                    <div class="instruction-item"><span class="key">${keys[3]}</span> - ${t('controlsShop')}</div>
                    <div class="instruction-item"><span class="key">${keys[4]}</span> - ${t('controlsMinimap')}</div>
                </div>
            `;
        }
    }
    
    const shopButton = document.getElementById('shopButton');
    if (shopButton) shopButton.textContent = t('shopButton');
    
    const shopModal = document.getElementById('shopModal');
    if (shopModal) {
        const shopTitle = shopModal.querySelector('h2');
        if (shopTitle) shopTitle.textContent = t('shopTitle');
        const closeShopBtn = document.getElementById('closeShop');
        if (closeShopBtn) closeShopBtn.textContent = t('shopClose');
        const weaponsTab = document.getElementById('shopTabWeapons');
        if (weaponsTab) weaponsTab.textContent = t('shopWeapons');
        const buffsTab = document.getElementById('shopTabBuffs');
        if (buffsTab) buffsTab.textContent = t('shopBuffs');
    }
    
    const restartButton = document.getElementById('restartButton');
    if (restartButton) restartButton.textContent = t('restartButton');
    
    // КРИТИЧЕСКИ ВАЖНО: Обновляем отображение волны (исправление для англ версии)
    if (typeof updateWaveInfoDisplay === 'function') {
        updateWaveInfoDisplay();
    } else {
        // Fallback: обновляем напрямую, если функция еще не определена
        const waveNumberText = document.getElementById('waveNumberText');
        if (waveNumberText) {
            waveNumberText.textContent = `${t('wave')} ${gameState.currentWave || 0}`;
        }
    }
    
    // Обновляем магазин, если он открыт
    if (typeof updateShopDisplay === 'function') {
        updateShopDisplay();
    }
    
    // Обновляем список оружия в UI
    if (typeof updateWeaponsUI === 'function') {
        updateWeaponsUI();
    }
    
    // Обновляем отображение баффов
    if (typeof updateBuffsDisplay === 'function') {
        updateBuffsDisplay();
    }
};

// Инициализация SDK Яндекс Игр (РАНЬШЕ, до загрузки страницы, если возможно)
// ВАЖНО: НЕ показываем интерфейс здесь, только инициализируем SDK
// Язык будет определен при событии 'load', чтобы гарантировать правильный язык для новой вкладки
(function initSDKEarly() {
    if (typeof YaGames !== 'undefined') {
        YaGames
            .init()
            .then(ysdkInstance => {
                console.log('Yandex SDK initialized (early)');
                ysdk = ysdkInstance;
                window.ysdk = ysdk;
                
                // КРИТИЧЕСКИ ВАЖНО (п. 1.19): Вызываем GameReady API сразу при инициализации SDK
                // Это гарантирует, что API будет вызван даже если игра запускается сразу после загрузки
                if (typeof window.callGameReadyAPI === 'function') {
                    window.callGameReadyAPI();
                }
                
                // НЕ определяем язык здесь - это будет сделано при событии 'load'
                // чтобы гарантировать правильный язык для новой вкладки
            })
            .catch(error => {
                console.warn('SDK Яндекс Игр не загружен (возможно, запуск вне платформы):', error);
            });
    } else {
        // SDK еще не загружен, попробуем инициализировать позже
        console.log('YaGames not found yet, will try again on page load');
    }
})();

// КРИТИЧЕСКИ ВАЖНО: Показываем меню сразу, до загрузки SDK
// Это гарантирует, что меню будет видно даже если SDK не загрузится
(function showStartScreenEarly() {
    function showStartScreenImmediately() {
        const startScreen = document.getElementById('startScreen');
        if (!startScreen) {
            // Элемент еще не загружен, попробуем позже
            return;
        }
        
        // Проверяем, запущена ли игра (если gameState еще не определен, считаем что не запущена)
        const isGameStarted = typeof gameState !== 'undefined' && gameState.started;
        if (isGameStarted) {
            return; // Игра уже запущена, не показываем меню
        }
        
        // Показываем меню принудительно
        startScreen.style.setProperty('display', 'flex', 'important');
        startScreen.style.setProperty('visibility', 'visible', 'important');
        startScreen.style.setProperty('opacity', '1', 'important');
        startScreen.style.setProperty('pointer-events', 'auto', 'important');
        startScreen.classList.remove('hidden');
        console.log('✅ Start screen shown early (before load event)');
        
        // Обновляем язык, если функции доступны
        if (typeof currentLanguage !== 'undefined' && typeof updateLanguage === 'function') {
            try {
                updateLanguage(currentLanguage);
            } catch (e) {
                console.warn('Could not update language early:', e);
            }
        }
    }
    
    // Пытаемся показать меню сразу
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            showStartScreenImmediately();
            // Дополнительные попытки
            setTimeout(showStartScreenImmediately, 50);
            setTimeout(showStartScreenImmediately, 100);
        });
    } else if (document.readyState === 'interactive' || document.readyState === 'complete') {
        // DOM уже загружен
        showStartScreenImmediately();
        setTimeout(showStartScreenImmediately, 50);
        setTimeout(showStartScreenImmediately, 100);
    }
    
    // Дополнительные проверки через разные интервалы
    [200, 500, 1000].forEach(delay => {
        setTimeout(showStartScreenImmediately, delay);
    });
})();

// Initialize
window.addEventListener('load', () => {
    // Функция для определения языка из SDK
    function detectLanguageFromSDK(ysdkInstance) {
        try {
            let detectedLocale = null;
            // ОСНОВНОЙ МЕТОД: используем ysdk.environment.i18n.lang (формат ISO 639-1)
            if (ysdkInstance.environment && ysdkInstance.environment.i18n && ysdkInstance.environment.i18n.lang) {
                detectedLocale = ysdkInstance.environment.i18n.lang;
                console.log('✅ Detected locale via ysdk.environment.i18n.lang:', detectedLocale);
            } else {
                console.warn('ysdk.environment.i18n.lang not available, trying fallback methods...');
                // Fallback методы (не должны использоваться, но на всякий случай)
                if (ysdkInstance.i18n && typeof ysdkInstance.i18n.getLang === 'function') {
                    detectedLocale = ysdkInstance.i18n.getLang();
                    console.log('Detected locale via ysdk.i18n.getLang():', detectedLocale);
                } else if (typeof ysdkInstance.getLocale === 'function') {
                    detectedLocale = ysdkInstance.getLocale();
                    console.log('Detected locale via ysdk.getLocale():', detectedLocale);
                }
            }
            
            if (detectedLocale) {
                updateLanguage(detectedLocale);
                return true;
            }
        } catch (error) {
            console.error('Error detecting locale from SDK:', error);
        }
        return false;
    }
    
    // Функция для определения и применения языка
    function detectAndApplyLanguage() {
        // Повторная попытка инициализации SDK, если еще не инициализирован
        if (!ysdk && typeof YaGames !== 'undefined') {
            YaGames
                .init()
                .then(ysdkInstance => {
                    console.log('Yandex SDK initialized (on load)');
                    ysdk = ysdkInstance;
                    window.ysdk = ysdk;
                    
                    // КРИТИЧЕСКИ ВАЖНО (п. 1.19): Вызываем GameReady API сразу при инициализации SDK
                    if (typeof window.callGameReadyAPI === 'function') {
                        window.callGameReadyAPI();
                    }
                    
                    // Автоопределение языка через SDK (КРИТИЧЕСКИ ВАЖНО ДЛЯ МОДЕРАЦИИ - п. 2.14)
                    if (!detectLanguageFromSDK(ysdkInstance)) {
                        // Fallback: определяем язык из браузера
                        const browserLang = navigator.language || navigator.userLanguage;
                        console.log('Using browser language as fallback (on load):', browserLang);
                        updateLanguage(browserLang);
                    }
                    // Показываем интерфейс только после определения языка
                    showStartScreen();
                })
                .catch(error => {
                    console.warn('SDK Яндекс Игр не загружен:', error);
                    // Fallback: определяем язык из браузера
                    const browserLang = navigator.language || navigator.userLanguage;
                    updateLanguage(browserLang);
                    showStartScreen();
                });
        } else if (ysdk) {
            // SDK уже инициализирован (например, при открытии новой вкладки с другим языком)
            // ВАЖНО: переопределяем язык заново, так как он мог измениться
            console.log('SDK already initialized, re-detecting language for new tab...');
            console.log('Current language before detection:', currentLanguage);
            console.log('SDK environment.i18n.lang:', ysdk.environment?.i18n?.lang);
            if (!detectLanguageFromSDK(ysdk)) {
                // Fallback: определяем язык из браузера
                const browserLang = navigator.language || navigator.userLanguage;
                console.log('Using browser language as fallback (SDK already init):', browserLang);
                updateLanguage(browserLang);
            }
            console.log('Language after detection:', currentLanguage);
            // КРИТИЧЕСКИ ВАЖНО: Обновляем все тексты перед показом экрана
            updateLanguage(ysdk.environment?.i18n?.lang || currentLanguage);
            showStartScreen();
        } else if (!ysdk) {
            console.warn('YaGames не найден - игра запущена локально или вне платформы Яндекс Игр');
            // Fallback: определяем язык из браузера
            const browserLang = navigator.language || navigator.userLanguage;
            updateLanguage(browserLang);
            showStartScreen();
        }
    }
    
    // Вызываем определение языка
    detectAndApplyLanguage();
    
    // АГРЕССИВНАЯ проверка языка - проверяем каждые 50мс в течение 5 секунд
    // Это критически важно для новой вкладки с другим языком
    let checkCount = 0;
    const maxChecks = 100; // Проверяем 5 секунд (100 * 50ms)
    const checkInterval = setInterval(() => {
        checkCount++;
        if (ysdk && ysdk.environment && ysdk.environment.i18n && ysdk.environment.i18n.lang) {
            const currentDetectedLang = ysdk.environment.i18n.lang;
            const langCode = currentDetectedLang.toLowerCase().split('-')[0];
            const expectedLang = (langCode === 'en' || langCode === 'ru') ? langCode : 'ru';
            
            if (currentLanguage !== expectedLang) {
                console.log('🔄 Language mismatch detected! Current:', currentLanguage, 'Expected:', expectedLang, '(from SDK:', currentDetectedLang + ')');
                updateLanguage(currentDetectedLang);
                // КРИТИЧЕСКИ ВАЖНО: Обновляем все тексты еще раз после изменения языка
                updateLanguage(currentDetectedLang);
                showStartScreen();
                clearInterval(checkInterval);
            } else if (checkCount === 1) {
                // Первая проверка - убеждаемся что язык правильный
                console.log('✅ Language check passed on first attempt:', currentLanguage, '==', expectedLang);
                // КРИТИЧЕСКИ ВАЖНО: Обновляем все тексты даже если язык совпадает (на случай если тексты не обновились)
                updateLanguage(currentDetectedLang);
                clearInterval(checkInterval);
            }
        } else if (checkCount >= maxChecks) {
            clearInterval(checkInterval);
            console.log('⚠️ Language check timeout after', maxChecks, 'attempts. SDK may not be loaded.');
        }
    }, 50); // Проверяем каждые 50мс для более быстрого обнаружения
    
    // Дополнительные проверки через разные интервалы
    [100, 200, 500, 1000, 2000].forEach(delay => {
        setTimeout(() => {
            if (ysdk && ysdk.environment && ysdk.environment.i18n && ysdk.environment.i18n.lang) {
                const currentDetectedLang = ysdk.environment.i18n.lang;
                const langCode = currentDetectedLang.toLowerCase().split('-')[0];
                const expectedLang = (langCode === 'en' || langCode === 'ru') ? langCode : 'ru';
                if (currentLanguage !== expectedLang) {
                    console.log('🔄 Delayed language check (' + delay + 'ms): Current:', currentLanguage, 'Expected:', expectedLang);
                    updateLanguage(currentDetectedLang);
                    // КРИТИЧЕСКИ ВАЖНО: Обновляем все тексты еще раз после изменения языка
                    updateLanguage(currentDetectedLang);
                    showStartScreen();
                }
            }
        }, delay);
    });
    
    // Функция для показа стартового экрана (только после определения языка)
    function showStartScreen() {
        const startScreen = document.getElementById('startScreen');
        if (startScreen) {
            // Убеждаемся, что все тексты обновлены перед показом
            updateLanguage(currentLanguage);
            // Показываем только если игра еще не началась (п. 1.15)
            if (!gameState.started) {
                // Принудительно показываем меню, переопределяя все стили
                startScreen.style.setProperty('display', 'flex', 'important');
                startScreen.style.setProperty('visibility', 'visible', 'important');
                startScreen.style.setProperty('opacity', '1', 'important');
                startScreen.style.setProperty('pointer-events', 'auto', 'important');
                startScreen.classList.remove('hidden');
                console.log('✅ Start screen shown after language detection (language:', currentLanguage + ')');
            } else {
                console.log('⚠️ Start screen not shown - game already started');
            }
        } else {
            console.error('❌ startScreen element not found!');
        }
    }
    
    // Экспортируем функцию для глобального доступа (для отладки)
    window.showStartScreen = showStartScreen;
    
    // КРИТИЧЕСКИ ВАЖНО: Показываем меню сразу при загрузке, если игра не запущена
    // Это гарантирует, что меню будет видно даже если SDK не загрузится
    function ensureStartScreenShown() {
        const startScreen = document.getElementById('startScreen');
        if (startScreen && !gameState.started) {
            // Принудительно показываем меню, переопределяя все стили
            const computedStyle = window.getComputedStyle(startScreen);
            if (computedStyle.display === 'none' || 
                startScreen.classList.contains('hidden') ||
                startScreen.style.display === 'none') {
                console.log('⚠️ Start screen was hidden, showing it as fallback...');
                updateLanguage(currentLanguage);
                // Принудительно показываем через inline стили с !important
                startScreen.style.setProperty('display', 'flex', 'important');
                startScreen.style.setProperty('visibility', 'visible', 'important');
                startScreen.style.setProperty('opacity', '1', 'important');
                startScreen.style.setProperty('pointer-events', 'auto', 'important');
                startScreen.classList.remove('hidden');
                console.log('✅ Start screen forced to show');
            }
        }
    }
    
    // Показываем меню сразу, не дожидаясь SDK
    function showStartScreenImmediately() {
        const startScreen = document.getElementById('startScreen');
        if (startScreen && !gameState.started) {
            updateLanguage(currentLanguage);
            startScreen.style.setProperty('display', 'flex', 'important');
            startScreen.style.setProperty('visibility', 'visible', 'important');
            startScreen.style.setProperty('opacity', '1', 'important');
            startScreen.style.setProperty('pointer-events', 'auto', 'important');
            startScreen.classList.remove('hidden');
            console.log('✅ Start screen shown immediately (before SDK)');
        }
    }
    
    // Показываем меню сразу при загрузке страницы
    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => {
                showStartScreenImmediately();
                setTimeout(ensureStartScreenShown, 50);
                setTimeout(ensureStartScreenShown, 100);
            });
        } else {
            // DOM уже загружен
            showStartScreenImmediately();
            setTimeout(ensureStartScreenShown, 50);
            setTimeout(ensureStartScreenShown, 100);
        }
    }
    
    // Дополнительные проверки через разные интервалы
    [200, 500, 1000, 2000].forEach(delay => {
        setTimeout(ensureStartScreenShown, delay);
    });
    
    // Инициализация Three.js ДО всего остального (с проверкой загрузки)
    function tryInitThreeJS() {
        if (typeof THREE === 'undefined') {
            console.log('Three.js not loaded yet, waiting...');
            setTimeout(tryInitThreeJS, 50);
            return;
        }
        console.log('Three.js loaded! Initializing...');
        try {
            initThreeJS();
            console.log('✅ Three.js initialized successfully');
        } catch (error) {
            console.error('❌ Error initializing Three.js:', error);
            // Показываем меню даже если Three.js не инициализировался
            setTimeout(ensureStartScreenShown, 100);
        }
    }
    
    tryInitThreeJS();
    
    // Предотвращение выделения текста и контекстного меню (глобально на всей странице)
    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
        return false;
    }
    
    // Блокируем выделение текста
    document.addEventListener('selectstart', preventDefaults);
    document.addEventListener('select', preventDefaults);
    
    // Блокируем контекстное меню везде
    document.addEventListener('contextmenu', preventDefaults);
    document.body.addEventListener('contextmenu', preventDefaults);
    
    // Блокируем перетаскивание
    document.addEventListener('dragstart', preventDefaults);
    document.addEventListener('drag', preventDefaults);
    
    // Блокируем выделение через Ctrl+A и другие комбинации
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey && (e.key === 'a' || e.key === 'A' || e.key === 'c' || e.key === 'C')) {
            e.preventDefault();
            return false;
        }
    });
    
    // Блокируем выделение на canvas
    const gameCanvas = document.getElementById('gameCanvas');
    if (gameCanvas) {
        gameCanvas.addEventListener('contextmenu', preventDefaults);
        gameCanvas.addEventListener('selectstart', preventDefaults);
    }
    
    // Блокируем выделение на всех UI элементах
    const uiContainer = document.getElementById('ui');
    if (uiContainer) {
        uiContainer.addEventListener('contextmenu', preventDefaults);
        uiContainer.addEventListener('selectstart', preventDefaults);
    }
    
    // Initialize enemy UI canvas
    enemyUICanvas = document.getElementById('enemyUICanvas');
    if (enemyUICanvas) {
        enemyUICtx = enemyUICanvas.getContext('2d');
        enemyUICanvas.width = window.innerWidth;
        enemyUICanvas.height = window.innerHeight;
    }
    
    // Добавляем обработчик через addEventListener
    const startButton = document.getElementById('startButton');
    if (startButton) {
        console.log('Start button found, adding event listener');
        startButton.addEventListener('click', (e) => {
            console.log('Start button clicked via addEventListener!');
            e.preventDefault();
            e.stopPropagation();
            startGame();
        });
        // Также пробуем через mousedown
        startButton.addEventListener('mousedown', (e) => {
            console.log('Start button mousedown!');
        });
    } else {
        console.error('Start button not found in DOM!');
    }
    
    // initThreeJS() уже вызван выше
    initWeaponShop();
    updateWeaponsUI();
    updateWeaponDisplay();
    updateMinimap();
    
    
    // Handle window resize
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        // Обновляем размер canvas для enemy UI
        if (enemyUICanvas) {
            enemyUICanvas.width = window.innerWidth;
            enemyUICanvas.height = window.innerHeight;
        }
    });
});

// Periodic minimap update removed - теперь обновляется в gameLoop для оптимизации
