/* Nói hoặc gõ nơi đến trong chế độ camera. Nhận dạng giọng nói do trình duyệt cung cấp.
   Trình diễn không cần micro: thêm ?say=… thì app giả lập người dùng nói câu đó, nhiều câu cách nhau bằng dấu |.
   Để trống (?say) thì dùng các câu mẫu. Xác nhận xong một nơi thì lần nói sau tới câu kế tiếp. */
(function () {
  const asked = new URLSearchParams(window.location.search).get('say');
  const LINES = asked === null ? null : (asked.trim() || 'Tôi muốn đến phòng X-quang|Tôi muốn đến phòng xét nghiệm|Tôi muốn đến nhà vệ sinh tầng 1').split('|').map((line) => line.trim()).filter(Boolean);
  let line = 0;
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

  // Giả lập: im một nhịp rồi hiện từng chữ như đang nói
  function pretend(onText) {
    const words = LINES[line % LINES.length].split(' ');
    let count = 0;
    let timer = setTimeout(function next() {
      count += 1;
      onText(words.slice(0, count).join(' '), false);
      timer = count < words.length ? setTimeout(next, 260) : setTimeout(() => onText(words.join(' '), true), 700);
    }, 1200);
    return () => clearTimeout(timer);
  }

  // onText(chữ nghe được, đã nói xong chưa). Trả về hàm dừng nghe
  function listen(onText, onError) {
    if (LINES) return pretend(onText);
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { onError(UNSUPPORTED); return () => {}; }
    const recognition = new Recognition();
    let answered = false;
    recognition.lang = 'vi-VN';
    recognition.interimResults = true;   // hiện chữ ngay trong lúc nói
    recognition.onresult = (event) => {
      const results = Array.from(event.results);
      const final = results.every((result) => result.isFinal);
      answered ||= final;
      onText(results.map((result) => result[0].transcript).join(''), final);
    };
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
    // data-state: ask (mời nói hoặc gõ) · listen (đang nghe) · found (chờ đồng ý) · missing (không nghe hoặc không tìm được)
    panel.innerHTML = `<button type="button" class="voice-close" data-voice="close" aria-label="Đóng">×</button>
      <div class="voice-mic" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></div>
      <p role="status"><span></span><strong></strong></p>
      <button type="button" data-voice="yes">Đúng, đi thôi</button>
      <button type="button" data-voice="again">Nói</button>
      <div class="ar-row voice-type"><input aria-label="Nơi muốn đến" placeholder="Nhập điểm đến" autocomplete="off"><button type="submit">Tìm</button></div>
      <small>${LINES ? 'Giọng nói mô phỏng' : 'Trình duyệt có thể gửi giọng nói lên máy chủ để nhận dạng.'}</small>`;
    layer.appendChild(panel);
    const pick = (selector) => panel.querySelector(selector);
    let stop = () => {};
    let found = null;

    pick('input').placeholder = `Nhập điểm đến, ví dụ: ${example}`;

    function show(state, title, detail) {
      panel.dataset.state = state;
      pick('[data-voice="again"]').textContent = state === 'ask' ? 'Nói' : 'Nói lại';
      pick('strong').textContent = title;
      pick('span').textContent = detail;
    }

    function answer(text) {
      found = search(text);
      pick('input').value = text;
      if (found) show('found', found.name, `Bạn nói: “${text}”`);
      else show('missing', 'Chưa tìm được nơi này', `Bạn nói: “${text}”. Thử tên phòng, khu hoặc tầng.`);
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
      show('ask', 'Bạn muốn đến đâu?', 'Nhập tên nơi đến, hoặc bấm “Nói” rồi đọc to.');
    }

    function start() {
      open();
      show('listen', 'Bạn muốn đến đâu?', 'Đang nghe…');
      stop = listen((text, final) => {
        if (final) answer(text);
        else show('listen', `“${text}”`, 'Đang nghe…');
      }, (message) => show('missing', 'Không nghe được', message));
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
      else { line += 1; close(); onConfirm(found); }
    });

    return { toggle: () => (panel.hidden ? start() : close()), ask: LINES ? start : ask, close };
  };
})();
