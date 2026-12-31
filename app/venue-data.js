import {floors,load,initialSpatial} from './model.js';
import {readMall,listFacilities,guestURL} from './mall-store.js';
export function catalog(){return [{id:'hospital',name:'Bệnh viện Minh An',type:'Bệnh viện'},{id:'mall',name:'Aurora Square',type:'Trung tâm thương mại'},...listFacilities().filter(f=>readMall(f.id).published.site.version>0)].map(s=>({...s,...getData(s.id)}))}
export function venueURL(site,params={}){const p=new URLSearchParams();if(site)p.set('site',site);for(const [k,v] of Object.entries(params))if(v!=null&&v!=='')p.set(k,v);return 'navigate.html'+(p.size?'?'+p:'')}
export function mapURL(site,params={}){const p=new URLSearchParams({site,view:'map'});for(const [k,v] of Object.entries(params))if(v!=null&&v!=='')p.set(k,v);return site==='hospital'?'index.html#navigate?'+p:guestURL(site,{...params,view:'map'})}
export function journeyURL(site,dest,opts={}){return 'positioning.html?'+new URLSearchParams({site,dest,...opts})}
export function getData(id){
 if(id==='hospital'){
  const s=load(),g=s.spatial||initialSpatial(),mapFloor=f=>'T'+f;
  const levels=[{id:'B2',z:-7.2,label:'Tầng hầm 2 · minh họa'},{id:'B1',z:-3.6,label:'Tầng hầm 1 · minh họa'},...floors.map(f=>({id:mapFloor(f.id),z:f.height,label:f.desc}))];
  const nodes=g.nodes.map(p=>({...p,floor:mapFloor(p.floor)})),edges=g.edges.filter(e=>nodes.some(p=>p.id===e.a)&&nodes.some(p=>p.id===e.b)).map(e=>({...e,kind:'walk'}));
  const pois=s.rooms.filter(p=>p.open&&p.type!=='restricted').map(p=>({...p,floor:mapFloor(p.floor),polygon:[[p.x,p.y],[p.x+p.w,p.y],[p.x+p.w,p.y+p.h],[p.x,p.y+p.h]],x:p.doorX,y:p.doorY}));
  const anchors=g.anchors.map(a=>({...a,floor:mapFloor(a.floor)}));
  for(const f of ['B1','B2']){
   [5.5,6,16,17,26,27,37,38.5,40].forEach((x,i)=>nodes.push({id:f+'-'+i,floor:f,x,y:12.5}));
   for(let i=1;i<9;i++)edges.push({id:'walk-'+f+'-'+i,a:f+'-'+(i-1),b:f+'-'+i,kind:'walk'});
   anchors.push({id:'qr-'+f.toLowerCase(),floor:f,name:'Sảnh thang '+f,x:38.5,y:12.5,node:f+'-7'});
   const names=f==='B1'?['Bãi đỗ xe A','Quầy hỗ trợ','Kho vật tư công khai','Sảnh thang']:['Bãi đỗ xe B','Lối ra khu B','Khu chờ','Quầy hỗ trợ B2'];
   names.forEach((name,i)=>{const x=1+i*11;pois.push({id:f+':'+i,floor:f,name,code:f+'-'+(i+1),open:true,x:x+5,y:10,polygon:[[x,1],[x+10,1],[x+10,10],[x,10]]})});
  }
  for(const [a,b] of [['B2','B1'],['B1','1'],['1','2'],['2','3']])for(const [i,kind,closed] of [[0,'stairs',s.closedStairs],[7,'lift',s.closedElevator]])if(!closed&&nodes.some(n=>n.id===a+'-'+i)&&nodes.some(n=>n.id===b+'-'+i))edges.push({id:kind+'-'+a+'-'+b,a:a+'-'+i,b:b+'-'+i,kind});
  function connect(p,id){const candidates=nodes.filter(n=>n.floor===p.floor);if(!candidates.length)return null;const nearest=candidates.reduce((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)<=Math.hypot(b.x-p.x,b.y-p.y)?a:b);nodes.push({id,floor:p.floor,x:p.x,y:p.y});edges.push({id:'access-'+id,a:id,b:nearest.id,kind:'walk'});return id}
  for(const a of anchors)a.node=a.node||connect(a,'anchor:'+a.id);
  for(const p of pois)p.access=connect(p,'poi:'+p.id);
  return {name:'Bệnh viện Minh An',type:'Bệnh viện',levels,nodes,edges,pois,anchors,w:45,h:25,state:s};
 }
 const ws=readMall(id),d=ws.published,byId=new Map(d.nodes.map(n=>[n.id,n]));
 return {name:d.site.name,type:d.site.type,levels:d.levels,nodes:d.nodes,edges:d.edges.filter(e=>!ws.closed.includes(e.group)),pois:d.pois.filter(p=>p.open&&p.category!=='restricted').map(p=>({...p,x:byId.get(p.access)?.x,y:byId.get(p.access)?.y})),anchors:d.anchors.filter(a=>byId.has(a.node)).map(a=>({...a,x:byId.get(a.node).x,y:byId.get(a.node).y})),w:d.site.width||100,h:d.site.height||70,ws};
}