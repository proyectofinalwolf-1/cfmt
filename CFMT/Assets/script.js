// ======================== DATOS INICIALES ========================
// Usuarios predefinidos: root (1234), admin (abcd), cliente (zxcv)
let users = [
    { id: 1, username: "root", password: "1234", role: "root" },
    { id: 2, username: "admin", password: "abcd", role: "admin" },
    { id: 3, username: "cliente", password: "zxcv", role: "cliente" }
];

// Productos iniciales (motos)
let products = [
    { id: 1, name: "CFMOTO 150NK", price: 7990, features: "689cc, 74hp, ABS, Diseño agresivo" },
    { id: 2, name: "CFMOTO 250NK", price: 6950, features: "471cc, adventure, doble propósito" },
    { id: 3, name: "CFMOTO 300SR", price: 5490, features: "399cc, 45hp, deportiva ligera" },
    { id: 4, name: "CFMOTO 450SS", price: 8990, features: "749cc, 112hp, motor clásico" }
];

let currentUser = null;
let cart = []; // { id, name, price, quantity }

// Next IDs
let nextUserId = 4;
let nextProductId = 5;

// ======================== Helper functions ========================
function saveToLocalStorage() {
    localStorage.setItem("moto_users", JSON.stringify(users));
    localStorage.setItem("moto_products", JSON.stringify(products));
}

function loadFromLocalStorage() {
    const storedUsers = localStorage.getItem("moto_users");
    const storedProducts = localStorage.getItem("moto_products");
    if (storedUsers) users = JSON.parse(storedUsers);
    if (storedProducts) products = JSON.parse(storedProducts);
    // Ajustar ids máximos
    if (users.length) nextUserId = Math.max(...users.map(u => u.id)) + 1;
    if (products.length) nextProductId = Math.max(...products.map(p => p.id)) + 1;
}

// Renderizar catálogo de motos
function renderCatalog() {
    const container = document.getElementById("catalogoGrid");
    if (!container) return;
    if (products.length === 0) {
        container.innerHTML = `<div style="text-align:center; padding:3rem;"> No hay motos disponibles. Admin puede agregar.</div>`;
        return;
    }
    container.innerHTML = products.map(prod => `
        <div class="moto-card">
            <div class="card-img"></div>
            <div class="card-content">
                <div class="moto-title">${escapeHtml(prod.name)}</div>
                <div class="moto-price">$${prod.price.toLocaleString()}</div>
                <div class="moto-features">${escapeHtml(prod.features)}</div>
                <button class="btn-cart" data-id="${prod.id}">Agregar al Carrito</button>
            </div>
        </div>
    `).join("");

    // Eventos botones agregar
    document.querySelectorAll(".btn-cart").forEach(btn => {
        btn.addEventListener("click", (e) => {
            const id = parseInt(btn.dataset.id);
            addToCart(id);
        });
    });
}

function addToCart(productId) {
    if (!currentUser) return;
    const product = products.find(p => p.id === productId);
    if (!product) return;
    const existing = cart.find(item => item.id === productId);
    if (existing) {
        existing.quantity++;
    } else {
        cart.push({ id: product.id, name: product.name, price: product.price, quantity: 1 });
    }
    updateCartUI();
    showTemporaryMessage(" " + product.name + " agregado al carrito");
}

function updateCartUI() {
    const cartCountSpan = document.getElementById("cartCount");
    if (cartCountSpan) {
        const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
        cartCountSpan.innerText = totalItems;
    }
    // Si el modal está abierto, refrescar contenido
    const modal = document.getElementById("cartModal");
    if (modal && modal.style.display === "flex") {
        renderCartModal();
    }
}

function renderCartModal() {
    const cartContainer = document.getElementById("cartItemsList");
    const totalSpan = document.getElementById("cartTotal");
    if (!cartContainer) return;
    if (cart.length === 0) {
        cartContainer.innerHTML = "<p>El carrito está vacío.</p>";
        if(totalSpan) totalSpan.innerText = "0";
        return;
    }
    let total = 0;
    cartContainer.innerHTML = cart.map(item => {
        const subtotal = item.price * item.quantity;
        total += subtotal;
        return `
            <div class="cart-item">
                <div><strong>${escapeHtml(item.name)}</strong> x${item.quantity}</div>
                <div>$${subtotal.toLocaleString()}</div>
            </div>
        `;
    }).join("");
    if(totalSpan) totalSpan.innerText = total.toLocaleString();
}

