let slots=[],challengeKey='',challengeLoad,widget
function initBooking(){
 const book=document.createElement('a');book.className='book';book.href='#booking'
 book.textContent=t('Book a consultation','Đặt lịch tư vấn')+' ↗'
 $('#intro .actions').append(book)
 $('#booking').innerHTML='<div>'+tag(t('Consultation','Lịch tư vấn'))+'<h2>'+t('Choose a time with Henry','Chọn giờ trao đổi với Henry')+'</h2><p>'+t('30 minutes by phone, messaging app or video. Choose your time zone to see available slots. Your contact details stay private.','Trao đổi 30 phút qua điện thoại, ứng dụng hoặc video. Chọn múi giờ để xem lịch trống. Thông tin liên hệ của bạn được giữ riêng tư.')+'</p><button class="link" id="otherTime">'+t('Request another time','Đề xuất giờ khác')+' →</button></div><div class="paper"><label>'+t('Display times in','Múi giờ hiển thị')+'<select id="zone"></select></label><div id="times" aria-live="polite"></div></div>'
 zones($('#zone'))
 $('#zone').onchange=()=>{month=selectedDay='';paintTimes()}
 $('#otherTime').onclick=()=>openQuote(0,null,true)
 loadSlots()
}
async function loadSlots(){
 const area=$('#times');area.textContent=t('Checking availability…','Đang kiểm tra lịch…')
 try{const r=await fetch('/api/slots',{cache:'no-store'});if(!r.ok)throw Error()
 const result=await r.json();if(area!==$('#times'))return;slots=result;paintTimes()
 }catch{area.textContent=t('Calendar unavailable. Request a time by email.','Chưa tải được lịch. Vui lòng đề xuất giờ qua email.')}
}
function showTime(s){return niceDate(s.starts,$('#zone').value)}
const vietnam='Asia/Ho_Chi_Minh'
function zones(select,initial){
 const local=Intl.DateTimeFormat().resolvedOptions().timeZone||vietnam
 const common={ 'America/Los_Angeles':t('Pacific Time · Los Angeles','Giờ Thái Bình Dương · Los Angeles'),'Asia/Ho_Chi_Minh':t('Vietnam · Ho Chi Minh City','Việt Nam · TP. Hồ Chí Minh'),'America/New_York':t('Eastern Time · New York','Giờ miền Đông · New York'),'America/Chicago':'Central Time · Chicago','America/Denver':'Mountain Time · Denver','Europe/London':'London','Asia/Singapore':'Singapore',UTC:'UTC'}
 const all=Intl.supportedValuesOf?.('timeZone')||[]
 for(const z of new Set([initial,local,...Object.keys(common),...all].filter(Boolean))){
 const label=common[z]||z.replaceAll('_',' ')
 select.add(new Option((z===local?t('Local · ','Máy của bạn · '):'')+label,z))
 }
 select.value=initial||local
}
function isoDay(date,z){
 const p=new Intl.DateTimeFormat('en-US',{timeZone:z,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date)
 return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-')
}
function niceDate(d,z){
 return new Date(d).toLocaleString(vi?'vi-VN':'en-US',{timeZone:z,weekday:'short',year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',timeZoneName:'shortOffset'})
}
function choices(day,z){
 // Iterate real instants. DST gaps are omitted, repeated local times have distinct offsets.
 const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:z,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
 const clock=new Intl.DateTimeFormat(vi?'vi-VN':'en-US',{timeZone:z,hour:'2-digit',minute:'2-digit',timeZoneName:'shortOffset'})
 const list=[],midnight=Date.parse(day+'T00:00:00Z')
 for(let n=-56;n<148;n++){
 const ms=midnight+n*900000
 if(ms<=Date.now())continue
 const p=Object.fromEntries(fmt.formatToParts(ms).map(x=>[x.type,x.value]))
 if(p.year+'-'+p.month+'-'+p.day===day&&['00','15','30','45'].includes(p.minute))list.push([clock.format(ms),new Date(ms).toISOString()])
 }
 return list
}
function addPreference(form,required){
 const field=document.createElement('fieldset')
 field.className='preference'
 field.innerHTML='<legend>'+t('Preferred consultation time','Thời gian tư vấn mong muốn')+'</legend><label class="zoneLabel">'+t('Time zone','Múi giờ')+'<select id="prefZone"></select></label><div class="pickrow"><label>'+t('Date','Ngày')+'<input id="prefDate" type="date"></label><label>'+t('Time','Giờ')+'<select id="prefTime"></select></label></div><div id="converted" aria-live="polite"></div>'
 form.querySelector('textarea').closest('label').before(field)
 const zone=$('#prefZone'),date=$('#prefDate'),time=$('#prefTime'),note=$('#converted')
 zones(zone,$('#zone').value);date.required=required
 const reset=()=>{
 date.min=isoDay(Date.now(),zone.value)
 time.replaceChildren(new Option(t('Choose a time','Chọn giờ'),''))
 time.disabled=!date.value;time.required=!!date.value
 if(date.value&&date.value>=date.min)for(const [label,iso] of choices(date.value,zone.value))time.add(new Option(label,iso))
 note.textContent=date.value&&time.options.length===1?t('Choose a later date.','Vui lòng chọn ngày sau.'):(required?'':t('Optional. ','Không bắt buộc. '))+t('Henry will confirm availability by email.','Henry sẽ xác nhận lịch qua email.')
 }
 reset();date.onchange=zone.onchange=reset
 date.onclick=()=>{try{date.showPicker?.()}catch{}}
 time.onchange=()=>{if(time.value)note.textContent=t('Vietnam time: ','Giờ Việt Nam: ')+niceDate(time.value,vietnam)+t(' · Pending confirmation',' · Chờ xác nhận')}
 return ()=>{
 if(!date.value&&!required)return ''
 if(!time.value||Date.parse(time.value)<=Date.now()){reset();time.reportValidity();return null}
 return t('Requested time','Giờ đề xuất')+' · '+zone.value+' · '+niceDate(time.value,zone.value)+'\n'+t('Vietnam time','Giờ Việt Nam')+' · '+niceDate(time.value,vietnam)
 }
}
let month='',selectedDay=''
function paintTimes(){
 const area=$('#times'),zone=$('#zone').value
 area.replaceChildren()
 const byDay=new Map()
 for(const s of slots){
 if(Date.parse(s.starts)<=Date.now()+900000)continue
 const day=isoDay(new Date(s.starts),zone)
 if(!byDay.has(day))byDay.set(day,[])
 byDay.get(day).push(s)
 }
 const days=[...byDay.keys()].sort()
 if(!days.length){area.textContent=t('No times are open yet. Request a time using the calendar.','Chưa có giờ trống. Hãy chọn lịch mong muốn để gửi đề xuất.');return}
 const months=[...new Set(days.map(d=>d.slice(0,7)))]
 if(!months.includes(month))month=months[0]
 if(!byDay.has(selectedDay)||!selectedDay.startsWith(month))selectedDay=days.find(x=>x.startsWith(month))
 const m=months.indexOf(month),first=new Date(month+'-01T12:00:00Z')
 const line=document.createElement('div');line.className='monthBar'
 for(const dir of [-1,1]){
 const b=document.createElement('button');b.textContent=dir<0?'‹':'›';b.disabled=!months[m+dir]
 b.setAttribute('aria-label',dir<0?t('Previous available month','Tháng trước có lịch'):t('Next available month','Tháng sau có lịch'))
 b.onclick=()=>{month=months[m+dir];paintTimes()};line.append(b)
 if(dir<0){const title=document.createElement('strong');title.textContent=first.toLocaleDateString(vi?'vi-VN':'en-US',{month:'long',year:'numeric',timeZone:'UTC'});line.append(title)}
 }
 area.append(line)
 const grid=document.createElement('div');grid.className='days'
 for(const w of (vi?'T2 T3 T4 T5 T6 T7 CN':'Mo Tu We Th Fr Sa Su').split(' ')){const s=document.createElement('span');s.textContent=w;grid.append(s)}
 for(let i=0;i<(first.getUTCDay()+6)%7;i++)grid.append(document.createElement('span'))
 const count=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate()
 for(let i=1;i<=count;i++){
 const day=month+'-'+String(i).padStart(2,'0'),b=document.createElement('button')
 b.textContent=i;b.disabled=!byDay.has(day);b.setAttribute('aria-pressed',day===selectedDay);b.setAttribute('aria-label',day)
 b.onclick=()=>{selectedDay=day;paintTimes();area.querySelector('[aria-pressed=true]').focus({preventScroll:true})}
 grid.append(b)
 }
 area.append(grid)
 const label=document.createElement('strong');label.textContent=t('Available times','Giờ còn trống');area.append(label)
 const times=document.createElement('div');times.className='timeList'
 for(const slot of byDay.get(selectedDay)){
 const b=document.createElement('button');b.textContent=new Date(slot.starts).toLocaleTimeString(vi?'vi-VN':'en-US',{hour:'2-digit',minute:'2-digit',timeZone:zone.value,timeZoneName:'shortOffset'})
 b.textContent+=' · '+Contact.label(slot.channel||'video')
 b.onclick=()=>openQuote(0,slot);times.append(b)
 }
 area.append(times)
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

