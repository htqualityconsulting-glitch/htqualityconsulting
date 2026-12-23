const el=id=>document.getElementById(id)
let vi=localStorage.htLang!=='en',token='',config,record
const t=(v,e)=>vi?v:e
function paint(){
 document.documentElement.lang=t('vi','en')
 const labels={toggle:['EN','VI'],back:['← Trang chủ','← Home'],title:token?['Chỉnh sửa hồ sơ','Edit profile']:['Đăng nhập quản trị','Admin sign-in'],pw:['Mật khẩu','Password'],enter:['Đăng nhập','Sign in'],yr:['Số năm kinh nghiệm','Years of experience'],sign:['Hiển thị dấu + sau số năm','Show + after years'],team:['Số nhân sự QC từng quản lý','Largest QC team managed'],plants:['Số nhà máy từng phụ trách','Manufacturing sites overseen'],save:['Lưu và công bố','Save and publish'],undo:['Hoàn tác','Undo edits'],leave:['Đăng xuất','Sign out']}
 for(const [id,pair] of Object.entries(labels))el(id).textContent=t(...pair)
 el('login').hidden=!!token;el('edit').hidden=!token
 preview()
 portal()
}
function preview(){
 el('preview').textContent=el('years').value+(el('plus').checked?'+':'')+t(' năm',' years')+'   ·   '+el('staff').value+t(' nhân sự',' staff')+'   ·   '+el('sites').value+t(' nhà máy',' sites')
}
function show(s,error=false){el('status').textContent=s;el('status').className=error?'err':''}
function fill(){
 for(const k of ['years','staff','sites'])el(k).value=record[k]
 el('plus').checked=record.plus;preview()
}
el('toggle').onclick=()=>{vi=!vi;localStorage.htLang=t('vi','en');paint()}
el('undo').onclick=()=>{fill();show('')}
el('edit').oninput=()=>{preview();show('')}
async function api(method,auth,body){
 const r=await fetch('/api/admin',{method,cache:'no-store',headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth}:{})},body:body?JSON.stringify(body):undefined})
 if(!r.ok){
  const data=await r.json().catch(()=>({}))
  if(Array.isArray(data.fields))throw Error(t('Cần kiểm tra cấu hình: ','Check configuration: ')+data.fields.join(', '))
  throw Error(String(r.status))
 }
 return r.json()
}
function fail(e){
 if(/^(Cần kiểm tra cấu hình|Check configuration)/.test(e.message)){show(e.message,true);return}
 const msg={'401':t('Sai thông tin đăng nhập hoặc phiên đã hết hạn.','Invalid credentials or expired session.'),'403':t('Tài khoản không có quyền quản trị.','Administrator access required.'),'409':t('Dữ liệu đã thay đổi. Tải lại và đăng nhập để xem bản mới.','Profile changed elsewhere. Reload and sign in again.'),'502':t('Kiểm tra bảng ht_profile và kết nối Supabase.','Check ht_profile and the Supabase connection.'),'503':t('Kiểm tra biến môi trường của Worker theo README.','Check Worker variables in the README.'),'429':t('Quá nhiều lần thử. Vui lòng thử lại sau.','Too many attempts. Try later.')}
 if(['401','403'].includes(e.message)){token='';paint()}
 show(msg[e.message]||t('Chưa thể kết nối. Kiểm tra Worker và đường truyền.','Connection failed. Check Worker settings and network.'),true)
}
el('login').onsubmit=async e=>{
 e.preventDefault();el('enter').disabled=true;show(t('Đang xác thực…','Signing in…'))
 try{
 config=await api('GET')
 const response=await fetch(config.url+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:config.pub,'Content-Type':'application/json'},body:JSON.stringify({email:el('email').value.trim(),password:el('password').value}),redirect:'error'})
 if(!response.ok)throw Error(response.status===429?'429':'401')
 const session=await response.json()
 record=await api('POST',session.access_token);token=session.access_token;fill();show('');paint()
 }catch(err){fail(err)}finally{el('password').value='';el('enter').disabled=false}
}
el('edit').onsubmit=async e=>{
 e.preventDefault();el('save').disabled=true;el('leave').disabled=true;show(t('Đang lưu…','Saving…'))
 try{record=await api('PUT',token,{years:+el('years').value,staff:+el('staff').value,sites:+el('sites').value,plus:el('plus').checked,revision:record.revision});fill();show(t('Đã cập nhật trang chủ và phần Về tôi.','Homepage and About me updated.'))}
 catch(err){fail(err)}finally{el('save').disabled=false;el('leave').disabled=false}
}
el('leave').onclick=()=>{
 const access=token;token='';record=null;paint();show('')
 fetch(config.url+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:config.pub,Authorization:'Bearer '+access},keepalive:true}).catch(()=>{})
}
window.addEventListener('pagehide',()=>{token='';record=null;paint()})
paint()

