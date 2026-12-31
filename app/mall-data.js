// Fictional multi-floor indoor dataset. All coordinates are invented, in meters.
export const site={id:'aurora-square',name:'Aurora Square',type:'Trung tâm thương mại',width:100,height:70,version:1};
export const levels=[
 {id:'B1',name:'B1',label:'Bãi xe & dịch vụ',z:-4,void:false,layout:'parking'},
 {id:'T1',name:'T1',label:'Đại sảnh & mua sắm',z:0,void:false,layout:'plaza'},
 {id:'T2',name:'T2',label:'Thời trang & cầu kính',z:5,void:true,layout:'bridge-ew'},
 {id:'T3',name:'T3',label:'Ẩm thực & giải trí',z:10,void:true,layout:'bridge-ns'}
];
const palette={shopping:'#dcedef',food:'#f6e6c8',service:'#dce9f8',entertainment:'#e8dff6',parking:'#dbe3e8',restricted:'#e5e7eb',public:'#d3ebdf'};
export {palette};
const common=[
 ['NW',16,18],['N1',35,18],['N2',64,18],['NE',84,18],['E',84,36],['SE',84,54],['S2',64,54],['S1',35,54],['SW',16,54],['W',16,36],['WEST',5,36],['EAST',95,36],['NEXIT',35,5],['SEXIT',35,65]
];
const links=[['NW','N1'],['N1','N2'],['N2','NE'],['NE','E'],['E','SE'],['SE','S2'],['S2','S1'],['S1','SW'],['SW','W'],['W','NW'],['W','WEST'],['E','EAST'],['N1','NEXIT'],['S1','SEXIT']];
const nodes=[],edges=[],pois=[],anchors=[];
const id=(f,k)=>f+':'+k;
const node=(f,k,x,y)=>nodes.push({id:id(f,k),floor:f,x,y});
const edge=(f,a,b,kind='walk',group='')=>edges.push({id:id(f,a+'-'+b),a:id(f,a),b:id(f,b),kind,group});
const poly=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
function poi(f,k,name,category,x,y,w,h,access,extra={}){pois.push({id:id(f,k),floor:f,code:k,name,category,polygon:poly(x,y,w,h),access:id(f,access),open:category!=='restricted',...extra})}
function anchor(f,k,name,n){anchors.push({id:id(f,k),floor:f,name,node:id(f,n)})}
for(const l of levels){
 let f=l.id;common.forEach(([k,x,y])=>node(f,k,x,y));links.forEach(([a,b])=>edge(f,a,b));
 // Intersections and genuinely different inner networks on each level.
 if(l.layout==='parking'||l.layout==='plaza'){
  node(f,'C',50,36);node(f,'CN',50,18);node(f,'CS',50,54);edge(f,'W','C');edge(f,'C','E');edge(f,'C','CN');edge(f,'CN','N1');edge(f,'CN','N2');edge(f,'C','CS');edge(f,'CS','S1');edge(f,'CS','S2');
 }else if(l.layout==='bridge-ew'){
  node(f,'BW',30,36);node(f,'BE',70,36);edge(f,'W','BW');edge(f,'BW','BE','bridge','glass');edge(f,'BE','E');
 }else{
  node(f,'BN',50,18);node(f,'BS',50,54);edge(f,'N1','BN');edge(f,'BN','N2');edge(f,'S1','BS');edge(f,'BS','S2');edge(f,'BN','BS','bridge','sky');
 }
 anchor(f,'QR-W', 'Thang máy Tây · '+f,'W');anchor(f,'QR-E','Thang máy Đông · '+f,'E');anchor(f,'QR-N','Sảnh Bắc · '+f,'N1');anchor(f,'QR-S','Sảnh Nam · '+f,'S1');
}
function vertical(a,b,n,kind,group){edges.push({id:a+'-'+b+':'+n,a:id(a,n),b:id(b,n),kind,group})}
for(let i=1;i<levels.length;i++){let a=levels[i-1].id,b=levels[i].id;vertical(a,b,'W','lift','west');vertical(a,b,'E','lift','east');vertical(a,b,'N2','escalator','escalator');vertical(a,b,'S2','stairs','stairs')}
// B1 includes large grouped parking blocks and non-rectangular access paths.
poi('B1','P-A','Bãi xe A','parking',3,3,28,10,'NW');poi('B1','P-B','Bãi xe B','parking',40,3,30,10,'N2');poi('B1','P-C','Bãi xe C','parking',73,3,24,10,'NE');
poi('B1','P-D','Bãi xe D','parking',3,58,26,9,'SW');poi('B1','P-E','Bãi xe E','parking',41,58,28,9,'S2');poi('B1','P-F','Bãi xe F','parking',73,58,24,9,'SE');
poi('B1','B-01','Trạm sạc EV','service',3,22,8,10,'W');poi('B1','B-02','Quầy vé xe','service',3,40,8,10,'W');poi('B1','B-03','Nhận hàng','restricted',89,22,8,10,'E');poi('B1','B-04','WC','service',89,40,8,10,'E');
poi('B1','B-05','Siêu thị mini','shopping',22,23,20,7,'CN');poi('B1','B-06','Khu gửi đồ','service',58,42,20,7,'CS');poi('B1','B-07','Sảnh bãi xe','public',44,31,12,10,'C',{point:true});anchor('B1','QR-P','Cửa vào bãi xe A','NW');
// Ground floor: public central plaza, asymmetric storefronts, diagonal entry access.
poi('T1','101','Uni Style','shopping',3,3,26,10,'NW');poi('T1','102','City Books','shopping',40,3,29,10,'N2');poi('T1','103','Café Mây','food',73,3,24,10,'NE');
poi('T1','104','Beauty Lab','shopping',3,58,26,9,'SW');poi('T1','105','Urban Market','shopping',40,58,30,9,'S2');poi('T1','106','Cửa hàng công nghệ','shopping',73,58,24,9,'SE');
poi('T1','107','Thông tin khách','service',3,22,8,10,'W');poi('T1','108','Dược phẩm','service',3,40,8,10,'W');poi('T1','109','Bánh & trà','food',89,22,8,10,'E');poi('T1','110','ATM','service',89,40,8,10,'E');
poi('T1','111','Quầy pop-up','shopping',22,23,19,7,'CN');poi('T1','112','Khu trưng bày','shopping',58,42,20,7,'CS',{polygon:[[58,42],[78,42],[78,49],[64,49],[58,46]]});
poi('T1','113','Quảng trường trung tâm','public',43,31,14,10,'C',{point:true});poi('T1','114','Cổng Bắc','service',31,1,8,8,'NEXIT',{point:true});poi('T1','115','Cổng Nam','service',31,61,8,8,'SEXIT',{point:true});
node('T1','ENT',7,18);edge('T1','WEST','ENT');edge('T1','ENT','NW');anchor('T1','QR-MAIN','Cổng chính phía Tây','WEST');
// Fashion floor: inaccessible atrium and one glass bridge across it.
poi('T2','201','The Wardrobe','shopping',3,3,26,10,'NW');poi('T2','202','Studio Denim','shopping',40,3,29,10,'N2');poi('T2','203','Sport Zone','shopping',73,3,24,10,'NE');poi('T2','204','Sneaker Hub','shopping',3,58,26,9,'SW');poi('T2','205','Home Living','shopping',40,58,30,9,'S2');poi('T2','206','Kids Fashion','shopping',73,58,24,9,'SE');poi('T2','207','Phòng thử đồ','service',3,22,8,10,'W');poi('T2','208','WC','service',3,40,8,10,'W');poi('T2','209','Trà sữa','food',89,22,8,10,'E');poi('T2','210','Kho nội bộ','restricted',89,40,8,10,'E');poi('T2','211','Gian hàng mỹ phẩm','shopping',22,23,18,6,'N1');poi('T2','212','Phụ kiện','shopping',60,47,19,4,'S2');
poi('T2','213','Cầu kính Đông–Tây','public',44,33,12,6,'BW',{point:true});anchor('T2','QR-BRIDGE','Đầu cầu kính phía Tây','BW');
// Entertainment floor: an irregular cinema footprint and north-south sky bridge.
poi('T3','301','Rạp chiếu phim','entertainment',3,3,26,10,'NW',{polygon:[[3,3],[29,3],[29,13],[21,13],[21,16],[3,16]]});
poi('T3','302','Quầy vé rạp','service',40,3,29,10,'N2');poi('T3','303','Khu trò chơi','entertainment',73,3,24,10,'NE');
poi('T3','304','Nhà hàng Hoa','food',3,58,26,9,'SW');poi('T3','305','Food Court','food',40,58,30,9,'S2');poi('T3','306','Buffet Vườn','food',73,58,24,9,'SE');
poi('T3','307','Karaoke','entertainment',3,22,8,10,'W');poi('T3','308','WC','service',3,40,8,10,'W');poi('T3','309','Ice Cream','food',89,22,8,10,'E');poi('T3','310','Kỹ thuật rạp','restricted',89,40,8,10,'E');poi('T3','311','Quầy ăn nhanh','food',22,23,18,6,'N1');poi('T3','312','Khu ngồi mở','food',60,47,19,4,'S2');poi('T3','313','Cầu ngắm giếng trời','public',47,31,6,10,'BN',{point:true});
export const dataset={site,levels,nodes,edges,pois,anchors};
const byId=new Map(nodes.map(n=>[n.id,n])),levelById=new Map(levels.map(l=>[l.id,l]));
export function routeBetween(startId,poiId,{accessible=false,closed=[],data=dataset}={}){
 const {nodes,edges,pois,levels}=data,byId=new Map(nodes.map(n=>[n.id,n])),levelById=new Map(levels.map(l=>[l.id,l]));
 let dest=pois.find(p=>p.id===poiId&&p.open&&p.category!=='restricted'),start=byId.get(startId);if(!dest||!start)return null;
 const adj=new Map(nodes.map(n=>[n.id,[]]));for(const e of edges){if(closed.includes(e.group)||(accessible&&['stairs','escalator'].includes(e.kind)))continue;let a=byId.get(e.a),b=byId.get(e.b);let meters=Math.hypot(a.x-b.x,a.y-b.y,levelById.get(a.floor).z-levelById.get(b.floor).z);let cost=meters+(e.kind==='lift'?11:e.kind==='stairs'?4:e.kind==='escalator'?3:0);adj.get(a.id).push({to:b.id,e,meters,cost});adj.get(b.id).push({to:a.id,e,meters,cost})}
 let dist=new Map([[start.id,0]]),prev=new Map(),pending=new Set(nodes.map(n=>n.id));
 while(pending.size){let u=[...pending].reduce((a,b)=>(dist.get(a)??Infinity)<=(dist.get(b)??Infinity)?a:b);if(!Number.isFinite(dist.get(u)))break;pending.delete(u);if(u===dest.access)break;for(let x of adj.get(u)){let v=dist.get(u)+x.cost;if(v<(dist.get(x.to)??Infinity)){dist.set(x.to,v);prev.set(x.to,{from:u,...x})}}}
 if(!dist.has(dest.access))return null;let segs=[],cur=dest.access;while(cur!==start.id){let p=prev.get(cur);if(!p)return null;segs.unshift({a:byId.get(p.from),b:byId.get(cur),kind:p.e.kind,group:p.e.group,meters:p.meters});cur=p.from}
 return {start,dest,segs,meters:segs.reduce((s,e)=>s+e.meters,0),cost:dist.get(dest.access)};
}
