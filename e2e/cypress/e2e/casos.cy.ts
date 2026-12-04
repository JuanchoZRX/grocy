type Registro = { id: number; name: string };

function abrirProducto(nombre: string) {
	cy.visit('/products')
	cy.get('#products-table tbody')
		.contains('td', nombre)
		.parent('tr')
		.find('a.btn-info')
		.invoke('attr', 'href')
		.then((href) => {
			cy.visit(href!)
		})
	cy.location('pathname').should('match', /\/product\/\d+$/)
}

function seleccionarPrimeraOpcion(selector: string) {
	cy.get(selector).find('option').then(($opciones) => {
		const valor = $opciones.toArray().map((opcion) => opcion.value).find((value) => value)
		cy.get(selector).select(valor!, { force: true })
	})
}

function guardarProducto(destino: 'continue' | 'return' = 'return') {
	cy.get(`.save-product-button[data-location="${destino}"]`).click()
}

function formularioModal() {
    return cy.get('.bootbox-body iframe').its('0.contentDocument.body').should('not.be.empty').then(cy.wrap);
}

describe('Casos de prueba - Grocy', () => {
	beforeEach(() => {
		cy.login()
		cy.limpiarDatos()
		cy.sembrarDatos()
	})

	it('CU01 - Caso 1 - Abre el alta de productos', () => {
		// Arrange
		cy.visit('/products')

		// Act
		cy.contains('#related-links a', 'Añadir').click()

		// Assert
		cy.location('pathname').should('eq', '/product/new')
		cy.get('#name').should('be.visible')
	})

	it('CU02 - Caso 2 - Crea el producto Papa', () => {
		// Arrange
		cy.visit('/products')
		cy.contains('#related-links a', 'Añadir').click()

		// Act
		cy.get('#name').type('Papa')
		seleccionarPrimeraOpcion('#location_id')
		seleccionarPrimeraOpcion('#qu_id_stock')
		seleccionarPrimeraOpcion('#qu_id_purchase')
		guardarProducto('return')

		// Assert
		cy.location('pathname').should('eq', '/products')
		cy.contains('#products-table tbody tr', 'Papa').should('exist')
	})

	it('CU03 - Caso 3 - Rechaza un producto Tomate duplicado', () => {
		// Arrange
		cy.visit('/products')
		cy.contains('#related-links a', 'Añadir').click()

		// Act
		cy.get('#name').type('Tomate')
		seleccionarPrimeraOpcion('#location_id')
		seleccionarPrimeraOpcion('#qu_id_stock')
		seleccionarPrimeraOpcion('#qu_id_purchase')
		guardarProducto('return')

		// Assert
		cy.contains('.toast-error', 'Error al guardar, probablemente este artículo ya existe').should('be.visible')
		cy.visit('/products')
		cy.contains('#products-table tbody tr', 'Tomate').should('have.length', 1)
	})

	it('CU04 - Caso 4 - Renombra Helado a Granizado', () => {
		// Arrange
		abrirProducto('Helado')

		// Act
		cy.get('#name').clear().type('Granizado')
		guardarProducto('return')

		// Assert
		cy.location('pathname').should('eq', '/products')
		cy.contains('#products-table tbody tr', 'Granizado').should('exist')
		cy.contains('#products-table tbody tr', 'Helado').should('not.exist')
	})

	it('CU05 - Caso 5 - Rechaza renombrar Helado a Tomate', () => {
		// Arrange
		abrirProducto('Helado')

		// Act
		cy.get('#name').clear().type('Tomate')
		guardarProducto('return')

		// Assert
		cy.contains('.toast-error', 'Error al guardar, probablemente este artículo ya existe').should('be.visible')
		cy.reload()
		cy.get('#name').should('have.value', 'Helado')
	})

	it('CU06 - Caso 10 - Guarda 5 como minimo de existencias de Tomate', () => {
		// Arrange
		abrirProducto('Tomate')

		// Act
		cy.get('#min_stock_amount').clear().type('5')
		guardarProducto('continue')

		// Assert
		cy.get('#min_stock_amount').should('have.value', '5')
	})

	it('CU07 - Caso 11 - Rechaza -1 como minimo de existencias de Tomate', () => {
		// Arrange
		abrirProducto('Tomate')

		// Act
		cy.get('#min_stock_amount').clear().type('-1')
		guardarProducto('continue')

		// Assert
		cy.get('#group-min_stock_amount .invalid-feedback').should('be.visible').and('contain', 'Esto no puede ser menor que 0')
		cy.reload()
		cy.get('#min_stock_amount').should('have.value', '0')
	})

	it('CU08 - Caso 12 - Guarda 5 dias por defecto en Tomate', () => {
		// Arrange
		abrirProducto('Tomate')

		// Act
		cy.get('#default_best_before_days').clear().type('5')
		guardarProducto('continue')

		// Assert
		cy.get('#default_best_before_days').should('have.value', '5')
	})

	it('CU09 - Caso 13 - Rechaza -2 dias por defecto en Tomate', () => {
		// Arrange
		abrirProducto('Tomate')

		// Act
		cy.get('#default_best_before_days').clear().type('-2')
		guardarProducto('continue')

		// Assert
		cy.get('#group-default_best_before_days .invalid-feedback').should('be.visible').and('contain', 'Esto no puede ser menor que -1')
		cy.reload()
		cy.get('#default_best_before_days').should('have.value', '0')
	})

	it('CU10 - Caso 14 - Guarda 0 dias despues de abierto en Tomate', () => {
		// Arrange
		abrirProducto('Tomate')

		// Act
		cy.get('#default_best_before_days_after_open').clear().type('0')
		guardarProducto('continue')

		// Assert
		cy.get('#default_best_before_days_after_open').should('have.value', '0')
	})

	it('CU11 - Caso 15 - Rechaza -1 dias despues de abierto en Tomate', () => {
		// Arrange
		abrirProducto('Tomate')

		// Act
		cy.get('#default_best_before_days_after_open').clear().type('-1')
		guardarProducto('continue')

		// Assert
		cy.get('#group-default_best_before_days_after_open .invalid-feedback').should('be.visible').and('contain', 'Esto no puede ser menor que 0')
		cy.reload()
		cy.get('#default_best_before_days_after_open').should('have.value', '0')
	})

	it('CU12 - Caso 20 - Guarda 5 como peso de contenedor de Tomate', () => {
		// Arrange
		abrirProducto('Tomate')

		// Act
		cy.get('#enable_tare_weight_handling').check({ force: true })
		cy.get('#tare_weight').clear().type('5')
		guardarProducto('continue')

		// Assert
		cy.get('#tare_weight').should('have.value', '5')
		cy.get('#enable_tare_weight_handling').should('be.checked')
	})

	it('CU13 - Caso 21 - Rechaza -1 como peso de contenedor de Tomate', () => {
		// Arrange
		abrirProducto('Tomate')

		// Act
		cy.get('#enable_tare_weight_handling').check({ force: true })
		cy.get('#tare_weight').clear().type('-1')
		guardarProducto('continue')

		// Assert
		cy.get('#group-tare_weight .invalid-feedback').should('be.visible').and('contain', 'Esto no puede ser menor que 0')
		cy.reload()
		cy.get('#tare_weight').should('have.value', '0')
	})

	it('CU14 - Caso 22 - Registra la unidad Docena', () => {
		// Arrange
		cy.visit('/quantityunits')
		cy.get('a[href*="/quantityunit/new"]').first().click()

		// Act
		cy.get('#name').type('Docena')
		cy.get('#name_plural').type('Docenas')
		cy.get('.save-quantityunit-button[data-location="return"]').click()

		// Assert
		cy.location('pathname').should('eq', '/quantityunits')
		cy.contains('td', 'Docena').should('exist')
	})

	it('CU15 - Caso 24 - Registra la tienda Mercadona', () => {
		// Arrange
		cy.visit('/shoppinglocation/new')

		// Act
		cy.get('#name').type('Mercadona')
		cy.get('#save-shopping-location-button').click()

		// Assert
		cy.location('pathname').should('eq', '/shoppinglocations')
		cy.contains('#shoppinglocations-table tbody tr', 'Mercadona').should('exist')
	})

	// ----------------------------------------- Casos de prueba 76 - 100

	it('CU16 - Caso 76 - Crear entidad personalizada', () => {
		// Arrange
		cy.contains('a', 'Administrar datos maestros').click();
		cy.contains('a', 'Entidades personalizadas').click();
		cy.contains('a', 'Añadir').click();
		// Act
		formularioModal().find('#name').should('be.enabled').click().type('Nota');
		formularioModal().find('#caption').should('be.enabled').click().type('Indicaciones particulares');
		formularioModal().find('#description').should('be.enabled').click().type('Entidad para hacer anotaciones');
		formularioModal().find('#save-userentity-button').click();
		// Assert
		// Esperar a que termine la petición de creación.
		cy.visit('/userentities');
		cy.contains('#userentities-table tbody tr', 'Nota').should('exist');
		cy.eliminarEntidadNota();
	});

	it('CU17 - Caso 77 - No permite entidad sin campos obligatorios', () => {
		// Arrange
		cy.contains('a', 'Administrar datos maestros').click();
		cy.contains('a', 'Entidades personalizadas').click();
		cy.contains('a', 'Añadir').click();
		// Act
		formularioModal().find('#description').click().type('Cantidad de ahorros para compras');
		formularioModal().find('#save-userentity-button').click();
		// Assert
		formularioModal().contains('Es necesario y sólo puede contener letras y números').should('be.visible');
		formularioModal().contains('Es necesaria una leyenda').should('be.visible');
	});

	it('CU18 - Caso 78 - Modifica entidad Nota', () => {
		// Arrange
		cy.crearEntidadNota();
		cy.abrirEntidadNota();
		// Act
		cy.get('#caption').clear().type('Recordatorios e indicaciones particulares');
		cy.get('#description').clear().type('Entidad para hacer recordatorios y anotaciones');
		cy.get('#save-userentity-button').click();
		// Assert
		cy.visit('/userentities');
		cy.contains('#userentities-table tbody tr', 'Nota').should('contain.text', 'Recordatorios');
	});

	it('CU19 - Caso 79 - Rechaza leyenda vacía al editar', () => {
		// Arrange
		cy.crearEntidadNota();
		cy.abrirEntidadNota();
		// Act
		cy.get('#caption').clear();
		cy.get('#save-userentity-button').click();
		// Assert
		cy.contains('Es necesaria una leyenda').should('be.visible');
	});

	it('CU20 - Caso 80 - Traslada una unidad de Tomate', () => {
		// Arrange
		cy.crearStockTomate();
		cy.visit('/transfer');
		// Act
		cy.get('#product_id_text_input').type('Tomate');
		cy.get('a.dropdown-item:visible').first().click();
		cy.llenarNumero('#display_amount', '1');
		cy.get('#location_id_to').select('Cocina');
		cy.get('#save-transfer-button').click();
		// Assert
		cy.get('.toast-success').should('contain.text', 'Tomate');
	});

	it('CU21 - Caso 81 - Rechaza traslado incompleto', () => {
		// Arrange
		cy.crearStockTomate();
		cy.visit('/transfer');
		// Act
		cy.get('#product_id_text_input').type('Tomate');
		cy.get('a.dropdown-item:visible').first().click();
		cy.get('#location_id_from').select('');
		cy.get('#save-transfer-button').click();
		// Assert
		cy.contains('.invalid-feedback', 'Es necesaria una ubicación').should('be.visible');
		cy.contains('.invalid-feedback', 'Esto tiene que estar entre').should('be.visible');
		cy.get('.toast-success').should('not.exist');
	});

	it('CU22 - Caso 82 - Rechaza traslado superior al inventario', () => {
		// Arrange
		cy.crearStockTomate(20);
		cy.visit('/transfer');
		// Act
		cy.get('#product_id_text_input').type('Tomate');
		cy.get('a.dropdown-item:visible').first().click();
		cy.llenarNumero('#display_amount', '21');
		cy.get('#location_id_to').select('Cocina');
		cy.get('#save-transfer-button').click();
		// Assert
		cy.contains('Esto tiene que estar entre').should('be.visible');
		cy.get('.toast-success').should('not.exist');
	});

	it('CU23 - Caso 83 - Rechaza traslado negativo', () => {
		// Arrange
		cy.crearStockTomate();
		cy.visit('/transfer');
		// Act
		cy.get('#product_id_text_input').type('Tomate');
		cy.get('a.dropdown-item:visible').first().click();
		cy.llenarNumero('#display_amount', '-1');
		cy.get('#location_id_to').select('Cocina');
		cy.get('#save-transfer-button').click();
		// Assert
		cy.contains('Esto tiene que estar entre').should('be.visible');
		cy.get('.toast-success').should('not.exist');
	});

	it('CU24 - Caso 84 - Rechaza más de cuatro decimales en traslado', () => {
		// Arrange
		cy.crearStockTomate();
		cy.visit('/transfer');
		// Act
		cy.get('#product_id_text_input').type('Tomate');
		cy.get('a.dropdown-item:visible').first().click();
		cy.llenarNumero('#display_amount', '0.00009');
		cy.get('#location_id_to').select('Cocina');
		cy.get('#save-transfer-button').click();
		// Assert
		cy.contains('Esto tiene que estar entre').should('be.visible');
		cy.get('.toast-success').should('not.exist');
	});

	it('CU25 - Caso 85 - Reduce inventario de Tomate a 19', () => {
		// Arrange
		cy.crearStockTomate(20);
		cy.abrirInventario();
		// Act
		cy.wait(1500); // Estaba dando problemas por hacerlo tan rápido
		cy.llenarNumero('#display_amount', '19');
		cy.get('#save-inventory-button').click();
		// Assert
		cy.get('.toast-success').should('contain.text', 'Tomate');
	});

	it('CU26 - Caso 86 - Rechaza inventario negativo', () => {
		// Arrange
		cy.crearStockTomate(20);
		cy.abrirInventario();
		// Act
		cy.llenarNumero('#display_amount', '-1');
		cy.get('#save-inventory-button').click();
		// Assert
		cy.contains('Esto no puede ser menor que 0 ni igual a 20').should('be.visible');
		cy.get('.toast-success').should('not.exist');
	});

	it('CU27 - Caso 87 - Rechaza inventario sin cambio de cantidad', () => {
		// Arrange
		cy.crearStockTomate(20);
		cy.abrirInventario();
		// Act
		cy.llenarNumero('#display_amount', '20');
		cy.get('#save-inventory-button').click();
		// Assert
		cy.contains('Esto no puede ser menor que 0 ').should('be.visible');
		cy.get('.toast-success').should('not.exist');
	});

	it('CU28 - Caso 88 - Rechaza precio negativo de inventario', () => {
		// Arrange
		cy.crearStockTomate(20);
		cy.abrirInventario();
		// Act
		cy.llenarNumero('#display_amount', '18');
		cy.llenarNumero('#price', '-4');
		cy.get('#save-inventory-button').click();
		// Assert
		cy.contains('Esto no puede ser menor que 0 y tiene que ser un número válido con un máximo de 2 cifras decimales').should('be.visible');
		cy.get('.toast-success').should('not.exist');
	});

	it('CU29 - Caso 89 - Rechaza precio con más de dos decimales', () => {
		// Arrange
		cy.crearStockTomate(20);
		cy.abrirInventario();
		// Act
		cy.llenarNumero('#display_amount', '18');
		cy.llenarNumero('#price', '4.9999');
		cy.get('#save-inventory-button').click();
		// Assert
		cy.contains('Esto no puede ser menor que 0 y tiene que ser un número válido con un máximo de 2 cifras decimales').should('be.visible');
		cy.get('.toast-success').should('not.exist');
	});

	it('CU30 - Caso 94 - Rechaza tarea sin campos obligatorios', () => {
		// Arrange
		cy.visit('/chore/new');
		// Act
		cy.get('#description').type('Limpieza a todas las zonas de la casa con la escoba');
		cy.get('#period_interval').clear();
		cy.get('#save-chore-button').click();
		// Assert
		cy.contains('Es necesario un nombre').should('be.visible');
	});
})