function showTemporaryMessage(msg) {
    // pequeño toast visual
    const toast = document.createElement("div");
    toast.innerText = msg;
    toast.style.position = "fixed";
    toast.style.bottom = "20px";
    toast.style.left = "50%";
    toast.style.transform = "translateX(-50%)";
    toast.style.backgroundColor = "#00ffc8";
    toast.style.color = "#0a0a0a";
    toast.style.padding = "12px 24px";
    toast.style.borderRadius = "60px";
    toast.style.fontWeight = "bold";
    toast.style.zIndex = "9999";
    toast.style.boxShadow = "0 0 15px #00ffc8";
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2000);
}

function escapeHtml(str) {
    if (!str) return "";
    return str.replace(/[&<>]/g, function(m) {
        if (m === "&") return "&amp;";
        if (m === "<") return "&lt;";
        if (m === ">") return "&gt;";
        return m;
    });
}

// =================== ADMIN / ROOT: GESTIÓN USUARIOS ===================
function renderUsersList() {
    const container = document.getElementById("usersList");
    if (!container) return;
    if (!currentUser || (currentUser.role !== "root" && currentUser.role !== "admin")) {
        if(container) container.innerHTML = "";
        return;
    }
    // Admin solo puede ver usuarios no-root? por seguridad admin no puede eliminar root, pero mostramos
    let filteredUsers = users;
    if (currentUser.role === "admin") {
        filteredUsers = users.filter(u => u.role !== "root");
    }
    container.innerHTML = filteredUsers.map(user => `
        <div class="user-item">
            <span>👤 ${escapeHtml(user.username)} (${user.role})</span>
            ${ (currentUser.role === "root" || (currentUser.role === "admin" && user.role !== "root")) ? 
                `<button class="delete-user" data-id="${user.id}">Eliminar</button>` : '' }
        </div>
    `).join("");
    // Eventos eliminar
    document.querySelectorAll(".delete-user").forEach(btn => {
        btn.addEventListener("click", (e) => {
            const id = parseInt(btn.dataset.id);
            if (currentUser && currentUser.id === id) {
                showTemporaryMessage("No puedes eliminarte a ti mismo");
                return;
            }
            const targetUser = users.find(u => u.id === id);
            if (targetUser && targetUser.role === "root" && currentUser.role !== "root") {
                showTemporaryMessage("Solo root puede eliminar otro root");
                return;
            }
            users = users.filter(u => u.id !== id);
            saveToLocalStorage();
            renderUsersList();
            showTemporaryMessage("Usuario eliminado");
        });
    });
}

function createUser(username, password, role) {
    if (!username.trim() || !password.trim()) {
        showTemporaryMessage("Usuario y contraseña requeridos");
        return false;
    }
    if (users.find(u => u.username === username)) {
        showTemporaryMessage("El nombre de usuario ya existe");
        return false;
    }
    const newUser = {
        id: nextUserId++,
        username: username.trim(),
        password: password.trim(),
        role: role
    };
    users.push(newUser);
    saveToLocalStorage();
    renderUsersList();
    showTemporaryMessage(`Usuario ${username} (${role}) creado`);
    return true;
}

// =================== GESTIÓN PRODUCTOS (ADMIN/ROOT) ===================
function addProduct(name, price, features) {
    if (!name.trim() || price <= 0) {
        showTemporaryMessage("Nombre y precio válido requerido");
        return false;
    }
    const newProduct = {
        id: nextProductId++,
        name: name.trim(),
        price: parseFloat(price),
        features: features.trim() || "Sin especificar"
    };
    products.push(newProduct);
    saveToLocalStorage();
    renderCatalog();
    showTemporaryMessage(`Moto "${name}" agregada al catálogo`);
    return true;
}

