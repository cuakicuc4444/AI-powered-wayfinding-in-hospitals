/* Chế độ camera. Ngoài trời: cảnh 3D dẫn đường, hình camera thật nằm trong khung nhỏ ở góc.
   Trong nhà (live): hình camera thật phủ cả màn hình, chỉ dẫn vẽ thẳng lên trên.
   Hình camera chỉ hiển thị, không lưu, không gửi đi. */
(function () {
  const svg = (body) => `<svg aria-hidden="true" viewBox="0 0 24 24">${body}</svg>`;
  const TURNS = {
    straight: '<path d="M12 20V5M6 11l6-6 6 6"/>',
    left: '<path d="M17 20V10a3 3 0 00-3-3H6M9 3L5 7l4 4"/>',
    right: '<path d="M7 20V10a3 3 0 013-3h8M15 3l4 4-4 4"/>',
    roundabout: '<circle cx="12" cy="9" r="5"/><path d="M12 14v7M16 5l3-2"/>',
    up: '<path d="M7 11l5-5 5 5M7 18l5-5 5 5"/>',
    down: '<path d="M7 6l5 5 5-5M7 13l5 5 5-5"/>',
    arrive: '<path d="M6 21V4h11l-2 4 2 4H6"/>',
  };
  window.TURN_ICONS = TURNS;
  const CAMERA = '<path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3.5"/>';
  const MIC = '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>';
  const PAUSE = '<path d="M8 5v14M16 5v14"/>';
  const PLAY = '<path d="M7 5l12 7-12 7z"/>';
  const MAP = '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14"/>';

  const length = (meters) => (meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1).replace('.', ',')} km`);

  let stream = null;
  function stopCamera() {
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
  }

  // steps: [{ turn, text, meters }] · stage: { move(index, done), close() } điều khiển cảnh 3D phía sau
  // speed: m/s để ước tính thời gian còn lại · onClose: gọi khi người dùng rời chế độ camera
  // destinations: { search(text), route(found) → { steps, stage, place, speed } } để đổi nơi đến bằng giọng nói
  // live: camera phủ cả màn hình; khi đó stage có thêm pause(on), showReal(on) và chặng có thể có wait (chữ trên nút dự phòng, chỉ hiện khi stage báo không tự nhận ra tầng)
  // Không truyền stage nghĩa là chưa có điểm đến: đứng yên và hỏi · onEnd: người dùng bấm Kết thúc
  window.openAR = function ({ steps, stage, place, speed = 1.2, start = 0, camera = true, live = false, onClose, onEnd, destinations }) {
    const phone = document.querySelector('.phone');
    const layer = document.createElement('div');
    layer.className = live ? 'ar live' : 'ar';
    let index = start;
    let paused = false;
    const picture = '<video playsinline muted hidden></video>';
    layer.innerHTML = `<div class="ar-turn" role="status"><div class="ar-icon"></div><div><strong></strong><span></span></div></div>
      ${live ? '<p class="ar-note" role="status">Hành lang mô phỏng</p>' : `<div class="ar-pip">${picture}<p>Camera đang tắt</p><span>Camera của bạn</span></div>`}
      <div class="ar-tools">
        <button type="button" data-ar="stop" aria-label="Về bản đồ">${svg(MAP)}</button>
        <button type="button" data-ar="camera" aria-label="Bật camera" aria-pressed="false">${svg(CAMERA)}</button>
        <button type="button" data-ar="pause" aria-label="Tạm dừng" aria-pressed="false" ${live ? '' : 'hidden'}>${svg(PAUSE)}</button>
        <button type="button" data-ar="mic" aria-label="Nói nơi muốn đến" aria-pressed="false" ${destinations ? '' : 'hidden'}>${svg(MIC)}</button></div>
      <div class="ar-bottom"><div class="progress"><i></i></div>
        <div class="ar-row"><p><b></b><small></small></p>
          <button type="button" class="ar-next" data-ar="next">Đi tiếp</button>
          <button type="button" class="ar-end" data-ar="end">Kết thúc</button></div>
        <a class="btn ar-other" href="M03b.html" data-after="M07a.html" hidden>Tôi đang ở tầng khác</a></div>`;
    phone.appendChild(layer);
    if (live) {
      // Nằm dưới cảnh 3D để mũi tên vẽ đè lên hình thật
      phone.insertAdjacentHTML('afterbegin', picture);
      phone.firstElementChild.className = 'ar-back';
    }
    const video = live ? phone.firstElementChild : layer.querySelector('video');
    phone.classList.add('driving');
    const find = (selector) => layer.querySelector(selector);

    function waitForDestination() {
      find('.ar-turn').hidden = true;
      find('.ar-next').hidden = false;
      find('.ar-bottom b').textContent = 'Chưa có điểm đến';
      find('.ar-bottom small').textContent = 'Nhập hoặc nói nơi muốn đến';
      find('.progress i').style.width = '0%';
      find('.ar-next').textContent = 'Chọn điểm đến';
    }

    function render() {
      if (!stage) { waitForDestination(); return; }
      find('.ar-turn').hidden = false;
      const step = steps[index];
      const left = steps.slice(index).reduce((sum, item) => sum + (item.meters || 0), 0);
      find('.ar-bottom small').textContent = `${place} · mô phỏng`;
      find('.ar-icon').innerHTML = svg(TURNS[step.turn] || TURNS.straight);
      find('.ar-turn strong').textContent = step.meters ? length(step.meters) : '';
      const next = steps[index + 1];
      find('.ar-turn span').textContent = live && next && !step.wait ? `${step.text}, rồi ${next.text.charAt(0).toLowerCase()}${next.text.slice(1)}` : step.text;
      find('.ar-other').hidden = true;
      find('.ar-next').hidden = Boolean(step.wait);
      if (step.wait) find('.ar-bottom small').textContent = `Tự nhận ra khi bạn đến tầng ${step.to}`;
      const showLeft = (meters) => { find('.ar-bottom b').textContent = meters ? `Còn ${Math.max(1, Math.round(meters / speed / 60))} phút · ${length(meters)}` : 'Đã đến nơi'; };
      showLeft(left);
      find('.progress i').style.width = `${Math.round(((index + 1) / steps.length) * 100)}%`;
      find('.ar-next').textContent = index === steps.length - 1 ? 'Xong' : step.wait || 'Đi tiếp';
      stage.move(index, advance, (meters) => {
        if (!step.meters) return;
        find('.ar-turn strong').textContent = length(meters);
        showLeft(Math.ceil(left - step.meters + meters));
      }, () => {
        find('.ar-bottom small').textContent = 'Chưa tự nhận ra tầng, bấm khi bạn đến nơi';
        find('.ar-next').hidden = find('.ar-other').hidden = false;
      });
    }

    // Cảnh báo đã đi hết đoạn thì tự sang đoạn kế
    function advance() {
      if (index === steps.length - 1 || !layer.isConnected) return;
      index += 1;
      render();
    }

    const voice = destinations && window.createVoicePanel({
      layer,
      search: destinations.search,
      example: destinations.example,
      onToggle: (open) => {
        find('[data-ar="mic"]').setAttribute('aria-pressed', String(open));
        layer.classList.toggle('asking', open);
      },
      // Đổi tuyến ngay trong chế độ camera, hình camera không bị ngắt
      onConfirm: (found) => {
        stage?.close();
        ({ steps, stage, place, speed = speed } = destinations.route(found));
        index = 0;
        stage.showReal?.(Boolean(stream));
        stage.pause?.(paused);
        render();
      },
    });

    function close() {
      voice?.close();
      stopCamera();
      stage?.close();
      layer.remove();
      if (live) video.remove();
      phone.classList.remove('driving');
      onClose?.(index);
    }

    function showCamera(on) {
      const button = find('[data-ar="camera"]');
      video.hidden = !on;
      if (live) find('.ar-note').textContent = on ? 'Mũi tên mô phỏng, chưa bám theo vị trí thật' : 'Hành lang mô phỏng';
      stage?.showReal?.(on);
      button.setAttribute('aria-pressed', String(on));
      button.setAttribute('aria-label', on ? 'Tắt camera' : 'Bật camera');
    }

    async function toggleCamera() {
      if (stream) {
        stopCamera();
        showCamera(false);
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      } catch {
        find(live ? '.ar-note' : '.ar-pip p').textContent = live ? 'Không mở được camera, đang xem hành lang mô phỏng' : 'Không mở được camera. Dùng Chrome hoặc Edge và cho phép camera.';
        return;
      }
      if (!layer.isConnected) { stopCamera(); return; }   // đã đóng trong lúc chờ cấp quyền
      video.srcObject = stream;
      video.play();
      showCamera(true);
    }

    function togglePause() {
      paused = !paused;
      stage?.pause(paused);
      const button = find('[data-ar="pause"]');
      button.innerHTML = svg(paused ? PLAY : PAUSE);
      button.setAttribute('aria-pressed', String(paused));
      button.setAttribute('aria-label', paused ? 'Đi tiếp' : 'Tạm dừng');
    }

    layer.addEventListener('click', (event) => {
      const button = event.target.closest('[data-ar]');
      if (!button) return;
      event.stopPropagation();
      if (button.dataset.ar === 'stop') close();
      else if (button.dataset.ar === 'end') { onEnd?.(); close(); }
      else if (button.dataset.ar === 'camera') toggleCamera();
      else if (button.dataset.ar === 'pause') togglePause();
      else if (button.dataset.ar === 'mic') voice.toggle();
      else if (!stage) voice.ask();
      else if (index === steps.length - 1) close();
      else advance();
    });
    render();
    if (!stage) voice?.ask();
    if (camera) toggleCamera();
    return close;
  };
})();
