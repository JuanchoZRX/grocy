// Guardar en e2e/cypress/e2e/casospaulo.cy.ts. Usar una base de práctica.
export {}

type Id = string | number
interface Fila {
  id: Id
  name?: string
  entity?: string
  product_id?: Id
  shopping_list_id?: Id
  qu_id_stock?: Id
  qu_id_purchase?: Id
  qu_id?: Id
  amount?: Id
}

const api = '/api/objects'
const lista = 1
const refri = 'Refrigeradora'
const congelador = 'Congelador'
const descripcionRefri = 'Es un refrigerador común y corriente'
const descripcionCongelador = 'Es un congelador común y corriente'
const centrado = { scrollBehavior: 'center' as const }

function filas(entidad: string) {
  return cy.request<Fila[]>(api + '/' + entidad).its('body')
}

function crear(entidad: string, datos: Record<string, unknown>) {
  return cy.request<{created_object_id: Id}>('POST', api + '/' + entidad, datos)
    .then(({ body }) => Number(body.created_object_id))
}

function asegurar(entidad: string, nombre: string, datos: Record<string, unknown> = {}) {
  return filas(entidad).then((todas) => {
    const encontrada = todas.find((fila) => fila.name === nombre)
    if (encontrada) return cy.wrap(Number(encontrada.id), { log: false })
    return crear(entidad, { name: nombre, ...datos })
  })
}

function quitar(entidad: string, condicion: (fila: Fila) => boolean) {
  return filas(entidad).then((todas) => {
    return cy.wrap(todas.filter(condicion), { log: false }).each((fila: Fila) => {
      return cy.request('DELETE', api + '/' + entidad + '/' + fila.id)
    })
  })
}

function prepararProducto(nombre: string) {
  return asegurar('locations', 'Fridge').then((ubicacion) => {
    return asegurar('quantity_units', 'Pack', { name_plural: 'Packs' }).then((unidad) => {
      return asegurar('products', nombre, {
        location_id: ubicacion, qu_id_stock: unidad, qu_id_purchase: unidad
      }).then((id) => {
        return cy.request<Fila>(api + '/products/' + id).then(({ body }) => {
          expect(Number(body.qu_id_stock), 'unidad de inventario de ' + nombre).to.eq(unidad)
          expect(Number(body.qu_id_purchase), 'unidad de compra de ' + nombre).to.eq(unidad)
          return id
        })
      })
    })
  })
}

function productoAusente(nombre: string) {
  return filas('products').then((productos) => {
    expect(productos.map((p) => p.name), 'catálogo previo al caso').not.to.include(nombre)
  })
}

function stock(id: number) {
  return cy.request<{stock_amount: Id | null}>('/api/stock/products/' + id)
    .then(({ body }) => Number(body.stock_amount ?? 0))
}

function seleccionarSugerencia(nombre: string) {
  cy.get('#product_id_text_input').clear(centrado)
  cy.get('#product_id_text_input').type(nombre, centrado)
  cy.contains('.dropdown-menu:visible .dropdown-item', new RegExp('^\\s*' + nombre + '\\s*$', 'i'))
    .click(centrado)
  cy.get('#product_id option:selected').should(($opcion) => {
    expect($opcion.text().trim()).to.eq(nombre)
  })
  cy.get('#qu_id option:selected').should('contain.text', 'Pack')
}


function escribirCantidad(valor: number) {
  cy.get('#display_amount').should('be.visible').and('be.enabled')
  cy.get('#display_amount').focus()
  cy.get('#display_amount').clear({ force: true })
  cy.get('#display_amount').type(String(valor), { force: true })
  cy.get('#display_amount').should('have.value', String(valor))
}

function productoDesconocido(nombre: string) {
  cy.get('#product_id_text_input').clear(centrado)
  cy.get('#product_id_text_input').type(nombre, centrado).blur()
  cy.contains('.bootbox .modal-title', 'Crear o asignar un producto').should('be.visible')
  cy.get('.bootbox .bootbox-body').should('contain.text', nombre)
  cy.get('.bootbox .productpicker-workflow-cancel-button').click(centrado)
}

