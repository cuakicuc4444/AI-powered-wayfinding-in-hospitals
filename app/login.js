import {allAccounts,account,accountUsable,ROLE_LABELS,DEMO_PASSWORD} from './org-store.js';
const sessionKeys=['medinav-studio-session','medinav-admin-session','medinav-navigation-role','medinav-navigation-name','medinav-platform-user','medinav-platform-grant','medinav-active-role','medinav-account-id'];
const roles={
 creator:{label:'Map Creator',name:'Nguyễn Minh',email:'creator@medinav.demo',icon:'<path d="m12 3 9 5v8l-9 5-9-5V8zm0 10 9-5m-9 5L3 8m9 5v8"/>'},
 manager:{label:'Facility Manager',name:'Trần Lan',email:'manager@medinav.demo',icon:'<path d="M4 21V3h16v18M8 7h2m4 0h2M8 11h2m4 0h2M8 15h2m4 0h2M10 21v-3h4v3"/>'},
 enterprise:{label:'Enterprise Admin',name:'Hoàng Linh',email:'enterprise@medinav.demo',icon:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11m4-7h4m-4 3h4"/>'},
 platform:{label:'Platform Operator',name:'Lê An',email:'admin@medinav.demo',icon:'<rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 6.5h.1M7 17.5h.1M11 6.5h6m-6 11h6"/>'}
};
const $=s=>document.querySelector(s);
const enabled=k=>accountUsable(account(k));
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function clearSession(){for(const k of sessionKeys)sessionStorage.removeItem(k)}
function enter(k){
 const user=account(k);if(k!=='guest'&&!accountUsable(user))return;
 clearSession();sessionStorage.setItem('medinav-active-role',user?.role||k);
 if(k==='guest'){sessionStorage.removeItem('medinav-demo-gps');sessionStorage.setItem('medinav-navigation-role','R01');location.replace('navigate.html');return}
 sessionStorage.setItem('medinav-account-id',user.id);
 if(user.role==='creator'){sessionStorage.setItem('medinav-studio-session','creator');location.href='index.html#studio';return}
 sessionStorage.setItem('medinav-admin-session',user.role);
 if(user.role==='manager')sessionStorage.setItem('medinav-studio-session',user.role);
 location.href='index.html#admin';
}
function demoRow(k,u){const r=roles[u.role],active=enabled(k);return '<button type="button" class="demo-account" data-role="'+k+'" '+(active?'':'disabled')+'><span class="demo-account-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+r.icon+'</svg></span><span class="demo-account-info"><strong>'+esc(r.label)+' · '+esc(u.org||'Toàn nền tảng')+'</strong><small>'+esc(u.email)+'</small></span><span class="demo-use">'+(active?'Dùng thử':'Đã khóa')+'</span></button>'}
function message(t,kind='error'){let f=$('#feedback');f.textContent=t;f.hidden=!t;f.dataset.kind=kind}
$('#demo-accounts').innerHTML=allAccounts().map(u=>demoRow(u.id,u)).join('');
$('#demo-accounts').addEventListener('click',e=>{let b=e.target.closest('[data-role]');if(!b||b.disabled||!enabled(b.dataset.role))return;let r=account(b.dataset.role);$('#email').value=r.email;$('#password').value=DEMO_PASSWORD;message('Đã điền tài khoản '+ROLE_LABELS[r.role]+'. Bấm Đăng nhập để tiếp tục.','success');$('#demo-panel').open=false;$('#email').focus();window.scrollTo({top:0,behavior:'smooth'})});
$('#login-form').addEventListener('submit',e=>{e.preventDefault();const email=$('#email').value.trim().toLowerCase(),pass=$('#password').value;const user=allAccounts().find(u=>u.email===email);if(!user||pass!==DEMO_PASSWORD){message('Email hoặc mật khẩu không đúng. Hãy sử dụng tài khoản demo.');return}if(!enabled(user.id)){message('Tài khoản hoặc tổ chức đang bị tạm ngưng. Hãy chọn tài khoản khác.');return}enter(user.id)});
for(const id of ['email','password'])$('#'+id).addEventListener('input',()=>message(''));
$('#password-toggle').addEventListener('click',()=>{const input=$('#password'),button=$('#password-toggle'),show=input.type==='password';input.type=show?'text':'password';button.setAttribute('aria-label',show?'Ẩn mật khẩu':'Hiện mật khẩu');button.setAttribute('aria-pressed',String(show));button.classList.toggle('is-visible',show)});
const p=new URLSearchParams(location.search);if(p.get('logout')==='1')clearSession();if(p.get('guest')==='1')enter('guest');
