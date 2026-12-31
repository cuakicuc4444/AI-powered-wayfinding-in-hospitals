export const floors = [
 {id:1,name:'Tầng 1',desc:'Tiếp đón & khám tổng quát',height:0},
 {id:2,name:'Tầng 2',desc:'Xét nghiệm & chẩn đoán',height:4.2},
 {id:3,name:'Tầng 3',desc:'Khám chuyên khoa',height:8.4}
];
const roomTypes = [
 [
  ['Sảnh tiếp đón','Lễ tân','101','reception'],['Khám tổng quát','Phòng khám','102','clinic'],['Nhà thuốc','Tiện ích','103','utility'],['Phòng cấp cứu','Phòng khám','104','clinic'],
  ['Quầy đăng ký','Lễ tân','105','reception'],['Nhà vệ sinh','Tiện ích','106','utility'],['Phòng chờ','Tiện ích','107','utility'],['Cổng phụ','Lối ra','108','exit']
 ],
 [
  ['Lấy mẫu xét nghiệm','Xét nghiệm','201','lab'],['Xét nghiệm máu','Xét nghiệm','202','lab'],['Chẩn đoán hình ảnh','Chẩn đoán','203','lab'],['Siêu âm','Chẩn đoán','204','lab'],
  ['Phòng chờ T2','Tiện ích','205','utility'],['Nhà vệ sinh T2','Tiện ích','206','utility'],['Quầy trả kết quả','Lễ tân','207','reception'],['Phòng kỹ thuật','Khu hạn chế','208','restricted']
 ],
 [
  ['Tim mạch','Chuyên khoa','301','clinic'],['Tai mũi họng','Chuyên khoa','302','clinic'],['Nội tổng hợp','Chuyên khoa','303','clinic'],['Nhi khoa','Chuyên khoa','304','clinic'],
  ['Phòng chờ T3','Tiện ích','305','utility'],['Nhà vệ sinh T3','Tiện ích','306','utility'],['Quầy điều dưỡng','Lễ tân','307','reception'],['Phòng nhân viên','Khu hạn chế','308','restricted']
 ]
];
export const palette={reception:'#b7e6df',clinic:'#dcebef',utility:'#f6e9c8',lab:'#dce3f7',exit:'#c8e6d5',restricted:'#e6e8ed',circulation:'#e8edf1',vertical:'#c9dce6'};
export const baseRooms=floors.flatMap(f=>roomTypes[f.id-1].map((r,i)=>{
 const upper=i<4, n=i%4;
 const x=[1,12,23,34][n];
 return {id:'p'+r[2],floor:f.id,name:r[0],category:r[1],code:r[2],type:r[3],x,y:upper?1:15,w:10,h:9,doorX:x+5,doorY:upper?10:15,open:r[3]!=='restricted',description:r[3]==='restricted'?'Khu vực dành riêng cho nhân viên.':'Điểm đến tại '+f.name.toLowerCase()+'.'};
}));
export const verticals=floors.flatMap(f=>[
 {id:'s'+f.id,floor:f.id,name:'Cầu thang A',category:'Cầu thang',code:'ST-A',type:'vertical',x:1,y:10.4,w:4,h:4.2,doorX:5.5,doorY:12.5,open:true},
 {id:'e'+f.id,floor:f.id,name:'Thang máy B',category:'Thang máy',code:'EL-B',type:'vertical',x:39,y:10.4,w:5,h:4.2,doorX:38.5,doorY:12.5,open:true}
]);
export const startAnchor={id:'lobby',floor:1,name:'Sảnh chính',x:6,y:12.5,type:'anchor',code:'QR-T1-01'};
// Editable horizontal navigation graph; vertical connectors are fixed for this demo.
export function initialSpatial(){
 const nodes=[],edges=[],anchors=[];
 for(let f=1;f<=3;f++){
  const xs=[5.5,6,16,17,26,27,37,38.5,40];
  xs.forEach((x,i)=>nodes.push({id:f+'-'+i,floor:f,x,y:12.5,name:'N'+f+'-'+(i+1),fixed:true}));
  for(let i=1;i<xs.length;i++)edges.push({id:'edge-'+f+'-'+i,a:f+'-'+(i-1),b:f+'-'+i});
  anchors.push(f===1?{...startAnchor,fixed:true}: {id:'qr-t'+f,floor:f,name:'Mốc thang tầng '+f,x:38.5,y:12.5,code:'QR-T'+f+'-01',heading:0,type:'anchor'});
 }
 return {nodes,edges,anchors};
}
export const seedAssets=[
 {id:'a1',name:'survey_t1_hallway.mp4',kind:'Video',floor:1,size:'248 MB',status:'Sẵn sàng',image:'assets/hallway.jpg'},
 {id:'a2',name:'survey_staircase.jpg',kind:'Ảnh',floor:2,size:'0,4 MB',status:'Sẵn sàng',image:'assets/stairs.jpg'},
 {id:'a3',name:'floor_3_reference.jpg',kind:'Ảnh',floor:3,size:'0,3 MB',status:'Cần kiểm tra',image:'assets/lower-hall.jpg'},
 {id:'a4',name:'hospital-plan.ifc',kind:'BIM / IFC',floor:0,size:'18,6 MB',status:'Sẵn sàng',image:''}
];
const seed={rooms:baseRooms,assets:seedAssets,version:2,published:'2026-12-29',closedElevator:false,closedStairs:false,logs:[{title:'Cập nhật sơ đồ tầng 2',by:'Nguyễn Minh · Map Creator',time:'09:42',kind:'map'},{title:'Xuất bản bản đồ v2',by:'Trần Lan · Facility Admin',time:'09:15',kind:'publish'},{title:'Thêm điểm đến Tim mạch',by:'Nguyễn Minh · Map Creator',time:'08:51',kind:'map'}]};
export function load(){try{let s=JSON.parse(localStorage.getItem('medinav-uiux-v1')); if(s&&Array.isArray(s.rooms)&&Array.isArray(s.assets))return s}catch{} return structuredClone(seed)}
export function save(s){try{localStorage.setItem('medinav-uiux-v1',JSON.stringify(s))}catch{}}
export function reset(){localStorage.removeItem('medinav-uiux-v1');return structuredClone(seed)}
export const normalize=s=>s.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').trim();
export function findPlaces(rooms,q='',cat='Tất cả'){let k=normalize(q);return rooms.filter(p=>p.open&&p.type!=='restricted'&&(cat==='Tất cả'||p.category===cat||p.type===cat)&&(!k||normalize(p.name+' '+p.code+' '+p.category+' tầng '+p.floor).includes(k)))}
export function placeAsLocation(p){return {id:p.id,floor:p.floor,x:p.doorX,y:p.point?p.doorY:12.5,name:p.name,code:p.code,type:'anchor'}}
export function buildRoute(start,end,settings={},accessible=false){
 if(!start||!end||!end.open||end.type==='restricted'||!floors.some(f=>f.id===start.floor)||!floors.some(f=>f.id===end.floor))return null;
 const n=new Map(), adj=new Map(), add=(id,f,x,y)=>{n.set(id,{id,floor:f,x,y});adj.set(id,[]);return id},edge=(a,b,c)=>{adj.get(a).push({to:b,c});adj.get(b).push({to:a,c})};
 const graph=settings.spatial||initialSpatial();
 for(const p of graph.nodes)add(p.id,p.floor,p.x,p.y);
 for(const e of graph.edges){const a=n.get(e.a),b=n.get(e.b);if(a&&b&&a.floor===b.floor)edge(a.id,b.id,Math.hypot(a.x-b.x,a.y-b.y))}
 const connect=(id,p)=>{const choices=graph.nodes.filter(x=>x.floor===p.floor);if(!choices.length)return false;add(id,p.floor,p.x,p.y);let best=choices.reduce((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)<=Math.hypot(b.x-p.x,b.y-p.y)?a:b);edge(id,best.id,Math.abs(best.x-p.x)+Math.abs(best.y-p.y));return true};
 if(!connect('start',start)||!connect('end',{floor:end.floor,x:end.doorX,y:end.doorY}))return null;
 for(let f=1;f<3;f++){
  if(!settings.closedElevator&&n.has(f+'-7')&&n.has((f+1)+'-7'))edge(f+'-7',(f+1)+'-7',11);
  if(!settings.closedStairs&&!accessible&&n.has(f+'-0')&&n.has((f+1)+'-0'))edge(f+'-0',(f+1)+'-0',8);
 }
 const dist=new Map([['start',0]]),parent=new Map(),pending=new Set(n.keys());
 while(pending.size){let u=[...pending].sort((a,b)=>(dist.get(a)??Infinity)-(dist.get(b)??Infinity))[0];if(!Number.isFinite(dist.get(u)))break;pending.delete(u);if(u==='end')break;for(const e of adj.get(u)){let d=dist.get(u)+e.c;if(d<(dist.get(e.to)??Infinity)){dist.set(e.to,d);parent.set(e.to,u)}}}
 if(!dist.has('end'))return null;
 let ids=['end'];while(ids.at(-1)!=='start')ids.push(parent.get(ids.at(-1)));let pts=ids.reverse().map(id=>n.get(id));
 let transition=pts.findIndex((p,i)=>i&&p.floor!==pts[i-1].floor),method=transition>0?(pts[transition].x>30?'Thang máy B':'Cầu thang A'):null;
 let steps=[{floor:start.floor,title:'Bắt đầu tại '+start.name,detail:'Đi theo lối hành lang',icon:'pin',p:pts[0]}];
 if(method){let prev=pts[transition-1];steps.push({floor:prev.floor,title:'Đến '+method,detail:'Đi theo tuyến màu xanh',icon:method.includes('máy')?'elevator':'stairs',p:prev});let last=pts.filter((p,i)=>i&&pts[i-1].floor!==p.floor).at(-1);steps.push({floor:last.floor,title:(end.floor>start.floor?'Lên':'Xuống')+' tầng '+end.floor,detail:'Ra khỏi '+method.toLowerCase()+' và tiếp tục',icon:'arrow-up',p:last})}
 steps.push({floor:end.floor,title:'Đến '+end.name,detail:'Phòng '+end.code+' · Tầng '+end.floor,icon:'flag',p:pts.at(-1)});
 let meters=pts.reduce((a,p,i)=>i?a+Math.hypot(p.x-pts[i-1].x,p.y-pts[i-1].y,(p.floor-pts[i-1].floor)*4.2):0,0);
 return {points:pts,steps,meters:Math.round(meters),minutes:Math.max(1,Math.ceil(dist.get('end')/45)),method}
}