// =================== RENDER UI POR ROL ===================
function updateUIByRole() {
    const adminPanel = document.getElementById("adminPanel");
    const userRoleBadge = document.getElementById("userRoleBadge");
    const userNameDisplay = document.getElementById("userNameDisplay");
    if (!currentUser) return;
    if (userRoleBadge) userRoleBadge.innerText = currentUser.role.toUpperCase();
    if (userNameDisplay) userNameDisplay.innerText = currentUser.username;
    
    const isAdminOrRoot = (currentUser.role === "admin" || currentUser.role === "root");
    if (adminPanel) {
        adminPanel.style.display = isAdminOrRoot ? "block" : "none";
    }
    if (isAdminOrRoot) {
        renderUsersList();
    }
    renderCatalog();
}

// =================== LOGIN ===================
function attemptLogin(username, password) {
    const user = users.find(u => u.username === username && u.password === password);
    if (!user) {
        document.getElementById("loginError").innerText = "Usuario o contraseña incorrectos";
        return false;
    }
    currentUser = { ...user };
    cart = []; // reset carrito al iniciar sesión
    updateCartUI();
    document.getElementById("loginError").innerText = "";
    document.getElementById("loginScreen").classList.remove("active");
    document.getElementById("mainApp").classList.add("active");
    updateUIByRole();
    return true;
}

function logout() {
    currentUser = null;
    cart = [];
    updateCartUI();
    document.getElementById("mainApp").classList.remove("active");
    document.getElementById("loginScreen").classList.add("active");
    document.getElementById("loginUser").value = "";
    document.getElementById("loginPass").value = "";
    document.getElementById("loginError").innerText = "";
}

// =================== PROCESO DE COMPRA ===================
function checkout() {
    if (!currentUser) return;
    if (cart.length === 0) {
        showTemporaryMessage("El carrito está vacío, agrega motos primero");
        return;
    }
    const totalCompra = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const detalles = cart.map(i => `${i.name} x${i.quantity}`).join(", ");
    const mensaje = `🛵 NUEVO PEDIDO\nCliente: ${currentUser.username}\nProductos: ${detalles}\nTotal: $${totalCompra.toLocaleString()}`;
    
    // Notificar a root y admin (simulación: alert y consola)
    console.log("MENSAJE PARA ROOT Y ADMIN:", mensaje);
    alert(`Compra realizada con éxito!\n\n${mensaje}\n\nSe ha notificado a Root y Administradores.`);
    
    // Limpiar carrito
    cart = [];
    updateCartUI();
    // Cerrar modal si está abierto
    const modal = document.getElementById("cartModal");
    if (modal) modal.style.display = "none";
    showTemporaryMessage("Gracias por tu compra. Pedido enviado a administración.");
}

// =================== EVENTOS Y MODAL ===================
function initEvents() {
    document.getElementById("btnLogin").addEventListener("click", () => {
        const user = document.getElementById("loginUser").value;
        const pass = document.getElementById("loginPass").value;
        attemptLogin(user, pass);
    });
    document.getElementById("logoutBtn").addEventListener("click", logout);
    document.getElementById("createUserBtn").addEventListener("click", () => {
        const name = document.getElementById("newUserName").value;
        const pass = document.getElementById("newUserPass").value;
        const role = document.getElementById("newUserRole").value;
        createUser(name, pass, role);
        document.getElementById("newUserName").value = "";
        document.getElementById("newUserPass").value = "";
    });
    document.getElementById("addProductBtn").addEventListener("click", () => {
        const name = document.getElementById("prodName").value;
        const price = parseFloat(document.getElementById("prodPrice").value);
        const features = document.getElementById("prodFeatures").value;
        addProduct(name, price, features);
        document.getElementById("prodName").value = "";
        document.getElementById("prodPrice").value = "";
        document.getElementById("prodFeatures").value = "";
    });
    const viewCartBtn = document.getElementById("viewCartBtn");
    const modal = document.getElementById("cartModal");
    const closeSpan = document.querySelector(".close-modal");
    viewCartBtn.addEventListener("click", () => {
        renderCartModal();
        modal.style.display = "flex";
    });
    closeSpan.addEventListener("click", () => modal.style.display = "none");
    window.addEventListener("click", (e) => {
        if (e.target === modal) modal.style.display = "none";
    });
    document.getElementById("checkoutBtn").addEventListener("click", checkout);
}

// =================== INICIALIZACIÓN ===================
loadFromLocalStorage();
initEvents();
// Asegurar render inicial
document.getElementById("loginUser").value = "";
document.getElementById("loginPass").value = "";


