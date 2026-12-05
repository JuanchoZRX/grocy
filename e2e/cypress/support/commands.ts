declare namespace Cypress {
	interface Chainable {
		login(): Chainable<void>
		sembrarDatos(): Chainable<void>
		limpiarDatos(): Chainable<void>

		crearEntidadNota(): Chainable<void>
        abrirEntidadNota(): Chainable<void>
		eliminarEntidadNota(): Chainable<void>
        crearStockTomate(cantidad?: number): Chainable<void>
		llenarNumero(selector: string, valor: string): Chainable<void>
		abrirInventario(): Chainable<void>
	}
}

function api(ruta: string, metodo = 'GET', datos?: object) {
	return fetch(`/api/objects/${ruta}`, {
		method: metodo,
		headers: datos ? { 'Content-Type': 'application/json' } : undefined,
		body: datos ? JSON.stringify(datos) : undefined
	}).then((respuesta) => {
		if (!respuesta.ok) {
			throw new Error(`${metodo} /api/objects/${ruta} respondió ${respuesta.status}`)
		}

		return respuesta.status === 204 ? null : respuesta.json()
	})
}

Cypress.Commands.add('login', () => {
	cy.session('admin', () => {
		cy.visit('/login')
		cy.get('#username').type('admin')
		cy.get('#password_input').type('admin')
		cy.get('#login-button').click()
		cy.location('pathname', { timeout: 15000 }).should('not.eq', '/login')
	})
})

Cypress.Commands.add('limpiarDatos', () => {
	cy.visit('/')

	return cy.then({ timeout: 20000 },async () => {
		for (const entidad of ['products', 'quantity_units', 'locations', 'shopping_locations', 'tasks']) {
			for (const objeto of (await api(entidad)) as Array<{ id: number }>) {
				await api(`${entidad}/${objeto.id}`, 'DELETE')
			}
		}
	})
})

Cypress.Commands.add('sembrarDatos', () => {
	return cy.then({ timeout: 20000 },async () => {
		for (const [entidad, nombres] of Object.entries({
			locations: ['Fridge', 'Cocina'],
			quantity_units: ['Pack', 'Piece'],
			shopping_locations: ['Automercado', 'pricesmart', 'Pali'],
			tasks: ['Barrer']
		})) {
			for (const nombre of nombres) await api(entidad, 'POST', { name: nombre })
		}

		const [ubicaciones, unidades] = (await Promise.all([api('locations'), api('quantity_units')])) as Array<
			Array<{ id: number; name: string }>
		>
		const ubicacion = ubicaciones.find((fila) => fila.name === 'Fridge')!.id
		const unidad = unidades.find((fila) => fila.name === 'Pack')!.id

		for (const nombre of ['Tomate', 'harina', 'Pollo', 'Helado', 'Miel']) {
			await api('products', 'POST', {
				name: nombre,
				location_id: ubicacion,
				qu_id_purchase: unidad,
				qu_id_stock: unidad
			})
		}
	})
})

// Para crear el stock de 20 tomates, se usa en muchas pruebas (76-100).
Cypress.Commands.add('crearStockTomate', (cantidad = 20) => {
    cy.request('GET', '/api/objects/products').then(({ body }) => {
        const tomate = (body as Array<{ id: number; name: string }>).find(x => x.name === 'Tomate');
        if (!tomate) {throw new Error('No existe el producto Tomate');}
        cy.request('POST', `/api/stock/products/${tomate.id}/add`, {
            amount: cantidad,
            best_before_date: '2027-01-29'
        });
    });
});

Cypress.Commands.add('abrirEntidadNota', () => {
    cy.visit('/userentities');
    cy.contains('#userentities-table tbody tr', 'Nota')
        .find('a[href*="/userentity/"]').first().invoke('attr', 'href')
        .then(href => {
            cy.visit(href!.replace('?embedded', ''));
        });
});

Cypress.Commands.add('eliminarEntidadNota', () => {
    return cy.then(async () => {
        const registros = await api('userentities') as Array<{
            id: number;
            name: string;
        }>;
        const nota = registros.find(x => x.name === 'Nota');
        if (nota) {await api(`userentities/${nota.id}`, 'DELETE');}
    });
});

