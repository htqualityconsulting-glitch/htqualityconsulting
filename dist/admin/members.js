let memberVersion=0
async function membersDesk(days=30,term='',offset=0,note=''){
 const version=++memberVersion,auth=token,root=el('page')
 const active=()=>token===auth&&!!token&&tab===7&&version===memberVersion
 const call=async body=>{
 const r=await fetch('/api/members',{method:'POST',headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'},body:JSON.stringify(body)})
 const result=await r.json().catch(()=>({}))
 if(!r.ok)throw Error(({fresh:t('Đăng nhập lại vào quản trị. Thao tác bảo mật cần phiên dưới 15 phút.','Sign in to admin again. Changes require a session under 15 minutes old.'),session:t('Đăng nhập lại.','Sign in again.'),inactive:t('Xác nhận email và mở khóa trước.','Verify email and unlock first.'),mail:t('Kiểm tra SMTP và giới hạn email.','Check SMTP and email rate limits.'),audit:t('Kiểm tra kết quả trên Supabase trước khi thử lại.','Check Supabase before retrying. Audit update failed.'),provider:t('Supabase từ chối thay đổi. Kiểm tra chính sách mật khẩu.','Supabase declined the change. Check password rules.'),password:t('Tối thiểu 12 ký tự, tối đa 72 byte.','Minimum 12 characters, maximum 72 bytes.'),changed:t('Thông tin đã thay đổi. Tải lại.','Account changed. Reload.')})[result.code]||t('Kiểm tra kết nối, quyền quản trị và SQL V14.','Check connectivity, admin permissions and V14 SQL.'))
 return result
 }
 root.innerHTML='<div id="members">'+hint(t('Đang tải…','Loading…'))+'</div>'
 const panel=el('members')
 const action=(key,label,cls='')=>'<button type="button" class="'+cls+'" data-member="'+key+'">'+label+'</button>'
 const names={password:t('Đặt mật khẩu','Set password'),reset:t('Gửi email đặt lại','Email reset link'),lock:t('Khóa','Lock'),unlock:t('Mở khóa','Unlock'),active:t('Hoạt động','Active'),pending:t('Chưa xác nhận','Unverified'),locked:t('Đã khóa','Locked'),home:t('Trang chủ','Home'),library:t('Quy định','Regulations'),findings:t('Thanh tra','Findings'),academy:t('Học viện','Academy'),mine:t('Tủ sách','My library'),store:t('Cửa hàng','Store'),lesson:t('Mở bài học','Lesson opens'),download:t('Lượt tải','Downloads'),member:t('Tài khoản','Account')}
 const stat=(label,value)=>'<div><small>'+label+'</small><strong>'+value+'</strong></div>'
 try{
 const d=await call({action:'report',term,days,offset})
 if(!active())return
 const peak=Math.max(1,...Object.values(d.daily)),top=Math.max(1,...Object.values(d.areas))
 const dayKeys=Array.from({length:days},(_,i)=>vnDay(Date.now()-(days-i-1)*86400000))
 const card=x=>'<details data-uid="'+x.id+'"><summary><span><b>'+esc(x.name||x.email)+'</b>'+(x.name?'<small>'+esc(x.email)+'</small>':'')+'</span><span class="flag '+x.status+'">'+names[x.status]+'</span><span>'+x.logins+' / '+x.usage_count+'</span><span>'+ (x.last_sign_in_at?stamp(x.last_sign_in_at):'—')+' ▾</span></summary><div class="detail"><p>'+t('Ngày đăng ký','Joined')+' · '+stamp(x.created_at)+' &nbsp; '+t('Hoạt động gần nhất trong kỳ','Last activity in period')+' · '+(x.last_seen?stamp(x.last_seen):'—')+'</p><p>'+names.lesson+' · '+x.lessons+' &nbsp; '+names.download+' · '+x.downloads+'</p><div class="mtools">'+(x.status==='active'?action('reset',names.reset)+action('open',names.password):'')+(x.status==='locked'?action('unlock',names.unlock):action('lock',names.lock,'danger'))+'</div><div class="editor"></div><p role="status"></p></div></details>'
 panel.innerHTML='<div class="mtools"><strong>'+t('Tất cả thành viên','All members')+'</strong>'+[7,30,90].map(n=>action('period'+n,n+t(' ngày',' days'),n===days?'chosen':'')).join('')+'</div>'+
 '<div class="stats">'+stat(t('Tài khoản','Accounts'),d.total)+stat(t('Đã khóa','Locked'),d.locked)+stat(t('Có hoạt động','Active members'),d.active)+stat(t('Phiên đăng nhập','Sign-in sessions'),d.logins)+stat(t('Lượt sử dụng','Usage events'),d.usage)+'</div>'+
 '<div class="plots"><section><h3>'+t('Đăng nhập theo ngày','Daily sign-ins')+'</h3><div class="columns">'+dayKeys.map(k=>'<i title="'+k+' · '+(d.daily[k]||0)+'" style="height:'+Math.max(2,100*(d.daily[k]||0)/peak)+'%"></i>').join('')+'</div><div class="range"><small>'+dayKeys[0]+'</small><small>'+dayKeys.at(-1)+'</small></div></section><section><h3>'+t('Sử dụng theo mục','Usage by section')+'</h3>'+ (Object.entries(d.areas).sort((a,b)=>b[1]-a[1]).map(([k,v])=>'<div class="line"><span>'+esc(names[k]||k)+'</span><meter min="0" max="'+top+'" value="'+v+'"></meter><b>'+v+'</b></div>').join('')||empty())+'</section></div>'+
 hint(t('Giờ Việt Nam. Từ V14, mỗi phiên xác thực được ghi một lần khi sử dụng. Lượt sử dụng gồm lượt xem trang, mở bài học và yêu cầu tải thành công. Tìm kiếm chỉ lọc danh sách.','Vietnam time. Each verified session counts once on first use from V14. Usage includes page views, lesson opens and successful download requests. Search filters the list only.'))+
 '<div class="mtools"><input id="memberQuery" type="search" maxlength="100" aria-label="Email / Name" placeholder="'+t('Tìm tên hoặc email','Search name or email')+'" value="'+esc(term)+'">'+action('search',t('Tìm','Search'),'chosen')+action('clear',t('Xóa lọc','Clear'))+'<b>'+d.matched+'</b></div><p role="status">'+esc(note)+'</p>'+
 '<div class="directory"><div class="labels"><span>Email</span><span>'+t('Trạng thái','Status')+'</span><span>'+t('Phiên / Lượt dùng','Sessions / Usage')+'</span><span>'+t('Đăng nhập gần nhất','Last sign-in')+'</span></div>'+(d.rows.map(card).join('')||empty())+'</div><div class="mtools">'+(offset?action('prev','← '+t('Trước','Previous')):'')+(offset+20<d.matched?action('next',t('Tiếp','Next')+' →'):'')+'</div>'+
 '<h3>'+t('Thao tác quản trị gần đây','Recent admin actions')+'</h3>'+ (d.audit.map(a=>'<p>'+stamp(a.happened)+' · '+esc(a.email)+' · '+esc(names[a.action])+' · '+esc(a.outcome)+'</p>').join('')||empty())
 el('memberQuery').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();membersDesk(days,e.target.value.trim())}}
 panel.onclick=async e=>{
 const b=e.target.closest('[data-member]');if(!b||!active())return
 const key=b.dataset.member
 if(key.startsWith('period'))return membersDesk(+key.slice(6),term)
 if(key==='search'||key==='clear')return membersDesk(days,key==='search'?el('memberQuery').value.trim():'')
 if(['prev','next'].includes(key))return membersDesk(days,term,offset+(key==='next'?20:-20))
 const box=b.closest('[data-uid]'),x=d.rows.find(x=>x.id===box.dataset.uid)
 const editor=box.querySelector('.editor'),message=box.querySelector('[role=status]')
 if(key==='open'){
 editor.innerHTML='<p>'+t('Ưu tiên gửi liên kết đặt lại. Mật khẩu này có hiệu lực ngay.','Prefer a reset link. This password takes effect immediately.')+'</p><label>'+t('Mật khẩu mới, ít nhất 12 ký tự','New password, 12+ characters')+'<input autocomplete="new-password" type="password"></label><label>'+t('Xác nhận','Confirm')+'<input type="password" autocomplete="new-password"></label>'+action('password',names.password,'chosen')+action('close',t('Hủy','Cancel'));return
 }
 if(key==='close'){editor.replaceChildren();return}
 const payload={action:key,id:x.id,email:x.email}
 if(key==='password'){
 const [a,c]=editor.querySelectorAll('input')
 if(a.value!==c.value||a.value.length<12||new TextEncoder().encode(a.value).length>72){message.textContent=t('Mật khẩu phải trùng nhau, tối thiểu 12 ký tự và tối đa 72 byte.','Passwords must match, minimum 12 characters, maximum 72 bytes.');return}
 payload.password=a.value
 }
 if(!confirm(names[key]+' · '+x.email+'?'))return
 editor.replaceChildren();message.textContent=t('Đang xử lý…','Working…')
 panel.querySelectorAll('button').forEach(y=>y.disabled=true)
 try{await call(payload);if(active())membersDesk(days,term,offset,key==='reset'?t('Đã yêu cầu Supabase gửi liên kết.','Reset email requested.'):t('Đã cập nhật.','Account updated.'))}
 catch(err){message.textContent=err.message;panel.querySelectorAll('button').forEach(y=>y.disabled=false)}
 }
 }catch(err){panel.textContent=err.message}
}
