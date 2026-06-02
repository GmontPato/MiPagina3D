const PRODUCT_SERVICE = 'http://localhost:8081';
const ORDER_SERVICE = 'http://localhost:8082';

let productos = [];
let productoSeleccionado = null;

async function cargarProductos() {
    const container = document.getElementById('productos-container');
    container.innerHTML = '<div class="badge-cargando"><div class="spinner"></div><br>Cargando productos...</div>';

    try {
        const res = await fetch(`${PRODUCT_SERVICE}/api/products`);
        if (!res.ok) throw new Error('Error al cargar productos');

        productos = await res.json();
        mostrarProductos(productos);
    } catch (err) {
        // Fallback for GitHub Pages demonstration
        productos = [
            { id: 1, name: "Laptop Gamer X", category: "Laptops", price: 1200, stock: 15, imageUrl: "https://images.unsplash.com/photo-1593642632823-8f785ba67e45?w=400", description: "Potente laptop para juegos." },
            { id: 2, name: "Smartphone Y", category: "Smartphones", price: 800, stock: 30, imageUrl: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400", description: "Último modelo de smartphone." },
            { id: 3, name: "Auriculares Z", category: "Accesorios", price: 150, stock: 50, imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400", description: "Auriculares con cancelación de ruido." }
        ];
        mostrarProductos(productos);
    }
}

async function sembrarProductos() {
    const container = document.getElementById('productos-container');
    container.innerHTML = '<div class="badge-cargando"><div class="spinner"></div><br>Creando productos...</div>';

    try {
        const res = await fetch(`${PRODUCT_SERVICE}/api/products/seed`, { method: 'POST' });
        if (!res.ok) throw new Error('Error al crear productos');

        productos = await res.json();
        mostrarProductos(productos);
        mostrarToast('Productos de ejemplo creados exitosamente', 'success');
    } catch (err) {
        container.innerHTML = `<div class="badge-cargando"><p style="color:#ef4444;">Error: ${err.message}</p></div>`;
    }
}

function mostrarProductos(productos) {
    const container = document.getElementById('productos-container');

    if (productos.length === 0) {
        container.innerHTML = '<div class="badge-cargando">No hay productos disponibles</div>';
        return;
    }

    container.innerHTML = productos.map((p, i) => `
        <div class="producto-card" onclick="abrirModal(${p.id})" style="animation-delay: ${i * 0.05}s">
            <img src="${p.imageUrl}" alt="${p.name}" loading="lazy"
                 onerror="this.src='https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=400'">
            <div class="producto-info">
                <h3>${p.name}</h3>
                <span class="producto-categoria">${p.category}</span>
                <div class="producto-precio">$${Number(p.price).toFixed(2)}</div>
                <div class="producto-stock ${p.stock > 0 ? 'disponible' : 'agotado'}">
                    ${p.stock > 0 ? `Stock: ${p.stock} unidades` : 'Agotado'}
                </div>
            </div>
        </div>
    `).join('');
}

function abrirModal(id) {
    productoSeleccionado = productos.find(p => p.id === id);
    if (!productoSeleccionado) return;

    document.getElementById('modal-img').src = productoSeleccionado.imageUrl;
    document.getElementById('modal-img').onerror = function() {
        this.src = 'https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=400';
    };
    document.getElementById('modal-nombre').textContent = productoSeleccionado.name;
    document.getElementById('modal-categoria').textContent = productoSeleccionado.category;
    document.getElementById('modal-descripcion').textContent = productoSeleccionado.description;
    document.getElementById('modal-precio').textContent = `$${Number(productoSeleccionado.price).toFixed(2)}`;
    document.getElementById('modal-stock').textContent =
        productoSeleccionado.stock > 0
            ? `Stock disponible: ${productoSeleccionado.stock} unidades`
            : 'Producto agotado';
    document.getElementById('modal-stock').style.color =
        productoSeleccionado.stock > 0 ? '#22c55e' : '#ef4444';

    document.getElementById('modal-producto').classList.add('active');
}

function cerrarModal() {
    document.getElementById('modal-producto').classList.remove('active');
    productoSeleccionado = null;
}

document.getElementById('modal-producto').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) cerrarModal();
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') cerrarModal();
});

