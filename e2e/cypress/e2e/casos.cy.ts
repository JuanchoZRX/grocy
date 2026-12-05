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

// ------------ Funciones para los casos de prueba 51 - 75 ------------

function abrirConsumoTomate() {
	cy.crearStockTomate(20);
	cy.visit('/consume');
	cy.get('#product_id_text_input').type('Tomate');
	cy.get('a.dropdown-item:visible').first().click();
	cy.contains('#location_id option', 'Fridge').then(($ubicacion) => {
		cy.get('#location_id').select($ubicacion.val() as string);
	});
	cy.get('#display_amount').should(($cantidad) => {
		expect(Number($cantidad.attr('max'))).to.eq(20);
	});
}

function comprobarExistenciasTomate(cantidad: number) {
	cy.request('GET', '/api/objects/products').then(({ body }) => {
		const tomate = (body as Registro[]).find((producto) => producto.name === 'Tomate')!;
		cy.request('GET', `/api/stock/products/${tomate.id}`)
			.its('body.stock_amount').should('eq', cantidad);
	});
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

	// ------------ Casos de prueba 76 - 100 ------------

	it('CU16 - Caso 76 - Crear entidad personalizada', () => {
		// Arrange
		cy.contains('a', 'Administrar datos maestros').click();
		cy.contains('a', 'Entidades personalizadas').click();
		cy.contains('a', 'Añadir').click();
		// Act
		cy.wait(1500); // Esperar a que se abra el modal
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
		// Esperar a que el detalle del producto cargue las existencias actuales.
		cy.get('#display_amount').should(($campo) => {
			expect(Number($campo.attr('data-stock-amount'))).to.eq(20)
		});
		// Act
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

	// ------------ Casos de prueba 51 - 75 ------------

	it('CU31 - Caso 51 - Consume una unidad de Tomate', () => {
		// Arrange
		abrirConsumoTomate();
		cy.intercept('POST', '**/api/stock/products/*/consume').as('consumirTomate');

		// Act
		cy.llenarNumero('#display_amount', '1');
		cy.get('#save-consume-button').click();

		// Assert
		cy.wait('@consumirTomate').its('response.statusCode').should('be.within', 200, 299);
		cy.contains('.toast-success', 'Tomate').should('be.visible');
		cy.visit('/stockoverview');
		cy.contains('#stock-overview-table tbody tr', 'Tomate').should('exist');
		comprobarExistenciasTomate(19);
	});

	it('CU32 - Caso 52 - Rechaza consumo superior a las existencias', () => {
		// Arrange
		abrirConsumoTomate();
		cy.intercept('POST', '**/api/stock/products/*/consume').as('consumirTomate');

		// Act
		cy.llenarNumero('#display_amount', '99');
		cy.get('#save-consume-button').click();

		// Assert
		cy.get('#display_amount').should('match', ':invalid');
		cy.contains('#group-display_amount .invalid-feedback', 'Esto tiene que estar entre').should('be.visible');
		cy.get('@consumirTomate.all').should('have.length', 0);
		comprobarExistenciasTomate(20);
	});

	it('CU33 - Caso 53 - Rechaza consumir una cantidad igual a cero', () => {
		// Arrange
		abrirConsumoTomate();
		cy.intercept('POST', '**/api/stock/products/*/consume').as('consumirTomate');

		// Act
		cy.llenarNumero('#display_amount', '0');
		cy.get('#save-consume-button').click();

		// Assert
		cy.get('#display_amount').should('match', ':invalid');
		cy.contains('#group-display_amount .invalid-feedback', 'Esto tiene que estar entre').should('be.visible');
		cy.get('@consumirTomate.all').should('have.length', 0);
		comprobarExistenciasTomate(20);
	});

	it('CU34 - Caso 56 - Crea el grupo de productos Frutas activo', () => {
		// Arrange
		cy.intercept('POST', '**/api/objects/product_groups').as('guardarRegistro');
		cy.visit('/productgroups');
		cy.get('a[href*="/productgroup/new"]').click();

		// Act
		formularioModal().find('#name').type('Frutas');
		formularioModal().find('#active').check({ force: true });
		formularioModal().find('#save-product-group-button').click();

		// Assert
		cy.wait('@guardarRegistro').then(({ response }) => {
			expect(response!.statusCode).to.be.within(200, 299);
			cy.get('.bootbox').should('not.exist');
			cy.contains('#productgroups-table tbody tr', 'Frutas').should('be.visible').and('not.have.class', 'text-muted');
			cy.reload();
			cy.contains('#productgroups-table tbody tr', 'Frutas').should('be.visible');
			cy.request('DELETE', `/api/objects/product_groups/${response!.body.created_object_id}`);
		});
	});

	it('CU35 - Caso 57 - Rechaza un grupo de productos sin nombre', () => {
		// Arrange
		cy.intercept('POST', '**/api/objects/product_groups').as('guardarRegistro');
		cy.visit('/productgroups');
		cy.get('a[href*="/productgroup/new"]').click();

		// Act
		formularioModal().find('#name').clear();
		formularioModal().find('#active').check({ force: true });
		formularioModal().find('#save-product-group-button').click();

		// Assert
		formularioModal().find('#name').should('match', ':invalid');
		formularioModal().find('#name').siblings('.invalid-feedback')
			.should('be.visible').invoke('text').should('match', /Es necesario un nombre|A name is required/);
		cy.get('@guardarRegistro.all').should('have.length', 0);
	});

	it('CU36 - Caso 59 - Muestra el grupo Vegetales solo al incluir desactivados', () => {
		// Arrange
		cy.intercept('POST', '**/api/objects/product_groups').as('guardarRegistro');
		cy.visit('/productgroups');
		cy.get('a[href*="/productgroup/new"]').click();

		// Act
		formularioModal().find('#name').type('Vegetales');
		formularioModal().find('#active').uncheck({ force: true });
		formularioModal().find('#save-product-group-button').click();

		// Assert
		cy.wait('@guardarRegistro').then(({ response }) => {
			expect(response!.statusCode).to.be.within(200, 299);
			cy.get('.bootbox').should('not.exist');
			cy.contains('#productgroups-table tbody tr', 'Vegetales').should('not.exist');
			cy.get('#show-disabled').check({ force: true });
			cy.contains('#productgroups-table tbody tr', 'Vegetales').should('be.visible').and('have.class', 'text-muted');
			cy.get('#show-disabled').uncheck({ force: true });
			cy.contains('#productgroups-table tbody tr', 'Vegetales').should('not.exist');
			cy.request('DELETE', `/api/objects/product_groups/${response!.body.created_object_id}`);
		});
	});

	it('CU37 - Caso 60 - Crea una bateria activa para el control remoto', () => {
		// Arrange
		cy.intercept('POST', '**/api/objects/batteries').as('guardarRegistro');
		cy.visit('/battery/new');

		// Act
		cy.get('#name').type('Batería control remoto');
		cy.get('#active').check({ force: true });
		cy.get('#description').type('Batería recargable');
		cy.get('#used_in').type('Control remoto');
		cy.llenarNumero('#charge_interval_days', '14');
		cy.get('#save-battery-button').click();

		// Assert
		cy.wait('@guardarRegistro').then(({ response }) => {
			expect(response!.statusCode).to.be.within(200, 299);
			cy.location('pathname').should('eq', '/batteries');
			cy.contains('#batteries-table tbody tr', 'Batería control remoto')
				.should('be.visible').and('not.have.class', 'text-muted')
				.and('contain.text', 'Batería recargable').and('contain.text', 'Control remoto').and('contain.text', '14');
			cy.reload();
			cy.contains('#batteries-table tbody tr', 'Batería control remoto').should('be.visible');
			cy.request('DELETE', `/api/objects/batteries/${response!.body.created_object_id}`);
		});
	});

	it('CU38 - Caso 61 - Rechaza una bateria sin nombre', () => {
		// Arrange
		cy.intercept('POST', '**/api/objects/batteries').as('guardarRegistro');
		cy.visit('/battery/new');

		// Act
		cy.get('#name').clear();
		cy.get('#active').check({ force: true });
		cy.get('#description').type('Batería recargable');
		cy.get('#used_in').type('Control remoto');
		cy.llenarNumero('#charge_interval_days', '14');
		cy.get('#save-battery-button').click();

		// Assert
		cy.get('#name').should('match', ':invalid');
		cy.contains('.invalid-feedback', 'Es necesario un nombre').should('be.visible');
		cy.location('pathname').should('eq', '/battery/new');
		cy.get('@guardarRegistro.all').should('have.length', 0);
	});

	it('CU39 - Caso 62 - Muestra la bateria inactiva al incluir desactivados', () => {
		// Arrange
		cy.intercept('POST', '**/api/objects/batteries').as('guardarRegistro');
		cy.visit('/battery/new');

		// Act
		cy.get('#name').type('Batería secundaria del celular');
		cy.get('#active').uncheck({ force: true });
		cy.llenarNumero('#charge_interval_days', '30');
		cy.get('#save-battery-button').click();

		// Assert
		cy.wait('@guardarRegistro').then(({ response }) => {
			expect(response!.statusCode).to.be.within(200, 299);
			cy.location('pathname').should('eq', '/batteries');
			cy.contains('#batteries-table tbody tr', 'Batería secundaria del celular').should('not.exist');
			cy.get('#show-disabled').check({ force: true });
			cy.contains('#batteries-table tbody tr', 'Batería secundaria del celular')
				.should('be.visible').and('have.class', 'text-muted').and('contain.text', '30');
			cy.get('#show-disabled').uncheck({ force: true });
			cy.contains('#batteries-table tbody tr', 'Batería secundaria del celular').should('not.exist');
			cy.request('DELETE', `/api/objects/batteries/${response!.body.created_object_id}`);
		});
	});

	it('CU40 - Caso 63 - Crea la categoria de tareas Limpieza activa', () => {
		// Arrange
		cy.intercept('POST', '**/api/objects/task_categories').as('guardarRegistro');
		cy.visit('/taskcategory/new');

		// Act
		cy.get('#name').type('Limpieza');
		cy.get('#active').check({ force: true });
		cy.get('#save-task-category-button').click();

		// Assert
		cy.wait('@guardarRegistro').then(({ response }) => {
			expect(response!.statusCode).to.be.within(200, 299);
			cy.location('pathname').should('eq', '/taskcategories');
			cy.contains('#taskcategories-table tbody tr', 'Limpieza').should('be.visible').and('not.have.class', 'text-muted');
			cy.reload();
			cy.contains('#taskcategories-table tbody tr', 'Limpieza').should('be.visible');
			cy.request('DELETE', `/api/objects/task_categories/${response!.body.created_object_id}`);
		});
	});

	it('CU41 - Caso 64 - Rechaza una categoria de tareas sin nombre', () => {
		// Arrange
		cy.intercept('POST', '**/api/objects/task_categories').as('guardarRegistro');
		cy.visit('/taskcategory/new');

		// Act
		cy.get('#name').clear();
		cy.get('#active').check({ force: true });
		cy.get('#save-task-category-button').click();

		// Assert
		cy.get('#name').should('match', ':invalid');
		cy.contains('.invalid-feedback', 'Es necesario un nombre').should('be.visible');
		cy.location('pathname').should('eq', '/taskcategory/new');
		cy.get('@guardarRegistro.all').should('have.length', 0);
	});

	it('CU42 - Caso 65 - Muestra la categoria Higiene solo al incluir desactivados', () => {
		// Arrange
		cy.intercept('POST', '**/api/objects/task_categories').as('guardarRegistro');
		cy.visit('/taskcategory/new');

		// Act
		cy.get('#name').type('Higiene');
		cy.get('#active').uncheck({ force: true });
		cy.get('#save-task-category-button').click();

		// Assert
		cy.wait('@guardarRegistro').then(({ response }) => {
			expect(response!.statusCode).to.be.within(200, 299);
			cy.location('pathname').should('eq', '/taskcategories');
			cy.contains('#taskcategories-table tbody tr', 'Higiene').should('not.exist');
			cy.get('#show-disabled').check({ force: true });
			cy.contains('#taskcategories-table tbody tr', 'Higiene').should('be.visible').and('have.class', 'text-muted');
			cy.get('#show-disabled').uncheck({ force: true });
			cy.contains('#taskcategories-table tbody tr', 'Higiene').should('not.exist');
			cy.request('DELETE', `/api/objects/task_categories/${response!.body.created_object_id}`);
		});
	});

	it('CU43 - Caso 66 - Crea la receta Arroz con pollo', () => {
		// Arrange
		cy.intercept('POST', '**/api/objects/recipes').as('guardarRegistro');
		cy.visit('/recipe/new');

		// Act
		cy.get('#name').type('Arroz con pollo');
		cy.llenarNumero('#base_servings', '2');
		cy.get('.note-editable').type('Descripción prueba');
		cy.get('.save-recipe[data-location="return"]').click();

		// Assert
		cy.wait('@guardarRegistro').then(({ response }) => {
			expect(response!.statusCode).to.be.within(200, 299);
			cy.location('pathname').should('eq', '/recipes');
			cy.contains('#recipes-table tbody tr', 'Arroz con pollo').should('exist');
			cy.get('#selectedRecipeCard').should('contain.text', 'Arroz con pollo').and('contain.text', 'Descripción prueba');
			cy.get('#servings-scale').should('have.value', '2');
			cy.reload();
			cy.get('#selectedRecipeCard').should('contain.text', 'Descripción prueba');
			cy.request('DELETE', `/api/objects/recipes/${response!.body.created_object_id}`);
		});
	});

	it('CU44 - Caso 67 - Rechaza una receta sin nombre', () => {
		// Arrange
		cy.intercept('POST', '**/api/objects/recipes').as('guardarRegistro');
		cy.visit('/recipe/new');

		// Act
		cy.get('#name').clear();
		cy.llenarNumero('#base_servings', '2');
		cy.get('.note-editable').type('Descripción prueba');
		cy.get('.save-recipe[data-location="return"]').click();

		// Assert
		cy.get('#name').should('match', ':invalid');
		cy.contains('.invalid-feedback', 'Es necesario un nombre').should('be.visible');
		cy.location('pathname').should('eq', '/recipe/new');
		cy.get('@guardarRegistro.all').should('have.length', 0);
	});

	it('CU45 - Caso 75 - Rechaza una receta con raciones negativas', () => {
		// Arrange
		cy.intercept('POST', '**/api/objects/recipes').as('guardarRegistro');
		cy.visit('/recipe/new');

		// Act
		cy.get('#name').type('Arroz con frijoles');
		cy.llenarNumero('#base_servings', '-1');
		cy.get('.save-recipe[data-location="continue"]').click();

		// Assert
		cy.get('#base_servings').should('match', ':invalid');
		cy.contains('#group-base_servings .invalid-feedback', 'Esto no puede ser menor que').should('be.visible');
		cy.location('pathname').should('eq', '/recipe/new');
		cy.get('@guardarRegistro.all').should('have.length', 0);
	});
});

describe('Casos de prueba - Grocy - Paulo', () => {
	beforeEach(() => {
		cy.login()
		cy.limpiarDatos()
	})

	it('CU46 - Caso 26 - Compra 1 Pack de Papa sin precio', () => {
		// Arrange
		cy.prepararPapa().as('papa', { type: 'static' })
		cy.visit('/purchase')

		// Act
		cy.llenarCompraPapa(1, '2027-02-11')
		cy.get('#price').should('have.value', '')
		cy.guardarCompraValida(1, '2027-02-11')

		// Assert
		cy.comprobarCompraPapa(1, '2027-02-11')
		cy.comprobarStockPapa(1)
	})

	it('CU47 - Caso 27 - Rechaza comprar Avion inexistente', () => {
		// Arrange
		cy.visit('/purchase')

		// Act
		cy.intentarProductoDesconocido('Avion')

		// Assert
		cy.comprobarProductoDesconocido('Avion')
	})

	it('CU48 - Caso 28 - Compra 3 Packs de Papa con precio 100', () => {
		// Arrange
		cy.prepararPapa().as('papa', { type: 'static' })
		cy.visit('/purchase')

		// Act
		cy.llenarCompraPapa(3, '2027-02-11', 100)
		cy.guardarCompraValida(3, '2027-02-11')

		// Assert
		cy.comprobarCompraPapa(3, '2027-02-11', 100)
		cy.comprobarStockPapa(3)
	})

	it('CU49 - Caso 29 - Rechaza comprar una cantidad negativa', () => {
		// Arrange
		cy.prepararPapa().as('papa', { type: 'static' })
		cy.visit('/purchase')

		// Act
		cy.llenarCompraPapa(-2, '2027-02-11', 100)
		cy.get('#save-purchase-button').click()

		// Assert
		cy.get('#group-display_amount .invalid-feedback').should('be.visible')
			.and('contain.text', '4 cifras decimales')
			.invoke('text').should('match', /menor que 0[.,]0001\b/i)
		cy.comprobarStockPapa(0)
	})

	it('CU50 - Caso 30 - Compra 1 Pack de Papa con precio 100', () => {
		// Arrange
		cy.prepararPapa().as('papa', { type: 'static' })
		cy.visit('/purchase')

		// Act
		cy.llenarCompraPapa(1, '2026-02-11', 100)
		cy.guardarCompraValida(1, '2026-02-11')

		// Assert
		cy.comprobarCompraPapa(1, '2026-02-11', 100)
		cy.comprobarStockPapa(1)
	})

	it('CU51 - Caso 31 - Advierte sobre la fecha anterior y rechaza el precio negativo', () => {
		// Arrange
		cy.prepararPapa().as('papa', { type: 'static' })
		cy.visit('/purchase')

		// Act
		cy.llenarCompraPapa(1, '2026-02-11', -100)
		cy.get('#save-purchase-button').click()

		// Assert
		cy.get('#datetimepicker-earlier-than-info').should('be.visible')
		cy.get('#group-price .invalid-feedback').should('be.visible')
			.and('contain.text', 'menor que 0').and('contain.text', '2 cifras decimales')
		cy.comprobarStockPapa(0)
	})

	it('CU52 - Caso 32 - Crea la ubicación Refrigeradora', () => {
		// Arrange
		cy.visit('/location/new')

		// Act
		cy.guardarUbicacionPrueba('Refrigeradora', 'Es un refrigerador común y corriente')

		// Assert
		cy.location('pathname').should('eq', '/locations')
		cy.contains('#locations-table tbody tr', 'Refrigeradora').should('contain.text', 'Es un refrigerador común y corriente')
		cy.contarUbicacion('Refrigeradora', 1)
	})

	it('CU53 - Caso 33 - Rechaza una ubicación duplicada', () => {
		// Arrange
		cy.crearUbicacionPrueba('Refrigeradora')
		cy.visit('/location/new')

		// Act
		cy.guardarUbicacionPrueba('Refrigeradora', 'Es un refrigerador común y corriente')

		// Assert
		cy.contains('.toast-error', 'Error al guardar, probablemente este artículo ya existe').should('be.visible')
		cy.contarUbicacion('Refrigeradora', 1)
	})

	it('CU54 - Caso 34 - Renombra Refrigeradora a Congelador', () => {
		// Arrange
		cy.crearUbicacionPrueba('Refrigeradora')
		cy.editarUbicacionPrueba('Refrigeradora')

		// Act
		cy.guardarUbicacionPrueba('Congelador', 'Es un congelador común y corriente')

		// Assert
		cy.location('pathname').should('eq', '/locations')
		cy.contains('#locations-table tbody tr', 'Congelador').should('contain.text', 'Es un congelador común y corriente')
		cy.contarUbicacion('Refrigeradora', 0)
		cy.contarUbicacion('Congelador', 1)
	})

	it('CU55 - Caso 35 - Rechaza renombrar una ubicación con un nombre ocupado', () => {
		// Arrange
		cy.crearUbicacionPrueba('Refrigeradora')
		cy.crearUbicacionPrueba('Congelador')
		cy.editarUbicacionPrueba('Refrigeradora')

		// Act
		cy.guardarUbicacionPrueba('Congelador', 'Es un congelador común y corriente')

		// Assert
		cy.contains('.toast-error', 'Error al guardar, probablemente este artículo ya existe').should('be.visible')
		cy.contarUbicacion('Refrigeradora', 1)
		cy.contarUbicacion('Congelador', 1)
	})

	it('CU56 - Caso 36 - Agrega 1 Pack de Papa a la lista', () => {
		// Arrange
		cy.prepararPapa()
		cy.abrirAltaArticulo()
		cy.intercept('POST', '**/api/objects/shopping_list').as('guardarArticulo')

		// Act
		cy.seleccionarProductoLista('Papa')
		cy.get('#display_amount').should('have.value', '1')
		cy.get('#note').should('have.value', '')
		cy.get('#save-shoppinglist-button').click()

		// Assert
		cy.wait('@guardarArticulo').its('response.statusCode').should('be.within', 200, 299)
		cy.location('pathname').should('eq', '/shoppinglist')
		cy.contains('#shoppinglist-table tr', /\bPapa\b/).within(() => {
			cy.contains('td', 'Pack').find('.locale-number-quantity-amount').should('have.text', '1')
		})
	})

	it('CU57 - Caso 37 - Rechaza agregar Sandia inexistente a la lista', () => {
		// Arrange
		cy.estadoListaCompra().as('listaInicial', { type: 'static' })
		cy.abrirAltaArticulo()

		// Act
		cy.intentarProductoDesconocido('Sandia')

		// Assert
		cy.comprobarProductoDesconocido('Sandia')
		cy.get<number[]>('@listaInicial').then((antes) => {
			cy.estadoListaCompra().should('deep.equal', antes)
		})
	})

	it('CU58 - Caso 39 - Rechaza editar una entrada de Papa con cantidad -1', () => {
		// Arrange
		cy.prepararEdicionPapa()

		// Act
		cy.escribirCantidadGrocy(-1)
		cy.get('#save-shoppinglist-button').click()

		// Assert
		cy.get('#group-display_amount .invalid-feedback').should('be.visible').and('contain.text', 'menor que')
		cy.comprobarEntradaPapaOriginal()
	})

	it('CU59 - Caso 40 - Crea el campo personalizado Prueba', () => {
		// Arrange
		cy.prepararCampoPrueba(false)
		cy.visit('/userfield/new')

		// Act
		cy.llenarCampoPrueba()
		cy.get('#save-userfield-button').click()

		// Assert
		cy.location('pathname').should('eq', '/userfields')
		cy.contains('#userfields-table td', /^\s*Prueba\s*$/).closest('tr')
			.should('contain.text', 'products').and('contain.text', 'Esto es una leyenda')
			.within(() => { cy.contains('td', /^\s*1\s*$/).should('exist') })
	})

	it('CU60 - Caso 41 - Rechaza duplicar el campo personalizado Prueba', () => {
		// Arrange
		cy.prepararCampoPrueba(true)
		cy.visit('/userfield/new')

		// Act
		cy.llenarCampoPrueba()
		cy.get('#save-userfield-button').click()

		// Assert
		cy.contains('.toast-error', 'Error al guardar, probablemente este artículo ya existe').should('be.visible')
		cy.contarCamposPrueba().should('eq', 1)
	})
})
