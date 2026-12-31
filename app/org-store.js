// Client-side demo records. Never use these as an authentication/security boundary.
import {listFacilities} from './mall-store.js';
const KEY='medinav-organizations-accounts-v1', ORG_KEY='medinav-organization-records-v1', AUDIT_KEY='medinav-platform-audit-v1';
export const ROLE_LABELS={creator:'Map Creator',manager:'Facility Manager',enterprise:'Enterprise Admin',platform:'Platform Operator'};
export const DEMO_PASSWORD='medinav-demo';
const make=(id,role,name,email,org,projects=[])=>({id,role,name,email,org,projects,active:true});
const seed=[
 make('creator','creator','Nguyễn Minh','creator@medinav.demo','Minh An',['hospital']),
 make('manager','manager','Trần Lan','manager@medinav.demo','Minh An',['hospital']),
 make('enterprise','enterprise','Hoàng Linh','enterprise@medinav.demo','Minh An'),
 make('creator-mall','creator','Đỗ Nam','creator.aurora@medinav.demo','Aurora',['mall']),
 make('manager-mall','manager','Vũ Hương','manager.aurora@medinav.demo','Aurora',['mall']),
 make('enterprise-mall','enterprise','Phạm Anh','enterprise.aurora@medinav.demo','Aurora'),
 make('platform','platform','Lê An','admin@medinav.demo',null)
];
export function allAccounts(){try{const data=JSON.parse(localStorage.getItem(KEY));if(Array.isArray(data))return data}catch{}return structuredClone(seed)}
export function saveAccounts(a){localStorage.setItem(KEY,JSON.stringify(a))}
export function account(id){return allAccounts().find(a=>a.id===id)}
export function currentAccount(){const a=account(sessionStorage.getItem('medinav-account-id'));return accountUsable(a)?a:null}
export function projects(){return [{id:'hospital',name:'Bệnh viện Minh An',organization:'Minh An',type:'Bệnh viện'},{id:'mall',name:'Aurora Square',organization:'Aurora',type:'Trung tâm thương mại'},...listFacilities()]}
export function accessibleProjects(u){if(!accountUsable(u))return [];return projects().filter(p=>u.role==='platform'||(p.organization===u.org&&(u.role==='enterprise'||u.projects.includes(p.id))))}
export function visibleAccounts(u){if(!accountUsable(u))return [];return allAccounts().filter(a=>u.role==='platform'?a.role==='enterprise':a.org===u.org)}
export function mayManage(u,a){return !!(accountUsable(u)&&a&&u.id!==a.id&&(u.role==='platform'&&a.role==='enterprise'||u.role==='enterprise'&&a.org===u.org&&['creator','manager'].includes(a.role)))}
export function canCreate(u){return !!(accountUsable(u)&&['enterprise','platform'].includes(u.role))}
export function allowedRoles(u){return u.role==='platform'?['enterprise']:['manager','creator']}
function readRecords(key){try{const a=JSON.parse(localStorage.getItem(key));return Array.isArray(a)?a:[]}catch{return []}}
export function organizationRecords(){
 const records=readRecords(ORG_KEY), names=[...new Set([...projects().map(p=>p.organization),...allAccounts().map(a=>a.org).filter(Boolean),...records.map(r=>r.name)])];
 return names.map(name=>records.find(r=>r.name===name)||{name,active:true,type:name==='Minh An'?'Y tế':name==='Aurora'?'Thương mại':'Khác'});
}
export function organizations(){return organizationRecords().map(o=>o.name)}
export function organization(name){return organizationRecords().find(o=>o.name===name)}
export function accountUsable(a){return !!(a?.active&&(a.role==='platform'||organization(a.org)?.active!==false))}
export function platformAudit(){return readRecords(AUDIT_KEY)}
export function logPlatform(u,action,org){if(u?.role!=='platform'||!u.active)return;const events=platformAudit();events.unshift({action,org,actor:u.name,time:new Date().toLocaleString('vi')});localStorage.setItem(AUDIT_KEY,JSON.stringify(events.slice(0,200)))}
export function createOrganization(u,name,type){if(u?.role!=='platform'||!u.active)throw Error('Không có quyền tạo tổ chức.');name=name.trim();if(!name||name.length>80)throw Error('Nhập tên tổ chức hợp lệ.');if(organizations().some(o=>o.toLocaleLowerCase('vi')===name.toLocaleLowerCase('vi')))throw Error('Tổ chức đã tồn tại.');const records=organizationRecords();records.push({name,type,active:true});localStorage.setItem(ORG_KEY,JSON.stringify(records));logPlatform(u,'Tạo tổ chức',name);return name}
export function setOrganizationActive(u,name,active){if(u?.role!=='platform'||!u.active)throw Error('Không có quyền cập nhật tổ chức.');const records=organizationRecords(),o=records.find(x=>x.name===name);if(!o)throw Error('Không tìm thấy tổ chức.');o.active=!!active;localStorage.setItem(ORG_KEY,JSON.stringify(records));logPlatform(u,active?'Kích hoạt tổ chức':'Tạm ngưng quyền đăng nhập tổ chức',name)}

export function addAccount(u,{name,email,role,org,projectIds=[]}){
 if(!canCreate(u)||!allowedRoles(u).includes(role))throw Error('Không có quyền tạo vai trò này.');
 org=u.role==='enterprise'?u.org:org;
 if(!organizations().includes(org))throw Error('Chọn tổ chức hợp lệ.');
 name=name.trim();email=email.trim().toLowerCase();
 if(!name||!email.endsWith('@medinav.demo')||!/^\S+@medinav\.demo$/.test(email))throw Error('Dùng tên và email mẫu có đuôi @medinav.demo.');
 const users=allAccounts();if(users.some(a=>a.email===email))throw Error('Email đã tồn tại.');
 const valid=projects().filter(p=>p.organization===org).map(p=>p.id);
 const a=make('user-'+crypto.randomUUID(),role,name,email,org,role==='enterprise'?[]:[...new Set(projectIds)].filter(id=>valid.includes(id)));
 users.push(a);saveAccounts(users);if(u.role==='platform')logPlatform(u,'Cấp tài khoản Enterprise Admin: '+a.email,a.org);return a;
}
export function setAssignments(u,id,ids){const users=allAccounts(),a=users.find(x=>x.id===id);if(!mayManage(u,a)||!['creator','manager'].includes(a.role))throw Error('Không có quyền phân công.');const valid=projects().filter(p=>p.organization===a.org).map(p=>p.id);a.projects=[...new Set(ids)].filter(id=>valid.includes(id));saveAccounts(users)}
export function toggleAccount(u,id){const users=allAccounts(),a=users.find(x=>x.id===id);if(!mayManage(u,a))throw Error('Không có quyền thay đổi tài khoản.');a.active=!a.active;saveAccounts(users);if(u.role==='platform')logPlatform(u,(a.active?'Mở khóa ':'Khóa ')+a.email,a.org);return a}
