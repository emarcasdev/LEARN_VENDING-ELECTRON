$(document).ready(async function () {
    // Salir de admin para volver a la interfaz de la máquina
    $(".btn-exit").on("click", function () {
        window.nav.goToClient();
    }); 

    // Monedas de cambio de la máquina
    const moneyKeys = [
        "5_cents",
        "10_cents",
        "20_cents",
        "50_cents",
        "1_euros",
        "2_euros",
        "5_euros",
        "10_euros",
        "20_euros",
    ];

    // Cargar todos los productos
    async function loadProducts() {
        // Recuperamos los productos
        const res = await window.api.products();

        // Si fallara la peticion mostramos el mensaje
        if (!res.ok) {
            showModal("No se pudieron cargar los productos", "Error");
            return;
        }

        const products = res.data || [];
        const $tbody = $(".products-table tbody");
        $tbody.empty();

        // Pintar los productos en la tabla
        for (const product of products) {
            // Creamos la fila con la info del producto
            const $tr = $(`
                <tr>
                    <td>${product.code}</td>
                    <td>${product.name}</td>
                    <td>
                        <div class="table-action">
                            <input class="input-price" type="number" min="0" value="${product.price.toFixed(2)}">
                            <button class="btn-save-price">Guardar</button>
                        </div>
                    </td>
                    <td>${product.stock}</td>
                    <td>
                        <div class="table-action">
                            <input class="stock-quantity" type="number" min="1" max="25" value="1">
                            <button class="btn-add-stock">Reponer</button>
                        </div>
                    </td>
                    <td>
                        <input class="check-available" type="checkbox" ${product.available ? "checked" : ""} ${product.stock === 0 ? "disabled" : ""}>
                    </td>
                </tr>
            `);

            // Funcionalidad para actualizar el precio
            $tr.find(".btn-save-price").on("click", async () => {
                const getPrice = $tr.find(".input-price").val();
                const newPrice = Number(parseFloat(getPrice).toFixed(2));

                // Verificar que el precio es válido
                if (isNaN(newPrice) || newPrice <= 0) {
                    showModal("El nuevo precio no es válido.", "Error");
                    return;
                }

                // Cambiar el precio
                const res = await window.api.changePrice({ code: product.code, newPrice });

                // Si fallara la peticion mostramos el mensaje
                if (!res.ok) {
                    showModal(res.data?.message || "Error al cambiar el precio.", "Error");
                    return;
                }

                // Recargar la info de la tabla
                await loadProducts();
            });

            // Funcionalidad para reponer el stock
            $tr.find(".btn-add-stock").on("click", async () => {
                const getQuantity = $tr.find(".stock-quantity").val();
                const quantity = parseInt(getQuantity, 10);

                // Verificar que la catidad es válida
                if (isNaN(quantity) || quantity <= 0) {
                    showModal("La cantidad a reponer no es válida.", "Error");
                    return;
                }

                // El stock máximo sera de 25
                const stock = parseInt(product.stock, 10) || 0;
                if (stock + quantity > 25) {
                    showModal(`Solo puedes añadir un total de ${25 - stock} Uds. (stock máximo 25)`, "Error");
                    return;
                }

                // Agregamos el stock
                const res = await window.api.addStock({ code: product.code, quantity });

                // Si fallara la peticion mostramos el mensaje
                if (!res.ok) {
                    showModal(res.data?.message || "Error al reponer.", "Error");
                    return;
                }

                // Recargar la info de la tabla
                await loadProducts();
            });

            // Funcionalidad para poner/quitar nuestro producto en la máquina
            $tr.find(".check-available").on("change", async function () {
                const available = $(this).is(":checked");

                // Solo puede haber 12 productos en la máquina
                if (available) {
                    let count = 0;
                    const $checks = $(".products-table tbody .check-available");

                    for (let i = 0; i < $checks.length; i++) {
                        if ($($checks[i]).is(":checked")) count++;
                    }

                    if (count > 12) {
                        showModal("Solo puede haber 12 productos disponibles en la máquina.", "Error");
                        $(this).prop("checked", false);
                        return;
                    }
                }

                // Meter o quitar de la máquina
                const res = await window.api.changeAvailable({ code: product.code, available });

                // Si fallara la peticion mostramos el mensaje y ponemos el estado anterior del checkbox
                if (!res.ok) {
                    showModal(res.data?.message || "Error cambiar la disponibilidad.", "Error");
                    $(this).prop("checked", !available);
                    return;
                }
            });

            // Agregar la fila a la tabla
            $tbody.append($tr);
        }
    }

    // Mostrar la cantidad de cada cambio que hay en la maquina
    async function loadExchanges() {
        // Obtenemos el cambio actual que tiene la máquina
        const res = await window.api.exchange();
        if (!res.ok) return;

        const money = res.data?.money || {};

        // Recorreremos cada .coin-action para asignarle su identificador y mostrar la cantidad
        const $divs = $(".coins-content .coin-action");
        for (let i = 0; i < $divs.length; i++) {
            const key = moneyKeys[i];
            if (!key) continue;

            const $div = $($divs[i]);

            // Guardar la key en el div para identificar el tipo de moneda y la cantidad actual
            $div.attr("data-key", key);
            $div.attr("data-quantity", money[key]);

            // Actualizar el texto para mostrar la cantidad tambien
            const text = $div.find("span").text().split("(")[0].trim();
            $div.find("span").text(`${text} (cantidad: ${money[key]})`);
        }
    }

    // Añadir o retirar cambio en la máquina
    $(".coins-content").on("click", ".btn-action", async function () {
        const $div = $(this).closest(".coin-action");
        const moneyType = $div.attr("data-key");
        const getQuantity = $div.find("input[type='number']").val();
        const quantity = parseInt(getQuantity, 10);

        // Validar si detecta el tipo de moneda
        if (!moneyType) {
            showModal("No se detecta el tipo de moneda.", "Error");
            return;
        }

        // Verificar que la catidad es válida
        if (isNaN(quantity) || quantity <= 0) {
            showModal("La cantidad a reponer no es válida.", "Error");
            return;
        }

        // La cantidad máximo que podremos agregar desde el panel será de 50 y no se puede retirar hasta negativo solo hasta 0.
        const getMoneyQuantity = $div.attr("data-quantity");
        const moneyQuantity = parseInt(getMoneyQuantity, 10);
        if ($(this).hasClass("add") && moneyQuantity + quantity > 50) {
            showModal(`Solo puedes añadir un total de ${50 - moneyQuantity} Uds. (máximo 50)`, "Error");
            return;
        }

        if ($(this).hasClass("take") && moneyQuantity - quantity < 0) {
            showModal(`Solo puedes retirar ${moneyQuantity} Uds.`, "Error");
            return;
        }

        // Saber si tenemos que añadir o retirar las monedas
        let res;
        if ($(this).hasClass("add")) {
            res = await window.api.exchangeAdd({ moneyType, quantity });
        } else {
            res = await window.api.exchangeTake({ moneyType, quantity });
        }

        // Si fallara la peticion mostramos el mensaje
        if (!res.ok) {
            showModal(res.data?.message || "Error al actualizar el cambio.", "Error");
            return;
        }

        // Volver a poner a 0 la cantidad y recargar los cambios
        $div.find("input[type='number']").val(1);
        await loadExchanges();
    })

    // Retirar todo el dinero de la máquina
    $(".btn-take-money").on("click", async function () {
        const res = await window.api.exchangeTakeAll();

        // Si fallara la peticion mostramos el mensaje
        if (!res.ok) {
            showModal(res.data?.message || "Error al retirar todo el dinero de la máquina.", "Error");
            return;
        }

        showModal("Dinero retirado correctamente", "Aviso");
        await loadExchanges();
    });

    // Cargar los productos y los cambios al iniciar
    await loadProducts();
    await loadExchanges();

    // Modal para los mensajes
    function showModal(message, title) {
        const $modal = $("#modal");
        $modal.find(".modal-title").text(title);
        $modal.find(".modal-text").text(message);
        $modal.addClass("open");
    }

    function closeModal() {
        $("#modal").removeClass("open");
    }

    // Cerrar la pulsar el botón
    $(document).on("click", "#modal .btn-modal", closeModal);

    // Cerrar al hacer click fuera
    $(document).on("click", "#modal", function (e) {
        if (e.target.id === "modal") closeModal();
    });

    // Cerrar con escape
    $(document).on("keydown", function (e) {
        if (e.key === "Escape") closeModal();
    });
});