async function ordenarProducto() {
    if (!productoSeleccionado) return;

    const email = document.getElementById('modal-email').value.trim();
    if (!email) {
        mostrarToast('Por favor ingresa tu correo electrónico', 'error');
        return;
    }

    const order = {
        customerName: email.split('@')[0],
        customerEmail: email,
        items: [{
            productId: productoSeleccionado.id,
            productName: productoSeleccionado.name,
            quantity: 1,
            price: productoSeleccionado.price
        }],
        total: productoSeleccionado.price
    };

    try {
        const res = await fetch(`${ORDER_SERVICE}/api/orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(order)
        });

        if (!res.ok) throw new Error('Error al crear la orden');

        const orden = await res.json();
        cerrarModal();
        mostrarToast(`Orden #${orden.id} creada exitosamente`, 'success');
        setTimeout(() => buscarOrdenes(email), 1000);
    } catch (err) {
        mostrarToast(`Error: ${err.message}`, 'error');
    }
}

async function buscarOrdenes(email) {
    const input = document.getElementById('email-input');
    email = email || input.value.trim();
    if (!email) {
        mostrarToast('Ingresa un correo electrónico', 'info');
        return;
    }

    const container = document.getElementById('ordenes-container');
    container.innerHTML = '<div class="badge-cargando"><div class="spinner"></div></div>';

    try {
        const res = await fetch(`${ORDER_SERVICE}/api/orders/by-email?email=${encodeURIComponent(email)}`);
        if (!res.ok) throw new Error('Error al buscar órdenes');

        const ordenes = await res.json();
        mostrarOrdenes(ordenes);
    } catch (err) {
        container.innerHTML = `<div class="badge-cargando"><p style="color:#ef4444;">Error: ${err.message}</p></div>`;
    }
}

function mostrarOrdenes(ordenes) {
    const container = document.getElementById('ordenes-container');

    if (ordenes.length === 0) {
        container.innerHTML = '<div class="badge-cargando">No tienes órdenes registradas</div>';
        return;
    }

    container.innerHTML = ordenes.map((o, i) => `
        <div class="orden-card" style="animation-delay: ${i * 0.1}s">
            <div class="orden-header">
                <span class="orden-id">Orden #${o.id}</span>
                <span class="orden-fecha">${new Date(o.orderDate).toLocaleDateString('es-ES', {
                    year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
                })}</span>
                <span class="orden-status">${o.status}</span>
            </div>
            <div class="orden-items">
                ${o.items.map(item => `
                    <span class="orden-item-tag">${item.productName} x${item.quantity}</span>
                `).join('')}
            </div>
            <div class="orden-total">Total: $${Number(o.total).toFixed(2)}</div>
        </div>
    `).join('');
}

function mostrarToast(mensaje, tipo = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = mensaje;
    toast.className = `toast ${tipo} show`;

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

const GRID = 20;
const SNAKE_SIZE = 400 / GRID;
let snake, dir, nextDir, food, snakeScore, snakeHigh, snakeRunning, snakeLoop;

function initSnake() {
    snake = [{x: 10, y: 10}];
    dir = {x: 1, y: 0};
    nextDir = {x: 1, y: 0};
    snakeScore = 0;
    snakeRunning = false;
    document.getElementById('snake-overlay').classList.remove('show');
    document.getElementById('snake-score').textContent = '0';
    snakeHigh = parseInt(localStorage.getItem('snakeHighscore')) || 0;
    document.getElementById('snake-highscore').textContent = snakeHigh;
    spawnFood();
    drawSnake();
}

function spawnFood() {
    let pos;
    do {
        pos = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
    } while (snake.some(s => s.x === pos.x && s.y === pos.y));
    food = pos;
}

function drawSnake() {
    const c = document.getElementById('snake-canvas');
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 400, 400);

    for (let i = 0; i < GRID; i++) {
        for (let j = 0; j < GRID; j++) {
            ctx.fillStyle = (i + j) % 2 === 0 ? '#0d0d20' : '#0a0a18';
            ctx.fillRect(i * SNAKE_SIZE, j * SNAKE_SIZE, SNAKE_SIZE, SNAKE_SIZE);
        }
    }

    snake.forEach((seg, i) => {
        const t = i / snake.length;
        ctx.fillStyle = `rgb(${Math.round(99 - t * 40)},${Math.round(102 - t * 30)},${Math.round(241 - t * 60)})`;
        const p = i === 0 ? 1 : 2;
        ctx.beginPath();
        ctx.roundRect(seg.x * SNAKE_SIZE + p, seg.y * SNAKE_SIZE + p, SNAKE_SIZE - p * 2, SNAKE_SIZE - p * 2, 4);
        ctx.fill();

        if (i === 0) {
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(seg.x * SNAKE_SIZE + 12, seg.y * SNAKE_SIZE + 8, 2.5, 0, Math.PI * 2);
            ctx.arc(seg.x * SNAKE_SIZE + 28, seg.y * SNAKE_SIZE + 8, 2.5, 0, Math.PI * 2);
            ctx.fill();
        }
    });

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(food.x * SNAKE_SIZE + SNAKE_SIZE / 2, food.y * SNAKE_SIZE + SNAKE_SIZE / 2, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(239,68,68,0.3)';
    ctx.beginPath();
    ctx.arc(food.x * SNAKE_SIZE + SNAKE_SIZE / 2, food.y * SNAKE_SIZE + SNAKE_SIZE / 2, 11, 0, Math.PI * 2);
    ctx.fill();
}

function updateSnake() {
    dir = {...nextDir};
    const head = {x: snake[0].x + dir.x, y: snake[0].y + dir.y};

    if (head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID) { return gameOverSnake(); }
    if (snake.some(s => s.x === head.x && s.y === head.y)) { return gameOverSnake(); }

    snake.unshift(head);

    if (head.x === food.x && head.y === food.y) {
        snakeScore += 10;
        document.getElementById('snake-score').textContent = snakeScore;
        spawnFood();
    } else {
        snake.pop();
    }

    drawSnake();
}

function gameOverSnake() {
    snakeRunning = false;
    clearInterval(snakeLoop);
    document.getElementById('snake-final').textContent = snakeScore;
    document.getElementById('snake-overlay').classList.add('show');

    if (snakeScore > snakeHigh) {
        snakeHigh = snakeScore;
        localStorage.setItem('snakeHighscore', snakeHigh);
        document.getElementById('snake-highscore').textContent = snakeHigh;
    }
}

function startSnake() {
    if (snakeRunning) return;
    initSnake();
    snakeRunning = true;
    document.getElementById('snake-overlay').classList.remove('show');
    if (snakeLoop) clearInterval(snakeLoop);
    snakeLoop = setInterval(updateSnake, 130);
}

document.getElementById('snake-start-btn').addEventListener('click', startSnake);
document.getElementById('snake-reset-btn').addEventListener('click', () => {
    clearInterval(snakeLoop);
    snakeRunning = false;
    initSnake();
});

document.addEventListener('keydown', (e) => {
    const keyMap = {
        'ArrowUp': {x: 0, y: -1}, 'ArrowDown': {x: 0, y: 1},
        'ArrowLeft': {x: -1, y: 0}, 'ArrowRight': {x: 1, y: 0},
        'w': {x: 0, y: -1}, 'W': {x: 0, y: -1},
        's': {x: 0, y: 1}, 'S': {x: 0, y: 1},
        'a': {x: -1, y: 0}, 'A': {x: -1, y: 0},
        'd': {x: 1, y: 0}, 'D': {x: 1, y: 0}
    };

    if (e.key === 'Enter') { startSnake(); return; }

    const nd = keyMap[e.key];
    if (nd && (nd.x !== -dir.x || nd.y !== -dir.y) && snakeRunning) {
        nextDir = nd;
    }
});

initSnake();
cargarProductos();
