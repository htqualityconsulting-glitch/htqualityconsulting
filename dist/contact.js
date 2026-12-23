// Shared bilingual contact controls. Public and admin pages use opposite t() argument orders.
const Contact=(()=>{
 const calls=['phone','whatsapp','zalo','viber']
 const label=k=>({email:'Email',video:vi?'Họp video':'Video meeting',choice:vi?'Khách tự chọn':'Customer chooses',phone:vi?'Điện thoại':'Phone',whatsapp:'WhatsApp',zalo:'Zalo',viber:'Viber'})[k]||'Email'
 const normalize=s=>s.replace(/[\s().-]/g,'').replace(/^00/,'+').replace(/^0(?=[1-9])/,'+84')
 function fields(mode,current,number=''){
  const publicForm=mode==='customer',publish=mode==='publish'
  const options=publicForm?(current==='choice'?calls:current?[current]:['email',...calls,'video']):[...(publish?['choice']:[]),...calls,'video']
  const chosen=options.includes(current)?current:publicForm?options[0]:publish?'choice':'video'
  const title=publicForm?(vi?'Cách liên hệ mong muốn':'Preferred contact method'):(vi?'Hình thức tư vấn':'Meeting method')
  const phone=publicForm?(vi?'Số điện thoại của bạn':'Your phone number'):publish?(vi?'Số của Henry (tùy chọn)':'Henry’s number (optional)'):(vi?'Số của khách':'Customer number')
  const num=/^\+[1-9]\d{7,14}$/.test(number)?number:''
  return '<div class="connection" data-mode="'+mode+'"><label>'+title+'<select name="channel">'+options.map(k=>'<option value="'+k+'" '+(k===chosen?'selected':'')+'>'+label(k)+'</option>').join('')+'</select></label><label data-number>'+phone+'<input type="tel" name="phone" maxlength="40" autocomplete="'+(publicForm?'tel':'off')+'" placeholder="+84 912 345 678" value="'+num+'"></label>'+(publicForm?'':'<label data-video>'+(vi?'Link họp riêng':'Private meeting URL')+'<input name="meeting" type="url" maxlength="1000" placeholder="https://meet.google.com/…"></label>')+'<small aria-live="polite"></small></div>'
 }
 function sync(box){
  const mode=box.dataset.mode,k=box.querySelector('select').value
  const mobile=calls.includes(k),publish=mode==='publish',client=mode==='customer'
  for(const [sel,on] of [['[data-number]',mobile],['[data-video]',k==='video']]){
   const l=box.querySelector(sel);if(!l)continue
   l.hidden=!on;const input=l.querySelector('input')
   input.disabled=!on;input.required=on&&!(publish&&mobile);input.setCustomValidity('')
  }
  const help=k==='choice'?(vi?'Khách chọn điện thoại, WhatsApp, Zalo hoặc Viber và nhập số để Henry liên hệ.':'Customers choose Phone, WhatsApp, Zalo or Viber and provide a callback number.'):
   k==='video'?(client?(vi?'Link họp sẽ được gửi qua email khi xác nhận.':'The meeting link will be emailed upon confirmation.'):(vi?'Dùng link HTTPS riêng cho cuộc hẹn này.':'Use a private HTTPS link for this appointment.')):
   k==='email'?(vi?'Nếu chọn giờ, Henry sẽ xác nhận hình thức qua email.':'If you suggest a time, Henry will confirm the meeting method by email.'):
   publish?(vi?'Để trống để gọi cho khách. Nếu nhập số, khách sẽ nhận số này qua email để liên hệ với Henry.':'Leave blank to call the customer. Enter a number to share it with the booked customer by email so they can contact Henry.'):
   (vi?'Nhập số Việt Nam bắt đầu bằng 0 hoặc số quốc tế có mã nước (+).':'Use a Vietnamese number starting with 0 or include the international prefix (+).')+(k==='phone'?'':(vi?' Dùng số đăng ký ':' Use the number registered with ')+label(k)+'.')
  box.querySelector('small').textContent=help
 }
 function read(form){
  const box=form.querySelector('.connection'),k=box.querySelector('select').value
  const input=box.querySelector('[name=phone]'),url=box.querySelector('[name=meeting]')
  if(!input.disabled&&(input.required||input.value.trim())){
   const phone=normalize(input.value)
   if(!/^\+[1-9]\d{7,14}$/.test(phone)){
    input.setCustomValidity(vi?'Kiểm tra số điện thoại và mã quốc gia.':'Check the phone number and country code.');input.reportValidity();return null
   }
   return {channel:k,phone}
  }
  if(url&&!url.disabled){
   if(!/^https:\/\//i.test(url.value)||!URL.canParse(url.value)||/\s/.test(url.value)){url.setCustomValidity(vi?'Nhập link HTTPS hợp lệ.':'Enter a valid HTTPS URL.');url.reportValidity();return null}
   return {channel:k,meeting:url.value.trim()}
  }
  return {channel:k}
 }
 document.addEventListener('input',e=>{if(e.target.matches('.connection input'))e.target.setCustomValidity('')})
 document.addEventListener('change',e=>{if(e.target.matches('.connection select'))sync(e.target.closest('.connection'))})
 return {fields,read,label,init:root=>root.querySelectorAll('.connection').forEach(sync)}
})()
