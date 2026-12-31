import {renderGuestJourney,sdkLabSection} from './guest-journey.js?v=25';
import {SDK_CATALOG} from './sdk-adapters.js';
import {getData,venueURL,mapURL,journeyURL} from './venue-data.js';
import {readMall,listFacilities,guestURL} from './mall-store.js';
import {routeBetween} from './mall-data.js';
import {SOURCES,pressureAltitude,pressureForHeight,nearestLevel,floorDecision,snapToGraph,outdoorRoute} from './positioning-engine.js';
const root=document.querySelector('#pos-app'),params=new URLSearchParams(location.search);
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sites=[{id:'hospital',name:'Bệnh viện Minh An'},{id:'mall',name:'Aurora Square'},...listFacilities().filter(f=>readMall(f.id).published.site.version>0)];
let guestMode='pending';
const enabledSDKs=new Set(SDK_CATALOG.map(s=>s.id));
let siteId=sites.some(s=>s.id===params.get('site'))?params.get('site'):'hospital',data,destId=params.get('dest'),accessible=params.get('access')==='1',scenario='no-camera',origin=params.get('origin')==='indoor'?'indoor':'outdoor',startAnchorId=params.get('anchor'),startMethod=params.get('method')||'qr',technical=params.get('mode')==='tech',enabled=new Set(SOURCES.map(s=>s.id)),events=[],idx=0,view='auto',result,observations=[],logs=[],timer=null,override=new Map(),deviceMessage='Chưa yêu cầu quyền. Dữ liệu thiết bị thật tách khỏi mô phỏng.',motionHandler=null,route=null,entrance=null;
const outdoors=[{id:'start',x:8,y:54},{id:'cross',x:8,y:34},{id:'gate',x:33,y:34},{id:'walk',x:33,y:20},{id:'door',x:75,y:20},{id:'detour',x:90,y:54},{id:'corner',x:90,y:20}];
const outdoorEdges=[['start','cross'],['cross','gate'],['gate','walk'],['walk','door'],['start','detour'],['detour','corner'],['corner','door']].map(([a,b])=>({a,b}));
const outdoor=outdoorRoute(outdoors,outdoorEdges,'start','door');
const $=id=>document.getElementById(id),n=x=>escape(x),floorName=f=>f==='OUT'?'Ngoài trời':f||'Chưa xác định',levelZ=f=>data.levels.find(l=>l.id===f)?.z??0;

function backURL(anchor=null,withDest=true){return venueURL(siteId,{anchor:anchor||startAnchorId,method:startMethod,...(withDest&&destId?{dest:destId}:{})})}
function labURL(){return journeyURL(siteId,destId,{mode:'tech',origin,...(startAnchorId?{anchor:startAnchorId,method:startMethod}:{}),access:accessible?'1':'0'})}

