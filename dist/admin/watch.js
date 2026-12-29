let watchVersion=0,davOnly=false
async function reviewDesk(state='pending',offset=0,note=''){
 const root=el('page'),version=++watchVersion
 const active=()=>version===watchVersion&&token&&tab===6
 const call=async body=>{
 const r=await fetch('/api/watch?offset='+offset,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(!r.ok)throw Error(r.status===409?t('Hồ sơ đã thay đổi. Làm mới trước khi sửa.','Record changed. Refresh before editing.'):r.status===400?t('Kiểm tra các trường và độ dài.','Check required fields and lengths.'):t('Kiểm tra đăng nhập, kết nối và SQL V10.','Check sign-in, connectivity and V10 SQL.'))
 return r.json()
 }
 const btn=(a,label)=>'<button type="button" data-review="'+a+'" class="'+(a==='published'?'primary':'minor')+'">'+label+'</button>'
 const labels={pending:t('Chờ duyệt','Pending'),published:t('Đã đăng','Published'),archived:t('Lưu trữ','Archived')}
 root.innerHTML='<div id="desk">'+hint(t('Đang tải…','Loading…'))+'</div>'
 const desk=el('desk')
 try{
 const {rows,sources,mail,ai,total}=await call({action:'list',state,dav:davOnly})
 if(!active())return
 const field=(x,key,label)=>'<label>'+label+'<textarea name="'+key+'" rows="'+(key==='topic'?1:3)+'" maxlength="'+(key==='topic'?50:4000)+'">'+esc(x[key])+'</textarea></label>'
 const card=x=>'<details class="card" data-id="'+x.id+'"><summary><strong>'+esc(x.title)+'</strong><small>'+esc(x.topic==='DAV'?'DAV Việt Nam':x.kind)+' · '+(x.posted?'':t('Phát hiện ','Detected '))+esc(x.posted||vnDay(x.created))+' · '+esc(({waiting:t('Chờ xử lý','Waiting'),running:t('Đang tạo','Generating'),failed:t('Lỗi AI · sửa thủ công','AI failed · edit manually'),draft:t('Nháp AI','AI draft'),edited:t('Đã sửa','Edited')})[x.ai]||x.ai)+'</small></summary><p><a target="_blank" rel="noopener noreferrer" href="'+esc(x.url)+'">'+t('Đọc nguồn gốc','Open original')+' ↗</a> · '+esc(x.topic)+'</p><pre>'+esc(x.evidence)+'</pre>'+
 field(x,'en','English')+field(x,'vi','Tiếng Việt')+(x.kind==='Update'?'':field(x,'topic',t('Chủ đề','Topic'))+field(x,'ask','Self-audit')+field(x,'vn','Câu hỏi tự đánh giá'))+
 '<div class="tools">'+(state==='pending'&&ai?btn('draft',t('Tạo lại bằng AI','Generate AI draft')):'')+btn('pending',state==='pending'?t('Lưu nháp','Save draft'):t('Chuyển về nháp','Return to drafts'))+btn('published',t('Duyệt và đăng','Approve & publish'))+(state==='archived'?'':btn('archived',t('Lưu trữ','Archive')))+'</div><p role="status"></p></details>'
 const enabled=b=>b?t('đã cấu hình','configured'):t('chưa cấu hình','not configured')
 const names={davRecall:'DAV · Cảnh báo và thu hồi',davNews:'DAV · Thông báo',davHome:'DAV · Trang chủ',davPolicy:'DAV · Chỉ đạo điều hành',davEnforcement:'DAV · Xử lý vi phạm',iso9:'ISO 9001',iso17:'ISO 17025',x3:'ISO 13485',eu:'EU GMP',r2:'EAEU GMP',a2:'FDA GMP',pics:'PIC/S'}
 desk.innerHTML='<section class="card"><h2>'+t('Theo dõi quy định','Regulatory monitoring')+'</h2><p>07:00 · UTC+7 &nbsp; AI '+enabled(ai)+' · Email '+enabled(mail)+'</p><p>'+t('Kiểm tra nguồn và cả hai bản tóm tắt trước khi đăng. Thay đổi trên trang có thể chỉ là chỉnh sửa bố cục.','Check the source and both summaries before approval. A page change may be cosmetic.')+'</p><div class="tools">'+btn('dav',(davOnly?'✓ ':'')+t('Chỉ xem DAV','DAV only'))+btn('scan',t('Quét nguồn ngay','Scan sources now'))+Object.entries(labels).map(([k,v])=>btn('view-'+k,(k===state?'✓ ':'')+v)).join('')+'</div><p role="status">'+esc(note)+'</p><details><summary>'+t('Tình trạng nguồn','Source health')+' · '+sources.filter(s=>s.healthy).length+'/'+total+'</summary>'+sources.map(s=>'<p>'+esc(names[s.code]||s.code)+' · '+stamp(s.checked)+' · '+(s.healthy?'OK':t('Lỗi truy cập','Unavailable'))+'</p>').join('')+'</details><details><summary>'+t('Thêm tin DAV bằng liên kết','Add DAV article by URL')+'</summary><p>'+t('Dùng khi trang nguồn không tải được. Dán liên kết bài viết có đuôi -n123.html.','Use an official DAV article ending in -n123.html if a scan misses an item.')+'</p><label>URL<input id="davurl" type="url" placeholder="https://dav.gov.vn/…"></label><label>'+t('Tiêu đề gốc','Original title')+'<textarea id="davtitle" maxlength="500"></textarea></label><div class="tools">'+btn('addDAV',t('Thêm vào hàng chờ','Add to queue'))+'</div></details></section>'+
 (rows.length?rows.slice(0,25).map(card).join(''):empty())+'<div class="tools">'+(offset?btn('prev','←'):'')+(rows.length>25?btn('next','→'):'')+'</div>'
 desk.onclick=async event=>{
 const b=event.target.closest('[data-review]');if(!b||!active())return
 const action=b.dataset.review
 if(action==='dav'){davOnly=!davOnly;return reviewDesk(state)}
 if(action.startsWith('view-'))return reviewDesk(action.slice(5))
 if(action==='prev'||action==='next')return reviewDesk(state,offset+(action==='prev'?-25:25))
 const item=b.closest('[data-id]'),x=rows.find(x=>x.id===item?.dataset.id)
 if(action==='draft'&&!confirm(t('Ghi đè bản nháp bằng AI? Có thể phát sinh phí.','Replace this draft using AI? API charges may apply.')))return
 if(action==='published'&&!confirm(t('Đã đối chiếu nguồn và duyệt cả hai ngôn ngữ?','Source checked and both languages approved?')))return
 if(action==='archived'&&!confirm(t('Lưu trữ và bỏ qua các chỉnh sửa chưa lưu?','Archive and discard unsaved edits?')))return
 const status=(item||desk).querySelector('[role=status]')
 status.textContent=t('Đang xử lý…','Working…')
 desk.querySelectorAll('button').forEach(y=>y.disabled=true)
 try{
 if(action==='addDAV'){
 const added=await call({action,url:el('davurl').value.trim(),title:el('davtitle').value.trim()})
 if(active()){davOnly=true;reviewDesk('pending',0,added.added?t('Đã thêm tin DAV','DAV article added'):t('Đã có liên kết này','Already recorded'))}
 return
 }
 const result=await call({action,id:x?.id,revised:x?.revised,...Object.fromEntries([...item?.querySelectorAll('textarea')||[]].map(y=>[y.name,y.value]))})
 if(active())reviewDesk(state,offset,action==='scan'?t('Mục mới','Added')+' · '+result.added:t('Đã xử lý. Kiểm tra trạng thái mục.','Processed. Check record status.'))
 }catch(err){status.textContent=err.message;desk.querySelectorAll('button').forEach(y=>y.disabled=false)}
 }
 }catch(err){desk.textContent=err.message}
}
