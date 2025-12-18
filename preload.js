const { contextBridge, ipcRenderer } = require("electron")

// Navegación entre las vistas
contextBridge.exposeInMainWorld("nav", {
  goToAdmin: () => ipcRenderer.send("go:admin"),
  goToClient: () => ipcRenderer.send("go:client"),
});

// Exponemos nuestra API para los renders (client y admin)
contextBridge.exposeInMainWorld("api", {
  productsAvailable: () => ipcRenderer.invoke("api:products:available"),
  products: () => ipcRenderer.invoke("api:products"),
  exchange: () => ipcRenderer.invoke("api:exchange"),
  buy: (payload) => ipcRenderer.invoke("api:buy", payload),
  addStock: (payload) => ipcRenderer.invoke("api:product:stock", payload),
  changePrice: (payload) => ipcRenderer.invoke("api:product:price", payload),
  changeAvailable: (payload) => ipcRenderer.invoke("api:product:available", payload),
  exchangeAdd: (payload) => ipcRenderer.invoke("api:exchange:add", payload),
  exchangeTake: (payload) => ipcRenderer.invoke("api:exchange:take", payload),
  exchangeTakeAll: () => ipcRenderer.invoke("api:exchange:remove"),
});