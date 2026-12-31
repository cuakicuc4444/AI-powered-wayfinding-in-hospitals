/* Nói hoặc gõ nơi đến trong chế độ camera. Nhận dạng giọng nói do trình duyệt cung cấp. */
(function () {
  const NUMBERS = { mot: '1', hai: '2', ba: '3', bon: '4', tu: '4', nam: '5', sau: '6' };
  const LETTERS = { a: 'A', b: 'B', be: 'B' };

  // Bỏ dấu, bỏ ký tự lạ, chèn khoảng trắng hai đầu để chỉ khớp trọn từ
  const plain = (text) => ` ${text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ').trim()} `;

  // places: [{ name, keys, floor?, zone?, kind? }] · kind 'zone' là cả khu, 'floor' là cả tầng
  window.matchPlace = function (text, places) {
    const said = plain(text);
    const spokenFloor = said.match(/ (?:tang|lau) (\d+|mot|hai|ba|bon|tu|nam|sau) /)?.[1];
    const floor = spokenFloor && (NUMBERS[spokenFloor] || spokenFloor);
    const zone = LETTERS[said.match(/ khu (a|b|be) /)?.[1]];
    const onFloor = places.filter((place) => !floor || place.floor === floor);

    // Tên dài hơn là khớp cụ thể hơn; cùng độ dài thì lấy nơi đứng trước (tầng thấp hơn)
    let best = null;
    let length = 0;
    for (const place of onFloor) {
      for (const key of place.keys.map(plain)) {
        if (said.includes(key) && key.length > length) [best, length] = [place, key.length];
      }
    }
    if (best) return best;
    if (zone) return onFloor.find((place) => place.kind === 'zone' && place.zone === zone) || null;
    return (floor && onFloor.find((place) => place.kind === 'floor')) || null;
  };

  const ERRORS = {
    'not-allowed': 'Bạn chưa cho phép micro. Hãy gõ nơi muốn đến.',
    'no-speech': 'Chưa nghe thấy gì. Hãy nói lại hoặc gõ nơi muốn đến.',
    network: 'Nhận giọng nói cần mạng. Hãy gõ nơi muốn đến.',
  };
  const UNSUPPORTED = 'Trình duyệt này không nhận giọng nói. Hãy gõ nơi muốn đến.';

  // Trả về hàm dừng nghe
  function listen(onText, onError) {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { onError(UNSUPPORTED); return () => {}; }
    const recognition = new Recognition();
    let answered = false;
    recognition.lang = 'vi-VN';
    recognition.onresult = (event) => { answered = true; onText(event.results[0][0].transcript); };
    recognition.onerror = (event) => { answered = true; onError(ERRORS[event.error] || UNSUPPORTED); };
    recognition.onend = () => { if (!answered) onError(ERRORS['no-speech']); };
    recognition.start();
    return () => { answered = true; recognition.abort(); };
  }

  // search(text) → nơi đến hoặc null · onConfirm(place) khi người dùng đồng ý · onToggle(đang mở)
  window.createVoicePanel = function ({ layer, search, onConfirm, onToggle, example = 'khu B tầng 4' }) {
    const panel = document.createElement('form');
    panel.className = 'ar-voice';
    panel.hidden = true;
    panel.innerHTML = `<p role="status"><strong></strong><span></span></p>
      <div class="ar-row"><input aria-label="Nơi muốn đến" placeholder="Nhập điểm đến" autocomplete="off"><button type="submit">Tìm</button></div>
      <div class="ar-row"><button type="button" data-voice="yes">Đúng, đi thôi</button><button type="button" data-voice="again">Nói lại</button><button type="button" data-voice="close">Đóng</button></div>
      <small>Trình duyệt có thể gửi giọng nói lên máy chủ để nhận dạng.</small>`;
    layer.appendChild(panel);
    const pick = (selector) => panel.querySelector(selector);
    let stop = () => {};
    let found = null;

    pick('input').placeholder = `Nhập điểm đến, ví dụ: ${example}`;

    function show(title, detail) {
      pick('[data-voice="again"]').textContent = found ? 'Nói lại' : 'Nói';
      pick('strong').textContent = title;
      pick('span').textContent = detail;
      pick('[data-voice="yes"]').hidden = !found;
    }

    function answer(text) {
      found = search(text);
      pick('input').value = text;
      if (found) show(`${found.name}. Đúng không?`, `Bạn nói: “${text}”`);
      else show('Chưa tìm được nơi này', `Bạn nói: “${text}”. Thử tên phòng, khu hoặc tầng.`);
    }

    function open() {
      stop();
      found = null;
      panel.hidden = false;
      onToggle(true);
      pick('input').value = '';
    }

    // Chưa có điểm đến: mời nhập hoặc nói
    function ask() {
      open();
      show('Bạn muốn đến đâu?', 'Nhập tên nơi đến, hoặc bấm “Nói” rồi đọc to.');
    }

    function start() {
      open();
      show('Đang nghe…', 'Hãy nói nơi bạn muốn đến.');
      stop = listen(answer, (message) => show('Không nghe được', message));
    }

    function close() {
      stop();
      panel.hidden = true;
      onToggle(false);
    }

    panel.addEventListener('submit', (event) => {
      event.preventDefault();
      stop();
      if (pick('input').value.trim()) answer(pick('input').value.trim());
    });
    panel.addEventListener('click', (event) => {
      const choice = event.target.closest('[data-voice]')?.dataset.voice;
      if (!choice) return;
      event.stopPropagation();
      if (choice === 'again') start();
      else if (choice === 'close') close();
      else { close(); onConfirm(found); }
    });

    return { toggle: () => (panel.hidden ? start() : close()), ask, close };
  };
})();