Cypress.Commands.add('crearEntidadNota', () => {
    return cy.then(async () => {
        // Consultamos si la entidad Nota ya existe.
        const registros = await api('userentities') as Registro[];
        const actual = registros.find(x => x.name === 'Nota');
        // Eliminamos la entidad Nota si ya existía.
        if (actual) {await api(`userentities/${actual.id}`, 'DELETE');}
        // Creamos la entidad Nota.
        await api('userentities', 'POST', {
            name: 'Nota',
            caption: 'Indicaciones particulares',
            description: 'Entidad para hacer anotaciones'
        });
    });
});

Cypress.Commands.add('llenarNumero', (selector, valor) => {
    cy.get(selector).should('be.visible').and('be.enabled').click().type('{selectall}{backspace}' + valor);
});

Cypress.Commands.add('abrirInventario', () => {
    cy.visit('/inventory');
    cy.get('#product_id_text_input').type('Tomate');
	cy.get('a.dropdown-item:visible').first().click();
});

// Comandos Paulo 
declare namespace Cypress {
	interface Chainable {
		prepararPapa(): Chainable<number>
		seleccionarProductoLista(nombre: string): Chainable<void>
		escribirCantidadGrocy(valor: number): Chainable<void>
		llenarCompraPapa(cantidad: number, fecha: string, precio?: number): Chainable<void>
		guardarCompraValida(cantidad: number, fecha: string): Chainable<void>
		comprobarCompraPapa(cantidad: number, fecha: string, precio?: number): Chainable<void>
		comprobarStockPapa(cantidad: number): Chainable<void>
		crearUbicacionPrueba(nombre: string): Chainable<void>
		editarUbicacionPrueba(nombre: string): Chainable<void>
		guardarUbicacionPrueba(nombre: string, descripcion: string): Chainable<void>
		contarUbicacion(nombre: string, cantidad: number): Chainable<void>
		abrirAltaArticulo(): Chainable<void>
		prepararEdicionPapa(): Chainable<void>
		comprobarEntradaPapaOriginal(): Chainable<void>
		contarCamposPrueba(): Chainable<number>
		crearEntradaPapa(): Chainable<number>
		editarEntradaPapa(id: number): Chainable<void>
		estadoListaCompra(): Chainable<number[]>
		intentarProductoDesconocido(nombre: string): Chainable<void>
		comprobarProductoDesconocido(nombre: string): Chainable<void>
		prepararCampoPrueba(existente: boolean): Chainable<void>
		llenarCampoPrueba(): Chainable<void>
	}
}

Cypress.Commands.add('prepararPapa', () => {
    return cy.then(async () => {
        const ubicaciones = await api('locations') as Registro[];
        const unidades = await api('quantity_units') as Registro[];
        const lugar = ubicaciones.find(x => x.name === 'Fridge');
        const unidad = unidades.find(x => x.name === 'Pack');
        if (!lugar || !unidad) {throw new Error('Faltan los datos iniciales de Grocy');}

        const papa = await api('products', 'POST', {
            name: 'Papa',
            location_id: lugar.id,
            qu_id_stock: unidad.id,
            qu_id_purchase: unidad.id
        });
        return Number(papa.created_object_id);
    });
});

Cypress.Commands.add('seleccionarProductoLista', (nombre) => {
	cy.get('#product_id_text_input').clear({ scrollBehavior: 'center' })
	cy.get('#product_id_text_input').type(nombre, { scrollBehavior: 'center' })
	cy.contains('.dropdown-menu:visible .dropdown-item', new RegExp('^\\s*' + nombre + '\\s*$', 'i'))
		.click({ scrollBehavior: 'center' })
	cy.get('#product_id option:selected').should(($opcion) => {
		expect($opcion.text().trim()).to.eq(nombre)
	})
	cy.get('#qu_id option:selected').should('contain.text', 'Pack')
})

Cypress.Commands.add('escribirCantidadGrocy', (valor) => {
	cy.get('#display_amount').should('be.visible').and('be.enabled')
	cy.get('#display_amount').focus()
	cy.get('#display_amount').clear({ force: true })
	cy.get('#display_amount').type(String(valor), { force: true })
	cy.get('#display_amount').should('have.value', String(valor))
})

