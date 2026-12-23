let model=null,tab=0,query='',category='',serial=0,loading=false
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const vnDay=d=>new Date(+new Date(d)+25200000).toISOString().slice(0,10)
const stamp=d=>new Date(d).toLocaleString(vi?'vi-VN':'en-GB',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short',timeStyle:'short'})
const titles=()=>[t('Tổng quan','Overview'),t('Khách hàng','Clients'),t('Lịch tư vấn','Calendar')+(model&&pending().length?' ('+pending().length+')':''),'Email',t('Hồ sơ','Profile')]
const names=()=>({reminder24:t('Nhắc trước 24 giờ','24h reminder'),reminder1:t('Nhắc trước 1 giờ','1h reminder'),soon:t('Nhắc trước 10 phút','10m reminder'),new:t('Mới','New'),contacted:t('Đã liên hệ','Contacted'),quoted:t('Đã báo giá','Quoted'),closed:t('Đã đóng','Closed'),open:t('Còn trống','Open'),booked:t('Đã đặt','Booked'),cancelled:t('Đã hủy','Cancelled'),accepted:t('Dịch vụ đã nhận','Provider accepted'),failed:t('Lỗi','Failed'),waiting:t('Chờ gửi','Queued'),sending:t('Đang gửi','Sending'),skipped:t('Bỏ qua','Skipped'),request:t('Báo giá','Quote'),admin:t('Quản trị','Admin'),client:t('Khách','Client')})
const nameOf=k=>names()[k]||esc(k)
const badge=k=>'<span class="badge '+esc(k)+'">'+nameOf(k)+'</span>'
const hint=s=>'<p class="hint">'+s+'</p>'
const empty=()=>hint(t('Chưa có dữ liệu.','No records yet.'))
const button=(k,s,cls='minor')=>'<button type="button" class="'+cls+'" data-act="'+esc(k)+'">'+s+'</button>'
const opt=(v,s)=>'<option value="'+v+'" '+(v===s?'selected':'')+'>'+nameOf(v)+'</option>'
const states=['new','contacted','quoted','closed']
function portal(){
 document.body.classList.toggle('signed',!!token)
 el('console').hidden=!token
 if(!token){model=null;serial++;tab=0;loading=false;query=category='';el('page').replaceChildren();return}
 el('title').textContent=titles()[tab];el('edit').hidden=tab!==4
 el('tabs').innerHTML=titles().map((s,i)=>button('tab'+i,s,i===tab?'sel':'')).join('')+button('refresh','↻ '+t('Làm mới','Refresh'))+'<button id="exit" data-act="out">'+t('Đăng xuất','Sign out')+'</button>'
 const page=el('page')
 if(tab===4){page.innerHTML='';return}
 if(!model){page.innerHTML=hint(t('Đang tải…','Loading…'));if(!loading)refresh();return}
 page.innerHTML=[overview,clients,calendar,mailbox][tab]()
 if(tab===1)listClients()
}
async function manage(body){
 const res=await fetch('/api/manage',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(!res.ok)throw Error(String(res.status))
 return res.json()
}
async function refresh(note=''){
 const mark=++serial;loading=true
 try{const data=await manage({action:'dashboard'});if(mark!==serial||!token)return;model=data;portal();show(note)}
 catch(e){if(mark!==serial)return;if(['401','403'].includes(e.message))return fail(e)
 el('page').innerHTML='<div class="warn">'+t('Chưa tải được dữ liệu. Kiểm tra 04-calendar.sql trong Supabase và phiên bản Worker.','Check the Supabase 04-calendar.sql migration and Worker version.')+'</div>'}
 finally{if(mark===serial)loading=false}
}
function overview(){
 const today=vnDay(Date.now()),days=Object.fromEntries(model.views.map(v=>[v.day,Number(v.views)]))
 const sum=n=>Object.entries(days).reduce((s,[k,v])=>s+(k.slice(0,n)===today.slice(0,n)?v:0),0)
 const chart=Array.from({length:14},(_,i)=>vnDay(Date.now()-(13-i)*86400000))
 const high=Math.max(1,...chart.map(k=>days[k]||0))
 const upcoming=model.slots.filter(s=>s.state==='booked'&&Date.parse(s.starts)>Date.now()).reverse()
 return '<div class="kpis">'+[[t('Lượt xem hôm nay','Views today'),sum(10)],[t('Tháng này','Views this month'),sum(7)],[t('Năm nay','Views this year'),sum(4)],[t('Yêu cầu mới','New inquiries'),model.leads.filter(x=>x.status==='new').length]].map(([s,n])=>'<div><span>'+s+'</span><b>'+n.toLocaleString(vi?'vi-VN':'en-US')+'</b></div>').join('')+'</div><div class="panels"><div class="card"><h2>'+t('Lượt xem trong 14 ngày','Views over 14 days')+'</h2><div class="bars">'+chart.map(k=>'<div title="'+k+' · '+(days[k]||0)+'" style="height:'+Math.max(1,90*(days[k]||0)/high)+'%"><b>'+(days[k]||0)+'</b></div>').join('')+'</div><div class="apart small"><span>'+chart[0]+'</span>'+today+'</div>'+hint(t('Mỗi lần tải trang chủ được tính một lượt. Ngày theo giờ Việt Nam.','One view per homepage load. Days use Vietnam time.'))+'</div><div class="card"><div class="apart"><h2>'+t('Lịch sắp tới','Upcoming calls')+'</h2>'+button('tab2',t('Quản lý','Manage'))+'</div>'+(upcoming.slice(0,4).map(slotLine).join('')||empty())+'</div></div><div class="card"><div class="apart"><h2>'+t('Yêu cầu gần đây','Recent requests')+'</h2>'+button('tab1',t('Tất cả','View all'))+'</div>'+(model.leads.slice(0,5).map(x=>'<div class="entry"><div><b>'+esc(x.client)+'</b> · '+esc(x.service)+'<br><small>'+stamp(x.created_at)+'</small></div>'+badge(x.status)+button('client:'+x.id,t('Chi tiết','Details'))+'</div>').join('')||empty())+'</div>'+(!model.mail?'<p class="warn">'+t('Email tự động chưa được cấu hình. Mở tab Email để xem hướng dẫn.','Email is not configured. See the Email tab.')+'</p>':'')
}
function clients(){
 return '<div class="card"><div class="filters"><input id="search" type="search" value="'+esc(query)+'" placeholder="'+t('Tìm theo tên, email, dịch vụ, mã','Search name, email, service or ID')+'"><select id="category"><option value="">'+t('Tất cả trạng thái','All statuses')+'</option>'+states.map(s=>opt(s,category)).join('')+'</select><span id="count"></span></div>'+hint(t('Mỗi dòng là một yêu cầu. Chọn tên để xem và ghi chú. Tối đa 1.000 yêu cầu gần nhất.','One entry per request. Select a name to edit. Latest 1,000 requests.'))+'<div id="rows"></div></div>'
}
function listClients(){
 const rows=model.leads.filter(x=>(!category||x.status===category)&&[x.id,x.client,x.email,x.service].join(' ').toLowerCase().includes(query.toLowerCase().trim()))
 el('count').textContent=rows.length+' · '+new Set(rows.map(x=>x.email.toLowerCase())).size+t(' email riêng biệt',' distinct emails')
 el('rows').innerHTML=rows.map(x=>'<details><summary><strong>'+esc(x.client)+'</strong>'+badge(x.status)+'<small>'+esc(x.service)+' · '+stamp(x.created_at)+'</small> ＋</summary><p><a href="mailto:'+encodeURIComponent(x.email)+'">'+esc(x.email)+'</a> · #'+esc(x.id.slice(0,8))+'</p><p>'+esc(x.message)+'</p>'+(x.ht_slots?'<p>'+stamp(x.ht_slots.starts)+' UTC+7 '+badge(x.ht_slots.state)+'</p>':'')+approval(x)+'<form data-lead="'+esc(x.id)+'"><label>'+t('Trạng thái','Status')+'<select name="status">'+states.map(v=>opt(v,x.status)).join('')+'</select></label><label>'+t('Ghi chú nội bộ','Internal notes')+'<textarea name="notes" maxlength="2000">'+esc(x.notes)+'</textarea></label><button class="primary">'+t('Lưu thay đổi','Save changes')+'</button></form></details>').join('')||empty()
}
function slotLine(s){
 const client=model.leads.find(x=>x.slot_id===s.id)
 return '<div class="entry"><div><b>'+stamp(s.starts)+'</b> '+badge(s.state)+'<br>'+(client?esc(client.client)+' · '+esc(client.service)+' · ':'')+(/^https:\/\//.test(s.meeting)?'<a target="_blank" rel="noopener noreferrer" href="'+esc(s.meeting)+'">'+t('Phòng họp','Meeting')+'</a>':'')+'</div>'+(s.state!=='cancelled'&&Date.parse(s.starts)>Date.now()?button('cancel:'+s.id,t('Hủy','Cancel'),'danger'):'')+'</div>'
}
function calendar(){
 const future=model.slots.filter(s=>Date.parse(s.starts)>Date.now()&&s.state!=='cancelled').reverse()
 return monthView()+'<div class="card"><h2>'+t('Mở lịch tư vấn','Publish a time slot')+'</h2>'+hint(t('30 phút · Giờ Việt Nam (UTC+7). Chọn giờ tròn hoặc phút 30, trước ít nhất 15 phút. Dùng đường dẫn họp riêng cho mỗi khách.','30 min · Vietnam time (UTC+7). Start on the hour or half-hour at least 15 minutes ahead. Use a separate meeting URL per appointment.'))+'<form id="slotform" class="row slotform"><label>'+t('Ngày','Date')+'<input required type="date" name="day" min="'+vnDay(Date.now())+'"></label><label>'+t('Giờ','Time')+'<input type="time" step="1800" required name="time"></label><label>'+t('Link họp trực tuyến','Meeting URL')+'<input name="meeting" type="url" placeholder="https://meet.google.com/…" maxlength="1000" required></label><button class="primary">'+t('Mở lịch','Publish')+'</button></form></div><div class="card"><h2>'+t('Lịch đang mở và đã đặt','Open and booked slots')+'</h2>'+(future.map(slotLine).join('')||empty())+'<details><summary>'+t('Đã qua hoặc đã hủy','Past or cancelled')+'</summary>'+model.slots.filter(x=>!future.includes(x)).map(slotLine).join('')+'</details></div>'
}
function mailbox(){
 return '<div class="card"><div class="apart"><h2>'+t('Thông báo và xác nhận','Notifications and confirmations')+'</h2>'+(model.mail?button('retry',t('Gửi thư đến hạn','Process due mail'),'primary'):'')+'</div>'+(!model.mail?'<p class="warn">'+t('Cần cấu hình','Configure')+' RESEND_API_KEY, MAIL_FROM, ADMIN_EMAIL.</p>':'')+hint(t('300 thư gần nhất. Dịch vụ đã nhận nghĩa là Resend đã chấp nhận yêu cầu gửi. Kiểm tra kết quả phát thư trong Resend.','Latest 300 messages. Accepted means submitted to Resend. Check delivery there.'))+(!model.shield?hint('Turnstile · '+t('Chưa bật','Off')):'')+(model.outbox.map(x=>'<div class="entry"><div><b>'+nameOf(x.event)+' · '+nameOf(x.recipient)+'</b> · '+esc(x.ht_inquiries?.client)+'<br><small>'+stamp(x.state==='waiting'?x.due:x.created_at)+' · '+x.attempts+t(' lần thử',' attempts')+' '+esc(x.result)+'</small></div>'+badge(x.state)+(x.state==='failed'&&model.mail?button('retry:'+x.id,t('Gửi lại','Retry')):'')+'</div>').join('')||empty())+'</div>'
}
async function change(data,b){
 b.disabled=true;show(t('Đang xử lý…','Working…'))
 try{await manage(data);if(data.action==='accept'&&token){tab=2;selected=vnDay(data.starts);window.scrollTo(0,0)}if(token)await refresh(t('Đã cập nhật.','Updated.'))}
 catch(e){if(['401','403'].includes(e.message))fail(e);else show(e.message==='409'?t('Khung giờ đã thay đổi hoặc bị trùng.','Time already taken or changed.'):e.message==='400'?t('Kiểm tra ngày, giờ và đường dẫn HTTPS.','Check date, time and HTTPS URL.'):t('Chưa xác nhận được. Vui lòng làm mới.','Could not confirm. Refresh to check.'),true)}
 finally{b.disabled=false}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b||!token)return
 const [act,id]=b.dataset.act.split(':')
 if(act==='day'){selected=id;portal();return}
 if(act==='month'){const d=new Date(selected.slice(0,7)+'-01T00:00Z');d.setUTCMonth(d.getUTCMonth()+Number(id));selected=d.toISOString().slice(0,10);portal();return}
 if(act==='out')return el('leave').click()
 if(act==='refresh')return refresh()
 if(act.startsWith('tab')){tab=Number(act.slice(3));query=category='';show('');portal();return}
 if(act==='client'){tab=1;query=id;category='';portal();const item=el('rows').querySelector('details');if(item)item.open=true;return}
 if(act==='cancel'&&!confirm(t('Hủy khung giờ này? Nếu đã đặt, khách sẽ được xếp lịch nhận email hủy.','Cancel this time? A cancellation email will be queued for any booked client.')))return
 change({action:act,id},b)
})
document.addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value;listClients()}})
document.addEventListener('change',e=>{if(e.target.id==='category'){category=e.target.value;listClients()}})
document.addEventListener('submit',e=>{
 const f=e.target;if(!f.closest('#page'))return;e.preventDefault()
 const d=Object.fromEntries(new FormData(f))
 if(f.dataset.approve){
 const x=model.leads.find(x=>x.id===f.dataset.approve)
 const starts=x.proposed_at||d.manual.slice(0,16)+':00+07:00'
 if(!confirm(t('Xác nhận và xếp lịch gửi email cho ','Confirm and queue email for ')+x.client+' · '+stamp(starts)+' UTC+7?'))return
 return change({action:'accept',id:x.id,starts,meeting:d.meeting.trim()},e.submitter)
 }
 if(f.id==='slotform')change({action:'slot',starts:d.day+'T'+d.time.slice(0,5)+':00+07:00',meeting:d.meeting.trim()},e.submitter)
 else change({action:'update',id:f.dataset.lead,...d},e.submitter)
})

