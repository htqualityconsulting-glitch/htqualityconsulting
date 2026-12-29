(()=>{
const $=s=>document.querySelector(s),e=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const inline=document.body.hasAttribute('data-preview')
let reviewed='2026-12-29',vi=false,marked=new Set(),remote=null
try{vi=localStorage.htLang==='vi';marked=new Set(JSON.parse(localStorage.htSaved||'[]'))}catch{}
let cases=document.body.dataset.view==='findings',tab='',group='',q='',saved=false,order='new'
const t=(a,b)=>vi?b:a
const words={Other:'Khác',Validation:'Thẩm định',Laboratory:'Phòng kiểm nghiệm',Updated:'Cập nhật','Reference':'Tài liệu','Update':'Cập nhật','Warning Letter':'Thư cảnh báo','483':'Form 483','Sterility':'Vô trùng','Monitoring':'Giám sát','Equipment':'Thiết bị','Materials':'Nguyên liệu','Facilities':'Nhà xưởng','Data integrity':'Toàn vẹn dữ liệu','Oversight':'Giám sát chất lượng','Published':'Công bố','Effective':'Có hiệu lực','Adopted':'Thông qua','Applicable':'Áp dụng'}
const tr=k=>k==='DAV'?t('DAV · Vietnam','DAV · Việt Nam'):k==='483'?'Form 483':vi?words[k]||k:k
const fmt=x=>new Date(x+'T00:00:00Z').toLocaleDateString(vi?'vi-VN':'en-GB',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'})
const normal=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d')
const groups=()=>cases?[...new Set(records.filter(x=>x.ask).map(x=>x.group))]:['DAV','ISO','EU GMP','EAEU GMP','FDA','PIC/S']
const home='https://htqualityconsulting.htqualityconsulting.workers.dev'
const href=slug=>inline?'#'+slug:'/'+slug+'/'
const external=(url,label)=>'<a class="external" href="'+e(url)+'" target="_blank" rel="noopener noreferrer">'+e(label)+' ↗</a>'
const by=k=>records.find(x=>x.id===k)
function init(){
 const p=new URLSearchParams(location.search)
 tab=p.get('type')||'';q=p.get('q')||'';group=p.get('group')||''
 if(group.length>50)group=''
 if(!(cases?['483','Warning Letter']:['Update','Reference']).includes(tab))tab=''
 if(inline)cases=location.hash==='#findings'
 draw()
}
function draw(){
 const lib=t('Regulatory Library','Thư viện quy định'),find=t('Inspection Findings','Phát hiện thanh tra')
 document.documentElement.lang=vi?'vi':'en';document.title=(cases?find:lib)+' | HT Quality Consulting'
 $('#nav').innerHTML='<a href="'+href('library')+'" class="'+(!cases?'on':'')+'">'+lib+'</a><a href="'+href('findings')+'" class="'+(cases?'on':'')+'">'+find+'</a>'
 $('#nav .on').setAttribute('aria-current','page')
 $('#lang').textContent=vi?'EN':'VI'
 $('#academy').textContent=t('Academy ↗','Học viện ↗')
 $('#hero').innerHTML='<div><small class="kicker">HTQC &nbsp; / &nbsp; '+t('QUALITY INTELLIGENCE','THÔNG TIN CHẤT LƯỢNG')+'</small><h1>'+(cases?find:lib)+'</h1><p>'+(cases?t('Read selected FDA observations and warning letters. Use the review questions to check your own quality system.','Xem các quan sát và thư cảnh báo chọn lọc của FDA. Dùng câu hỏi gợi ý để tự đánh giá hệ thống chất lượng.'):t('Find official sources and see which changes deserve a closer look from your QA and QC teams.','Tra cứu văn bản chính thức và những thay đổi cần nhóm QA, QC xem xét.'))+'</p></div><aside><small>'+t('EDITORIAL REVIEW','RÀ SOÁT NỘI DUNG')+'</small><strong>'+fmt(reviewed)+'</strong><a href="'+href(cases?'library':'findings')+'">'+(cases?lib:find)+' →</a></aside>'
 $('#notice').innerHTML=cases?t('A Form 483 records investigators’ observations, not a final FDA determination. This selection is incomplete. See each source for context and check for later responses or closeout.','Form 483 ghi nhận quan sát của thanh tra viên, chưa phải kết luận cuối cùng của FDA. Danh sách chọn lọc. Xem hồ sơ gốc và kiểm tra phản hồi hoặc thư kết thúc sau đó.')+' '+external(by('s52').url,'FDA FAQ'):t('ISO links open the official catalogue. Full texts may require purchase. Check the edition, scope and effective date in the original source.','Liên kết ISO mở danh mục chính thức. Toàn văn có thể cần mua. Kiểm tra phiên bản, phạm vi và ngày hiệu lực tại nguồn gốc.')
 if(cases)$('#notice').innerHTML+=' · <a href="#feed" id="watch">'+t('Check new FDA links ↓','Xem liên kết mới từ FDA ↓')+'</a>'
 let panel=$('#dav')
 if(!panel){panel=document.createElement('section');panel.id='dav';$('#notice').before(panel)}
 panel.hidden=cases
 if(!cases){
 const total=records.filter(x=>x.group==='DAV'&&x.kind==='Update').length
 panel.innerHTML='<div class="vnRow"><div><small>VIỆT NAM &nbsp; / &nbsp; DAV</small><h2>Cục Quản lý Dược</h2><p>'+t('Drug Administration of Vietnam · Ministry of Health','Bộ Y tế Việt Nam')+'</p></div><button id="davSelect" aria-pressed="'+(group==='DAV')+'">'+(group==='DAV'?t('All authorities','Tất cả nguồn'):t('Browse DAV','Xem tin DAV'))+' →</button></div><div class="vnLinks">'+['dav','davRecall','davPolicy','davNews','davEnforcement'].map((id,i)=>external(by(id).url,vi?['Trang chủ','Cảnh báo và thu hồi','Chỉ đạo điều hành','Thông báo','Xử lý vi phạm'][i]:['DAV portal','Alerts & recalls','Directives','Announcements','Enforcement'][i])).join('')+'</div>'
 $('#davSelect').onclick=()=>{group=group==='DAV'?'':'DAV';q=tab='';saved=false;order='new';draw();sync()}
 if(group==='DAV')$('#notice').textContent=(total?total+t(' reviewed updates. Dates show HTQC publication, not legal effect.',' tin đã duyệt. Ngày hiển thị là ngày HTQC đăng, không phải ngày hiệu lực.'):t('No DAV updates published by HTQC yet. Use the official links above for current notices.','HTQC chưa đăng tin DAV. Mở các liên kết chính thức ở trên để xem thông báo mới.'))
 }
 $('#search').placeholder=cases?t('Search firm, topic or observation…','Tìm công ty, chủ đề hoặc quan sát…'):t('Search DAV, recalls, ISO, GMP…','Tìm DAV, thu hồi, ISO, GMP…')
 $('#search').setAttribute('aria-label',$('#search').placeholder);$('#search').value=q
 $('#group').innerHTML=['',...groups()].map(g=>'<option value="'+e(g)+'">'+(g?e(tr(g)):cases?t('All topics','Mọi chủ đề'):t('All authorities','Tất cả nguồn'))+'</option>').join('')
 if(group&&!groups().includes(group))$('#group').add(new Option(group,group));$('#group').value=group;$('#group').setAttribute('aria-label',$('#group').options[0].text)
 $('#order').innerHTML='<option value="new">'+t('Newest first','Mới nhất')+'</option><option value="az">A → Z</option>';$('#order').value=order
 $('#print').textContent=t('Print / PDF','In / PDF')
 $('#reset').textContent=t('Reset','Đặt lại')
 $('#help').textContent=cases?t('Sorted by posting date where available, otherwise by document date. Questions are HTQC commentary.','Sắp theo ngày đăng nếu có, nếu không dùng ngày văn bản. Câu hỏi do HTQC biên soạn.'):t('Saved items stay in this browser.','Mục đã lưu chỉ hiển thị trên trình duyệt này.')
 $('#consult').textContent=t('Discuss a gap with Henry →','Trao đổi với Henry →')
 $('#feed').hidden=!cases
 list();feed()
}
function list(){
 const all=records.filter(x=>!!x.ask===cases)
 const matching=all.filter(x=>(!saved||marked.has(x.id))&&(!group||group===x.group)&&normal(q.trim()).split(/\s+/).every(v=>normal([...Object.values(x),tr(x.group),tr(x.kind)].join(' ')).includes(v)))
 const rows=matching.filter(x=>!tab||x.kind===tab)
 rows.sort((a,b)=>order==='az'?a.title.localeCompare(b.title):(b.posted||b.date).localeCompare(a.posted||a.date))
 $('#tabs').innerHTML=['',...cases?['483','Warning Letter']:['Update','Reference']].map(k=>'<button data-tab="'+k+'" aria-pressed="'+(tab===k)+'">'+(k?tr(k):t('All','Tất cả'))+' <span>'+matching.filter(x=>!k||x.kind===k).length+'</span></button>').join('')+'<button data-saved aria-pressed="'+saved+'">☆ '+t('Saved','Đã lưu')+' '+all.filter(x=>marked.has(x.id)).length+'</button>'
 $('#count').textContent=rows.length+t(' results',' kết quả')
 let trends=$('#trends')
 if(!trends){trends=document.createElement('details');trends.id='trends';$('#grid').before(trends)}
 const counts=new Map()
 for(const r of rows){const month=(r.posted||r.date||'').slice(0,7);if(month)counts.set(month,(counts.get(month)||0)+1)}
 const peak=Math.max(1,...counts.values())
 trends.hidden=!cases||!counts.size
 trends.innerHTML='<summary>'+t('Monthly trend · selected records','Xu hướng theo tháng · hồ sơ đã chọn')+'</summary><small>'+t('Posting month where available, otherwise document month. Covers this selection only.','Theo tháng đăng hoặc tháng lập văn bản nếu thiếu ngày đăng. Chỉ tính hồ sơ đã chọn.')+'</small>'+[...counts].sort(([a],[b])=>b.localeCompare(a)).map(([m,n])=>'<div><span>'+e(m)+'</span><meter min="0" max="'+peak+'" value="'+n+'"></meter><b>'+n+'</b></div>').join('')
 $('#grid').innerHTML=rows.map(card).join('')||'<p>'+t('No matches. Reset filters or try another term.','Không có kết quả. Đặt lại bộ lọc hoặc thử từ khóa khác.')+'</p>'
}
function card(x){
 const mark=marked.has(x.id),kind=cases?tr(x.kind):e(tr(x.group))
 const date=x.date?'<div class="when">'+(cases?(x.kind==='483'?t('Record','Hồ sơ'):t('Letter','Ngày thư')):x.group==='DAV'?t('Published by HTQC','HTQC đăng'):tr(x.pin))+' · '+fmt(x.date)+(x.posted?' &nbsp; / &nbsp; '+t('Posted','Ngày đăng')+' · '+fmt(x.posted):'')+'</div>':''
 return '<article id="item-'+x.id+'" class="'+(x.kind==='Reference'?'ref':x.kind==='Warning Letter'?'letter':'feature')+'"><div class="row"><span class="badge">'+kind+'</span><small>'+e(cases?tr(x.group):tr(x.kind))+'</small><button class="star" data-mark="'+x.id+'" aria-label="'+t('Save ','Lưu ')+e(x.title)+'" aria-pressed="'+mark+'">'+(mark?'★':'☆')+'</button></div><h2>'+e(x.title)+'</h2>'+date+'<p>'+e(vi?x.vi:x.en)+'</p>'+(cases?'<div class="question"><b>'+t('HTQC self-audit','HTQC · Tự đánh giá')+'</b>'+e(vi?x.vn:x.ask)+'</div>':'')+'<div class="end">'+external(x.url,cases?(x.kind==='483'?t('FDA form · PDF','Biên bản FDA · PDF'):t('Read letter','Đọc thư')):t('Official source','Nguồn chính thức'))+(cases?'<small>'+e(x.pin)+'</small>':'')+'</div></article>'
}
function feed(){
 if(!cases)return
 $('#feed').innerHTML='<div class="row"><h2>'+t('FDA publication watch','Theo dõi công bố FDA')+'</h2><div>'+external(by('room').url,'Reading Room')+' &nbsp; '+external(by('warn').url,'Warning Letters')+'</div></div><p>'+t('Additional links from the first page of each FDA index. These have no HTQC review yet.','Liên kết bổ sung từ trang đầu mỗi danh mục FDA, chưa được HTQC rà soát.')+'</p><div id="latest"></div>'
 const out=$('#latest')
 if(!remote){out.textContent=inline?t('Preview • open FDA for current listings.','Bản xem trước • mở FDA để tra cứu.'):t('Checking FDA indexes…','Đang kiểm tra danh mục FDA…');return}
 if(remote.error){out.textContent=t('Live check unavailable. Open the FDA indexes above.','Chưa kiểm tra được. Mở danh mục FDA ở trên.');return}
 out.innerHTML='<small>'+t('Check attempted','Lần kiểm tra')+' · '+e(new Date(remote.checked).toLocaleString(vi?'vi-VN':'en-GB'))+'</small>'+remote.feeds.map(f=>{
 const extra=f.rows.filter(x=>!records.some(r=>r.url===x.url)).sort((a,b)=>b.posted.localeCompare(a.posted))
 return '<details><summary>'+tr(f.kind)+' · '+(f.ok?extra.length+t(' additional links',' liên kết khác'):t('Index unavailable','Chưa tải được danh mục'))+'</summary>'+extra.map(x=>'<p>'+fmt(x.posted)+' · '+external(x.url,x.title)+'<br><small>'+e(x.subject)+'</small></p>').join('')+'</details>'
 }).join('')
}
function sync(){
 if(!inline){const p=new URLSearchParams();if(tab)p.set('type',tab);if(group)p.set('group',group);if(q)p.set('q',q);history.replaceState(null,'',location.pathname+(p.size?'?'+p:''))}
 list()
}
$('#search').oninput=event=>{q=event.target.value;sync()}
$('#group').onchange=event=>{group=event.target.value;draw();sync()}
$('#order').onchange=event=>{order=event.target.value;sync()}
$('#print').onclick=()=>window.print()
$('#lang').onclick=()=>{vi=!vi;try{localStorage.htLang=vi?'vi':'en'}catch{}draw()}
$('#reset').onclick=()=>{saved=false;tab=group=q='';order='new';draw();sync()}
document.addEventListener('click',event=>{
 if(event.target.closest('#watch')){event.preventDefault();$('#feed').scrollIntoView();return}
 const b=event.target.closest('button');if(!b)return
 const d=b.dataset
 if(d.tab!=null){tab=d.tab;sync()}
 if(d.saved!=null){saved=!saved;list()}
 if(d.mark){if(marked.has(d.mark))marked.delete(d.mark);else marked.add(d.mark);try{localStorage.htSaved=JSON.stringify([...marked])}catch{}list();document.querySelector('[data-mark="'+d.mark+'"]')?.focus({preventScroll:true})}
})
if(inline)window.onhashchange=()=>{saved=false;init();window.scrollTo(0,0)}
init()
if(!inline)(async()=>{
 try{
 const incoming=[]
 for(let offset=0;offset<=100000;offset+=100){
 const res=await fetch('/api/watch?offset='+offset)
 if(!res.ok)throw Error()
 const rows=await res.json()
 for(const r of rows){
 const stamp=new Date(Date.parse(r.published)+25200000).toISOString().slice(0,10)
 reviewed=stamp>reviewed?stamp:reviewed
 incoming.push({...r,id:'w'+r.id,group:r.topic,date:r.issued||stamp,posted:r.posted||'',pin:r.kind==='Update'?'Updated':'FDA'})
 }
 if(rows.length<100)break
 }
 records.push(...incoming);draw()
 }catch{if($('#dav')&&!cases)$('#notice').textContent=t('Live archive unavailable. Use the official DAV links above.','Chưa tải được kho tin. Xem liên kết DAV ở trên.');$('#help').textContent=t('Showing local selection. Live archive unavailable.','Đang hiển thị hồ sơ có sẵn. Chưa tải được kho trực tuyến.')}
})()
if(cases&&!inline)fetch('/api/fda-index',{signal:AbortSignal.timeout(13000)}).then(r=>r.json()).then(x=>{remote=x;feed()}).catch(()=>{remote={error:true};feed()})
})()
