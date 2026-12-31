/* Dẫn đường tự động trong nhà: chấm định vị đi dọc tuyến, chỉ dẫn tự đổi khi tới từng điểm.
   Vị trí là mô phỏng. Khi có định vị thật chỉ cần thay nguồn vị trí trong hàm tick. */
document.getElementById('map').addEventListener('bim-ready', (event) => {
  const WALK = 3;       // m/s trên màn mô phỏng
  const PACE = window.Prefs.pace;
  const world = event.detail;
  const host = event.target;
  const screen = host.closest('.phone');
  const steps = window.planIndoorSteps(world);
  const find = (selector) => screen.querySelector(selector);
  const gap = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const lower = (text) => text.charAt(0).toLowerCase() + text.slice(1);

  let index = Math.max(0, steps.findIndex((step) => step.turn === host.dataset.from));
  let since = null;
  let floor = null;

  const lengthOf = (path) => path.slice(1).reduce((sum, point, i) => sum + gap(path[i], point), 0);
  function pointAt(path, along) {
    let rest = along;
    for (let i = 1; i < path.length; i += 1) {
      const span = gap(path[i - 1], path[i]);
      if (rest <= span && span) return { at: path[i - 1].map((v, k) => v + (path[i][k] - v) * (rest / span)), toward: path[i] };
      rest -= span;
    }
    return { at: path[path.length - 1], toward: null };
  }

  // Phần chỉ đổi khi sang chặng mới
  function showStep(step) {
    const next = steps[index + 1];
    const after = steps[index + 2];
    find('.banner .big').innerHTML = window.TURN_ICONS[step.turn];
    find('.banner span').textContent = next ? `rồi ${lower(next.text)}` : '';
    find('.banner .next').hidden = !after;
    if (after) find('.banner .next').textContent = `Tiếp theo: ${lower(after.text)}`;
    find('.sheet .badge').textContent = `Bước ${index + 1}/${steps.length}`;
    find('.progress i').style.width = `${Math.round(((index + 1) / steps.length) * 100)}%`;
    if (step.floor !== floor) {
      floor = step.floor;
      world.showFloor(floor);
    }
    if (step.turn === 'up' || step.turn === 'down') ride(next.floor);
  }

  /* Vào thang máy là rời tầng cũ. App tự nhận ra tầng mới; lâu quá không được thì mới hiện nút bấm tay */
  let onNewFloor = false;
  function ride(to) {
    const status = find('.sheet p.muted');
    const text = status.textContent;
    const button = document.createElement('button');
    const arrive = (source) => {
      stop();
      button.remove();
      status.textContent = text;
      window.Here.save({ place: `${to}-lift`, source });
      onNewFloor = true;
    };
    onNewFloor = false;
    window.Here.forget();
    status.textContent = `Tự nhận ra khi bạn đến tầng ${to}`;
    button.type = 'button';
    button.className = 'primary';
    button.textContent = `Tôi đã đến tầng ${to}`;
    button.addEventListener('click', () => arrive('manual'));
    const stop = window.Locator.onFloor(to, () => arrive(window.Locator.source), () => {
      status.textContent = 'Chưa tự nhận ra tầng, bấm khi bạn đến nơi';
      status.after(button);
    });
  }

  function showDistance(step, left) {
    const walking = left > 0;
    find('.banner strong').textContent = walking ? `${step.text} ${Math.ceil(left)} m` : step.text;
    const total = left + steps.slice(index + 1).reduce((sum, item) => sum + (item.meters || 0), 0);
    find('.sheet h1').textContent = total ? `Còn ${Math.max(1, Math.round(total / PACE / 60))} phút · ${Math.ceil(total)} m` : 'Đã đến nơi';
  }

  function tick(time) {
    if (since === null) { since = time; showStep(steps[index]); }
    const step = steps[index];
    const seconds = (time - since) / 1000;
    const length = step.path ? lengthOf(step.path) : 0;
    const along = Math.min(length, seconds * WALK);
    const { at, toward } = pointAt(step.path || [step.from], along);
    world.me.moveTo(step.floor, at, toward);
    showDistance(step, length - along);

    if (step.turn === 'arrive') {
      setTimeout(() => window.location.replace('M06a.html'), 1500);
      return;
    }
    const riding = step.turn === 'up' || step.turn === 'down';
    if (riding ? onNewFloor : seconds > length / WALK) {
      index += 1;
      since = null;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
});