function build(){
 stop();idx=0;override.clear();view='auto';guestMode='pending';if(!technical)scenario='no-camera';data=getData(siteId);
 const entryLevel=data.levels.find(l=>l.id==='T1')||data.levels.find(l=>l.z===0)||data.levels[0];
 entrance=origin==='indoor'&&startAnchorId?data.anchors.find(a=>a.id===startAnchorId):data.anchors.find(a=>a.id==='lobby'||a.id==='T1:QR-MAIN')||data.anchors.find(a=>a.floor===entryLevel?.id);
 if(!entrance&&origin==='indoor')origin='outdoor';
 const dp=data.pois.find(p=>p.id===destId)||(siteId==='hospital'?data.pois.find(p=>p.id==='B2:3'):null)||data.pois.find(p=>p.floor===data.levels.at(-1)?.id)||data.pois[0];destId=dp?.id||'';
 route=null;
 if(entrance&&dp){
  const r=routeBetween(entrance.node,destId,{accessible,closed:data.ws?.closed||[],data});if(r)route=r.segs;

 }
 events=origin==='outdoor'?outdoor.points.map((p,i)=>({kind:'outdoor',stage:0,title:i===0?'Bắt đầu ngoài trời':i===outdoor.points.length-1?'Đến cửa vào':'Đi bộ đến '+(p.id==='gate'?'cổng chính':'tòa nhà'),note:'GNSS thu hẹp vị trí ngoài trời; chưa xác định tầng.',p,remaining:outdoor.points.slice(i+1).reduce((sum,q,j)=>sum+Math.hypot(q.x-outdoor.points[i+j].x,q.y-outdoor.points[i+j].y),0)})):[];
 if(entrance){events.push({kind:'entry',stage:1,title:(origin==='outdoor'?'Qua cửa vào · ':startMethod==='manual'?'Vị trí đã chọn · ':'Mốc QR · ')+entrance.name,note:origin==='outdoor'?'Mốc tại cửa cung cấp tầng, tọa độ gốc; chuyển từ GPS sang định vị trong nhà.':startMethod==='manual'?'Vị trí bắt đầu do người dùng chọn trong mô phỏng.':'Mã mốc cung cấp vị trí và tầng, chưa xác nhận hướng nhìn.',p:entrance});
  for(const e of route||[]){const a=e.a,b=e.b,vertical=a.floor!==b.floor;if(vertical){
    const type=e.kind==='lift'?'thang máy':e.kind==='escalator'?'thang cuốn':'cầu thang';
    events.push({kind:'vertical',stage:2,title:'Đang di chuyển bằng '+type,note:'Phát hiện thay đổi độ cao. Không gán tầng mới khi còn đang di chuyển.',p:{...a},from:a.floor,to:b.floor,connector:e.kind,edgeId:a.id+' → '+b.id,z:(levelZ(a.floor)+levelZ(b.floor))/2});
    events.push({kind:'landing',stage:2,title:'Ra khỏi '+type,note:'Đo lại fingerprint / VPS và kiểm tra tầng ứng viên trước khi đổi bản đồ.',p:b,from:a.floor,to:b.floor,connector:e.kind,edgeId:a.id+' → '+b.id,z:levelZ(b.floor)});
  }else if(Math.hypot(a.x-b.x,a.y-b.y)>.001)events.push({kind:'walk',stage:3,title:'Đi theo hành lang '+b.floor,note:'IMU ước lượng bước chân; map matching chiếu vị trí vào cạnh 2D hợp lệ.',p:b});}
  if(route)events.push({kind:'arrival',stage:3,title:'Đến '+dp.name,note:'Đối chiếu biển phòng hoặc mốc cuối. Mô phỏng không phải xác nhận thực địa.',p:{...dp,x:dp.x,y:dp.y}});
 }
}
function sample(ev,i){
 const floor=ev.p.floor,other=ev.from||data.levels.find(l=>l.id!==floor)?.id,base=1013.25,
 z=ev.z??levelZ(floor),pressure=pressureForHeight(base,z-levelZ(entrance?.floor)),estimate=pressureAltitude(base,pressure)+levelZ(entrance?.floor),barFloor=nearestLevel(data.levels,estimate)?.id;
 const list=SOURCES.map(s=>({id:s.id,enabled:enabled.has(s.id),floor:null,quality:0,value:'Không có phép đo'})),by=id=>list.find(o=>o.id===id),put=(id,value,f=null,quality=.8)=>Object.assign(by(id),{value,floor:f,quality});
 if(ev.kind==='outdoor'){put('gps','GPS mẫu · '+(i===0?'±8 m':'±13 m'),null,.9);put('imu','Chuyển động đi bộ',null,.7);return list}
 put('gps','GPS yếu trong nhà · không bỏ phiếu tầng',null,.1);put('imu',ev.kind==='vertical'?'Phát hiện chuyển động theo chiều cao':'Bước chân / hướng tương đối',null,.75);
 put('baro',pressure.toFixed(2)+' hPa · Δz '+(estimate-levelZ(entrance?.floor)).toFixed(1)+' m',ev.kind==='vertical'?null:barFloor,.82);
 if(ev.kind==='vertical')return list;
 if(scenario==='lost'&&ev.kind==='landing'){for(const o of list)Object.assign(o,{floor:null,quality:0,value:o.id==='imu'?'Chuyển động tương đối':'Mất tín hiệu mẫu'});const a=data.anchors.find(a=>a.id===override.get(i));if(a){put('qr','Mốc xác nhận '+a.id,a.floor,1);by('qr').enabled=true}return list}
 if(ev.kind==='entry'&&(origin==='outdoor'||startMethod!=='manual'))put('qr','Mốc '+entrance.id, floor,1);
 const conflicting=scenario==='conflict'&&ev.kind==='landing';
 put('ble',conflicting?'Beacon ứng viên '+other:'Beacon '+floor+' · -62 dBm',conflicting?other:floor,.84);
 put('wifi',conflicting?'Fingerprint '+other:'Fingerprint '+floor,conflicting?other:floor,.87);
 put('uwb','Ranging mẫu · anchor đã hiệu chuẩn',floor,.87);
 if(scenario!=='no-camera')put('vps','Pose ứng viên · hình học kiểm chứng mẫu',floor,.88);else put('vps','Camera không bật',null,0);
 put('mag','Fingerprint từ trường '+floor,floor,.74);
 if(conflicting){put('uwb','Không có ranging ở khu vực này',null,0);put('mag','Từ trường nhiễu',null,0);put('baro','Áp suất ứng viên '+floor,floor,.82)}
 if(override.has(i)){const a=data.anchors.find(a=>a.id===override.get(i));if(a){put('qr','Mốc xác nhận '+a.id,a.floor,1);by('qr').enabled=true}}
 return list;
}
function recalculate(){
 let previous=null,transitionOpen=false,permitted=null,lastPoint=null;logs=[];
 for(let i=0;i<=idx;i++){
  const ev=events[i];observations=sample(ev,i);
  let d;if(ev.kind==='outdoor')d={floor:enabled.has('gps')?'OUT':null,status:'outdoor',confidence:enabled.has('gps')?.8:0,scores:{},reason:enabled.has('gps')?'GPS mẫu đang dẫn tới khu vực cổng.':'GPS tắt; chỉ còn tuyến ngoài trời dự kiến.'};
  else{
   if(ev.kind==='vertical'){transitionOpen=true;permitted=[ev.from,ev.to]}
   d=floorDecision({levels:data.levels,observations,previous,transition:transitionOpen,allowedFloors:transitionOpen?permitted:null});
   if(ev.kind==='entry'&&origin==='indoor'&&startMethod==='manual')d={floor:ev.p.floor,status:'manual',confidence:0,scores:{},reason:'Vị trí mốc do người dùng chọn; chưa được xác minh bằng cảm biến.'};
   if(d.floor){previous=d.floor;transitionOpen=false;permitted=null}
  }
  if(d.floor&&d.floor!=='OUT'){
   const measured=override.has(i)?data.anchors.find(a=>a.id===override.get(i)):ev.p;
   if(measured?.floor===d.floor){const noise={x:measured.x+.35,y:measured.y+.6};const snapped=snapToGraph(noise,data.nodes,data.edges,d.floor);lastPoint={...measured,raw:noise,snapped};}
   else if(lastPoint?.floor!==d.floor)lastPoint=null;
  }
  if(i===0||d.floor!==logs.at(-1)?.floor||d.status!==logs.at(-1)?.status)logs.push({floor:d.floor,status:d.status,text:ev.title+' · '+d.reason});
  result={...d,previous,lastPoint,transitionOpen};
 }
}
function sourceRows(){return SOURCES.map(s=>{const o=observations.find(x=>x.id===s.id)||{};return '<div class="source '+(!enabled.has(s.id)?'disabled':'')+'"><div><b>'+n(s.name)+'</b><small>'+n(s.role)+' · '+n(s.web)+'</small><div class="observation">'+n(o.enabled===false?'Tắt':o.value||'Không có tín hiệu')+(o.enabled!==false&&o.floor?' · '+n(o.floor):'')+'</div></div><input type="checkbox" data-source="'+s.id+'" aria-label="Bật '+n(s.name)+'" '+(enabled.has(s.id)?'checked':'')+'><details><summary>Điều kiện triển khai</summary>'+n(s.detail)+'</details></div>'}).join('')}
const line=(a,b,color,width,dash='')=>'<line x1="'+a.x+'" y1="'+a.y+'" x2="'+b.x+'" y2="'+b.y+'" stroke="'+color+'" stroke-width="'+width+'" '+(dash?'stroke-dasharray="'+dash+'"':'')+' stroke-linecap="round"/>';
function mapSVG(){
 const ev=events[idx],f=view==='auto'?(ev.kind==='outdoor'?'OUT':result.floor||result.previous||entrance?.floor):view;
 if(f==='OUT'){const points=outdoor.points,p=ev.kind==='outdoor'?ev.p:points.at(-1);
  return '<svg viewBox="0 0 105 72" aria-label="Sơ đồ ngoài trời minh họa"><rect width="105" height="72" fill="#e5eee6"/><rect x="0" y="25" width="105" height="17" fill="#d4dcdf"/><path d="M0 33.5H105" stroke="white" stroke-dasharray="3 2" stroke-width=".4"/><rect x="58" y="2" width="43" height="24" rx="1" fill="#f7f9fa" stroke="#a3b6b4"/><text x="79.5" y="10" font-size="3.1" text-anchor="middle" fill="#29454c">'+n(data.name)+'</text><text x="75" y="18" font-size="2.7" text-anchor="middle">Cửa vào</text><rect x="2" y="46" width="24" height="23" rx="2" fill="#cddbd0"/><text x="14" y="65" text-anchor="middle" font-size="3">Điểm xuất phát</text><polyline points="'+points.map(p=>p.x+','+p.y).join(' ')+'" fill="none" stroke="#087e76" stroke-width="1.2" stroke-linejoin="round" stroke-dasharray="2 1"/>'+(ev.kind==='outdoor'&&enabled.has('gps')?'<circle cx="'+p.x+'" cy="'+p.y+'" r="6" fill="#2585de" opacity=".15"/><circle cx="'+p.x+'" cy="'+p.y+'" r="1.8" fill="#2585de" stroke="white" stroke-width=".5"/>':'')+'<circle cx="75" cy="20" r="1.8" fill="#087e76" stroke="white" stroke-width=".5"/><text x="53" y="70" font-size="2.8" text-anchor="middle" fill="#607984">A* · '+Math.round(outdoor.distance)+' m · sơ đồ giả lập</text></svg>'}
 const w=data.w,h=data.h,scale=w/60,byId=new Map(data.nodes.map(p=>[p.id,p]));
 let html='<svg viewBox="'+[-3,-3,w+6,h+6].join(' ')+'" aria-label="Bản đồ 2D '+n(f)+'"><rect width="'+w+'" height="'+h+'" rx="1" fill="#f8fbfc" stroke="#aabebe" stroke-width=".35"/>';
 for(const p of data.pois.filter(p=>p.floor===f)){if(!p.polygon)continue;const cx=p.polygon.reduce((s,a)=>s+a[0],0)/p.polygon.length,cy=p.polygon.reduce((s,a)=>s+a[1],0)/p.polygon.length;html+='<polygon points="'+p.polygon.map(a=>a.join(',')).join(' ')+'" fill="'+(p.id===destId?'#99dcca':'#e1e9ed')+'" stroke="#b7c9cd" stroke-width="'+.19*scale+'"/><text x="'+cx+'" y="'+cy+'" font-size="'+1.35*scale+'" text-anchor="middle" fill="#3d5860">'+n(p.code||p.name.slice(0,8))+'</text>'}
 for(const e of data.edges){const a=byId.get(e.a),b=byId.get(e.b);if(a?.floor===f&&b?.floor===f)html+=line(a,b,'#a4b9be',.5*scale)}
 for(const a of data.nodes.filter(a=>a.floor===f))html+='<circle cx="'+a.x+'" cy="'+a.y+'" r="'+.38*scale+'" fill="#647f88"/>';
 for(const e of route||[])if(e.a.floor===f&&e.b.floor===f)html+=line(e.a,e.b,'#087e76',.76*scale);
 for(const e of route||[])if(e.a.floor!==e.b.floor){const a=e.a.floor===f?e.a:e.b.floor===f?e.b:null;if(a)html+='<circle cx="'+a.x+'" cy="'+a.y+'" r="'+1.4*scale+'" stroke="#b47816" stroke-width=".35" fill="#ffcf78"/><text x="'+a.x+'" y="'+(a.y-.7*scale)+'" text-anchor="middle" font-size="'+1.0*scale+'">↕</text>';}
 for(const a of data.anchors.filter(a=>a.floor===f))html+='<rect x="'+(a.x-.55*scale)+'" y="'+(a.y-.55*scale)+'" width="'+1.1*scale+'" height="'+1.1*scale+'" rx=".1" fill="#546f7c" stroke="#fff" stroke-width=".15"/>';
 const p=result.lastPoint;if(p?.floor===f&&ev.kind!=='outdoor'){const q=p.snapped||p,old=!result.floor||result.floor!==f;html+='<circle cx="'+q.x+'" cy="'+q.y+'" r="'+2.0*scale+'" fill="'+(old?'#89979e':'#2585de')+'" opacity=".18"/>';if(p.snapped&&!old)html+=line(p.raw,p.snapped,'#2585de',.25*scale,'.5 .4')+'<circle cx="'+p.raw.x+'" cy="'+p.raw.y+'" r="'+.36*scale+'" fill="none" stroke="#2585de" stroke-width=".2"/>';html+='<circle cx="'+q.x+'" cy="'+q.y+'" r="'+.78*scale+'" fill="'+(old?'#89979e':'#2585de')+'" stroke="white" stroke-width="'+.24*scale+'"/>'}
 return html+'</svg>';
}
const names={gps:'GPS',ble:'BLE',wifi:'Wi-Fi',uwb:'UWB',vps:'Camera VPS',qr:'QR / NFC',imu:'IMU',baro:'Áp suất',mag:'Từ trường'};
const glyph={gps:'◎',ble:'ᛒ',wifi:'◉',uwb:'⌖',vps:'▣',qr:'▦',imu:'↗',baro:'↕',mag:'◇'};
function floorEvidence(ev,res,currentView){
 const ordered=data.levels.slice().sort((a,b)=>b.z-a.z),conn=route?.filter(e=>e.a.floor!==e.b.floor)||[];
 return `<section class="card evidence"><div class="section-heading"><div><h2>Floor Graph · mặt cắt tòa nhà</h2><p class="note">Điểm kết nối giữa tầng, không phải cảm biến.</p></div><span class="pill">2D + cao độ</span></div><div class="stacked-levels">${ordered.map(l=>{const edge=conn.find(e=>e.a.floor===l.id||e.b.floor===l.id),selected=l.id===res.floor,old=!res.floor&&l.id===res.previous;return `<button data-view="${n(l.id)}" class="level-line ${selected?'located':''} ${old?'last':''} ${l.id===currentView?'viewed':''}"><b>${n(l.id)}</b><span>${n(l.label||l.id)} · ${Number(l.z).toFixed(1)} m</span><span class="level-edge">${edge?(edge.kind==='lift'?'↕ Thang máy':'↕ Cầu thang'):'—'}</span><i>${selected?'●':old?'◌':''}</i></button>`}).join('')}</div>${ev.from?`<div class="connector"><b>${n(ev.from)} → ${n(ev.to)}</b><span>${ev.connector==='lift'?'Thang máy':ev.connector==='escalator'?'Thang cuốn':'Cầu thang'} · ${n(ev.edgeId||'')}</span><small>${n(res.reason)}</small></div>`:'<p class="note">Chỉ đổi tầng khi có bằng chứng phù hợp; tuyến dự kiến không tự xác nhận vị trí.</p>'}</section>`;
}
function render(){
 try{renderContent()}
 catch(error){
  stop();console.error('MediNav journey render:',error);
  document.body.classList.toggle('nav-phone',!technical);
  root.classList.remove('guest-route');
  root.innerHTML='<section class="journey-fallback" role="alert"><h2>Không thể hiển thị hành trình</h2><p>Lộ trình chưa tải được. Hãy thử tải lại hoặc chọn lại điểm đến.</p><button class="primary" onclick="location.reload()">Tải lại</button><a class="button" href="'+n(backURL())+'">Quay lại tìm đường</a><details><summary>Chi tiết lỗi</summary><p>'+n(error?.message||'Lỗi hiển thị')+'</p></details></section>';
 }
}
function renderContent(){
 document.body.classList.toggle('nav-phone',!technical);
 recalculate();const ev=events[idx],res=result,active=res.floor&&res.floor!=='OUT',unknown=!res.floor,score=res.confidence?Math.round(res.confidence*100)+'%':'—',status=res.status==='manual'?'Vị trí tự chọn':res.status==='confirmed'?'Mốc đã chọn':res.status==='estimated'?'Ước lượng tầng':res.status==='outdoor'?(res.floor?'Ngoài trời':'GPS không khả dụng'):res.status==='transition'?'Đang chuyển tầng':'Chưa xác định';
 const dp=data.pois.find(p=>p.id===destId),currentView=view==='auto'?(ev.kind==='outdoor'?'OUT':res.floor||res.previous||entrance?.floor):view;
 const opts=(items,value)=>items.map(([id,label])=>`<option value="${n(id)}" ${id===value?'selected':''}>${n(label)}</option>`).join('');
 const activeSources=observations.filter(o=>o.enabled&&o.quality>0);
 const total=Math.max(1,events.length-1),pc=Math.round(idx/total*100);
 const guestContext={data,dp,ev,res,events,idx,mode:guestMode,timer,route,outdoor,origin,currentView,view,innerMap:mapSVG(),backURL:backURL(),labURL:labURL(),mapURL:siteId==='hospital'&&(dp?.floor.startsWith('B')||entrance?.floor.startsWith('B'))?'':mapURL(siteId,{dest:destId,anchor:startAnchorId||''}),scenario,levels:data.levels};
 if(!technical){root.classList.add('guest-route');root.innerHTML=renderGuestJourney(guestContext);return}
 root.classList.remove('guest-route');

 root.innerHTML=`<header><a class="brand" href="navigate.html"><span class="logo">⌗</span><span>MediNav AI<small>Chỉ đường đa nguồn</small></span></a><div class="header-actions"><a class="backlink" href="${n(backURL())}">Đổi hành trình</a>${technical?'<a class="button" href="'+n(journeyURL(siteId,destId,{origin,...(startAnchorId?{anchor:startAnchorId,method:startMethod}:{}),access:accessible?'1':'0'}))+'">Giao diện khách</a>':'<a class="button" href="'+n(labURL())+'">Positioning Lab</a>'}</div></header>
 <main class="${technical?'technical':'navigator'}"><div class="hero"><div><span class="tag">Mô phỏng · không phải vị trí thực</span><h1>${technical?'Phòng thử nghiệm định vị':'Hành trình của bạn'}</h1><p>${technical?'Quan sát bằng chứng, quyết định tầng và chuyển tiếp ngoài trời – trong nhà.':'Theo lộ trình tới điểm đến đã chọn.'}</p></div></div>
 <div class="layout"><div class="main-column"><section class="card journey">
 ${technical?`<div class="fields trip-fields"><label class="field">Công trình<select id="site">${opts(sites.map(s=>[s.id,s.name]),siteId)}</select></label><label class="field">Điểm đến<select id="dest">${opts(data.pois.map(p=>[p.id,p.floor+' · '+p.name]),destId)}</select></label><label class="field">Điểm bắt đầu<select id="origin">${opts([['outdoor','Ngoài công trình'],['indoor','QR tại sảnh chính']],origin)}</select></label><label class="field">Đường đi<select id="access">${opts([['0','Thông thường'],['1','Tránh cầu thang']],accessible?'1':'0')}</select></label></div>`:`<div class="trip-summary"><div><small>CÔNG TRÌNH</small><b>${n(data.name)}</b></div><div><small>ĐIỂM BẮT ĐẦU</small><b>${origin==='outdoor'?'Ngoài công trình':n(entrance?.name||'Chưa xác định')}</b></div><a href="${n(backURL())}">Thay đổi</a></div>`}
 ${!route?'<p class="warn">Chưa có tuyến indoor hợp lệ.</p>':''}
 <div class="stage-track">${['Ngoài trời','Qua cửa','Chuyển tầng','Đến nơi'].map((s,i)=>`<span class="${i===ev.stage?'active':events.slice(0,idx).some(e=>e.stage===i)?'done':''}"><i>${i+1}</i>${s}</span>`).join('')}</div>
 <div class="location-strip"><div><small>VỊ TRÍ HIỆN TẠI</small><strong>${n(res.floor==='OUT'?'Ngoài trời':res.floor?('Tầng '+res.floor):ev.kind==='vertical'?'Đang chuyển tầng':'Chưa xác định')}</strong><span>${n(status)}${unknown&&res.previous?' · cuối cùng '+n(res.previous):''}</span></div><div class="destination"><small>ĐÍCH ĐẾN</small><strong>${n(dp?.floor||'—')}</strong><span>${n(dp?.name||'—')}</span></div></div>
 <div class="mapwrap"><div class="map-label">Bản đồ 2D · ${n(currentView==='OUT'?'Ngoài công trình':currentView)}</div>${mapSVG()}<div class="floorbar">${[['auto','Auto'],['OUT','Ngoài'],...data.levels.slice().sort((a,b)=>b.z-a.z).map(l=>[l.id,l.id])].map(([v,t])=>`<button data-view="${n(v)}" class="${v===view?'active':''} ${v===res.floor?'actual':''}" aria-label="Xem ${n(t)}">${n(t)}${v===res.floor?'<i></i>':''}</button>`).join('')}</div></div>
 <div class="legend"><span><i class="dot" style="background:#2585de"></i>Vị trí mẫu</span><span><i class="dot" style="background:#89979e"></i>Vị trí cuối</span><span><i class="dot" style="background:#087e76"></i>Tuyến đi</span><span><i class="dot" style="background:#e9b958"></i>Chuyển tầng</span></div>
 <div class="step ${unknown?'warnstep':''}"><span class="step-icon">${ev.kind==='vertical'?'↕':ev.kind==='arrival'?'✓':ev.kind==='entry'?'▦':'➜'}</span><div><h3>${n(ev.title)}</h3><p>${n(ev.note)}</p>${unknown?'<b>'+n(res.reason)+'</b>':''}</div></div>
 <div class="row progress-title"><span id="step-number" class="note">Bước ${idx+1} / ${events.length}</span><b>${pc}%</b></div><input aria-label="Tiến trình mô phỏng" class="progress" id="progress" type="range" min="0" max="${events.length-1}" value="${idx}">
 <div class="toolbar playback"><button id="prev" ${idx===0?'disabled':''}>← Lùi</button><button class="primary" id="play" ${idx===events.length-1?'disabled':''}>${timer?'Ⅱ Tạm dừng':'▶ Chạy mô phỏng'}</button><button id="next" ${idx===events.length-1?'disabled':''}>Tiếp →</button><button id="reset" title="Bắt đầu lại">↻</button></div>
 ${(unknown&&ev.kind!=='vertical'&&ev.kind!=='outdoor')?`<div class="step warnstep"><div><h3>Xác định lại vị trí</h3><p>Chọn mốc QR mà bạn đang đứng cạnh trong mô phỏng.</p><div class="row"><select id="anchor-select">${opts(data.anchors.map(a=>[a.id,a.floor+' · '+a.name]),'')}</select><button class="primary" id="reanchor">Xác nhận QR</button></div></div></div>`:''}
 </section>
 ${technical?`<section class="card"><div class="section-heading"><div><h2>Định vị đang sử dụng</h2><p class="note">Các nguồn có tín hiệu tại bước hiện tại · dữ liệu giả lập</p></div><span class="pill">${activeSources.length} nguồn</span></div><div class="chips">${activeSources.map(o=>`<span class="chip"><i>${glyph[o.id]}</i>${names[o.id]}</span>`).join('')||'<span class="note">Chưa có nguồn khả dụng.</span>'}<span class="chip graph"><i>↕</i>Floor Graph</span></div><p class="note">${n(res.reason)}</p>${!technical?'<button class="full" id="open-lab">Xem cách hệ thống xác định tầng →</button>':''}</section>
 ${floorEvidence(ev,res,currentView)}`:''}
 ${technical?`<section class="card"><h2>Thông số định vị</h2><div class="status"><div class="metric"><small>Điểm tin cậy mẫu</small><b>${score}</b><small>Heuristic, không phải độ chính xác</small></div><div class="metric"><small>Tầng đã xác nhận / ước lượng</small><b>${n(floorName(res.floor))}</b></div><div class="metric"><small>Map matching</small><b>${res.lastPoint?.snapped&&active?res.lastPoint.snapped.distance.toFixed(2)+' m':'—'}</b><small>${n(res.lastPoint?.snapped?.edgeId||'Không có cạnh')}</small></div></div><h3>Điểm ứng viên từng tầng</h3><p class="note">GPS và IMU không bỏ phiếu tầng. QR xác nhận mốc; các nguồn khác kết hợp với Floor Graph.</p>${data.levels.map(l=>{const v=res.scores[l.id]||0,max=Math.max(10,...Object.values(res.scores));return `<div class="vote"><b>${n(l.id)}</b><span class="bar"><i style="width:${Math.min(100,100*v/max)}%"></i></span><span>${v.toFixed(1)}</span></div>`}).join('')}<h3 class="history-title">Nhật ký quyết định</h3><ol class="history">${logs.slice(-8).map(l=>`<li><b>${n(floorName(l.floor))}</b> · ${n(l.text)}</li>`).join('')}</ol></section>`:''}
 </div><aside>
 ${technical?`<section class="card scenario-card"><h2>Thử tình huống</h2><p class="note">Thay đổi điều kiện để xem hệ thống xử lý.</p><label class="field">Tình huống<select id="scenario">${opts([['no-camera','Không bật camera'],['normal','Tất cả tín hiệu ổn định'],['conflict','Tín hiệu hai tầng giống nhau'],['lost','Mất tín hiệu khi ra thang']],scenario)}</select></label><p class="scenario-desc">${scenario==='no-camera'?'BLE, UWB, Wi-Fi, IMU, áp suất và Floor Graph vẫn có thể hỗ trợ nếu hạ tầng cho phép.':scenario==='lost'?'Không đoán tầng khi mất dấu; chọn QR để khôi phục.':scenario==='conflict'?'Kiểm tra ứng viên và kết nối tầng trước khi chấp nhận.':'Dùng các nguồn giả lập có chất lượng tốt.'}</p></section>`:''}
 ${technical?`<section class="card"><h2>9 nguồn định vị</h2><p class="note">Bật/tắt từng phương pháp. Đây là phép đo tổng hợp từ hành trình mẫu, không phải phần cứng đã tích hợp.</p><div class="source-list">${sourceRows()}</div><p class="note">Floor Graph luôn kiểm tra cạnh hợp lệ; không phải nguồn tín hiệu độc lập.</p></section>`:''}
 ${technical?sdkLabSection(guestContext,enabledSDKs):''}
 ${technical?`<section class="card" id="real-sensors"><h2>Kiểm tra thiết bị thật</h2><p class="note">Chỉ đọc khi cấp quyền, không lưu dữ liệu vị trí và không ghép vào bản đồ minh họa.</p><div class="toolbar"><button id="gps">Đọc GPS</button><button id="motion">Đọc IMU</button><button id="stop-motion">Dừng IMU</button></div><div class="device-result" id="device-result">${n(deviceMessage)}</div><details><summary>Chỉ đường ngoài trời thực tế</summary><p class="note">Nhập tọa độ WGS84 cửa vào đã khảo sát để mở tuyến đi bộ Google Maps. Đến cửa, quét QR để tiếp tục trong nhà; chưa có kết nối tự động với bản đồ demo.</p><div class="fields"><label class="field">Vĩ độ<input type="number" id="lat" min="-90" max="90" step="any" placeholder="Vĩ độ"></label><label class="field">Kinh độ<input type="number" id="lon" min="-180" max="180" step="any" placeholder="Kinh độ"></label></div><button id="outdoor-link" class="full">Mở Google Maps</button></details></section>`:`<section class="card next-actions"><h2>Hỗ trợ hành trình</h2><p class="note">Tuyến và vị trí trên màn hình đang được mô phỏng. Không sử dụng để đi lại ở địa điểm thật.</p><a class="button full" href="${n(backURL())}">Chọn lại điểm xuất phát</a>${siteId==='hospital'&&(dp?.floor.startsWith('B')||entrance?.floor.startsWith('B'))?'':'<a class="button full" href="'+n(mapURL(siteId,{dest:destId,anchor:startAnchorId||''}))+'">Xem bản đồ 2D / 3D</a>'}<a class="button full" href="${n(labURL())}">Mở Positioning Lab</a></section>`}
 ${technical?`<section class="card"><h2>Tham khảo kỹ thuật</h2><p class="note">Google công bố Indoor Live View, bản đồ từng tầng và BLE map snapping trong hầm. Không xác nhận thuật toán nhận tầng ngầm cụ thể; Floor Graph và quyết định tầng ở đây là thiết kế thử nghiệm MediNav.</p><div class="link-list"><a target="_blank" rel="noopener" href="https://support.google.com/maps/answer/2803784">Google Maps · Bản đồ từng tầng</a><a target="_blank" rel="noopener" href="https://support.google.com/maps/answer/2839911">Vị trí và độ chính xác</a><a target="_blank" rel="noopener" href="https://blog.google/products-and-platforms/products/maps/redefining-what-map-can-be-new-information-and-ai/">Indoor Live View</a><a target="_blank" rel="noopener" href="https://developers.google.com/maps/documentation/navigation/android-sdk/bluetooth-location-snapping">Navigation SDK · BLE map snapping</a><a target="_blank" rel="noopener" href="https://developer.android.com/develop/connectivity/wifi/wifi-rtt">Wi-Fi RTT Android</a></div></section>`:''}
 </aside></div></main>`;
}
function stop(){if(timer){clearInterval(timer);timer=null}}
function seek(i){stop();idx=Math.max(0,Math.min(events.length-1,i));if(!technical&&events[idx]?.kind==='outdoor'){guestMode='pending';scenario='no-camera';view='auto'}render()}
function deviceUpdate(msg){deviceMessage=msg;if($('device-result'))$('device-result').textContent=msg}
function haltMotion(){if(motionHandler){window.removeEventListener('devicemotion',motionHandler);motionHandler=null}}
root.addEventListener('change',e=>{const t=e.target;if(t.dataset.sdk){t.checked?enabledSDKs.add(t.dataset.sdk):enabledSDKs.delete(t.dataset.sdk);stop();render()}else if(t.dataset.source){t.checked?enabled.add(t.dataset.source):enabled.delete(t.dataset.source);stop();render()}else if(t.id==='site'){siteId=t.value;destId=null;startAnchorId=null;origin='outdoor';build();render()}else if(t.id==='dest'){destId=t.value;build();render()}else if(t.id==='origin'){origin=t.value;startAnchorId=null;startMethod='qr';build();render()}else if(t.id==='access'){accessible=t.value==='1';build();render()}else if(t.id==='scenario'){scenario=t.value;stop();override.clear();render()}else if(t.id==='progress'){seek(+t.value)}});
root.addEventListener('input',e=>{if(e.target.id==='progress'){stop();$('step-number').textContent='Chọn bước '+(+e.target.value+1)+' / '+events.length}});
root.addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;
 if(t.dataset.view){view=t.dataset.view;render();return}
 switch(t.id){
 case 'guest-camera':stop();guestMode='camera';scenario='normal';view='auto';render();break;
 case 'guest-map':stop();guestMode='map';scenario='no-camera';view='auto';render();break;
 case 'mode-toggle':technical=!technical;render();break;case 'open-lab':technical=true;render();break;
 case 'prev':seek(idx-1);break;case 'next':seek(idx+1);break;case 'reset':build();render();break;
 case 'play':if(timer){stop();render()}else{timer=setInterval(()=>{if(idx>=events.length-1){stop();render();return}idx++;recalculate();if(!result.floor&&events[idx].kind!=='vertical')stop();if(!technical&&(events[idx].kind==='entry'||(events[idx].kind==='outdoor'&&events[idx+1]?.kind==='entry')||idx===events.length-1))stop();render()},1500);render()}break;
 case 'reanchor':{const a=$('anchor-select')?.value;if(a){override.set(idx,a);enabled.add('qr');render()}break}
 case 'gps':stop();if(!navigator.geolocation){deviceUpdate('Thiết bị/trình duyệt không hỗ trợ Geolocation.');break}deviceUpdate('Đang xin quyền định vị…');navigator.geolocation.getCurrentPosition(p=>deviceUpdate('Vị trí thiết bị (không phải tọa độ bản đồ giả lập)\nVĩ độ: '+p.coords.latitude.toFixed(6)+' · Kinh độ: '+p.coords.longitude.toFixed(6)+'\nSai số ngang ước lượng: '+Math.round(p.coords.accuracy)+' m\nĐộ cao: '+(p.coords.altitude==null?'Không có dữ liệu':p.coords.altitude.toFixed(1)+' m')+'\nKhông suy ra tầng từ GPS.'),err=>deviceUpdate('Không đọc được vị trí: '+err.message),{enableHighAccuracy:true,timeout:15000,maximumAge:0});break;
 case 'motion':stop();try{if(!window.DeviceMotionEvent)throw Error('Trình duyệt không hỗ trợ DeviceMotion');if(typeof DeviceMotionEvent.requestPermission==='function'&&await DeviceMotionEvent.requestPermission()!=='granted')throw Error('Chưa cấp quyền');haltMotion();deviceUpdate('Chờ dữ liệu chuyển động… Hãy di chuyển điện thoại nhẹ.');motionHandler=ev=>{const a=ev.accelerationIncludingGravity,g=ev.rotationRate;if(!a||a.x==null){deviceUpdate('Không có dữ liệu cảm biến từ thiết bị này.');return}deviceUpdate('Gia tốc gồm trọng lực (m/s²): '+[a.x,a.y,a.z].map(x=>x==null?'—':x.toFixed(2)).join(' / ')+'\nGyroscope (°/s): '+[g?.alpha,g?.beta,g?.gamma].map(x=>x==null?'—':x.toFixed(2)).join(' / ')+'\nDữ liệu thô · chưa hiệu chuẩn PDR hay xác định tầng.')};window.addEventListener('devicemotion',motionHandler)}catch(err){deviceUpdate(err.message)}break;
 case 'stop-motion':haltMotion();deviceUpdate('Đã dừng đọc IMU.');break;
 case 'outdoor-link':{const lat=$('lat'),lon=$('lon');if(!lat.value||!lon.value||!lat.checkValidity()||!lon.checkValidity()){deviceUpdate('Nhập tọa độ cửa vào hợp lệ trước khi mở Google Maps.');break}const url='https://www.google.com/maps/dir/?api=1&travelmode=walking&destination='+encodeURIComponent(lat.value+','+lon.value);window.open(url,'_blank','noopener');break}
 }});
window.addEventListener('pagehide',()=>{stop();haltMotion()});
if(!technical&&(!params.has('site')||!sites.some(s=>s.id===params.get('site'))||!getData(siteId).pois.some(p=>p.id===destId)||(origin==='indoor'&&(!startAnchorId||!getData(siteId).anchors.some(a=>a.id===startAnchorId))))){location.replace(venueURL(params.get('site'),{dest:destId,anchor:startAnchorId,method:startMethod}));}else{build();render();}