let selected=vnDay(Date.now())
const pending=()=>model.leads.filter(x=>!x.slot_id&&x.proposed_at&&x.status!=='closed'&&Date.parse(x.proposed_at)>Date.now()).sort((a,b)=>Date.parse(a.proposed_at)-Date.parse(b.proposed_at))
function approval(x){
 if(x.slot_id||x.status==='closed')return ''
 if(x.proposed_at&&Date.parse(x.proposed_at)<=Date.now())return hint(t('Giờ đề xuất đã qua.','Proposed time has passed.'))
 return '<form class="row slotform" data-approve="'+esc(x.id)+'">'+(x.proposed_at?'<strong>'+stamp(x.proposed_at)+' UTC+7</strong>':'<label>'+t('Giờ đã thỏa thuận (UTC+7)','Agreed time (UTC+7)')+'<input required type="datetime-local" step="900" name="manual"></label>')+'<label>'+t('Link họp riêng','Private meeting URL')+'<input required type="url" name="meeting" maxlength="1000" placeholder="https://meet.google.com/…"></label><button class="primary">'+t('Chấp nhận lịch','Accept schedule')+'</button></form>'
}
function monthView(){
 const today=vnDay(Date.now()),prefix=selected.slice(0,7),first=new Date(prefix+'-01T00:00Z')
 const offset=(first.getUTCDay()+6)%7, count=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate()
 const label=first.toLocaleString(vi?'vi-VN':'en-GB',{month:'long',year:'numeric',timeZone:'UTC'})
 const groups={}
 for(const s of model.slots.slice().reverse())if(s.state==='booked')(groups[vnDay(s.starts)]??=[]).push(s)
 const days=(vi?'T2 T3 T4 T5 T6 T7 CN':'Mon Tue Wed Thu Fri Sat Sun').split(' ').map(a=>'<small>'+a+'</small>').join('')
 let html='<div class="panels planner"><div class="card"><div class="apart"><h2>'+label+'</h2><div class="arrows">'+button('month:-1','‹')+button('day:'+today,t('Hôm nay','Today'))+button('month:1','›')+'</div></div><div class="month">'+days+'<span></span>'.repeat(offset)
 for(let n=1;n<=count;n++){
 const key=prefix+'-'+String(n).padStart(2,'0'),items=groups[key]||[]
 html+='<button data-act="day:'+key+'" aria-pressed="'+(key===selected)+'" class="'+(key===today?'today ':'')+(items.length?'busy':'')+'">'+n+(items.length?'<em>'+items.length+'</em>':'')+'</button>'
 }
 html+='</div>'+hint(t('Số màu xanh là số cuộc hẹn đã xác nhận.','Blue counts show confirmed calls.'))+'</div><div class="card"><h2>'+selected.split('-').reverse().join('/')+' · UTC+7</h2>'+((groups[selected]||[]).map(slotLine).join('')||hint(t('Chưa có cuộc hẹn đã xác nhận.','No confirmed appointments.')))+hint(t('Nhắc quản trị qua email trước 24 giờ và 1 giờ. Nếu còn từ hơn 10 đến 60 phút, nhắc trước 10 phút.','Admin reminders arrive about 24 hours and 1 hour before a call. For bookings made 10–60 minutes ahead, a reminder is scheduled 10 minutes before.'))+(!model.mail?'<p class="warn">'+t('Chưa cấu hình email.','Email is not configured.')+'</p>':'')+'</div></div>'
 const queue=pending()
 return html+'<div class="card"><h2>'+t('Đề xuất chờ duyệt','Pending proposals')+' · '+queue.length+'</h2>'+queue.map(x=>'<div class="proposal"><b>'+esc(x.client)+' · '+esc(x.service)+'</b> '+button('client:'+x.id,t('Chi tiết','Details'))+'<p>'+esc(x.email)+'</p>'+approval(x)+'</div>').join('')+'</div>'
}
