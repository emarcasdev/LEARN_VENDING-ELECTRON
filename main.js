const { app, BrowserWindow, ipcMain } = require('electron/main')
const path = require('node:path')

const API_BASE = process.env.API_BASE || "http://localhost:4000";

let win;

// Crear la ventana principal
function createWindow () {
  win = new BrowserWindow({
    width: 1920,
    height: 1080,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  // Cargamos la vista del cliente
  win.loadFile(path.join(__dirname, 'src', 'client', 'index.html'))
}

// Iniciamos electron
app.whenReady().then(createWindow)

// Navegación
// Ir a la vista de administrador
ipcMain.on("go:admin", () => {
  win.loadFile(path.join(__dirname, 'src', 'admin', 'admin.html'))
});

// Ir a la vista de cliente
ipcMain.on("go:client", () => {
  win.loadFile(path.join(__dirname, 'src', 'client', 'index.html'))
});

// API
// Obtener los productos que están en la máquina
ipcMain.handle("api:products:available", async () => {
  try {
    const res = await fetch(`${API_BASE}/api/products/available`);
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { message: "API no disponible"}};
  }
});

// Obtener todos los productos
ipcMain.handle("api:products", async () => {
  try {
    const res = await fetch(`${API_BASE}/api/products`);
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { message: "API no disponible"}};
  }
});

// Obtener el cambio que tiene la máquina
ipcMain.handle("api:exchange", async () => {
  try {
    const res = await fetch(`${API_BASE}/api/machine/exchange`);
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { message: "API no disponible"}};
  }
});

// Comprar un pedido
ipcMain.handle("api:buy", async (_event, payload) => {
  try {
    const res = await fetch(`${API_BASE}/api/product/buy`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { message: "API no disponible"}};
  }
});

// Reponer el stock de un producto
ipcMain.handle("api:product:stock", async (_event, payload) => {
  try {
    const res = await fetch(`${API_BASE}/api/product/add-stock`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { message: "API no disponible"}};
  }
});

// Cambiar el precio a un producto
ipcMain.handle("api:product:price", async (_event, payload) => {
  try {
    const res = await fetch(`${API_BASE}/api/product/change-price`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { message: "API no disponible"}};
  }
});

// Poner o quitar un producto de la máquina
ipcMain.handle("api:product:available", async (_event, payload) => {
  try {
    const res = await fetch(`${API_BASE}/api/product/change-product`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { message: "API no disponible"}};
  }
});

// Añadir cambio de una moneda especifica
ipcMain.handle("api:exchange:add", async (_event, payload) => {
  try {
    const res = await fetch(`${API_BASE}/api/machine/add-exchange`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { message: "API no disponible"}};
  }
});

// Quitar cambio de una moneda especifica
ipcMain.handle("api:exchange:take", async (_event, payload) => {
  try {
    const res = await fetch(`${API_BASE}/api/machine/take-exchange`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { message: "API no disponible"}};
  }
});

// Quitar todo el dinero de máquina
ipcMain.handle("api:exchange:remove", async () => {
  try {
    const res = await fetch(`${API_BASE}/api/machine/take-exchange/all`, {
      method: "PUT",
    });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { message: "API no disponible"}};
  }
});