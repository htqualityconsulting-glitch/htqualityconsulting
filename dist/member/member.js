(()=>{
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
let vi=localStorage.htLang==='vi',cfg,user,busy=false
const t=(en,vn)=>vi?vn:en
const hash=new URLSearchParams(location.hash.slice(1)),params=new URLSearchParams(location.search)
let recover=hash.get('type')==='recovery',next=params.get('next')==='mine',expired=hash.has('error')||params.has('error')
let view=params.get('view')==='register'?'register':'login'
if(hash.has('access_token'))sessionStorage.htBuyer=hash.get('access_token')
if(location.hash||expired)history.replaceState(null,'',location.pathname)
const msg=(s='',err=false)=>{$('msg').textContent=s;$('msg').className=err?'err':''}
const text=k=>({
 login:t('Sign in','Đăng nhập'),register:t('Create account','Đăng ký'),forgot:t('Forgot password?','Quên mật khẩu?'),link:t('Email a sign-in link','Gửi liên kết đăng nhập'),change:t('Change password','Đổi mật khẩu'),recovery:t('Set a new password','Đặt mật khẩu mới'),logout:t('Sign out','Đăng xuất'),account:t('My account','Tài khoản'),library:t('My library & courses','Tủ sách và khóa học')
})[k]
const btn=k=>'<button type="button" data-view="'+k+'">'+text(k)+'</button>'
const input=(id,label,kind,auto)=>'<label>'+label+'<input required name="'+id+'" type="'+kind+'" autocomplete="'+auto+'" maxlength="'+(id==='name'?90:kind==='password'?256:254)+'" '+(auto==='new-password'?'minlength="12"':'')+'></label>'
function draw(){
 document.documentElement.lang=vi?'vi':'en'
 $('lang').textContent=vi?'EN':'VI';$('back').textContent=t('Home','Trang chủ')
 document.querySelector('h1').textContent=t('Your quality workspace','Không gian thành viên')
 $('intro').textContent=t('Return to your purchased templates, continue a course or explore the regulatory library.','Mở lại biểu mẫu đã mua, tiếp tục bài học hoặc tra cứu quy định mới.')
 $('links').innerHTML=[['/library/',t('Regulatory Library','Thư viện quy định')],['/findings/',t('Inspection Findings','Phát hiện thanh tra')],['/learn/?view=academy','Henry Quality Academy']].map(([url,title])=>'<a href="'+url+'">'+title+'</a>').join('')
 $('privacy').textContent=t('HTQC counts signed-in visits, lesson opens and download requests for account administration. Access lasts for this tab or until the session expires.','HTQC thống kê lượt truy cập khi đăng nhập, lượt mở bài học và yêu cầu tải tài liệu để quản lý tài khoản. Phiên kết thúc khi đóng thẻ hoặc hết hạn.')
 const identity=user?'<p class="email">'+esc(user.email)+'</p>':''
 const tabs=['register','login'].includes(view)?'<nav>'+['login','register'].map(k=>'<button data-view="'+k+'" aria-pressed="'+(view===k)+'">'+text(k)+'</button>').join('')+'</nav>':''
 const newPass=['register','change','recovery'].includes(view)
 $('content').innerHTML=view==='account'?'<h2>'+esc(user.name||text('account'))+'</h2>'+identity+'<p>'+t('Member since ','Ngày đăng ký ')+new Date(user.joined).toLocaleDateString(vi?'vi-VN':'en-GB')+'</p><a class="primary" href="/learn/?view=mine">'+text('library')+' →</a><div class="row">'+btn('change')+btn('logout')+'</div>':
 tabs+'<h2>'+text(view)+'</h2>'+identity+'<form>'+
 (view==='register'?input('name',t('Full name','Họ tên'),'text','name'):'')+
 (!user?input('email','Email','email','email'):'')+
 (view==='login'?input('password',t('Password','Mật khẩu'),'password','current-password'):'')+
 (newPass?input('password',t('New password · 12+ characters','Mật khẩu mới · ít nhất 12 ký tự'),'password','new-password')+input('confirm',t('Confirm password','Xác nhận mật khẩu'),'password','new-password'):'')+
 '<button class="primary">'+(view==='forgot'?t('Send reset email','Gửi email đặt lại mật khẩu'):text(view))+'</button></form><div class="row">'+(view==='login'?btn('forgot')+btn('link'):user?btn('account'):view==='register'?'':btn('login'))+'</div>'
}
function error(e){
 const code=e.message
 msg(code==='429'?t('Too many requests. Try later.','Quá nhiều yêu cầu. Vui lòng thử lại sau.'):code==='credentials'?t('Check your email and password or contact HTQC if your account is locked.','Kiểm tra email và mật khẩu hoặc liên hệ HTQC nếu tài khoản bị khóa.'):code==='password'?t('Check password rules, or request a fresh recovery email.','Kiểm tra yêu cầu mật khẩu hoặc yêu cầu email đặt lại mới.'):t('Unable to complete this request. Check your connection or contact HTQC.','Chưa thể thực hiện. Kiểm tra kết nối hoặc liên hệ HTQC.'),true)
}
async function auth(path,body,method='POST',secure=false){
 const r=await fetch(cfg.url+'/auth/v1/'+path,{method,headers:{apikey:cfg.pub,'Content-Type':'application/json',...secure?{Authorization:'Bearer '+sessionStorage.htBuyer}:{}},body:JSON.stringify(body),redirect:'error'})
 if(!r.ok)throw Error(r.status===429?'429':path.startsWith('token')?'credentials':path==='user'?'password':'failed')
 return r.json().catch(()=>({}))
}
async function identify(){
 const call=action=>fetch('/api/members',{method:'POST',headers:{Authorization:'Bearer '+sessionStorage.htBuyer,'Content-Type':'application/json'},body:JSON.stringify({action,area:'member'})})
 const r=await call('me')
 if(r.status===401){delete sessionStorage.htBuyer;recover=false;user=null;view='login';msg(t('Session expired. Sign in again.','Phiên đã hết hạn. Vui lòng đăng nhập lại.'),true);return}
 if(!r.ok)throw Error()
 user=await r.json();view=recover?'recovery':'account'
 await call('visit').catch(()=>{})
 if(next&&!recover)location.replace('/learn/?view=mine')
}
async function logout(){
 try{await auth('logout?scope=local',{},'POST',true)}catch{}finally{delete sessionStorage.htBuyer;recover=false;user=null;view='login';draw()}
}
$('lang').onclick=()=>{if(!busy){vi=!vi;localStorage.htLang=vi?'vi':'en';msg();draw()}}
$('content').onclick=async e=>{
 const k=e.target.dataset.view
 if(!k||busy)return
 msg()
 if(k==='logout'){busy=true;try{await logout()}finally{busy=false};return}
 view=k;draw()
}
$('content').onsubmit=async e=>{
 e.preventDefault()
 if(busy||!cfg)return
 const f=e.target,d=Object.fromEntries(new FormData(f)),email=d.email?.trim()
 if(d.confirm!=null&&(d.password!==d.confirm||new TextEncoder().encode(d.password).length>72))return msg(t('Passwords must match and fit within 72 bytes.','Mật khẩu phải trùng nhau và không vượt quá 72 byte.'),true)
 if(view==='register'&&!d.name.trim())return msg(t('Enter your name.','Vui lòng nhập họ tên.'),true)
 busy=true;f.querySelector('button').disabled=true;msg(t('Please wait…','Đang xử lý…'))
 try{
 const target='?redirect_to='+encodeURIComponent(location.origin+'/member/')
 if(view==='recovery'||view==='change'){
 await auth('user',{password:d.password},'PUT',true)
 await logout();msg(t('Password updated. Sign in again.','Đã đổi mật khẩu. Vui lòng đăng nhập lại.'));return
 }
 const data=view==='login'?await auth('token?grant_type=password',{email,password:d.password}):
 view==='register'?await auth('signup'+target,{email,password:d.password,data:{full_name:d.name.trim().normalize('NFC')}}):
 view==='forgot'?await auth('recover'+target,{email}):await auth('otp'+target,{email,create_user:false})
 msg()
 if(data.access_token){sessionStorage.htBuyer=data.access_token;await identify();draw()}
 else{view='login';draw();msg(t('If eligible, check your inbox and spam folder for the email link.','Nếu đủ điều kiện, vui lòng kiểm tra hộp thư và thư rác để nhận liên kết.'))}
 }catch(err){error(err)}finally{busy=false;f.querySelector('button').disabled=false}
}
;(async()=>{
 try{
 const r=await fetch('/api/members');if(!r.ok)throw Error()
 cfg=await r.json()
 if(sessionStorage.htBuyer)await identify()
 draw()
 if(expired)msg(t('Link expired or invalid. Request a new link.','Liên kết hết hạn hoặc không hợp lệ. Vui lòng yêu cầu liên kết mới.'),true)
 }catch(err){error(err)}
})()
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
})()
