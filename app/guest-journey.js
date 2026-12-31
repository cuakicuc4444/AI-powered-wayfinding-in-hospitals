import {SDK_CATALOG,sdkStates} from './sdk-adapters.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={back:'<path d="M19 12H5m7-7-7 7 7 7"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',walk:'<circle cx="13" cy="4" r="2"/><path d="m7 21 3-6 3 2 2 4m-5-6 1-5m-1-2 4 3 4 1m-8-4-4 3"/>',cam:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="m8 6 2-3h4l2 3"/><circle cx="12" cy="13" r="3"/>',map:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',loc:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M2 12h3m14 0h3m-10 7v3"/>',pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',play:'<path d="m8 5 12 7-12 7V5Z"/>',pause:'<path d="M9 5v14m6-14v14"/>',check:'<path d="m5 12 4 4L19 6"/>',lift:'<rect x="4" y="7" width="16" height="14" rx="2"/><path d="M12 7v14m-4-17 2-2m6 2-2-2"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>'};
const icon=(k)=>'<svg class="journey-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+(icons[k]||icons.pin)+'</svg>';
function outdoorMap({outdoor,ev,idx,data}){
 const p=ev.p,coords=outdoor.points.map(p=>p.x+','+p.y).join(' '),done=outdoor.points.slice(0,idx+1).map(p=>p.x+','+p.y).join(' ');
 return `<svg viewBox="0 0 105 72" preserveAspectRatio="xMidYMid meet" aria-label="Bản đồ ngoài trời minh họa">
 <rect width="105" height="112" fill="#edf1eb"/>
 <path d="M0 65H105M47-10V115M-5 89H110M90-8V115" stroke="#d3d9d8" stroke-width="7" fill="none"/><path d="M0 65H105M47-10V115M-5 89H110M90-8V115" stroke="#fff" stroke-width="5.8" fill="none"/>
 <g fill="#dce4dd" stroke="#cdd8d0" stroke-width=".35"><rect x="3" y="3" width="25" height="24" rx="1.6"/><rect x="3" y="39" width="26" height="14" rx="1.4"/><rect x="13" y="75" width="25" height="8" rx="1.2"/><rect x="52" y="31" width="32" height="26" rx="1.5"/><rect x="55" y="73" width="29" height="10" rx="1.3"/><rect x="6" y="96" width="33" height="12" rx="1.3"/><rect x="53" y="96" width="32" height="12" rx="1.3"/></g>
 <rect x="13" y="43" width="14" height="10" rx="1" fill="#b7d7b7"/><text x="20" y="49" text-anchor="middle" font-size="2.3" fill="#568069">Công viên</text>
 <rect x="55" y="3" width="30" height="14" rx="1.7" stroke="#7fa9a1" fill="#d5ebe4"/><path d="M58 6h24M58 10h24M64 3v14M75 3v14" stroke="#a9c8bf" stroke-width=".5"/>
 <text x="70" y="9" text-anchor="middle" font-size="2.9" fill="#254f48" stroke="#e8f6f2" stroke-width="1.1" paint-order="stroke" font-weight="700">${esc(data.name)}</text>
 <path d="M8 58V34H33V20H90V54H8M33 20V-5" stroke="#d1d9d6" stroke-width="6" fill="none" stroke-linejoin="round"/><path d="M8 58V34H33V20H90V54H8M33 20V-5" stroke="#fff" stroke-width="4.9" fill="none" stroke-linejoin="round"/>
 <g fill="#7c928c" font-size="2.4"><text x="14" y="35.5">Đường nội khu</text><text x="49" y="53">Đường đi bộ</text><text x="55" y="64">Trục đường chính</text><text x="11" y="88">Đường khu dân cư</text></g>
 <polyline points="${coords}" fill="none" stroke="white" stroke-width="3.9" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${coords}" fill="none" stroke="#337fea" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
 <polyline points="${done}" fill="none" stroke="#8baad3" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
 <circle cx="${p.x}" cy="${p.y}" r="5" fill="#3388ed" opacity=".19"/><circle cx="${p.x}" cy="${p.y}" r="2.1" fill="#247de1" stroke="white" stroke-width=".7"/>
 <g transform="translate(75 20)"><path d="M0 0c-1-2-3.8-4.4-3.8-6.4a3.8 3.8 0 0 1 7.6 0C3.8-4.4 1-2 0 0Z" fill="#087e76" stroke="white" stroke-width=".6"/><circle cy="-6.3" r="1.25" fill="white"/></g>
 <text x="75" y="25.2" text-anchor="middle" font-size="2.6" font-weight="700" fill="#087e76" paint-order="stroke" stroke="white" stroke-width=".9">Cửa chính</text>
 <circle cx="94" cy="7" r="5" fill="white" stroke="#dbe4dc" stroke-width=".4"/><path d="m94 3 1.7 6-1.7-1-1.7 1Z" fill="#59716b"/><text x="94" y="12" text-anchor="middle" font-size="2.3" fill="#526d68">Bắc</text>
 </svg>`;
}
function turn(events,idx,levels){
 const ev=events[idx],next=events[idx+1],prev=events[idx-1];
 if(ev.kind==='arrival')return {arrow:'✓',title:'Đã tới điểm đến',distance:'',detail:'Đối chiếu tên hoặc biển phòng trước khi kết thúc.'};
 if(ev.kind==='vertical'||next?.kind==='vertical'){
  const e=ev.kind==='vertical'?ev:next,from=levels.find(l=>l.id===e.from)?.z??0,to=levels.find(l=>l.id===e.to)?.z??0,up=to>from,how=e.connector==='lift'?'thang máy':e.connector==='escalator'?'thang cuốn':'cầu thang';
  return {arrow:up?'⇧':'⇩',title:(up?'Lên ':'Xuống ')+e.to+' bằng '+how,distance:'',detail:ev.kind==='vertical'?'Đang chuyển tầng. Chờ xác nhận khi ra thang.':'Tiến tới điểm kết nối tầng.'};
 }
 const same=next?.p&&ev.p?.floor===next.p.floor;
 if(!same)return {arrow:'↑',title:ev.title,distance:'',detail:ev.note};
 const dx=next.p.x-ev.p.x,dy=next.p.y-ev.p.y,dist=Math.hypot(dx,dy);
 let arrow='↑',title='Đi thẳng';
 if(prev?.p&&prev.p.floor===ev.p.floor&&Math.hypot(ev.p.x-prev.p.x,ev.p.y-prev.p.y)>.01&&dist>.01){const a=Math.atan2(ev.p.y-prev.p.y,ev.p.x-prev.p.x),b=Math.atan2(dy,dx),delta=Math.atan2(Math.sin(b-a),Math.cos(b-a))*180/Math.PI;if(Math.abs(delta)>145){arrow='↶';title='Quay lại'}else if(delta>32){arrow='↱';title='Rẽ phải'}else if(delta< -32){arrow='↰';title='Rẽ trái'}}
 if(next.kind==='arrival')title='Tiến tới điểm đến';
 return {arrow,title,distance:dist>.1?Math.max(1,Math.round(dist))+' m':'',detail:'Hướng và khoảng cách từ lộ trình giả lập, không phải pose camera thật.'};
}
function cameraScene({ev,res,instruction,viewingMap,innerMap}){
 const image=ev.kind==='vertical'?'stairs.jpg':(res.floor||ev.p.floor||'').startsWith('B')?'lower-hall.jpg':'hallway.jpg';
 return `<div class="guest-camera-scene" style="--scene:url('assets/${image}')">
 <div class="camera-top"><span class="camera-live"><i></i> CAMERA MÔ PHỎNG</span><span>${esc(res.floor|| (ev.kind==='vertical'?'Chuyển tầng':'Chưa rõ tầng'))}</span></div>
 <div class="camera-reticle"><span></span><span></span><span></span><span></span></div>
 <div class="ar-guide"><div class="ar-arrow">${instruction.arrow}</div>${instruction.distance?'<strong>'+esc(instruction.distance)+'</strong>':''}</div>
 <button class="camera-map-inset" id="guest-map" aria-label="Xem bản đồ 2D">${innerMap}<span>${icon('map')} 2D</span></button>
 <div class="camera-label">Hình ảnh tham chiếu minh họa · không phải camera trực tiếp</div></div>`;
}
const modeState=(ev,mode)=>ev.kind==='outdoor'?'outdoor':mode==='pending'?'handoff':mode==='camera'?'camera':'indoor';
export function renderGuestJourney(ctx) {
 const {data,dp,ev,res,events,idx,mode,timer,route,outdoor,origin,currentView,innerMap,backURL,labURL,mapURL,scenario}=ctx;
 const active=modeState(ev,mode),out=active==='outdoor',handoff=active==='handoff',arrived=ev.kind==='arrival',unknown=!res.floor&&ev.kind!=='vertical'&&!out;
 const instruction=turn(events,idx,data.levels),floor=res.floor==='OUT'?'Ngoài trời':res.floor?'Tầng '+res.floor:ev.kind==='vertical'?'Đang chuyển tầng':'Chưa rõ tầng';
 const lastOutdoor=out&&events[idx+1]?.kind==='entry',outsideDistance=out?Math.round(ev.remaining||0):0;
 const total=events.length-1,percent=Math.round(idx/Math.max(1,total)*100);
 const states=sdkStates(ctx),floorBtns=data.levels.slice().sort((a,b)=>b.z-a.z).map(l=>`<button data-view="${esc(l.id)}" class="${l.id===currentView?'active':''} ${l.id===res.floor?'actual':''}">${esc(l.id)}</button>`).join('');
 const mapBlock=out?`<section class="guest-visual outside-visual">${outdoorMap(ctx)}<span class="guest-map-label">Bản đồ ngoài trời · mô phỏng</span><span class="map-scale-label">20 m</span></section>`:active==='camera'?cameraScene({...ctx,instruction}):`<section class="guest-visual inside-visual"><span class="guest-map-label">Bản đồ 2D · ${esc(currentView||floor)}</span>${innerMap}<div class="guest-floor-picker"><button data-view="auto" class="${ctx.view==='auto'?'active':''}">Auto</button>${floorBtns}</div></section>`;
 const headline=arrived?'Đã đến '+dp.name:handoff?(origin==='outdoor'?'Đã tới cửa công trình':'Đã có vị trí bắt đầu'):out?(lastOutdoor?'Bạn đã tới cửa chính':instruction.title):ev.kind==='vertical'?instruction.title:instruction.title;
 const subline=arrived?'Hành trình mẫu hoàn tất.':handoff?'Chuyển sang hướng dẫn camera trong nhà.':out?(lastOutdoor?'Sẵn sàng chuyển sang bản đồ trong nhà.':(instruction.distance||'')+' · Đi bộ tới '+data.name):unknown?'Cần xác định lại mốc trước khi đi tiếp.':instruction.distance?instruction.distance+' · '+floor:floor;
 const help=`<details class="guest-tech-details"><summary>Công nghệ & nguồn định vị</summary><p>Dữ liệu mô phỏng; các SDK chưa được kết nối thật.</p>${states.map(s=>`<div class="guest-provider"><div><b>${esc(SDK_CATALOG.find(d=>d.id===s.id).name)}</b><small>${esc(s.output)}</small></div><span>${esc(s.state)}</span></div>`).join('')}<a href="${esc(labURL)}">Mở Positioning Lab</a>${mapURL?'<a href="'+esc(mapURL)+'">Xem mô hình 2D / 3D</a>':''}</details>`;
 return `<header class="guest-route-header"><a class="guest-action-icon" href="${esc(backURL)}" aria-label="Quay lại tìm kiếm">${icon('back')}</a><div class="guest-route-title"><small>${out?'Đi bộ ngoài trời':active==='camera'?'Chỉ đường camera':'Chỉ đường trong nhà'} · Mô phỏng</small><b>${esc(dp?.name||'Điểm đến')}</b><span>${esc(data.name)} · ${esc(dp?.floor||'')}</span></div><a class="guest-action-icon" href="navigate.html" aria-label="Kết thúc hành trình">${icon('close')}</a></header>
 <main class="guest-route-main">
 <div class="guest-instruction"><span class="direction-sign">${out?esc(instruction.arrow):handoff?icon('cam'):arrived?icon('check'):esc(instruction.arrow)}</span><div><strong>${esc(headline)}</strong><small>${esc(subline)}</small></div></div>
 ${mapBlock}
 <div class="guest-route-sheet">
 <div class="guest-handle"></div>
 <div class="guest-phase"><span class="${out?'active':'done'}">${icon('walk')} Ngoài trời</span><i></i><span class="${!out&&!arrived?'active':arrived?'done':''}">${icon('cam')} Trong nhà</span><i></i><span class="${arrived?'active':''}">${icon('pin')} Đến nơi</span></div>
 <div class="guest-current"><div><small>VỊ TRÍ HIỆN TẠI</small><strong>${esc(floor)}</strong></div><div class="guest-current-right"><small>${out?'QUÃNG ĐƯỜNG CÒN LẠI':'TRẠNG THÁI'}</small><strong>${out?outsideDistance+' m':ev.kind==='vertical'?'Chờ nhận tầng':unknown?'Cần xác nhận':res.status==='manual'?'Mốc tự chọn':'Vị trí mẫu'}</strong></div></div>
 ${handoff?`<div class="guest-handoff"><b>${origin==='outdoor'?'Chuyển định vị tại cửa vào':'Xác nhận hướng camera'}</b><p>${origin==='outdoor'?'GPS mẫu kết thúc. Hệ thống lấy mốc tại cửa và dự kiến nhận diện hướng nhìn bằng VPS, sau đó chỉ đường theo từng tầng.':'Mốc hiện tại đã được chọn. Bật camera mô phỏng để minh họa bước xác nhận hướng nhìn.'}</p></div>`:active==='camera'?`<div class="guest-camera-tip">${icon('info')} <span>${unknown?'Mất dấu mẫu. Xác định lại vị trí trước khi tiếp tục.':'Giữ điện thoại hướng về phía trước. Mũi tên minh họa hướng dự kiến từ graph.'}</span></div>`:''}
 ${!route?'<p class="guest-error">Chưa có tuyến hợp lệ trong công trình.</p>':''}
 ${unknown?'<div class="guest-reanchor"><label for="anchor-select">Xác nhận lại mốc mẫu</label><select id="anchor-select">'+data.anchors.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.floor+' · '+a.name)+'</option>').join('')+'</select><button id="reanchor">Xác nhận mốc</button></div>':''}
 ${help}
 </div></main>
 <footer class="guest-route-footer">
 ${arrived?`<a class="guest-primary" href="navigate.html">${icon('check')} Kết thúc hành trình</a>`:handoff?`<button class="guest-primary" id="guest-camera" ${!route?'disabled':''}>${icon('cam')} Bật camera mô phỏng</button><button class="guest-text-button" id="guest-map" ${!route?'disabled':''}>Tiếp tục bằng bản đồ 2D</button>`:lastOutdoor?`<button class="guest-primary" id="next" ${!route?'disabled':''}>${icon('walk')} Đi vào công trình</button>`:`<div class="guest-progress-label"><span>Bước ${idx+1} / ${events.length}</span><span>${percent}%</span></div><div class="guest-progress"><i style="width:${percent}%"></i></div><div class="guest-playback"><button class="guest-action-icon" id="prev" aria-label="Bước trước" ${idx===0?'disabled':''}>${icon('back')}</button><button class="guest-primary" id="play" ${unknown||!route?'disabled':''}>${icon(timer?'pause':'play')}${timer?'Tạm dừng':'Mô phỏng di chuyển'}</button><button class="guest-action-icon" id="next" aria-label="Bước tiếp theo" ${unknown||!route?'disabled':''}><span>›</span></button></div>${!out?`<button class="guest-text-button" id="${active==='camera'?'guest-map':'guest-camera'}">${icon(active==='camera'?'map':'cam')} ${active==='camera'?'Đổi sang bản đồ 2D':'Đổi sang camera mô phỏng'}</button>`:''}`}
 </footer>`;
}
export function sdkLabSection(ctx,enabled){
 const states=sdkStates(ctx,enabled);
 return `<section class="card sdk-lab"><div class="section-heading"><div><h2>SDK tích hợp · adapter mẫu</h2><p class="note">Bật/tắt adapter minh họa ở bước hiện tại. Không gọi dịch vụ thật; routing và fusion vẫn do MediNav xử lý.</p></div><span class="pill">3 SDK</span></div><div class="sdk-list">${SDK_CATALOG.map(d=>{const s=states.find(x=>x.id===d.id);return `<article class="sdk-card"><div class="sdk-head"><div><b>${esc(d.name)}</b><small>${esc(d.role)}</small></div><input type="checkbox" aria-label="Bật mô phỏng ${esc(d.name)}" data-sdk="${d.id}" ${enabled.has(d.id)?'checked':''}></div><div class="sdk-output"><strong>${esc(s.state)}</strong><span>${esc(s.output)}</span></div><details><summary>Khả năng tích hợp thực tế</summary><p><b>Nền tảng:</b> ${esc(d.platform)}</p><p><b>Điều kiện:</b> ${esc(d.requires)}</p><a href="${esc(d.docs)}" target="_blank" rel="noopener">Tài liệu chính thức</a>${d.extra?'<a href="'+esc(d.extra)+'" target="_blank" rel="noopener">Position Provider</a>':''}</details></article>`}).join('')}</div></section>`;
}
