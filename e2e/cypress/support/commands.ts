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

	return cy.then(async () => {
		for (const entidad of ['products', 'quantity_units', 'locations', 'shopping_locations', 'tasks']) {
			for (const objeto of (await api(entidad)) as Array<{ id: number }>) {
				await api(`${entidad}/${objeto.id}`, 'DELETE')
			}
		}
	})
})

Cypress.Commands.add('sembrarDatos', () => {
	return cy.then(async () => {
		for (const [entidad, nombres] of Object.entries({
			locations: ['Refrigeradora', 'Cocina'],
			quantity_units: ['Pack', 'Piece'],
			shopping_locations: ['Automercado', 'pricesmart', 'Pali'],
			tasks: ['Barrer']
		})) {
			for (const nombre of nombres) await api(entidad, 'POST', { name: nombre })
		}

		const [ubicaciones, unidades] = (await Promise.all([api('locations'), api('quantity_units')])) as Array<
			Array<{ id: number; name: string }>
		>
		const ubicacion = ubicaciones.find((fila) => fila.name === 'Refrigeradora')!.id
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