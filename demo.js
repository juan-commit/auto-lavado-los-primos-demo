const storageKey = 'los-primos-clientes-v1';
const services = ['Lavado exterior', 'Limpieza interior', 'Pasteado y encerado'];
const products = ['Aromatizante Little Trees', 'Bombillos LED', 'Juego de alfombras'];
const byId = id => document.getElementById(id);
const register = byId('registro');
const search = byId('busqueda');
const repeat = byId('recompra');
const normalizePlate = input => input.toUpperCase().replace(/[^A-Z0-9]/g, '');
const normalizePhone = input => input.replace(/\D/g, '').replace(/^505(?=\d{8}$)/, '');
let selectedPlate = '';
const read = () => JSON.parse(localStorage.getItem(storageKey) || '[]');
const save = clients => localStorage.setItem(storageKey, JSON.stringify(clients));

for (const form of [register, repeat]) {
  for (const [field, values] of [['service', services], ['product', products]]) {
    form.elements[field].add(new Option('Ninguno', ''));
    for (const value of values) form.elements[field].add(new Option(value, value));
  }
}

function visit(form) {
  return {
    date: new Date().toISOString(),
    service: form.elements.service.value,
    product: form.elements.product.value,
  };
}

function loadExample(interior = false) {
  register.elements.name.value = interior ? 'Mateo Demo' : 'Ana Demo';
  register.elements.plate.value = interior ? 'DEMO002' : 'DEMO123';
  register.elements.phone.value = interior ? '0000 0002' : '0000 0001';
  register.elements.service.value = services[interior ? 1 : 0];
  register.elements.product.value = products[interior ? 2 : 0];
  register.elements.consent.checked = true;
  byId('registro-estado').textContent = 'Ejemplo cargado. Guardá la primera visita.';
}

function showClient(client, status) {
  selectedPlate = client.plate;
  byId('ficha').hidden = false;
  byId('mensaje').hidden = true;
  byId('cliente-nombre').textContent = client.name;
  byId('cliente-datos').textContent = [client.plate, client.phone, client.consent ? 'Permiso simulado' : 'Sin permiso de seguimiento'].filter(Boolean).join(' · ');
  const items = [...client.visits].reverse().map(entry => {
    const item = document.createElement('li');
    const date = new Date(entry.date).toLocaleDateString('es-NI');
    item.textContent = [date, entry.service, entry.product].filter(Boolean).join(' · ');
    return item;
  });
  byId('historial').replaceChildren(...items);
  const latest = client.visits.at(-1);
  repeat.elements.service.value = latest.service;
  repeat.elements.product.value = latest.product;
  byId('reminder').hidden = !client.consent;
  byId('busqueda-estado').textContent = status + ' ' + client.visits.length + (client.visits.length === 1 ? ' visita.' : ' visitas.');
}

byId('example').addEventListener('click', () => loadExample());
const example = new URLSearchParams(location.search).get('ejemplo');
if (example === 'aroma' || example === 'interior') loadExample(example === 'interior');

register.addEventListener('submit', event => {
  event.preventDefault();
  const status = byId('registro-estado');
  const name = register.elements.name.value.trim();
  const plate = normalizePlate(register.elements.plate.value);
  const phone = normalizePhone(register.elements.phone.value);
  const entry = visit(register);
  if (!name || !plate || (!entry.service && !entry.product)) {
    status.textContent = 'Ingresá un nombre, una placa y al menos un servicio o producto.';
    return;
  }
  try {
    const clients = read();
    const known = clients.find(client => client.plate === plate) ||
      clients.find(client => phone && client.phone === phone);
    if (known) {
      status.textContent = 'Este cliente ya tiene una ficha. Podés registrar la compra en su historial.';
      showClient(known, 'Ficha existente.');
      return;
    }
    const client = { name, plate, phone, consent: register.elements.consent.checked, visits: [entry] };
    save([...clients, client]);
    register.reset();
    search.elements.query.value = plate;
    status.textContent = 'Primera visita guardada para ' + plate + '.';
    showClient(client, 'Cliente registrado.');
  } catch {
    status.textContent = 'El navegador no pudo guardar la visita.';
  }
});

search.addEventListener('submit', event => {
  event.preventDefault();
  const query = search.elements.query.value.trim();
  const phone = /^[+\d\s()-]+$/.test(query) ? normalizePhone(query) : '';
  try {
    const client = read().find(item => item.plate === normalizePlate(query) || (phone && item.phone === phone));
    if (client) {
      showClient(client, 'Cliente encontrado.');
      return;
    }
    byId('busqueda-estado').textContent = 'No hay un cliente con esa placa o teléfono.';
  } catch {
    byId('busqueda-estado').textContent = 'El navegador no pudo abrir el historial.';
  }
  selectedPlate = '';
  byId('ficha').hidden = true;
});

repeat.addEventListener('submit', event => {
  event.preventDefault();
  const status = byId('busqueda-estado');
  const entry = visit(repeat);
  if (!entry.service && !entry.product) {
    status.textContent = 'Seleccioná al menos un servicio o producto.';
    return;
  }
  try {
    const clients = read();
    const client = clients.find(item => item.plate === selectedPlate);
    if (!client) {
      status.textContent = 'Buscá el cliente otra vez para registrar la visita.';
      return;
    }
    client.visits.push(entry);
    save(clients);
    showClient(client, 'Recompra registrada.');
  } catch {
    status.textContent = 'El navegador no pudo guardar la recompra.';
  }
});

byId('reminder').addEventListener('click', () => {
  const client = read().find(item => item.plate === selectedPlate);
  if (!client?.consent) return;
  const message = byId('mensaje');
  const product = [...client.visits].reverse().find(entry => entry.product)?.product;
  message.textContent = 'Vista previa de prueba\n\nHola, ' + client.name + '. Te saludamos de Auto Lavado Los Primos. ' +
    (product ? 'Si querés volver a comprar tu ' + product.toLowerCase() + ', podés consultar disponibilidad con nosotros.' :
      'Cuando querás volver a lavar tu vehículo, con gusto te atendemos.');
  message.hidden = false;
});
