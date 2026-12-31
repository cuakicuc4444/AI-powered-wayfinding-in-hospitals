import {floors,palette,verticals} from './model.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export class MapView{
 constructor(canvas,opts={}){
  this.canvas=canvas;this.ctx=canvas.getContext('2d');this.opts=opts;this.zoom=1;this.yaw=-.52;this.pan=[0,0];this.hits=[];this.drag=null;
  this.ro=new ResizeObserver(()=>this.draw());this.ro.observe(canvas);
  canvas.addEventListener('pointerdown',this.down=e=>{this.drag={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY};canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener('pointermove',this.move=e=>{if(!this.drag)return;let dx=e.clientX-this.drag.x,dy=e.clientY-this.drag.y;if(this.opts.mode==='3d'&&!e.shiftKey)this.yaw+=dx*.009;else this.pan=[this.pan[0]+dx,this.pan[1]+dy];this.drag.x=e.clientX;this.drag.y=e.clientY;this.draw()});
  canvas.addEventListener('pointerup',this.up=e=>{if(!this.drag)return;let d=Math.hypot(e.clientX-this.drag.sx,e.clientY-this.drag.sy);this.drag=null;if(d<6){let r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let h=[...this.hits].reverse().find(h=>pointIn(x,y,h.poly));if(this.opts.onMapClick&&this.opts.mode==='2d'){const q=this.unproject?.(x,y);if(this.opts.onMapClick(q,h?.room))return}if(h)this.opts.onSelect?.(h.room)}});
  canvas.addEventListener('pointercancel',()=>this.drag=null);
  canvas.addEventListener('wheel',e=>{e.preventDefault();this.scale(Math.exp(-e.deltaY*.0015))},{passive:false});
  this.draw();
 }
 set(opts){this.opts={...this.opts,...opts};this.draw()}
 scale(n){this.zoom=clamp(this.zoom*n,.55,3.2);this.draw()}
 fit(){this.zoom=1;this.pan=[0,0];this.yaw=-.52;this.draw()}
 destroy(){this.ro.disconnect()}
 polygon(pts,fill,stroke='#d4dfe3',lw=1){let c=this.ctx;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}}
 line(pts,color,width=1,dash=[]){let c=this.ctx;c.save();c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.setLineDash(dash);c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke();c.restore()}
 text(s,x,y,opts={}){let c=this.ctx;c.save();c.font=(opts.weight||600)+' '+(opts.size||12)+'px system-ui,sans-serif';c.textAlign=opts.align||'center';c.textBaseline='middle';c.fillStyle=opts.color||'#344b56';if(opts.max)c.fillText(s,x,y,opts.max);else c.fillText(s,x,y);c.restore()}
 pill(text,p,fill='#fff',color='#344b56'){let c=this.ctx;c.save();c.font='650 12px system-ui';let w=c.measureText(text).width+18,h=24;c.shadowColor='#203d4a1a';c.shadowBlur=6;c.fillStyle=fill;c.beginPath();c.roundRect(p[0]-w/2,p[1]-h/2,w,h,8);c.fill();c.restore();this.text(text,...p,{color,size:12})}
 draw(){
  let cv=this.canvas,r=cv.getBoundingClientRect(),w=r.width,h=r.height;if(w<10||h<10)return;
  const dpr=Math.min(window.devicePixelRatio||1,2);cv.width=w*dpr;cv.height=h*dpr;let c=this.ctx;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
  const o=this.opts,all=o.floor===0&&o.mode==='3d',three=o.mode==='3d',visible=all?floors:floors.filter(f=>f.id===(o.floor||1)),z=f=>all?(f-1)*22:0;
  const projectRaw=(x,y,z0)=>{if(!three)return [x,y];let u=x-22.5,v=y-12.5,ca=Math.cos(this.yaw),sa=Math.sin(this.yaw);return [u*ca-v*sa,(u*sa+v*ca)*.55-z0*.84]};
  let pts=visible.flatMap(f=>[[0,0],[45,0],[45,25],[0,25]].map(([x,y])=>projectRaw(x,y,z(f.id)+.9)));
  let bx=[Math.min(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[0]))],by=[Math.min(...pts.map(p=>p[1])),Math.max(...pts.map(p=>p[1]))];
  let margin=Math.min(w<500?26:62,w*.12),vm=Math.min(all?62:68,h*.15);let s=Math.min((w-2*margin)/(bx[1]-bx[0]),(h-2*vm)/(by[1]-by[0]))*this.zoom; s=Math.max(.4,s);
  let project=(x,y,z0)=>{let p=projectRaw(x,y,z0);return [w/2+(p[0]-(bx[0]+bx[1])/2)*s+this.pan[0],h/2+(p[1]-(by[0]+by[1])/2)*s+this.pan[1]]};
  this.unproject=(x,y)=>({floor:o.floor||1,x:(x-w/2-this.pan[0])/s+(bx[0]+bx[1])/2,y:(y-h/2-this.pan[1])/s+(by[0]+by[1])/2});
  let rect=(x,y,ww,hh,zz)=>[[x,y],[x+ww,y],[x+ww,y+hh],[x,y+hh]].map(p=>project(...p,zz)); this.hits=[];
  // Architectural diagram uses an orthographic projection, not a reconstruction.
  c.fillStyle='#f4f7fa';c.fillRect(0,0,w,h);c.fillStyle='#d9e2e6';for(let x=12;x<w;x+=22)for(let y=12;y<h;y+=22)c.fillRect(x,y,1.1,1.1);
  let boxes=(x,y,ww,hh,zz,hhz,col='#dce5e9',stroke='#c1cfd5')=>{
   let bot=rect(x,y,ww,hh,zz),top=rect(x,y,ww,hh,zz+hhz);
   if(three){for(const i of [1,2,3,0]){let j=(i+1)%4;this.polygon([bot[i],bot[j],top[j],top[i]],i%2?'#a9bdc6':'#c3d0d6',stroke,.65)}}
   this.polygon(top,col,stroke,1);return top
  };
  for(const f of visible){
   let ff=f.id,zz=z(ff);let slab=rect(0,0,45,25,zz);
   c.save();c.shadowColor='#263d4d25';c.shadowBlur=20;c.shadowOffsetY=10;this.polygon(slab,'#d8e2e7',null);c.restore();
   if(three)boxes(0,0,45,25,zz-.65,.65,'#f9fbfc','#bdcbd2');else this.polygon(slab,'#fff','#8095a1',1.8);
   this.polygon(rect(0,10,45,5,zz+.025),'#e6eff1','#d2e0e4',1);
   this.line([project(0,12.5,zz+.05),project(45,12.5,zz+.05)],'#c6d7dc',1,[3,5]);
   let objects=[...o.rooms.filter(p=>p.floor===ff&&!p.point),...verticals.filter(p=>p.floor===ff)];
   if(three)objects.sort((a,b)=>projectRaw(a.x+a.w/2,a.y+a.h/2,zz)[1]-projectRaw(b.x+b.w/2,b.y+b.h/2,zz)[1]);
   for(let p of objects){
    let selected=o.selected===p.id,fill=selected?'#71d2be':palette[p.type]||'#dbe9eb',stroke=selected?'#087e76':p.open===false?'#b4bdc5':'#b0c4cd',height=three?(o.layers?.walls===false?.15:0.85):0;
    const top=boxes(p.x,p.y,p.w,p.h,zz+.07,height,fill,stroke);
    this.hits.push({room:p,poly:top});
    if(p.type!=='vertical'){
     let door=project(p.doorX,p.doorY,zz+.14);let a=project(p.doorX-.75,p.doorY,zz+.14),b=project(p.doorX+.75,p.doorY,zz+.14);this.line([a,b],selected?'#0b8a79':'#fff',Math.max(2,s*.22));
     if(!all&&o.layers?.labels!==false&&s>3.8){
      let pos=project(p.x+p.w/2,p.y+p.h/2,zz+height+.1);
      this.text(p.code,pos[0],pos[1]-9,{color:'#294955',size:s>10?12:10,weight:750,max:p.w*s-.5});
      this.text(p.name,pos[0],pos[1]+7,{size:s>10?12:10,max:p.w*s*.91,color:'#52707a'});
     }else if(all&&s>4.3&&o.layers?.labels!==false){let pos=project(p.x+p.w/2,p.y+p.h/2,zz+height);this.text(p.code,pos[0],pos[1],{size:9,color:'#45616b'})}
    } else{
     let pos=project(p.x+p.w/2,p.y+p.h/2,zz+height+.05);this.text(p.id.startsWith('s')?'↕':'E',...pos,{size:s>10?13:11,weight:850,color:'#416778'});
    }
   }
   const spatial=o.spatial;
   const marker=(p,color,label,shape='circle')=>{let pt=project(p.x,p.y,zz+.22),r=o.selected===p.id?9:6;c.save();c.fillStyle=color;c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();if(shape==='square')c.rect(pt[0]-r,pt[1]-r,2*r,2*r);else c.arc(...pt,r,0,Math.PI*2);c.fill();c.stroke();c.restore();this.hits.push({room:p,poly:[[pt[0]-11,pt[1]-11],[pt[0]+11,pt[1]-11],[pt[0]+11,pt[1]+11],[pt[0]-11,pt[1]+11]]});if(!all&&label)this.text(label,pt[0],pt[1]-13,{size:10,color:'#173b43'})};
   if(o.layers?.nodes&&spatial){
    const ns=spatial.nodes.filter(p=>p.floor===ff),byId=new Map(ns.map(p=>[p.id,p]));
    for(const e of spatial.edges){let a=byId.get(e.a),b=byId.get(e.b);if(a&&b)this.line([project(a.x,a.y,zz+.12),project(b.x,b.y,zz+.12)],'#587fa9',2,[5,3])}
    for(const p of ns)marker({...p,type:'graph-node'},'#416ba3',o.selected===p.id?p.name:'');
   }
   if(o.layers?.qr&&spatial)for(const p of spatial.anchors.filter(p=>p.floor===ff))marker(p,'#8455a9',p.code,'square');
   for(const p of o.rooms.filter(p=>p.floor===ff&&p.point))marker(p,'#db8243',p.name);
   if(all){
    let a=project(0,25,zz),p=[Math.max(37,a[0]-20),a[1]+9];this.line([a,[p[0]+12,p[1]]],'#9db3be',1);this.pill('T'+ff,p,ff===o.highlightFloor?'#087e76':'#fff',ff===o.highlightFloor?'#fff':'#55707e');
   }
  }
  let route=o.route;
  if(route){
   for(let i=1;i<route.points.length;i++){
    let a=route.points[i-1],b=route.points[i];if(!visible.some(f=>f.id===a.floor)||!visible.some(f=>f.id===b.floor))continue;
    let ap=project(a.x,a.y,z(a.floor)+.3),bp=project(b.x,b.y,z(b.floor)+.3);
    this.line([ap,bp],'#fff',8,a.floor===b.floor?[]:[5,5]);this.line([ap,bp],'#118c7e',5,a.floor===b.floor?[]:[5,5]);
   }
  }
  const mark=(p,color,label)=>{if(!p||!visible.some(f=>f.id===p.floor))return;let cp=project(p.x,p.y,z(p.floor)+.22);c.save();c.beginPath();c.arc(...cp,11,0,Math.PI*2);c.fillStyle=color+'26';c.fill();c.beginPath();c.arc(...cp,6.7,0,Math.PI*2);c.fillStyle=color;c.fill();c.strokeStyle='#fff';c.lineWidth=2.5;c.stroke();c.restore();if(label&&!all)this.pill(label,[cp[0],cp[1]+22],'#fff',color)};
  if(o.start&&o.trackingStatus&&visible.some(f=>f.id===o.start.floor)){
   const p=o.start,zz=z(p.floor)+.32,cp=project(p.x,p.y,zz),lost=o.trackingStatus==='lost',weak=o.trackingStatus==='weak',color=lost?'#87939d':weak?'#367cb9':'#1682e0';
   const radius=Number.isFinite(o.accuracy)?o.accuracy:6;
   const ring=Array.from({length:48},(_,i)=>{let a=i/48*2*Math.PI;return project(p.x+Math.cos(a)*radius,p.y+Math.sin(a)*radius,zz)});
   c.save();c.globalAlpha=lost ? .08 : weak ? .20 : .14;this.polygon(ring,color,null);c.restore();
   c.save();c.beginPath();ring.forEach((v,i)=>i?c.lineTo(...v):c.moveTo(...v));c.closePath();c.strokeStyle=color;c.globalAlpha=.55;c.lineWidth=1.4;c.setLineDash(lost||weak?[4,4]:[]);c.stroke();c.restore();
   if(!lost&&Number.isFinite(o.heading)){let a=o.heading*Math.PI/180,head=project(p.x+Math.sin(a)*3,p.y-Math.cos(a)*3,zz),dx=head[0]-cp[0],dy=head[1]-cp[1],len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,tip=[cp[0]+ux*25,cp[1]+uy*25],l=[cp[0]+ux*7-uy*10,cp[1]+uy*7+ux*10],r=[cp[0]+ux*7+uy*10,cp[1]+uy*7-ux*10];this.polygon([cp,l,tip,r],color+'45',null);this.polygon([tip,[cp[0]+ux*12-uy*5,cp[1]+uy*12+ux*5],[cp[0]+ux*12+uy*5,cp[1]+uy*12-ux*5]],color,null)}
   c.save();c.shadowColor=color+'55';c.shadowBlur=8;c.beginPath();c.arc(...cp,8,0,Math.PI*2);c.fillStyle=color;c.fill();c.strokeStyle='#fff';c.lineWidth=3;c.stroke();c.restore();
   if(o.showPositionLabel&&!all)this.pill(lost?'Vị trí cuối':'Bạn ở đây',[cp[0],cp[1]+22],'#fff',color);
  }else mark(o.start,'#087dc1',o.showPositionLabel?'Bạn ở đây':'');
  if(o.dest){let p=o.dest;mark({floor:p.floor,x:p.doorX,y:p.doorY},'#d66f37',o.showPositionLabel?'Đích đến':'')}
  // Scale and north cue
  this.line([[22,h-22],[22+s*3,h-22]],'#6b8490',2);this.line([[22,h-26],[22,h-18]],'#6b8490',1);this.line([[22+s*3,h-26],[22+s*3,h-18]],'#6b8490',1);this.text('3 m',22+s*1.5,h-34,{size:10,color:'#617783'});
  c.save();c.translate(w-27,30);if(three)c.rotate(-this.yaw);this.polygon([[0,-13],[-5,4],[0,1],[5,4]],'#577884',null);c.restore();this.text('N',w-27,12,{size:10,color:'#577884'});
 }
}
function pointIn(x,y,p){let yes=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if(((p[i][1]>y)!==(p[j][1]>y))&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])yes=!yes;return yes}
