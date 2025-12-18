$(document).ready(async function () {
    // Entrar al panel de administración de la máquina
    $(".btn-admin").on("click", function () {
        window.nav.goToAdmin();
    });

    // Productos que estan en la máquina
    let products = [];
    // Codigo seleccionado
    let selectCode = "";
    // Saldo inssertado en la máquina
    let balance = 0;
    // Cantidad de productos en la máquina
    const maxProducts = 12;
    // Temporizador para limpiar los textos
    let resetTimer = null;

    // Dinero insertado por el usuario
    const moneyInserted = {
        "5_cents": 0,
        "10_cents": 0,
        "20_cents": 0,
        "50_cents": 0,
        "1_euros": 0,
        "2_euros": 0,
        "5_euros": 0,
        "10_euros": 0,
        "20_euros": 0
    }

    // Mostrar el codigo en la pantalla
    function setCode() {
        let code = "";

        for (let i = 0; i < 3; i++) {
            if (i < selectCode.length) {
                code += selectCode[i];
            } else {
                code += "-";
            }
        }
        $(".screen .code").text(code);
    }

    // Mostrar el saldo en la pantalla
    function setBalance() {
        $(".screen .balance").text(balance.toFixed(2) + "€");
    }

    // Mostrar el saldo en la pantalla
    function setMessage(message) {
        $(".screen .status-message").text(message || "");
    }

    // Limpiar las cajas de cambio y producto
    function clearBoxes() {
        $(".box-products").empty();
        $(".box-exchange").empty();
    }

    // Limpiar los textos despues de un tiempo
    function resetTexts(ms) {
        // Cancelar si había uno pendiente
        if (resetTimer) clearTimeout(resetTimer);

        resetTimer = setTimeout(function () {
            clearBoxes();
            setMessage("");
            
            resetTimer = null;
        }, ms);
    }

    // Cargar los productos de la máquina
    async function loadProducts() {
        const res = await window.api.productsAvailable();

        // Si fallara la peticion mostramos el mensaje
        if (!res.ok) {
            alert("No se pudieron cargar los productos");
            products = [];
            $(".products").empty();
            return;
        }

        products = res.data || [];
        const $container = $(".products");
        $container.empty();

        // Mostrar los produtos dentro de la máquina
        for (const product of products) {
            const $card = $(`
                <div class="product-card">
                    <div class="img-product">
                        <img src="${"../../images/products/" + product.image}" alt="${product.name}">
                    </div>
                    <div class="code-product">${product.code}</div>
                </div>
            `);

            $container.append($card);
        }

        // Como tenemos 12 productos en maquina completamos los espacios vacios
        let missProducts = maxProducts - products.length;

        for (let i = 0; i < missProducts; i++) {
            const $soldOut = $(`
                <div class="product-card">
                    <div class="img-product">
                        <img src="${"../../images/products/agotado.png"}" alt="Producto agotado">
                    </div>
                    <div class="code-product">AGOTADO</div>
                </div>
            `);

            $container.append($soldOut);
        }
    }

    // Buscar producto por el código
    function findProduct(code) {
        for (let i = 0; i < products.length; i++) {
            if (products[i].code === code) return products[i]
        }
        return null
    }

    // Intentar comprar el producto seleccionado
    async function tryBuyProduct() {
        if (!selectCode) {
            setMessage("Introduce un codigo");
            return;
        }

        const product = findProduct(selectCode);
        if (!product) {
            setMessage("Producto no disponible");
            return;
        }

        // Si no hay saldo, mostramos el precio
        if (balance === 0) {
            setMessage("Precio " + product.price.toFixed(2) + "€");
            return;
        }

        // Si el saldo es insuficiente decir lo que falta
        if (balance < product.price) {
            setMessage("Faltan " + (product.price - balance).toFixed(2) + "€")
            return
        }

        // Creamos el payload para el backend
        const payload = {
            code: product.code,
            totalInserted: Number(balance.toFixed(2)),
            moneyInserted: moneyInserted
        };

        // Comprar producto
        const res = await window.api.buy(payload);
        const data = res.data || {};

        // Si fallara la peticion mostramos el mensaje
        if (!res.ok) {
            alert(res.data?.message || "Error al realizar la compra.");
            return;
        }

        // Mostar el producto y el cambio
        showBoughtProduct(data.product);
        showExhange(data.exchange || {}, data.totalExchange);
        setMessage("Producto comprado");
        resetTexts(7000);

        // Limpiar el codigo, saldo y dinero insertado
        selectCode = "";
        balance = 0;
        for (const key in moneyInserted) {
            moneyInserted[key] = 0;
        }

        setCode();
        setBalance();

        // Volver a recargar productos
        await loadProducts();
    }

    // Mostrar el cambio devuelto
    function showExhange(exchange, totalExchange) {
        $(".box-exchange").empty();

        // Si no hay cambio
        if (totalExchange <= 0) {
            $(".box-exchange").append(`<div class="text-exchange">Sin cambio</div>`);
            return;
        }

        // Orden de monedas y billetes para mostrarlo
        const order = [
            ["5_cents", "0.05€"],
            ["10_cents", "0.10€"],
            ["20_cents", "0.20€"],
            ["50_cents", "0.50€"],
            ["1_euros", "1.00€"],
            ["2_euros", "2.00€"],
            ["5_euros", "5.00€"],
            ["10_euros", "10.00€"],
            ["20_euros", "20.00€"],
        ];

        // Insertamos el cammbio mostrando el total y la cantidad de monedas devueltas
        const exchangeRow = [];
        for (let i = 0; i < order.length; i++) {
            const key = order[i][0];
            const money = order[i][1];
            const quantity = exchange && exchange[key] ? exchange[key] : 0;
            if (quantity > 0) exchangeRow.push(money + " x " + quantity);
        }

        const exchangeDiv = `
            <div class="text-exchange">
                <div class="exchange-total">Cambio: ${totalExchange.toFixed(2)}€</div>
                <div class"exchange-money">${exchangeRow.length ? exchangeRow.join(" - ") : ""}</div>
            </div>
        `;

        $(".box-exchange").append(exchangeDiv);
    }

    // Mostrar el producto comprado
    function showBoughtProduct(product) {
        $(".box-products").empty();
        $(".box-products").append(`<div class="text-product">Compro: ${product}</div>`);
    }

    // Al cancelar devolver el cambio y limpiar
    async function cancelBuy() {
        // Si hay dinero insertado mostrar mensaje de devolucion
        if (balance > 0) {
            setMessage("Devolviendo " + balance.toFixed(2) + "€");
        } else {
            setMessage("");
        }

        // Limpiar el codigo y saldo anterior
        selectCode = "";
        balance = 0;

        // Quitar las monedas insertadas
        for (const key in moneyInserted) {
            moneyInserted[key] = 0;
        }

        setCode();
        setBalance();
        resetTexts(5000);
    }

    // Insetar numeros del teclado y funciones de cancelar y aceptar
    $(".btn-key").on("click", function () {
        const value = $(this).text().trim();

        // Cancelar el pedido
        if (value === "cancel") {
            clearBoxes();
            cancelBuy();
            return;
        }

        // Intentar comprar el producto
        if (value === "check_circle") {
            tryBuyProduct();
            return;
        }

        // Insertar los dígitos (máximo 3)
        if (selectCode.length < 3) {
            selectCode = selectCode + value;
            setCode();
            setMessage("");
            clearBoxes();
        }
    });

    // Insetar dinero en la máquina
    $(".btn-money").on("click", function () {
        const key = $(this).data("key");
        const value = Number($(this).data("value"));

        // Sumar saldo y actualizar
        balance = Number((balance + value).toFixed(2));
        setBalance();
        setMessage("");
        clearBoxes();

        // Guardamos la cantida insertada
        if (key && moneyInserted[key] !== undefined) {
            moneyInserted[key] += 1;
        }
    });

    // Cargar los productos y actualizar la interfaz al iniciar
    setCode();
    setBalance();
    clearBoxes();
    await loadProducts();
});