function llenarCompra(cantidad: number, fecha: string, precio?: number) {
  cy.visit('/purchase')
  seleccionarSugerencia('Papa')
  // Grocy programa este foco después de rellenar los valores del producto.
  cy.focused().should('have.id', 'display_amount')
  cy.get('#location_id option:selected').then(($opcion) => {
    if ($opcion.text().trim() !== 'Fridge') {
      cy.get('#location_id_text_input').clear(centrado).type('Fridge{enter}', centrado)
    }
  })
  cy.get('#location_id option:selected').should('contain.text', 'Fridge')
  cy.get('#best_before_date input').clear(centrado)
  cy.get('#best_before_date input').type(fecha, centrado)
  cy.get('#price').focus()
  cy.get('#best_before_date input').should('have.value', fecha)
  cy.get('#price').clear(centrado)
  if (precio !== undefined) {
    cy.get('#price-type-unit-price').check({ force: true })
    cy.get('#price').type(precio.toFixed(2), centrado)
  }
  escribirCantidad(cantidad)
}

function compraValida(cantidad: number, fecha: string, precio?: number) {
  prepararProducto('Papa').then((id) => {
    stock(id).then((inicial) => {
      llenarCompra(cantidad, fecha, precio)
      cy.get('#display_amount').blur()
      cy.get('#product_id').should('have.value', String(id))
      cy.get('#amount').should(($campo) => {
        expect(Number($campo.val()), 'cantidad interna de compra').to.eq(cantidad)
      })
      cy.get('#best_before_date input').should('have.value', fecha)
      if (precio === undefined) cy.get('#price').should('have.value', '')
      cy.get('.combobox-menu-visible').should('not.exist')
      cy.get('#purchase-form').should(($form) => {
        const invalidos = $form.find('input:invalid, select:invalid, textarea:invalid')
          .toArray().map((campo) => campo.id || campo.getAttribute('name'))
        expect(invalidos, 'campos inválidos antes de Guardar').to.deep.eq([])
      })
      cy.intercept({ method: 'GET', pathname: '/api/stock/products/' + id }).as('detalleAlGuardar')
      cy.intercept({ method: 'POST', pathname: '/api/stock/products/' + id + '/add' }).as('compra')
      cy.get('#save-purchase-button').click(centrado)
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
      cy.get('#stock-overview-table td[data-product-id="' + id + '"]')
        .should('contain.text', 'Papa')
      stock(id).should('eq', inicial + cantidad)
    })
  })
}

function errorNumerico(campo: string, minimo: RegExp, decimales: number) {
  cy.get('#group-' + campo + ' .invalid-feedback').should('be.visible').and(($aviso) => {
    const mensaje = $aviso.text().replace(/\s+/g, ' ')
    expect(mensaje).to.match(minimo)
    expect(mensaje).to.include(decimales + ' cifras decimales')
  })
}

function prepararUbicacion(nombre: string, descripcion: string) {
  return asegurar('locations', nombre, { description: descripcion, active: 1, is_freezer: 1 })
}

function editarUbicacion(nombre: string) {
  cy.visit('/locations')
  cy.contains('#locations-table td', new RegExp('^\\s*' + nombre + '\\s*$'))
    .closest('tr').find('a[href*="/location/"]').invoke('attr', 'href').then((href) => {
      cy.visit(href!.split('?')[0])
    })
  cy.get('#name').should('have.value', nombre)
}

function guardarUbicacion(nombre: string, descripcion: string) {
  cy.get('#name').clear(centrado).type(nombre, centrado)
  cy.get('#active').check({ force: true })
  cy.get('#description').clear(centrado).type(descripcion, centrado)
  cy.get('#is_freezer').check({ force: true })
  cy.get('#save-location-button').click(centrado)
}

