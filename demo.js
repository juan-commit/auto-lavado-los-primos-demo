const storageKey = 'los-primos-clientes-v1';
const services = ['Lavado exterior', 'Limpieza interior', 'Pasteado y encerado'];
const products = ['Aromatizante Little Trees', 'Bombillos LED', 'Juego de alfombras'];
const byId = id => document.getElementById(id);
const register = byId('registro');
const search = byId('busqueda');
const repeat = byId('recompra');

const login = byId('login');
const sessionKey = 'los-primos-admin-demo';
const credentials = { user: 'admin', password: 'los-primos-demo' };

function signedIn() {
  return sessionStorage.getItem(sessionKey) === '1';
}

function showAccess() {
  const active = signedIn();
  byId('acceso').hidden = active;
  byId('panel-clientes').hidden = !active;
}

byId('ejemplo-acceso').addEventListener('click', () => {
  login.elements.user.value = credentials.user;
  login.elements.password.value = credentials.password;
});

login.addEventListener('submit', event => {
  event.preventDefault();
  const notice = byId('acceso-estado');
  if (login.elements.user.value.trim() !== credentials.user ||
      login.elements.password.value !== credentials.password) {
    notice.textContent = 'Revisá el usuario y la contraseña de la demo.';
    return;
  }
  sessionStorage.setItem(sessionKey, '1');
  login.reset();
  notice.textContent = '';
  showAccess();
  byId('panel-heading').focus();
});

byId('salir').addEventListener('click', () => {
  sessionStorage.removeItem(sessionKey);
  selectedPlate = '';
  register.reset();
  search.reset();
  repeat.reset();
  byId('ficha').hidden = true;
  byId('recordatorio').hidden = true;
  byId('whatsapp-recordatorio').removeAttribute('href');
  byId('registro-estado').textContent = '';
  byId('busqueda-estado').textContent = '';
  showAccess();
  login.elements.user.focus();
});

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
  byId('recordatorio').hidden = true;
  byId('whatsapp-recordatorio').removeAttribute('href');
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
  if (!signedIn()) return;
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
  if (!signedIn()) return;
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
  if (!signedIn()) return;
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
  if (!signedIn()) return;
  const client = read().find(item => item.plate === selectedPlate);
  if (!client?.consent) return;
  const product = [...client.visits].reverse().find(entry => entry.product)?.product;
  const text = 'Hola, ' + client.name + '. Te saludamos de Auto Lavado Los Primos. ' +
    (product ? 'Si querés volver a comprar ' + product + ', podés consultar disponibilidad con nosotros.' :
      'Cuando querás volver a lavar tu vehículo, con gusto te atendemos.');
  const phone = client.phone || '';
  const recipient = /^\d{8}$/.test(phone) ? '505' + phone :
    (/^[1-9]\d{8,14}$/.test(phone) ? phone : '');
  byId('mensaje').textContent = 'Vista previa de prueba\n\n' + text;
  byId('whatsapp-recordatorio').href = 'https://wa.me/' + recipient + '?text=' + encodeURIComponent(text);
  byId('whatsapp-label').textContent = recipient ? 'Abrir WhatsApp' : 'Elegir contacto en WhatsApp';
  byId('recordatorio').hidden = false;
});

showAccess();
