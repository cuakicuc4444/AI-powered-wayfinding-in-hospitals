// Shared positioning contract. Evidence is never inferred from the planned destination.
// The demo adapters supply synthetic observations; production adapters can supply real observations.
export const SOURCES=[
 {id:'gps',name:'GPS / GNSS',role:'Ngoài trời · xác định khu vực',weight:0,web:'Web Geolocation',detail:'Trình duyệt trả vị trí hợp nhất, không bảo đảm chỉ từ GPS; không xác định tầng.'},
 {id:'ble',name:'BLE Beacon',role:'Vùng và tầng theo beacon',weight:2,web:'Native / gateway',detail:'Cần beacon gắn tầng và hiệu chuẩn RSSI; Web Bluetooth không bảo đảm quét beacon thụ động.'},
 {id:'wifi',name:'Wi-Fi positioning',role:'Fingerprint / RTT',weight:2,web:'Native / hạ tầng',detail:'Khảo sát fingerprint hoặc AP hỗ trợ RTT; web không có API RSSI/RTT phổ dụng.'},
 {id:'uwb',name:'UWB',role:'Tọa độ 3D từ ranging',weight:3,web:'Native + anchors',detail:'Đo khoảng cách với anchor đã biết tọa độ; thiết bị và hạ tầng phải hỗ trợ.'},
 {id:'vps',name:'VPS / AI Camera',role:'Ảnh tham chiếu + hình học',weight:3,web:'Camera + AI server',detail:'MegaLoc tìm ứng viên; SuperPoint + LightGlue, PnP/RANSAC kiểm chứng pose nếu có bản đồ 3D.'},
 {id:'qr',name:'QR / NFC',role:'Mốc tuyệt đối đã khảo sát',weight:10,web:'QR URL / NFC URL',detail:'Mã chứa anchor ID, gắn tầng và tọa độ; không theo dõi liên tục.'},
 {id:'imu',name:'IMU / PDR',role:'Bước chân, hướng, chuyển động',weight:0,web:'DeviceMotion (tùy máy)',detail:'Duy trì chuyển động tương đối, tích lũy sai số; không tự kết luận tầng.'},
 {id:'baro',name:'Barometer',role:'Thay đổi độ cao tương đối',weight:1.5,web:'Native / bridge',detail:'Áp suất thay đổi theo độ cao và môi trường; cần mốc ban đầu và chiều cao từng tầng.'},
 {id:'mag',name:'Geomagnetic',role:'Fingerprint từ trường',weight:1.5,web:'Cảm biến + khảo sát',detail:'Cần bản đồ từ trường; dễ nhiễu bởi kết cấu kim loại, không phải la bàn đơn lẻ.'}
];
export const pressureAltitude=(base,current)=>44330*(1-Math.pow(current/base,0.190294957));
export const pressureForHeight=(base,z)=>base*Math.pow(1-z/44330,1/0.190294957);
export function nearestLevel(levels,z){return levels.reduce((a,b)=>Math.abs(a.z-z)<=Math.abs(b.z-z)?a:b)}
export function floorDecision({levels,observations,previous=null,transition=false,allowedFloors=null}){
 const usable=observations.filter(o=>o.enabled!==false&&o.floor!=null&&levels.some(l=>l.id===o.floor)&&o.quality>=.45);
 const anchor=usable.find(o=>o.id==='qr'&&o.quality>=.9);
 if(anchor)return {floor:anchor.floor,status:'confirmed',confidence:1,scores:{[anchor.floor]:10},reason:'Mốc QR/NFC hợp lệ xác nhận tầng tuyệt đối.'};
 const scored={};for(const o of usable){const s=SOURCES.find(s=>s.id===o.id);if(!s?.weight|| (allowedFloors&&!allowedFloors.includes(o.floor)))continue;scored[o.floor]=(scored[o.floor]||0)+s.weight*o.quality}
 const ranked=Object.entries(scored).sort((a,b)=>b[1]-a[1]),[best,score]=ranked[0]||[null,0],second=ranked[1]?.[1]||0;
 const support=usable.filter(o=>o.floor===best&&['ble','wifi','uwb','vps','mag'].includes(o.id));
 // Switching floors requires a plausible connector and absolute/fingerprint corroboration.
 const canChange=!previous||best===previous||transition;
 if(best&&score>=2.2&&score-second>=1.4&&support.length>0&&canChange){
  return {floor:best,status:'estimated',confidence:Math.min(.95,score/(score+second+1.2)),scores:scored,reason:'Tín hiệu cùng tầng thắng; '+(best!==previous?'chuyển tầng hợp lệ theo kết nối.':'duy trì tầng hiện tại.')};
 }
 return {floor:null,status:transition?'transition':'uncertain',confidence:0,scores:scored,reason:!canChange?'Ứng viên khác tầng nhưng chưa qua điểm chuyển tầng.':transition?'Đang chuyển tầng hoặc tín hiệu chưa đủ; chưa xác nhận tầng mới.':'Thiếu hoặc mâu thuẫn tín hiệu; cần quét mốc hoặc xác nhận.'};
}
export function snapToGraph(point,nodes,edges,floor){
 if(!point||!floor)return null;
 const byId=new Map(nodes.map(n=>[n.id,n]));let best=null;
 for(const e of edges){const a=byId.get(e.a),b=byId.get(e.b);if(!a||!b||a.floor!==floor||b.floor!==floor)continue;
  const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy,t=len?Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/len)):0,x=a.x+t*dx,y=a.y+t*dy,distance=Math.hypot(point.x-x,point.y-y);
  if(!best||distance<best.distance)best={x,y,floor,edgeId:e.id||e.a+'–'+e.b,distance};
 }
 return best;
}
// Small outdoor pedestrian graph A*: coordinates in local metres, never WGS84.
export function outdoorRoute(nodes,edges,start,end){
 const byId=new Map(nodes.map(n=>[n.id,n])),adj=new Map(nodes.map(n=>[n.id,[]]));
 if(!byId.has(start)||!byId.has(end))return null;
 const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 for(const e of edges){if(e.closed||!byId.has(e.a)||!byId.has(e.b))continue;const c=d(byId.get(e.a),byId.get(e.b));adj.get(e.a).push([e.b,c]);adj.get(e.b).push([e.a,c])}
 const g=new Map([[start,0]]),prev=new Map(),open=new Set([start]);
 while(open.size){const u=[...open].sort((a,b)=>g.get(a)+d(byId.get(a),byId.get(end))-g.get(b)-d(byId.get(b),byId.get(end)))[0];open.delete(u);if(u===end){const path=[u];while(path.at(-1)!==start)path.push(prev.get(path.at(-1)));return {points:path.reverse().map(id=>byId.get(id)),distance:g.get(end)}}
 for(const [v,c] of adj.get(u)){const cost=g.get(u)+c;if(cost<(g.get(v)??Infinity)){g.set(v,cost);prev.set(v,u);open.add(v)}}}
 return null;
}