function contarUbicacion(nombre: string, cantidad: number) {
  filas('locations').then((todas) => {
    expect(todas.filter((fila) => fila.name === nombre), nombre).to.have.length(cantidad)
  })
}

function errorDuplicado() {
  cy.contains('.toast-error', 'Error al guardar, probablemente este artículo ya existe')
    .should('be.visible')
}

function esEntradaDePapa(fila: Fila, papa: number) {
  return Number(fila.shopping_list_id) === lista && Number(fila.product_id) === papa
}

function prepararEntradaPapa() {
  return prepararProducto('Papa').then((papa) => {
    return quitar('shopping_list', (fila) => esEntradaDePapa(fila, papa)).then(() => {
      return asegurar('quantity_units', 'Pack').then((unidad) =>
        crear('shopping_list', { shopping_list_id: lista, product_id: papa, qu_id: unidad, amount: 1 })
      )
    })
  })
}

function abrirAltaArticulo() {
  cy.visit('/shoppinglist?list=' + lista)
  cy.get('#shoppinglist-table').should('exist')
  cy.visit('/shoppinglistitem/new?list=' + lista)
  cy.focused().should('have.id', 'product_id_text_input')
}

function editarArticulo(id: number) {
  cy.visit('/shoppinglist?list=' + lista)
  cy.get('#shoppinglistitem-' + id + '-row').should('contain.text', 'Papa')
  cy.visit('/shoppinglistitem/' + id + '?list=' + lista)
  cy.get('#product_id_text_input').should('have.value', 'Papa')
  cy.get('#qu_id option:selected').should('contain.text', 'Pack')
  cy.focused().should('have.id', 'display_amount')
}

function llenarCampoPrueba() {
  cy.visit('/userfields')
  cy.get('#new-userfield-button').should('exist')
  cy.visit('/userfield/new')
  cy.focused().should('have.id', 'entity')
  cy.get('#entity').select('products')
  cy.get('#name').type('Prueba', centrado).should('have.value', 'Prueba')
  cy.get('#sort_number').clear(centrado).type('1', centrado)
  cy.get('#type').select('text-single-line')
  cy.get('#show_as_column_in_tables').uncheck({ force: true })
  cy.get('#input_required').uncheck({ force: true })
  cy.get('#caption').click(centrado)
  cy.focused().should('have.id', 'caption')
  cy.get('#caption').type('Esto es una leyenda', centrado)
  cy.get('#caption').should('have.value', 'Esto es una leyenda')
}

