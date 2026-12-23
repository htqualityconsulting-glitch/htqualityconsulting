let slots=[],challengeKey='',challengeLoad,widget
function initBooking(){
 const book=document.createElement('a');book.className='book';book.href='#booking'
 book.textContent=t('Book a consultation','Đặt lịch tư vấn')+' ↗'
 $('#intro .actions').append(book)
 $('#booking').innerHTML='<div>'+tag(t('Online consultation','Tư vấn trực tuyến'))+'<h2>'+t('Choose a time with Henry','Chọn giờ trao đổi với Henry')+'</h2><p>'+t('30 minutes online. Choose your time zone to see available slots. Your contact details stay private.','Trao đổi trực tuyến trong 30 phút. Chọn múi giờ để xem lịch trống. Thông tin liên hệ của bạn được giữ riêng tư.')+'</p><button class="link" id="otherTime">'+t('Request another time','Đề xuất giờ khác')+' →</button></div><div class="paper"><label>'+t('Display times in','Múi giờ hiển thị')+'<select id="zone"></select></label><div id="times" aria-live="polite"></div></div>'
 const local=Intl.DateTimeFormat().resolvedOptions().timeZone
 for(const z of new Set([local,'Asia/Ho_Chi_Minh','America/Los_Angeles','America/New_York','Europe/London','Asia/Singapore','UTC'].filter(Boolean)))$('#zone').add(new Option(z.replaceAll('_',' '),z))
 $('#zone').onchange=()=>paintTimes()
 $('#otherTime').onclick=()=>{openQuote(0);$('textarea').value=t('Preferred date, time and time zone: ','Ngày, giờ và múi giờ mong muốn: ')}
 loadSlots()
}
async function loadSlots(){
 const area=$('#times');area.textContent=t('Checking availability…','Đang kiểm tra lịch…')
 try{const r=await fetch('/api/slots',{cache:'no-store'});if(!r.ok)throw Error()
 const result=await r.json();if(area!==$('#times'))return;slots=result;paintTimes()
 }catch{area.textContent=t('Calendar unavailable. Request a time by email.','Chưa tải được lịch. Vui lòng đề xuất giờ qua email.')}
}
function showTime(s){return new Date(s.starts).toLocaleString(vi?'vi-VN':'en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:$('#zone').value})}
function paintTimes(){
 const area=$('#times');area.replaceChildren()
 if(!slots.length)area.textContent=t('No times are open yet. Send your preferred time and Henry will follow up.','Chưa có khung giờ trống. Anh/chị có thể đề xuất thời gian để Henry liên hệ lại.')
 for(const s of slots){const b=document.createElement('button');b.textContent=showTime(s);b.onclick=()=>openQuote(0,s);area.append(b)}
}
async function captcha(form){
 if(!challengeKey)return
 const holder=document.createElement('div');form.querySelector('button').before(holder)
 try{
 if(!challengeLoad)challengeLoad=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.onload=resolve;script.onerror=reject;document.head.append(script)})
 await challengeLoad
 if(holder.isConnected)widget=turnstile.render(holder,{sitekey:challengeKey,size:'flexible',language:vi?'vi':'en'})
 }catch{holder.textContent=t('Verification unavailable. Please email Henry.','Không tải được xác minh. Vui lòng gửi email cho Henry.')}
}
function calendarFile(s,service){
 const date=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
 const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//HT Quality Consulting//Booking//EN','BEGIN:VEVENT','UID:'+s.id+'@htqualityconsulting','DTSTAMP:'+date(Date.now()),'DTSTART:'+date(s.starts),'DTEND:'+date(Date.parse(s.starts)+1800000),'SUMMARY:Henry H. Truong - '+service.replace(/[,;]/g,' '),'END:VEVENT','END:VCALENDAR',''].join('\r\n')
 const a=document.createElement('a');a.download='HT-Consultation.ics';a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));a.className='link';a.textContent=t('Add to calendar','Thêm vào lịch');$('form').append(a)
 box.addEventListener('close',()=>URL.revokeObjectURL(a.href),{once:true})
}
fetch('/api/view',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).catch(()=>{})
