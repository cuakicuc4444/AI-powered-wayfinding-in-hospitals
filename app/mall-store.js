import {dataset} from './mall-data.js';
export const MALL_KEY='medinav-aurora-workspace-v1';
const REG='medinav-facilities-v2', ACTIVE='medinav-active-facility';
export function listFacilities(){try{return (JSON.parse(localStorage.getItem(REG))||[]).filter(f=>!['aurora square · khối thương mại','bệnh viện minh an · tòa a','aurora square. commercial block','minh an hospital, building a','aurora square · commercial block','minh an hospital · building a','aurora square','bệnh viện minh an'].includes(String(f.name).trim().toLowerCase()))}catch{return []}}
export function activeFacility(){let id=sessionStorage.getItem(ACTIVE)||'mall';return id==='mall'||listFacilities().some(f=>f.id===id)?id:'mall'}
export function selectFacility(id){if(id==='mall'||listFacilities().some(f=>f.id===id))sessionStorage.setItem(ACTIVE,id)}
export function guestURL(id=activeFacility(),params={}){let p=new URLSearchParams();if(id!=='mall')p.set('site',id);for(let [k,v] of Object.entries(params))if(v)p.set(k,v);return 'mall.html'+(p.size?'?'+p:'')}
const key=id=>id==='mall'?MALL_KEY:'medinav-facility-'+id;
const wrap=(published,draft)=>({published,draft,status:'draft',closed:[],archives:[],audit:[],assets:[],references:[],publicReferences:[],notes:''});
export function readMall(id=activeFacility()){
 try{let x=JSON.parse(localStorage.getItem(key(id)));if(x?.published?.pois&&x?.draft?.nodes)return x}catch{}
 return wrap(structuredClone(dataset),structuredClone(dataset));
}
export function saveMall(data,id=activeFacility()){localStorage.setItem(key(id),JSON.stringify(data))}
export function mallLog(s,actor,text){s.audit.unshift({actor,text,time:new Date().toLocaleString('vi')});s.audit=s.audit.slice(0,80)}
export function createFacility(name,type,organization){
 if(['aurora square','bệnh viện minh an'].includes(name.trim().toLowerCase())||listFacilities().some(f=>f.name.trim().toLowerCase()===name.trim().toLowerCase()))throw Error('Công trình này đã tồn tại.');
 const id='site-'+crypto.randomUUID(),site={id,name,type,organization,width:100,height:70,version:0};
 const levels=[{id:'T1',name:'T1',label:'Tầng 1',z:0,void:false,layout:'custom'}];
 const draft={site,levels,nodes:[],edges:[],pois:[],anchors:[]};
 const s=wrap(structuredClone(draft),draft);
 saveMall(s,id);localStorage.setItem(REG,JSON.stringify([...listFacilities(),{id,name,type,organization}]));selectFacility(id);return id;
}