describe('Grocy - Paulo - CP26 a CP37 y CP39 a CP41', {
  viewportWidth: 1440,
  viewportHeight: 900,
  scrollBehavior: 'center'
}, () => {
  beforeEach(() => {
    cy.login()
  })

  it('CP26 - Compra 1 Pack de Papa sin precio', () => {
    compraValida(1, '2027-02-11')
  })

  it('CP27 - Rechaza la compra de Avion inexistente', () => {
    productoAusente('Avion')
    cy.visit('/purchase')
    productoDesconocido('Avion')
    productoAusente('Avion')
  })

  it('CP28 - Compra 3 Packs de Papa con precio 100', () => {
    compraValida(3, '2027-02-11', 100)
  })

  it('CP29 - Rechaza cantidad -2 al comprar Papa', () => {
    prepararProducto('Papa').then((id) => {
      stock(id).then((antes) => {
        llenarCompra(-2, '2027-02-11', 100)
        cy.get('#save-purchase-button').click(centrado)
        errorNumerico('display_amount', /menor que 0[.,]0001\b/i, 4)
        stock(id).should('eq', antes)
      })
    })
  })

  it('CP30 - Compra 1 Pack de Papa con precio 100', () => {
    compraValida(1, '2026-02-11', 100)
  })

  it('CP31 - Advierte fecha anterior y rechaza precio -100', () => {
    prepararProducto('Papa').then((id) => {
      stock(id).then((antes) => {
        llenarCompra(1, '2026-02-11', -100)
        cy.get('#datetimepicker-earlier-than-info').should('be.visible')
        cy.get('#save-purchase-button').click(centrado)
        errorNumerico('price', /menor que 0\s/i, 2)
        stock(id).should('eq', antes)
      })
    })
  })

  it('CP32 - Crea Refrigeradora', () => {
    quitar('locations', (fila) => fila.name === refri)
    cy.visit('/location/new')
    guardarUbicacion(refri, descripcionRefri)
    cy.location('pathname').should('eq', '/locations')
    cy.contains('#locations-table tbody tr', refri).should('contain.text', descripcionRefri)
    contarUbicacion(refri, 1)
  })

  it('CP33 - Rechaza Refrigeradora duplicada', () => {
    prepararUbicacion(refri, descripcionRefri)
    cy.visit('/location/new')
    guardarUbicacion(refri, descripcionRefri)
    errorDuplicado()
    contarUbicacion(refri, 1)
  })

  it('CP34 - Renombra Refrigeradora a Congelador', () => {
    quitar('locations', (fila) => fila.name === congelador)
    prepararUbicacion(refri, descripcionRefri).then((id) => {
      editarUbicacion(refri)
      guardarUbicacion(congelador, descripcionCongelador)
      cy.location('pathname').should('eq', '/locations')
      cy.contains('#locations-table tbody tr', congelador).should('contain.text', descripcionCongelador)
      cy.request(api + '/locations/' + id).then(({ body }) => {
        expect(body.name).to.eq(congelador)
        expect(Number(body.active)).to.eq(1)
        expect(Number(body.is_freezer)).to.eq(1)
      })
      contarUbicacion(refri, 0)
    })
  })

  it('CP35 - Rechaza un nombre de ubicación ocupado al editar', () => {
    prepararUbicacion(congelador, descripcionCongelador)
    prepararUbicacion(refri, descripcionRefri).then((id) => {
      editarUbicacion(refri)
      guardarUbicacion(congelador, descripcionCongelador)
      errorDuplicado()
      cy.request(api + '/locations/' + id).its('body.name').should('eq', refri)
      contarUbicacion(congelador, 1)
    })
  })

  it('CP36 - Agrega 1 Pack de Papa a la lista de compras', () => {
    prepararProducto('Papa').then((papa) => {
      quitar('shopping_list', (fila) => esEntradaDePapa(fila, papa))
      abrirAltaArticulo()
      seleccionarSugerencia('Papa')
      cy.get('#product_id').should('have.value', String(papa))
      cy.get('#shoppinglist-form .combobox-menu-visible').should('not.exist')
      cy.get('#display_amount').should('have.value', '1')
      cy.get('#amount').should(($campo) => {
        expect(Number($campo.val()), 'cantidad enviada').to.eq(1)
      })
      cy.get('#note').should('have.value', '')
      cy.get('#shoppinglist-form').should(($form) => {
        const campos = $form.find('input:invalid, select:invalid, textarea:invalid')
          .toArray().map((campo) => campo.id)
        expect(campos, 'campos inválidos con Papa seleccionado').to.deep.eq([])
      })
      cy.intercept('POST', '**/api/objects/shopping_list').as('guardarArticulo')
      cy.get('#save-shoppinglist-button').click(centrado)
      cy.wait('@guardarArticulo').its('response.statusCode').should('be.within', 200, 299)
      cy.location('pathname').should('eq', '/shoppinglist')
      filas('shopping_list').then((todas) => {
        const entradas = todas.filter((fila) => esEntradaDePapa(fila, papa))
        expect(entradas).to.have.length(1)
        expect(Number(entradas[0].amount)).to.eq(1)
        cy.get('#shoppinglistitem-' + entradas[0].id + '-row')
          .should('contain.text', 'Papa').and('contain.text', 'Pack')
      })
    })
  })

  it('CP37 - Rechaza agregar Sandia inexistente a la lista', () => {
    productoAusente('Sandia')
    filas('shopping_list').then((antes) => {
      abrirAltaArticulo()
      // El buscador de Grocy ignora tildes al sugerir coincidencias.
      // Cerrar las sugerencias sin aceptar Sandía cuando se escribe Sandia.
      cy.get('#product_id_text_input').should('have.value', '').type('Sandia', centrado)
      cy.get('#product_id').then(($selector) => {
        if ($selector.hasClass('combobox-menu-visible')) {
          cy.get('#product_id_text_input').type('{esc}', centrado)
        }
      })
      cy.get('#product_id').should('not.have.class', 'combobox-menu-visible')
      cy.get('#product_id_text_input').should('have.value', 'Sandia')
      cy.get('#product_id_text_input').focus().blur()
      cy.contains('.bootbox .modal-title', 'Crear o asignar un producto').should('be.visible')
      cy.get('.bootbox .bootbox-body').should('contain.text', 'Sandia')
      cy.get('.bootbox .productpicker-workflow-cancel-button').click(centrado)
      productoAusente('Sandia')
      filas('shopping_list').then((despues) => {
        const ids = (datos: Fila[]) => datos.filter((f) => Number(f.shopping_list_id) === lista)
          .map((f) => Number(f.id)).sort((a, b) => a - b)
        expect(ids(despues)).to.deep.eq(ids(antes))
      })
    })
  })

  it('CP39 - Rechaza la cantidad -1 al editar un artículo', () => {
    prepararEntradaPapa().then((id) => {
      cy.request(api + '/shopping_list/' + id).then(({ body: antes }) => {
        editarArticulo(id)
        cy.get('#display_amount').should('have.value', '1')
        escribirCantidad(-1)
        cy.get('#save-shoppinglist-button').click(centrado)
        cy.get('#group-display_amount .invalid-feedback').should('be.visible')
          .and('contain.text', 'menor que')
        cy.location('pathname').should('eq', '/shoppinglistitem/' + id)
        cy.request(api + '/shopping_list/' + id).then(({ body: despues }) => {
          expect(Number(despues.product_id)).to.eq(Number(antes.product_id))
          expect(Number(despues.amount)).to.eq(Number(antes.amount))
          expect(Number(despues.qu_id)).to.eq(Number(antes.qu_id))
        })
      })
    })
  })

  it('CP40 - Crea el campo personalizado Prueba para productos', () => {
    quitar('userfields', (f) => f.entity === 'products' && f.name === 'Prueba')
    llenarCampoPrueba()
    cy.intercept('POST', '**/api/objects/userfields').as('guardarCampo')
    cy.get('#save-userfield-button').click(centrado)
    cy.wait('@guardarCampo').its('response.statusCode').should('be.within', 200, 299)
    cy.location('pathname').should('eq', '/userfields')
    cy.contains('#userfields-table tbody td', /^\s*Prueba\s*$/).closest('tr')
      .should('contain.text', 'products').and('contain.text', 'Esto es una leyenda')
      .within(() => {
        cy.contains('td', /^\s*1\s*$/).should('exist')
      })
  })

  it('CP41 - Rechaza duplicar el campo personalizado Prueba en products', () => {
    const esCampoPrueba = (fila: Fila) => fila.entity === 'products' && fila.name === 'Prueba'

    // Este caso también puede ejecutarse por separado del CP40.
    filas('userfields').then((campos) => {
      if (!campos.some(esCampoPrueba)) {
        return crear('userfields', {
          entity: 'products', name: 'Prueba', caption: 'Esto es una leyenda',
          sort_number: 1, type: 'text-single-line',
          show_as_column_in_tables: 0, input_required: 0
        })
      }
    })
    filas('userfields').then((campos) => {
      const originales = campos.filter(esCampoPrueba)
      expect(originales, 'campo existente antes del intento duplicado').to.have.length(1)

      llenarCampoPrueba()
      cy.get('#save-userfield-button').click(centrado)
      errorDuplicado()

      filas('userfields').then((actuales) => {
        expect(actuales.filter(esCampoPrueba).map((campo) => campo.id))
          .to.deep.eq([originales[0].id])
      })
    })
  })
})

