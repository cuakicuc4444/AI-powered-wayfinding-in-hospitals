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
// Mỗi số đo: [tầng, độ chắc, giây]
const feed = (state, ...readings) => readings.reduce((now, [floor, certainty, second = 0]) => Here.track(now, { floor, certainty, time: second * 1000 }), state);
const settle = Here.SETTLE_MS / 1000;
const patience = Here.ASK_MS / 1000;

test('chưa theo tầng nào mà nguồn đủ chắc thì theo ngay, không hỏi', () => {
  const state = feed(Here.startTracking(), ['2', Here.FLOOR_SURE]);
  assert.equal(state.shown, '2');
  assert.equal(state.asking, null);
});

test('sang tầng khác: chắc đủ lâu thì tự đổi, kể cả khi lệch tầng đã xác nhận', () => {
  assert.equal(feed(Here.startTracking('1'), ['2', 0.9, 0], ['2', 0.9, settle - 1]).shown, '1');
  const state = feed(Here.startTracking('1'), ['2', 0.9, 0], ['2', 0.9, settle]);
  assert.equal(state.shown, '2');
  assert.equal(state.asking, null);
});

test('số đo nhảy qua lại hoặc lúc chắc lúc không thì không đổi tầng', () => {
  assert.equal(feed(Here.startTracking('1'), ['2', 0.9, 0], ['1', 0.9, 2], ['2', 0.9, 4]).shown, '1');
  assert.equal(feed(Here.startTracking('1'), ['2', 0.9, 0], ['3', 0.9, 2], ['2', 0.9, 4]).shown, '1');
  assert.equal(feed(Here.startTracking('1'), ['2', 0.9, 0], ['2', 0.3, 2], ['2', 0.9, 4]).shown, '1');
});

test('không chắc thì không tự đổi tầng, và chỉ hỏi khi kéo dài (POS-02)', () => {
  for (const start of ['1', null]) {
    const early = feed(Here.startTracking(start), ['2', 0.2, 0], ['2', 0.2, patience - 1]);
    assert.equal(early.shown, start);
    assert.equal(early.asking, null);
    const late = feed(early, ['2', 0.2, patience]);
    assert.equal(late.shown, start);
    assert.equal(late.asking, '2');
  }
});

test('không báo độ chắc thì coi như không chắc', () => {
  const state = feed(Here.startTracking(), ['2', undefined, 0], ['2', undefined, patience]);
  assert.equal(state.shown, null);
  assert.equal(state.asking, '2');
});

test('đang hỏi mà nguồn chắc trở lại thì tự đổi, thôi hỏi', () => {
  const state = feed(Here.startTracking('1'), ['2', 0.2, 0], ['2', 0.2, 10], ['2', 0.9, 11], ['2', 0.9, 11 + settle]);
  assert.equal(state.shown, '2');
  assert.equal(state.asking, null);
});

test('mất số tầng thì giữ tầng cũ và thôi hỏi', () => {
  const state = feed(Here.startTracking('1'), ['2', 0.2, 0], ['2', 0.2, 10], [null, 0, 11]);
  assert.equal(state.shown, '1');
  assert.equal(state.asking, null);
});

test('trả lời "Đúng" thì sang tầng mới', () => {
  const state = Here.answer(feed(Here.startTracking('1'), ['2', 0.2, 0], ['2', 0.2, 10]), true);
  assert.equal(state.shown, '2');
  assert.equal(state.asking, null);
});

test('trả lời "Không phải" thì bỏ qua tầng đó cho đến khi số đo đổi', () => {
  const refused = Here.answer(feed(Here.startTracking('1'), ['2', 0.2, 0], ['2', 0.2, 10]), false);
  assert.equal(refused.shown, '1');
  assert.equal(feed(refused, ['2', 0.9, 11], ['2', 0.9, 20]).shown, '1');
  assert.equal(feed(refused, ['1', 0.9, 11], ['2', 0.9, 12], ['2', 0.9, 12 + settle]).shown, '2');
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
