const $=s=>document.querySelector(s),mail='htqualityconsulting@gmail.com'
let vi=localStorage.htLang==='vi',online=false
const t=(a,b)=>vi?b:a,icon=(path,n=19)=>`<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
const arrow=icon('M4 12h16m-7-7 7 7-7 7'),doc='M5 2h9l5 5v15H5zM14 2v6h5M9 12h6M9 16h5',world='M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2Q3 12 12 22Q21 12 12 2',shield='M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6',people='M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21v-2q0-4 8-4t8 4v2M18 5q5 3 0 6m2 4q3 1 3 5',factory='M2 22V9l7 4V9l6 4 1-10h4l2 19zM6 17v1m5-1v1m5-1v1',search='M16 16l6 6M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M6 10h2l2-4 2 8 2-4',chart='M4 20h16M6 16v-5m6 5V5m6 11V8'
const tag=s=>'<div class="eyebrow">'+s+'</div>'
let metrics={years:17,plus:true,staff:104,sites:3}
let services
function render(){
document.documentElement.lang=vi?'vi':'en'
services=[
[shield,t('CAPA review','Rà soát CAPA'),t('Check whether the investigation supports the proposed cause and how your team will measure effectiveness.','Đối chiếu nguyên nhân với bằng chứng điều tra và xác định cách đánh giá hiệu lực hành động.')],
[search,t('OOS & OOT investigations','Điều tra OOS & OOT'),t('Identify gaps in laboratory investigations, from the initial observation to the documented conclusion.','Tìm điểm còn thiếu trong hồ sơ điều tra từ ghi nhận ban đầu đến kết luận của phòng kiểm nghiệm.')],
[doc,t('SOP development','Xây dựng SOP'),t('Turn complex workflows into clear operating procedures with defined responsibilities in English or Vietnamese.','Soạn quy trình thao tác chuẩn bằng tiếng Anh hoặc tiếng Việt, làm rõ trách nhiệm ở từng bước.')],
[chart,t('Quality risk assessment','Đánh giá rủi ro'),t('Review your FMEA scoring rationale, existing controls and proposed actions for the highest risks.','Rà soát cơ sở chấm điểm FMEA, biện pháp kiểm soát và kế hoạch xử lý rủi ro ưu tiên.')],
[factory,t('Audit readiness','Chuẩn bị đánh giá'),t('Walk through documents with your team to identify missing evidence and prioritize work ahead of an audit.','Cùng nhóm rà soát tài liệu, xác định bằng chứng còn thiếu và ưu tiên công việc trước kỳ đánh giá.')],
[people,t('QA & QC training','Đào tạo QA & QC'),t('Practice investigation and review skills through remote workshops built around realistic cases.','Rèn kỹ năng điều tra và rà soát hồ sơ qua các buổi học trực tuyến với tình huống mô phỏng.')]]
let cta=t('Request a quote','Yêu cầu báo giá')
const links=[
 ['home','#home','Home','Trang chủ','M3 10.5 12 3l9 7.5M5 9v11h5v-6h4v6h5V9'],
 ['services','#services','Services','Dịch vụ','M4 7h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2M8 7V4h8v3M2 11q10 5 20 0M12 12v3'],
 ['about','#about','About Henry','Về Henry','M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21q0-7 8-7t8 7M9 15l3 4 3-4'],
 ['library','/library/','Regulatory Library','Thư viện quy định','M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1'],
 ['findings','/findings/','Inspection Findings','Phát hiện thanh tra','M9 4H5q-2 0-2 2v14h8M15 4h3v4M9 2h6v4H9zM6 10h4m-4 4h2m12 1a5 5 0 1 1-10 0 5 5 0 1 1 10 0m-1.4 3.6L22 22m-9-7 1.4 1.4L17 14'],
 ['store','/learn/','Store','Tài liệu','M4 8h16l1 13H3L4 8zm4 2V7a4 4 0 0 1 8 0v3'],
 ['academy','/learn/?view=academy','Academy','Học viện','M1 9l11-5 11 5-11 5L1 9zm5 3v5q6 5 12 0v-5m4-2v7']
]
const nav=$('nav')
nav.setAttribute('aria-label',t('Main navigation','Điều hướng chính'))
nav.innerHTML=links.map(([id,url,en,vn,path],i)=>{
 const featured=i===3||i===4
 const sub=i===3?'DAV · ISO · GMP · FDA':t('FDA 483 · Warning letters','FDA 483 · Thư cảnh báo')
 return '<a class="way '+id+(featured?' focusWay':'')+'" href="'+url+'"><span class="glyph">'+icon(path,featured?27:22)+'</span><span class="wayLabel">'+t(en,vn)+(featured?'<small>'+sub+'</small>':'')+'</span>'+(featured?icon('M6 18 18 6M6 6h12v12',16):'')+'</a>'
}).join('')
$('.bookTop').innerHTML=icon('M3 6h18v15H3zM3 10h18M7 3v5m10-5v5M7 14h2m3 0h2m3 0h.2M7 17h2m3 0h2')+t('Book a consultation','Đặt lịch tư vấn')
$('#gateways').innerHTML='<a href="/learn/"><small>HTQC · '+t('RESOURCES','TÀI LIỆU')+'</small><strong>'+t('QA & QC templates','Biểu mẫu QA & QC')+' ↗</strong>SOP · CAPA · OOS · Excel Dashboard</a><a href="/learn/?view=academy"><small>'+t('ONLINE COURSES','KHÓA HỌC TRỰC TUYẾN')+'</small><strong>Henry Quality Academy ↗</strong>'+t('Case studies and practice quizzes','Tình huống thực tế và câu hỏi ôn tập')+'</a>'
$('#lang').innerHTML=icon(world)+t('EN','VI')+icon('m6 9 6 6 6-6',14)
$('#lang').title=t('Tiếng Việt','English')
$('aside .quote').innerHTML=cta+arrow
$('#intro').innerHTML=tag(t('Independent QA & QC consulting','Tư vấn QA & QC độc lập'))+'<h1>'+t('Quality consulting<br><em>for life sciences.</em>','Tư vấn chất lượng<br><em>dược phẩm &amp;<br> thiết bị y tế.</em>')+'</h1><p>'+t('Henry H. Truong helps pharmaceutical and medical device teams strengthen investigations, improve documentation and prepare for audits.','Henry H. Truong đồng hành cùng đội ngũ QA/QC trong điều tra sai lệch, hoàn thiện hồ sơ và chuẩn bị cho các kỳ đánh giá.')+'</p><div class="actions"><button class="primary quote">'+cta+arrow+'</button><a class="more" href="#sample">'+icon(doc)+t('View sample review','Xem hồ sơ mẫu')+'</a></div>'
$('#facts').innerHTML=[[shield,'17+',t('Years of experience','Năm kinh nghiệm')],[people,'104',t('People led in QC','Nhân sự QC từng quản lý')],[factory,'3',t('Manufacturing sites overseen','Nhà máy từng phụ trách')],[world,'EN / VI',t('Bilingual consulting','Tư vấn song ngữ')]].map(([a,b,c])=>'<div class="item">'+icon(a,43)+'<div><strong>'+b+'</strong><span>'+c+'</span></div></div>').join('')
$('#services').innerHTML=tag(t('Services','Dịch vụ'))+'<h2>'+t('How I can help your team','Tôi có thể hỗ trợ gì cho bạn?')+'</h2><div id="grid">'+services.map(([a,b,c],i)=>'<article>'+icon(a,36)+'<h3>'+b+'</h3><p>'+c+'</p><button class="quote" data-i="'+i+'">'+t('Discuss this service','Trao đổi về dịch vụ')+' '+arrow+'</button></article>').join('')+'</div>'
$('#sample').innerHTML='<div>'+tag(t('Sample CAPA review • Fictional case','Rà soát CAPA mẫu • Tình huống giả định'))+'<h2>'+t('Four missing signatures. Is retraining enough?','Bốn chữ ký bị thiếu. Đào tạo lại có đủ?')+'</h2><p>'+t('Four of 20 forms lack reviewer signatures. The draft attributes this to inattention. Here’s how I would review the proposed CAPA.','4 trong 20 biểu mẫu thiếu chữ ký kiểm tra. Dự thảo kết luận nhân viên thiếu chú ý. Dưới đây là cách tôi rà soát đề xuất CAPA.')+'</p><button class="primary quote">'+t('Request a CAPA review','Yêu cầu rà soát CAPA')+arrow+'</button></div><div class="paper">'+[
[t('01   Check the evidence','01   Kiểm tra bằng chứng'),t('A missing signature alone cannot establish whether a review occurred. Compare each record with timestamps and handover logs. Assess any decisions made using those records.','Thiếu chữ ký chưa đủ để kết luận bước kiểm tra bị bỏ qua. Đối chiếu thời điểm ghi nhận và nhật ký bàn giao. Đánh giá ảnh hưởng đến các quyết định dựa trên hồ sơ này.')],
[t('02   Revisit the cause','02   Xem lại nguyên nhân'),t('Compare shifts, form versions and assignments across all 20 forms. If handover responsibility was unclear, assign a reviewer and a backup for each shift.','So sánh ca làm việc, phiên bản và phân công trên 20 biểu mẫu. Nếu trách nhiệm giao ca chưa rõ, chỉ định người kiểm tra và người thay thế cho từng ca.')],
[t('03   Verify effectiveness','03   Đánh giá hiệu lực'),t('Example plan for this case only. QA reviews every form across shifts for four weeks, targeting zero omissions. Reopen the investigation for any recurrence and extend monitoring if a shift is underrepresented.','Ví dụ cho tình huống này. Trong bốn tuần, QA xem tất cả biểu mẫu của mọi ca, mục tiêu không thiếu chữ ký. Điều tra lại nếu tái diễn và kéo dài theo dõi nếu chưa đủ ca đại diện.')]].map(([a,b],i)=>'<details '+(i?'':'open')+'><summary>'+a+'</summary><p>'+b+'</p></details>').join('')+'</div>'
const career=[
[t('Leading across functions','Quản lý liên phòng ban'),t('I led QA, QC, chemistry and microbiology teams. I worked with manufacturing, engineering and supplier quality teams to coordinate technical transfers, validation and engineering changes.','Tôi phụ trách các nhóm QA, QC, hóa lý và vi sinh. Tôi cùng các bộ phận sản xuất, kỹ thuật và chất lượng nhà cung cấp thực hiện chuyển giao kỹ thuật, thẩm định và kiểm soát thay đổi kỹ thuật.')],
[t('30+ improvement projects','Hơn 30 dự án cải tiến'),t('I led cross-functional projects that used Lean methods to improve first-pass yield, shorten turnaround times and reduce the cost of poor quality.','Tôi chủ trì các dự án cải tiến liên phòng ban, áp dụng phương pháp Lean để tăng tỷ lệ đạt ngay lần đầu, rút ngắn thời gian xử lý và giảm chi phí do sai lỗi.')],
[t('Laboratory systems and audits','Hệ thống phòng kiểm nghiệm và đánh giá'),t('I designed and implemented a laboratory quality system aligned with ISO/IEC 17025. I also led teams through FDA inspections and ISO 13485 and MDSAP audits, including multiple cycles without major findings.','Tôi xây dựng và triển khai hệ thống quản lý chất lượng phòng kiểm nghiệm theo ISO/IEC 17025. Tôi cũng dẫn dắt đội ngũ trong các kỳ thanh tra FDA và đánh giá ISO 13485, MDSAP, với nhiều kỳ không ghi nhận điểm không phù hợp nghiêm trọng.')],
[t('40% fewer supply chain deviations','Giảm 40% số sai lệch trong chuỗi cung ứng'),t('I managed supplier qualification, audits and corrective action requests for critical materials. By investigating recurring issues with suppliers and production teams, we reduced supply chain deviations by 40%.','Tôi phụ trách đánh giá năng lực, đánh giá tại chỗ và yêu cầu hành động khắc phục đối với nhà cung cấp nguyên liệu trọng yếu. Qua điều tra các vấn đề tái diễn cùng nhà cung cấp và đội ngũ sản xuất, chúng tôi đã giảm 40% số sai lệch trong chuỗi cung ứng.')]]
$('#about').innerHTML=tag(t('About me','Về tôi'))+'<h2>Henry H. Truong</h2><p class="bio" id="bio"></p><div class="career">'+career.map(([a,b])=>'<article><h3>'+a+'</h3><p>'+b+'</p></article>').join('')+'</div><button class="primary quote">'+t('Discuss your project','Trao đổi về dự án')+arrow+'</button>'
showProfile()
$('#contact').innerHTML=tag(t('Get in touch','Liên hệ'))+'<h2>'+t('What does your team need?','Đội ngũ của bạn cần hỗ trợ gì?')+'</h2><button class="primary quote">'+cta+arrow+'</button><a href="mailto:'+mail+'">'+mail+'</a>'
initBooking()
$('#contact').innerHTML+='<a class="adminlink" href="/admin/">'+t('Admin portal','Trang quản trị')+'</a>'
document.querySelectorAll('.quote').forEach(b=>b.onclick=()=>openQuote(+b.dataset.i||0));highlight()
}
const box=$('dialog')
function openQuote(i,slot=null,requestTime=false){
$('#panel').innerHTML='<h3>'+t('Request a quote','Yêu cầu báo giá')+'</h3><form><label>'+t('Service','Dịch vụ')+'<select name="service">'+services.map((a,k)=>'<option value="'+k+'" '+(k===i?'selected':'')+'>'+a[1]+'</option>').join('')+'</select></label><label>'+t('Name','Họ tên')+'<input name="client" required maxlength="90" autocomplete="name" pattern=".*\\S.*"></label><label>Email<input type="email" name="email" maxlength="200" required autocomplete="email"></label><input class="trap" name="website" tabindex="-1" autocomplete="off"><label>'+t('Project details (optional)','Nội dung cần tư vấn (tùy chọn)')+'<textarea name="message" rows="2" maxlength="950"></textarea></label><p>'+t('Please omit confidential details and patient data. ','Vui lòng bỏ qua thông tin mật và dữ liệu bệnh nhân. ')+(online?t('Your inquiry will be stored in Supabase for Henry to respond.','Yêu cầu sẽ được lưu trong Supabase để Henry phản hồi.'):t('Review and send the draft in your email app.','Kiểm tra và gửi thư trong ứng dụng email của bạn.'))+'</p><label><input type="checkbox" name="consent" required> '+t('I agree to be contacted about this request.','Tôi đồng ý nhận phản hồi về yêu cầu này.')+'</label><button class="primary">'+(online?t('Send request','Gửi yêu cầu'):t('Open email draft','Mở thư nháp'))+arrow+'</button><p role="status"></p></form><a class="link" href="mailto:'+mail+'">'+mail+'</a>'
box.showModal()
const form=$('form'),send=$('form button'),status=$('[role=status]'),post=online||!!slot
form.querySelector('textarea').closest('label').insertAdjacentHTML('beforebegin',Contact.fields('customer',slot?(slot.channel||'video'):null))
Contact.init(form)
captcha(form)
const preference=slot?null:addPreference(form,requestTime)
if(requestTime){$('#panel h3').textContent=t('Request another time','Đề xuất giờ khác');$('#prefDate').focus()}
if(slot){$('#panel h3').textContent=t('Book a consultation','Đặt lịch tư vấn');send.textContent=t('Confirm booking','Xác nhận đặt lịch');const when=document.createElement('p');when.className='when';when.textContent=showTime(slot)+' · '+$('#zone').value+' · 30 min';form.prepend(when)}
form.onsubmit=async e=>{
e.preventDefault();let data=Object.fromEntries(new FormData(form));data.lang=vi?'vi':'en'
const contact=Contact.read(form)
if(!contact)return
Object.assign(data,contact)
const contactText=Contact.label(contact.channel)+(contact.phone?' · '+contact.phone:'')
const preferred=preference?preference():''
if(preferred===null)return
if(preferred)data.proposed=$('#prefTime').value
data.message=[preferred,data.message.trim()].filter(Boolean).join('\n\n')||services[data.service][1]
const url='mailto:'+mail+'?subject='+encodeURIComponent(services[data.service][1])+'&body='+encodeURIComponent(data.client+' • '+data.email+'\n'+contactText+'\n\n'+data.message)
if(slot)data.slot=slot.id
if(challengeKey){data.challenge=data['cf-turnstile-response'];if(!data.challenge){status.textContent=t('Complete verification.','Vui lòng hoàn tất xác minh.');return}}
if(!post){location.href=url;status.textContent=t('If no app opened, email Henry directly below.','Nếu không mở được ứng dụng, hãy gửi thư đến email bên dưới.');return}
send.disabled=true
try{const r=await fetch('/api/inquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(12000)});const j=await r.json()
if(!r.ok||!j.saved){
 if(r.status===409){status.textContent=t('This slot is no longer available. Close and choose another time.','Khung giờ đã được đặt. Đóng cửa sổ và chọn giờ khác.');loadSlots();return}
 if(r.status===400){status.textContent=t('Check your contact details and choose a future time.','Kiểm tra thông tin liên hệ và chọn giờ trong tương lai.')}
 else if(r.status===429){status.textContent=t('Please try again in one hour.','Vui lòng thử lại sau một giờ.')}
 else if(r.status===403)status.textContent=t('Please verify again.','Vui lòng xác minh lại.')
 else throw Error()
 send.disabled=false;if(widget!=null)turnstile.reset(widget);return
}
const ref=j.ref.slice(0,8).toUpperCase()
form.replaceChildren()
const info=document.createElement('p');info.setAttribute('role','status')
info.textContent=(slot?t('Booking confirmed','Đã đặt lịch')+' · '+showTime(slot)+' '+$('#zone').value:t('Request received','Đã nhận yêu cầu'))+' · #'+ref+'. '+(j.mail?t('An email receipt has been queued.','Biên nhận đã được xếp hàng gửi.'):t('Henry will follow up by email.','Henry sẽ liên hệ qua email.'))
form.append(info)
const receipt=document.createElement('p');receipt.textContent=contactText;form.append(receipt)
if(preferred){const summary=document.createElement('p');summary.className='when';summary.style.whiteSpace='pre-line';summary.textContent=preferred+t(' · Pending approval',' · Chờ duyệt');form.append(summary)}
if(slot){calendarFile(slot,services[data.service][1]+' - '+Contact.label(data.channel));loadSlots()}
}
catch{if(slot)loadSlots();if(widget!=null)turnstile.reset(widget);status.innerHTML=t('Could not verify. Check with Henry before retrying. ','Chưa xác nhận được. Hãy liên hệ Henry trước khi thử lại. ')+'<a class="link" href="'+url+'">'+t('Use email','Gửi email')+'</a>';send.disabled=false}
}}
box.addEventListener('close',()=>{if(widget!=null&&window.turnstile){turnstile.remove(widget);widget=null}})
$('#close').onclick=()=>box.close()
$('#lang').onclick=()=>{vi=!vi;localStorage.htLang=vi?'vi':'en';render()}
function highlight(){
 let id='home'
 for(const s of ['services','sample','about','booking'])if($('#'+s).getBoundingClientRect().top<=innerHeight*.4)id=s
 if(id==='sample')id='services'
 document.querySelectorAll('.compass a,.bookTop').forEach(a=>{
 const on=a.hash==='#'+id
 a.classList.toggle('active',on)
 if(on)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
 })
}
window.addEventListener('scroll',highlight,{passive:true});render()
fetch('/api/inquiries',{cache:'no-store'}).then(r=>r.json()).then(x=>{online=x.ready===true;challengeKey=x.siteKey||""}).catch(()=>{})

function showProfile(){
 const {years,staff,sites,plus}=metrics,y=years+(plus?'+':'')
 const labels=document.querySelectorAll('#facts strong')
 ;[y,staff,sites].forEach((v,i)=>labels[i].textContent=v)
 $('#bio').textContent=t(
  'I have '+y+' years of experience in quality, manufacturing and engineering in the US and Asia. My work spans pharmaceuticals, medical devices and combination products regulated by the FDA. I have led a QC team of up to '+staff+' and overseen quality across '+sites+' manufacturing '+(sites===1?'site.':'sites.'),
  'Tôi có '+(plus?'hơn ':'')+years+' năm kinh nghiệm trong lĩnh vực chất lượng, sản xuất và kỹ thuật tại Mỹ và châu Á. Tôi làm việc với dược phẩm, thiết bị y tế và sản phẩm kết hợp thuộc phạm vi quản lý của FDA. Tôi từng quản lý đội ngũ QC lên đến '+staff+' người và phụ trách chất lượng tại '+sites+' nhà máy.')
}
async function syncProfile(){
 try{const r=await fetch('/api/profile',{cache:'no-store'});if(!r.ok)return
 const v=await r.json()
 if([v.years,v.staff,v.sites].every(Number.isInteger)&&typeof v.plus==='boolean'){metrics=v;showProfile()}}catch{}
}
syncProfile()
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncProfile()})


