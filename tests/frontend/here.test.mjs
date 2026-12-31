// Chạy: node --test tests/frontend/here.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const code = (name) => readFileSync(new URL(`../../frontend/${name}`, import.meta.url), 'utf8');
const placesCode = code('places.js');
const hereCode = code('here.js');

function storage(blocked) {
  const data = new Map();
  const guard = (run) => (...args) => { if (blocked) throw new Error('bị chặn'); return run(...args); };
  return { getItem: guard((key) => data.get(key) ?? null), setItem: guard((key, value) => data.set(key, value)), removeItem: guard((key) => data.delete(key)) };
}

function load({ blocked = false } = {}) {
  const window = { localStorage: storage(blocked), sessionStorage: storage(blocked), location: { search: '' } };
  const clock = { now: 1_000_000 };
  class FakeDate extends Date { static now() { return clock.now; } }
  // places.js cần document để gắn sự kiện, còn here.js thấy không có document thì chỉ nạp quy tắc
  vm.runInNewContext(placesCode, { window, document: { addEventListener() {} }, sessionStorage: window.sessionStorage, URLSearchParams });
  vm.runInNewContext(hereCode, { window, Date: FakeDate, URL, URLSearchParams });
  return { Here: window.Here, Places: window.Places, clock, window };
}

const { Here } = load();
const feed = (state, ...readings) => readings.reduce((now, [floor, certainty]) => Here.track(now, { floor, certainty }), state);

test('không chắc thì hỏi, không tự đổi tầng (POS-02)', () => {
  const state = feed(Here.startTracking(), ['1', 0.95], ['2', 0.2]);
  assert.equal(state.shown, '1');
  assert.equal(state.asking, '2');
});

test('ngay lần đầu mà không chắc cũng hỏi', () => {
  const state = feed(Here.startTracking(), ['2', 0.2]);
  assert.equal(state.shown, null);
  assert.equal(state.asking, '2');
});

test('không báo độ chắc thì coi như không chắc', () => {
  assert.equal(feed(Here.startTracking(), ['2', undefined]).asking, '2');
});

test('đủ chắc và chưa ai xác nhận tầng thì tự đổi', () => {
  const state = feed(Here.startTracking(), ['1', Here.FLOOR_SURE], ['2', Here.FLOOR_SURE]);
  assert.equal(state.shown, '2');
  assert.equal(state.asking, null);
});

test('lệch với tầng đã xác nhận thì hỏi dù nguồn rất chắc', () => {
  const state = feed(Here.startTracking('1'), ['2', 0.99]);
  assert.equal(state.shown, '1');
  assert.equal(state.asking, '2');
});

test('mất số tầng thì giữ tầng cũ và thôi hỏi', () => {
  const state = feed(Here.startTracking('1'), ['2', 0.2], [null, 0]);
  assert.equal(state.shown, '1');
  assert.equal(state.asking, null);
});

test('trả lời "Đúng" thì sang tầng mới', () => {
  const state = Here.answer(feed(Here.startTracking('1'), ['2', 0.2]), true);
  assert.equal(state.shown, '2');
  assert.equal(state.known, '2');
});

test('trả lời "Không phải" thì không hỏi lại cùng tầng cho đến khi số đo đổi', () => {
  const refused = Here.answer(feed(Here.startTracking('1'), ['2', 0.2]), false);
  assert.equal(refused.shown, '1');
  assert.equal(feed(refused, ['2', 0.9], ['2', 0.9]).asking, null);
  assert.equal(feed(refused, ['1', 0.9], ['2', 0.9]).asking, '2');
});

test('chọn tay chỉ có hiệu lực sau khi xác nhận', () => {
  const app = load().Here;
  app.pick('1-lift', 'manual');
  assert.equal(app.known(), null);
  assert.equal(app.asking().name, 'Thang máy A');
  app.confirm();
  assert.equal(app.known().place, '1-lift');
  assert.equal(app.known().floor, '1');
});

test('mã QR hợp lệ cho đúng nơi, mã lạ bị từ chối (POS-06)', () => {
  const link = 'https://vi-du.vn/app/screens/M03e.html?here=';
  assert.equal(Here.readCode(`${link}2-lift`), '2-lift');
  for (const bad of ['', 'xin chào', '1-lift', `${link}khong-co`, link, `${link}1-zoneA`, `${link}1-floor`,
    'https://vi-du.vn/trang-khac?here=1-lift', 'javascript:alert(1)//M03e.html?here=1-lift']) assert.equal(Here.readCode(bad), null, bad);
});

test('tìm kiếm: chọn loại thì chữ gõ vào vẫn có hiệu lực', () => {
  const { Places } = load();
  const ids = (...args) => Array.from(Places.search(...args), (place) => place.id);
  assert.deepEqual(ids('zzz', '', 'room'), []);
  assert.deepEqual(ids('x quang', '', 'room'), ['2-s1']);
  assert.deepEqual(ids('', '3', 'toilet'), ['3-s2']);
  assert.equal(ids('', '', 'lift').length, 6);
  assert.ok(ids('khu b tầng 4', '', '').includes('4-zoneB'));
});

test('quá 30 phút hoặc rời tầng thì quên vị trí', () => {
  const { Here: app, clock } = load();
  app.pick('2-s0', 'manual');
  app.confirm();
  clock.now += app.STALE_MS - 1;
  assert.equal(app.known().floor, '2');
  clock.now += 1;
  assert.equal(app.known(), null);
  app.confirm();
  app.forget();
  assert.equal(app.known(), null);
});

test('dữ liệu lưu hỏng hoặc trỏ tới nơi không còn thì coi như chưa biết', () => {
  const { Here: app, window, clock } = load();
  for (const bad of ['{hỏng', JSON.stringify({ place: 'khong-co', time: clock.now }), JSON.stringify({ floor: '2', time: clock.now })]) {
    window.localStorage.setItem('medinav-here', bad);
    assert.equal(app.known(), null);
  }
});

test('trình duyệt chặn lưu trữ thì báo không lưu được, không văng lỗi', () => {
  const app = load({ blocked: true }).Here;
  assert.equal(app.known(), null);
  assert.equal(app.setAfter('M04b.html'), false);
});