Cypress.Commands.add('llenarCompraPapa', (cantidad, fecha, precio) => {
    cy.seleccionarProductoLista('Papa');
    cy.focused().should('have.id', 'display_amount');
    cy.get('#location_id option:selected').then(($opcion) => {
        if ($opcion.text().trim() !== 'Fridge') {
            cy.get('#location_id_text_input').clear().type('Fridge');
            cy.contains('.dropdown-menu:visible .dropdown-item', 'Fridge').click();
        }
    });
    cy.get('#location_id option:selected').should('contain.text', 'Fridge');
    cy.get('#best_before_date input').clear();
    cy.get('#best_before_date input').type(fecha);
    cy.get('#price').focus();
    cy.get('#best_before_date input').should('have.value', fecha);
    cy.get('#price').clear();

    if (precio !== undefined) {
        cy.get('#price-type-unit-price').check({ force: true });
        cy.get('#price').type(precio.toFixed(2));
    }
    cy.escribirCantidadGrocy(cantidad);
});

Cypress.Commands.add('guardarCompraValida', (cantidad, fecha) => {
	cy.get('#display_amount').blur()
	cy.get('#amount').should(($campo) => {
		expect(Number($campo.val()), 'cantidad interna de compra').to.eq(cantidad)
	})
	cy.get('#best_before_date input').should('have.value', fecha)
	cy.get('.combobox-menu-visible').should('not.exist')
	cy.get('#purchase-form').should(($form) => {
		const invalidos = $form.find('input:invalid, select:invalid, textarea:invalid')
			.toArray().map((campo) => campo.id)
		expect(invalidos, 'campos inválidos antes de guardar').to.deep.eq([])
	})
	cy.get('#product_id').invoke('val').then((id) => {
		cy.intercept('GET', '/api/stock/products/' + id).as('detalleAlGuardar')
		cy.intercept('POST', '/api/stock/products/' + id + '/add').as('compra')
	})
	cy.get('#save-purchase-button').click()
})

Cypress.Commands.add('comprobarCompraPapa', (cantidad, fecha, precio) => {
	cy.wait('@detalleAlGuardar').its('response.statusCode').should('eq', 200)
	cy.wait('@compra').then(({ request, response }) => {
		expect(response?.statusCode).to.be.within(200, 299)
		expect(Number(request.body.amount)).to.eq(cantidad)
		expect(request.body.best_before_date).to.eq(fecha)
		if (precio !== undefined) expect(Number(request.body.price)).to.eq(precio)
	})
	cy.get('.toast-success').should('be.visible').and(($aviso) => {
		expect($aviso.text()).to.match(new RegExp('Añadido\\s+' + cantidad + '\\s+Packs?\\s+de\\s+Papa', 'i'))
	})
	cy.visit('/stockoverview')
	cy.contains('#stock-overview-table td.productcard-trigger', /^\s*Papa\s*$/).should('be.visible')
})

Cypress.Commands.add('comprobarStockPapa', (cantidad) => {
	cy.get<number>('@papa').then((id) => {
		cy.request('/api/stock/products/' + id).then(({ body }) => {
			expect(Number(body.stock_amount ?? 0)).to.eq(cantidad)
		})
	})
})

Cypress.Commands.add('crearUbicacionPrueba', (nombre) => {
	cy.request('POST', '/api/objects/locations', { name: nombre, active: 1, is_freezer: 1 })
})

Cypress.Commands.add('editarUbicacionPrueba', (nombre) => {
	cy.visit('/locations')
	cy.contains('#locations-table td', new RegExp('^\\s*' + nombre + '\\s*$'))
		.closest('tr').find('a[href*="/location/"]').invoke('attr', 'href').then((href) => {
			cy.visit(href!.split('?')[0])
		})
	cy.get('#name').should('have.value', nombre)
})

Cypress.Commands.add('guardarUbicacionPrueba', (nombre, descripcion) => {
	cy.get('#name').clear({ scrollBehavior: 'center' }).type(nombre, { scrollBehavior: 'center' })
	cy.get('#active').check({ force: true })
	cy.get('#description').clear({ scrollBehavior: 'center' }).type(descripcion, { scrollBehavior: 'center' })
	cy.get('#is_freezer').check({ force: true })
	cy.get('#save-location-button').click({ scrollBehavior: 'center' })
})

Cypress.Commands.add('contarUbicacion', (nombre, cantidad) => {
	cy.request<Registro[]>('/api/objects/locations').then(({ body }) => {
		expect(body.filter((ubicacion) => ubicacion.name === nombre), nombre).to.have.length(cantidad)
	})
})

Cypress.Commands.add('abrirAltaArticulo', () => {
	cy.visit('/shoppinglist?list=1')
	cy.get('#shoppinglist-table').should('exist')
	cy.visit('/shoppinglistitem/new?list=1')
	cy.focused().should('have.id', 'product_id_text_input')
})

