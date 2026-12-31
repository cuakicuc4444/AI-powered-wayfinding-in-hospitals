/* Đổi ngôn ngữ và đơn vị đo ngay trên chữ đã hiện, kể cả chữ do mã khác ghi vào sau.
   Tên đường và tên riêng ngoài trời giữ nguyên tiếng Việt. */
(function () {
  const { lang, unit } = window.Prefs;
  if (lang === 'vi' && unit === 'm') return;

  // Cụm thay được ở bất cứ đâu trong câu, cụm dài đặt trước
  const PHRASES = [
    ['Bạn muốn đến đâu?', 'Where to?'], ['Tìm kiếm ở đây', 'Search here'], ['Quét mã QR gần nhất', 'Scan the nearest QR code'],
    ['Để chỉ đường từ chỗ bạn đứng', 'To route from where you stand'], ['Vị trí cập nhật từ mã QR', 'Location updated from QR code'],
    ['Vị trí cập nhật từ IndoorAtlas', 'Location updated from IndoorAtlas'], ['Vị trí bạn đã chọn', 'Location you picked'],
    ['Quét mã QR để chỉ đường từ chỗ bạn đứng', 'Scan a QR code to route from where you stand'],
    ['Quét mã QR gần nhất để biết bạn ở tầng nào', 'Scan the nearest QR code to find your floor'],
    ['Trình duyệt này chưa đọc được mã. Hãy mở ứng dụng Camera của máy để quét, hoặc chọn vị trí bằng tay.', 'This browser cannot read codes. Scan with your phone’s Camera app, or pick your location by hand.'],
    ['Mũi tên hiện ngay trên hình camera. Hình chỉ hiển thị trên máy, không lưu và không gửi đi.', 'Arrows appear on the camera picture. The picture stays on this device and is never saved or sent.'],
    ['Bật camera để thấy đường đi', 'Turn on the camera to see the way'], ['Xem hành lang mô phỏng', 'View simulated corridor'], ['Bật camera', 'Turn on camera'],
    ['Không mở được camera, đang xem hành lang mô phỏng', 'Camera unavailable, showing simulated corridor'], ['Hành lang mô phỏng', 'Simulated corridor'],
    ['Mũi tên mô phỏng, chưa bám theo vị trí thật', 'Simulated arrows, not tracking your real position'],
    ['Chưa tự xác định được vị trí. Hãy quét mã QR gần nhất.', 'Could not find you automatically. Scan the nearest QR code.'],
    ['Đang tự xác định vị trí…', 'Finding where you are…'], ['Tìm vị trí của bạn', 'Finding your location'], ['Đã xác định vị trí của bạn', 'Your location is found'],
    ['Tự nhận ra khi bạn đến tầng', 'Will notice when you reach tầng'], ['Chưa tự nhận ra tầng, bấm khi bạn đến nơi', 'Floor not detected, tap when you arrive'],
    ['Vị trí mô phỏng', 'Simulated location'],
    ['Đang nghe…', 'Listening…'],
    ['Giọng nói mô phỏng', 'Simulated voice'],
    ['Bạn nói:', 'You said:'],
    ['Tôi đã đến tầng', 'I have reached tầng'], ['Tôi đang ở tầng khác', 'I am on another floor'],
    ['Đưa mã QR vào giữa khung', 'Point the camera at the QR code'], ['Đang mở camera…', 'Opening camera…'], ['Dùng mã mẫu:', 'Use sample code:'],
    ['Chọn vị trí bằng tay', 'Pick location by hand'],
    ['Chưa rõ vị trí, tạm tính từ', 'Location unknown, assuming'], ['Chưa rõ tầng', 'Floor unknown'], ['Chưa rõ sai số', 'Accuracy unknown'],
    ['Có thể bạn đang ở', 'You may be on'], [', chưa chắc', ', not sure'], ['Trước đó bạn ở', 'You were on'],
    ['Bạn đã sang', 'Have you moved to'], [' chưa?', '?'], [' đúng không?', '?'], ['Bạn đang ở tầng', 'Are you on tầng'],
    ['Đang tự theo dõi vị trí (mô phỏng). Sai chỗ thì bấm “Quét lại”.', 'Tracking your position (simulated). Wrong spot? Tap “Rescan”.'],
    ['Đang tự theo dõi vị trí (mô phỏng).', 'Tracking your position (simulated).'],
    ['Đường cho xe lăn đi thang máy, không dùng thang bộ, và tính thời gian theo tốc độ xe lăn. Chưa khảo sát bậc thềm, độ rộng cửa.',
      'Wheelchair routes use the lift, never stairs, with wheelchair speed. Kerbs and door widths are not surveyed yet.'],
    ['Người nhận mở liên kết sẽ thấy đúng nơi này.', 'Whoever opens the link sees this exact place.'],
    ['Đang mở từ máy bạn nên liên kết chỉ dùng được trên máy này.', 'Opened from a local file, so the link only works on this computer.'],
    ['Không tìm thấy nơi này. Thử từ khác, ví dụ: X-quang, P.204, khu B tầng 4.', 'No match. Try: X-quang, P.204, khu B tầng 4.'],
    ['Đến cửa phòng', 'Arrive at the door of'], ['đến cửa phòng', 'arrive at the door of'], ['Đến cửa', 'Arrive at the door of'], ['đến cửa', 'arrive at the door of'],
    ['Đi thang máy A xuống tầng', 'Take lift A down to floor'], ['đi thang máy A xuống tầng', 'take lift A down to floor'],
    ['Đi thang máy A lên tầng', 'Take lift A to floor'], ['đi thang máy A lên tầng', 'take lift A to floor'],
    ['Chẩn đoán hình ảnh', 'Imaging'], ['Khám bệnh', 'Outpatient'], ['Nội trú', 'Inpatient'], ['Phẫu thuật', 'Surgery'], ['Hành chính', 'Administration'],
    ['Kỹ thuật và kho', 'Technical and storage'], ['Quầy tiếp đón', 'Reception'], ['Khám tổng quát', 'General check-up'], ['Phòng xét nghiệm', 'Lab'],
    ['Xét nghiệm', 'Lab'], ['Khám nội', 'Internal medicine'], ['Phòng chờ', 'Waiting room'], ['Trạm điều dưỡng', 'Nurse station'],
    ['Phòng mổ', 'Operating theatre'], ['Hồi sức', 'Recovery'], ['Ban giám đốc', 'Directors'], ['Phòng họp', 'Meeting room'], ['Kế toán', 'Accounting'],
    ['Kho dược', 'Pharmacy store'], ['Phòng kỹ thuật', 'Plant room'], ['Kho vật tư', 'Supply store'], ['Lối ra chính', 'Main exit'],
    ['Phòng X-quang', 'X-ray room'], ['Nhà vệ sinh', 'Toilet'], ['Thang máy', 'Lift'], ['thang máy', 'lift'], ['Thang bộ', 'Stairs'], ['Sảnh chính', 'Main lobby'],
    ['Bạn ở đây', 'You are here'], ['Đã đến nơi', 'You have arrived'], ['Đi thẳng', 'Go straight'], ['đi thẳng', 'go straight'],
    ['Rẽ trái', 'Turn left'], ['rẽ trái', 'turn left'], ['Rẽ phải', 'Turn right'], ['rẽ phải', 'turn right'],
    ['Bắt đầu đi trên', 'Head along'], ['Ngoặt phải vào', 'Turn right onto'], ['Ngoặt trái vào', 'Turn left onto'],
    ['Chếch phải vào', 'Bear right onto'], ['Chếch trái vào', 'Bear left onto'], ['Đi thẳng vào', 'Continue onto'], ['Rẽ phải vào', 'Turn right onto'], ['Rẽ trái vào', 'Turn left onto'],
    ['Ước tính từ tuyến ô tô', 'Estimated from the car route'], ['Chưa tính giao thông thực tế', 'Live traffic not included'],
    ['Tuyến dành cho xe đạp', 'Cycling route'], ['Tuyến đi bộ', 'Walking route'], ['bằng xe máy', 'by motorbike'], ['Vị trí của bạn', 'Your location'],
    ['Đúng vị trí bạn đang đứng?', 'Is this where you are?'], ['Xác nhận vị trí', 'Confirm location'],
    ['Trình duyệt có thể gửi giọng nói lên máy chủ để nhận dạng.', 'Your browser may send speech to a server for recognition.'],
    ['Vào trong, đi tiếp đến', 'Go inside and continue to'],
    ['Đang tải bản đồ...', 'Loading map...'], ['vui lòng đợi', 'please wait'], ['Không tải được bản đồ', 'Could not load the map'],
    ['Hãy kiểm tra kết nối mạng', 'Check your network connection'], ['theo hành lang chính', 'along the main corridor'], ['Đi trên', 'Stay on'],
    ['Đến:', 'To:'], ['xét nghiệm', 'the lab'], ['Lối phía trước đóng', 'The way ahead is closed'], ['đã có đường khác, dài hơn', 'another route found, longer by'], ['Từ:', 'From:'],
    ['Sau đó:', 'Then:'], ['Tiếp theo:', 'Next:'], ['rồi ', 'then '],
  ];
  // Chỉ thay khi cả đoạn chữ đúng bằng cụm này
  const WHOLE = {
    'Bản đồ': 'Map', 'Tìm kiếm': 'Search', 'Cài đặt': 'Settings', 'Lịch sử': 'History', 'Khám phá': 'Explore', 'Ngoài đường': 'Outdoor',
    'Trong tòa nhà': 'Indoor', 'Lối ra': 'Exit', 'Quầy': 'Desk', 'Phòng': 'Room', 'Khu': 'Zone', 'Tất cả': 'All', 'Tất cả tầng': 'All floors',
    'Gần bạn': 'Near you', 'Quanh bạn': 'Around you', 'Quét QR': 'Scan QR', 'Vị trí ước chừng': 'Approximate location', 'Toàn cảnh': 'Overview',
    'Trần': 'Ceiling', 'Tòa': 'All', 'Tuyến': 'Route', 'Chỉ đường': 'Directions', 'Đường đi': 'Route', 'Bắt đầu': 'Start', 'Kết thúc': 'End',
    'Quay lại': 'Back', 'Quét lại': 'Rescan', 'Hỏi nhân viên': 'Ask staff', 'Chia sẻ': 'Share', 'Chia sẻ điểm đến': 'Share destination',
    'Thêm điểm dừng': 'Add stop', 'Đi từ ngoài đường đến đây': 'Route here from outside', 'Được chia sẻ với bạn': 'Shared with you',
    'Sao chép liên kết': 'Copy link', 'Gửi qua ứng dụng khác': 'Send with another app', 'Đóng': 'Close', 'Đã sao chép.': 'Copied.',
    'Nhanh nhất': 'Fastest', 'Đường cho xe lăn': 'Wheelchair route', 'Cho xe lăn': 'Wheelchair', 'Thường': 'Standard',
    'Ngôn ngữ': 'Language', 'Đơn vị': 'Units', 'Mét': 'Metres', 'Dặm (miles)': 'Miles', 'Bản đồ ngoại tuyến': 'Offline map', 'Chưa tải': 'Not downloaded',
    'Tải về': 'Download', 'Lưu lịch sử vị trí': 'Keep location history', 'Đang tắt': 'Off', 'Bật': 'Turn on', 'Xóa lịch sử vị trí': 'Delete location history',
    'Tìm nơi khác': 'Find another place', 'Về trang chủ': 'Home', 'Bạn đã đến nơi': 'You have arrived', 'Đi tiếp': 'Continue', 'Xong': 'Done',
    'Mô phỏng': 'Simulated', 'Camera của bạn': 'Your camera', 'Camera đang tắt': 'Camera off', 'Ô tô': 'Car', 'Xe máy': 'Motorbike',
    'Xe buýt': 'Bus', 'Xe đạp': 'Bicycle', 'Đi bộ': 'Walk', 'Bệnh viện': 'Hospital', 'Nhà thuốc': 'Pharmacy', 'Bãi xe': 'Parking', 'Nhà ga': 'Station',
    'Xem bằng AR': 'AR view', 'Xem bên trong (3D)': 'See inside (3D)', 'Đổi': 'Change', 'Chọn': 'Choose', 'Chọn phòng cần đến': 'Choose a room',
    'Phòng cần đến:': 'Destination room:', 'chưa chọn': 'none', 'đối chiếu biển trên cửa': 'check the door sign',
    'Tên phòng, mã phòng, khu B tầng 4': 'Room name, code, khu B tầng 4',
    'Chưa có điểm đến': 'No destination yet', 'Nhập hoặc nói nơi muốn đến': 'Type or say where to go', 'Chọn điểm đến': 'Choose destination', 'Nói': 'Speak',
    'Bật định vị': 'Turn on location', 'Tiếp tục không định vị': 'Continue without location', 'Đang lấy vị trí…': 'Getting your location…',
    'Ứng dụng cần vị trí của bạn để biết bạn đang ở đâu và chỉ đường từ đó.': 'The app needs your location to know where you are and route from there.',
    'Bạn đang chặn quyền vị trí. Bấm biểu tượng ổ khóa cạnh thanh địa chỉ, cho phép “Vị trí”, rồi bấm Thử lại.': 'Location is blocked. Tap the lock icon by the address bar, allow Location, then Try again.',
    'Thiết bị đang tắt định vị. Hãy bật Vị trí (GPS) trong cài đặt máy, rồi bấm Thử lại.': 'Location is off. Turn on Location (GPS) in device settings, then Try again.',
    'Chưa lấy được vị trí. Kiểm tra định vị đã bật chưa, ra chỗ thoáng hơn rồi bấm Thử lại.': 'Could not get a fix. Check that location is on, move somewhere open and Try again.',
    'Trình duyệt này không hỗ trợ định vị.': 'This browser does not support location.',
    'Trang đang chạy trong khung xem thử không cho dùng định vị. Hãy bấm “Tiếp tục không định vị”.': 'This preview frame does not allow location. Tap “Continue without location”.',
    'Thử lại': 'Try again', 'Dùng đường mới': 'Use new route', 'Đang tính lại': 'Recalculating', 'vui lòng đứng yên': 'please stand still', 'Đợi một chút': 'One moment',
    'Không phải': 'No',
    'Đến:': 'To:', 'Đúng': 'Yes', 'Chọn lại': 'Choose again', 'Tìm': 'Find', 'Đúng, đi thôi': 'Yes, let’s go', 'Nói lại': 'Say again',
    'Đến nơi': 'Arrive', 'Mã QR không đúng': 'Wrong QR code', 'Quét mã QR': 'Scan QR code', 'Bạn đang ở đâu?': 'Where are you?',
  };
  const PATTERNS = [
    [/Tầng (\d)/g, 'Floor $1'], [/tầng (\d)/g, 'floor $1'], [/Khu ([AB])\b/g, 'Zone $1'], [/Còn (\d+) phút/g, '$1 min left'],
    [/(\d+) phút/g, '$1 min'], [/Bước (\d+)\/(\d+)/g, 'Step $1/$2'], [/Đến nơi lúc/g, 'Arrive at'], [/mô phỏng$/g, 'simulated'], [/^Đến (?=[A-Z])/g, 'To '],
  ];

  function units(text) {
    if (unit !== 'mile') return text;
    return text.replace(/(\d+(?:,\d+)?) (m|km)(?![\p{L}])/gu, (_, value, kind) => {
      const metres = Number(value.replace(',', '.')) * (kind === 'km' ? 1000 : 1);
      return metres < 160 ? `${Math.round(metres * 3.281)} ft` : `${(metres / 1609.344).toFixed(metres < 16093 ? 2 : 0)} mi`;
    });
  }
  function words(text) {
    if (lang !== 'en') return text;
    const trimmed = text.trim();
    if (WHOLE[trimmed]) return text.replace(trimmed, WHOLE[trimmed]);
    const phrased = PHRASES.reduce((out, [vi, en]) => out.split(vi).join(en), text);
    const patterned = PATTERNS.reduce((out, [from, to]) => out.replace(from, to), phrased);
    // Sau khi thay cụm, từng phần ngăn bởi dấu "·" có thể khớp nguyên đoạn
    return patterned.split(' · ').map((part) => WHOLE[part] || part).join(' · ');
  }
  window.translate = (text) => units(words(text));

  const ATTRIBUTES = ['placeholder', 'aria-label'];
  function apply(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const next = window.translate(node.nodeValue);
      if (next !== node.nodeValue) node.nodeValue = next;
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE || node.matches('script, style')) return;
    for (const name of ATTRIBUTES) {
      const value = node.getAttribute(name);
      if (value && window.translate(value) !== value) node.setAttribute(name, window.translate(value));
    }
    node.childNodes.forEach(apply);
  }

  if (lang === 'en') document.documentElement.lang = 'en';
  apply(document.body);
  new MutationObserver((changes) => changes.forEach((change) => {
    if (change.type === 'characterData') apply(change.target);
    else change.addedNodes.forEach(apply);
  })).observe(document.body, { subtree: true, childList: true, characterData: true });
})();
