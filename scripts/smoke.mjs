import assert from 'node:assert/strict';

const baseUrl = process.env.SMOKE_BASE_URL ?? 'http://localhost';

async function get(path) {
  const response = await fetch(new URL(path, baseUrl));
  assert.equal(response.status, 200, path);
  return response;
}

const html = await (await get('/')).text();
assert.match(html, /<div id="root"><\/div>/);
assert.match(await (await get('/some/spa/route')).text(), /<div id="root"><\/div>/);

const films = await (await get('/api/afisha/films')).json();
assert.ok(films.total > 0);
assert.equal(films.total, films.items.length);
const film = films.items[0];
const image = await get('/content/afisha' + film.image);
assert.match(image.headers.get('content-type'), /^image\//);

const schedulePath = '/api/afisha/films/' + film.id + '/schedule';
const schedule = await (await get(schedulePath)).json();
assert.ok(schedule.items.length > 0);
const session = schedule.items[0];
let selectedSeat;
for (let row = 1; row <= session.rows && !selectedSeat; row++) {
  for (let seat = 1; seat <= session.seats; seat++) {
    if (!session.taken.includes(row + ':' + seat)) {
      selectedSeat = { row, seat };
      break;
    }
  }
}
assert.ok(selectedSeat, 'Нужно свободное место для проверки бронирования');
const order = {
  email: 'smoke@example.com',
  phone: '+79991234567',
  tickets: [{ film: film.id, session: session.id, ...selectedSeat }],
};
async function book() {
  return fetch(new URL('/api/afisha/order', baseUrl), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(order),
  });
}

const response = await book();
assert.equal(response.status, 200);
const result = await response.json();
assert.equal(result.total, 1);
assert.equal(result.items[0].price, session.price);
assert.equal(result.items[0].row, selectedSeat.row);
assert.equal(result.items[0].seat, selectedSeat.seat);
assert.ok(result.items[0].id);
assert.equal((await book()).status, 400);
const updated = await (await get(schedulePath)).json();
const updatedSession = updated.items.find((item) => item.id === session.id);
assert.ok(updatedSession.taken.includes(selectedSeat.row + ':' + selectedSeat.seat));

console.log('Smoke test passed: SPA, images, films, schedule and booking.');