Cypress.Commands.add('crearEntradaPapa', () => {
	return cy.prepararPapa().then((id) => {
		return cy.request('/api/objects/products/' + id).then(({ body }) => {
			return cy.request('POST', '/api/objects/shopping_list', {
				shopping_list_id: 1, product_id: id, qu_id: body.qu_id_stock, amount: 1
			}).then(({ body: entrada }) => Number(entrada.created_object_id))
		})
	})
})

Cypress.Commands.add('editarEntradaPapa', (id) => {
	cy.visit('/shoppinglist?list=1')
	cy.get('#shoppinglistitem-' + id + '-row').should('contain.text', 'Papa')
	cy.visit('/shoppinglistitem/' + id + '?list=1')
	cy.get('#product_id_text_input').should('have.value', 'Papa')
	cy.get('#qu_id option:selected').should('contain.text', 'Pack')
	cy.focused().should('have.id', 'display_amount')
})

Cypress.Commands.add('estadoListaCompra', () => {
	return cy.request<Array<{id: number; shopping_list_id: number}>>('/api/objects/shopping_list')
		.then(({ body }) => body.filter((fila) => Number(fila.shopping_list_id) === 1)
			.map((fila) => Number(fila.id)).sort((a, b) => a - b))
})

Cypress.Commands.add('intentarProductoDesconocido', (nombre) => {
	cy.get('#product_id_text_input').should('have.value', '').type(nombre).blur()
})

Cypress.Commands.add('comprobarProductoDesconocido', (nombre) => {
	cy.contains('.bootbox .modal-title', 'Crear o asignar un producto').should('be.visible')
	cy.get('.bootbox .bootbox-body').should('contain.text', nombre)
	cy.get('.productpicker-workflow-cancel-button').click()
	cy.request<Registro[]>('/api/objects/products').then(({ body }) => {
		expect(body.map((p) => p.name)).not.to.include(nombre)
	})
})

Cypress.Commands.add('prepararCampoPrueba', (existente) => {
	return cy.then(async () => {
		const campos = await api('userfields') as Array<Registro & { entity: string }>
		const actual = campos.find((campo) => campo.entity === 'products' && campo.name === 'Prueba')
		if (actual && !existente) await api('userfields/' + actual.id, 'DELETE')
		if (!actual && existente) await api('userfields', 'POST', {
			entity: 'products', name: 'Prueba', caption: 'Esto es una leyenda',
			sort_number: 1, type: 'text-single-line', input_required: 0, show_as_column_in_tables: 0
		})
	})
})

Cypress.Commands.add('llenarCampoPrueba', () => {
	cy.focused().should('have.id', 'entity')
	cy.get('#entity').select('products')
	cy.get('#name').type('Prueba', { scrollBehavior: 'center' }).should('have.value', 'Prueba')
	cy.get('#sort_number').clear({ scrollBehavior: 'center' }).type('1', { scrollBehavior: 'center' })
	cy.get('#type').select('text-single-line')
	cy.get('#show_as_column_in_tables').uncheck({ force: true })
	cy.get('#input_required').uncheck({ force: true })
	cy.get('#caption').click({ scrollBehavior: 'center' })
	cy.focused().should('have.id', 'caption')
	cy.get('#caption').type('Esto es una leyenda', { scrollBehavior: 'center' })
	cy.get('#caption').should('have.value', 'Esto es una leyenda')
})

Cypress.Commands.add('prepararEdicionPapa', () => {
	cy.crearEntradaPapa().then((id) => {
		cy.request('/api/objects/shopping_list/' + id).its('body').as('entradaInicial', { type: 'static' })
		cy.editarEntradaPapa(id)
	})
})

Cypress.Commands.add('comprobarEntradaPapaOriginal', () => {
	cy.get<{ id: number; amount: number; product_id: number; qu_id: number }>('@entradaInicial').then((antes) => {
		cy.location('pathname').should('eq', '/shoppinglistitem/' + antes.id)
		cy.request('/api/objects/shopping_list/' + antes.id).its('body').should('deep.include', {
			product_id: antes.product_id, amount: antes.amount, qu_id: antes.qu_id
		})
	})
})

Cypress.Commands.add('contarCamposPrueba', () => {
	return cy.request<Array<Registro & { entity: string }>>('/api/objects/userfields')
		.then(({ body }) => body.filter((campo) => campo.entity === 'products' && campo.name === 'Prueba').length)
})
