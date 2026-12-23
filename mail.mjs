export const mailReady=e=>Boolean(e.RESEND_API_KEY&&e.MAIL_FROM&&e.ADMIN_EMAIL)
export async function flush(env,db){
 if(!mailReady(env))return
 const jobs=await db('rpc/ht_claim',{})
 for(const j of jobs){
 const update=patch=>db('ht_outbox?id=eq.'+j.id+'&state=eq.sending',patch,'PATCH')
 let result='NETWORK'
 try{
 const [row]=await db('ht_inquiries?id=eq.'+j.inquiry+'&select=*,ht_slots(starts,state,meeting,channel)')
 const reminder=['reminder24','reminder1','soon'].includes(j.event)
 const left=Date.parse(row?.ht_slots?.starts)-Date.now()
 if(!row||(j.event==='request'&&row.ht_slots)||((reminder||j.event==='booked')&&(row.ht_slots?.state!=='booked'||!(left>0)))||(reminder&&(j.recipient!=='admin'||(j.event==='reminder24'&&left<=3600000)))){await update({state:'skipped'});continue}
 const admin=j.recipient==='admin',vi=admin||row.language==='vi',slot=row.ht_slots
 const t=(v,e)=>vi?v:e
 const mode=slot?.channel||row.channel||(slot?'video':'email')
 const label={phone:t('Điện thoại','Phone'),whatsapp:'WhatsApp',zalo:'Zalo',viber:'Viber',video:t('Họp trực tuyến','Video call'),email:'Email'}[mode]
 const host=slot?.meeting?.startsWith('+')
 const details=mode==='video'&&slot&&j.event!=='cancelled'?t('Link tham dự: ','Join: ')+slot.meeting:
  host&&j.event!=='cancelled'?label+' · '+t('Khách liên hệ Henry qua số ','Contact Henry at ')+slot.meeting:
  label+(row.phone?' · '+(admin?row.phone:'•••• '+row.phone.slice(-4)):'')
 const proposal=row.proposed_at&&!slot?new Date(row.proposed_at).toLocaleString(vi?'vi-VN':'en-GB',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'medium',timeStyle:'short'})+' (UTC+7)':''
 const subject=reminder?'Nhắc lịch tư vấn · '+row.service:proposal?t('Đề xuất lịch chờ duyệt','Consultation request pending approval'):j.event==='cancelled'?t('Đã hủy lịch tư vấn','Consultation cancelled'):slot?t('Xác nhận lịch tư vấn','Consultation confirmed'):admin?'Yêu cầu báo giá mới':t('Đã nhận yêu cầu báo giá','Quote request received')
 const when=slot?new Date(slot.starts).toLocaleString(vi?'vi-VN':'en-GB',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'medium',timeStyle:'short'}):''
 const text=[subject,'HT Quality Consulting · '+row.service,'#'+row.id.slice(0,8).toUpperCase(),'',
 admin?row.client+' · '+row.email:t('Xin chào,','Hello,'),
 slot?when+' (UTC+7) · '+t('30 phút','30 minutes'):'',
 proposal?t('Giờ đề xuất: ','Requested time: ')+proposal:'',
 j.event==='cancelled'?'':details,
 admin&&host&&row.phone?t('Số khách: ','Customer number: ')+row.phone:'',
 !admin&&row.phone&&!host&&j.event==='booked'?t('Henry sẽ liên hệ với bạn vào giờ đã hẹn.','Henry will contact you at the scheduled time.'):'',
 admin?'Xem chi tiết trong trang quản trị.':proposal?t('Lịch này chưa được xác nhận. Henry sẽ phản hồi qua email.','This time is pending approval. Henry will respond by email.'):j.event==='cancelled'?t('Lịch này đã hủy. Xin trả lời email nếu bạn cần chọn giờ khác.','This appointment has been cancelled. Reply to arrange another time.'):slot?t('Nếu cần đổi lịch, xin trả lời email này.','Please reply if you need to reschedule.'):t('Cảm ơn bạn. Henry sẽ phản hồi theo lựa chọn liên hệ của bạn.','Thank you. Henry will follow up using your preferred contact method.'),
 '', 'Henry H. Truong',env.ADMIN_EMAIL].join('\n')
 const res=await fetch('https://api.resend.com/emails',{method:'POST',redirect:'manual',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'ht-'+j.id},body:JSON.stringify({from:env.MAIL_FROM,to:[admin?env.ADMIN_EMAIL:row.email],reply_to:admin?row.email:env.ADMIN_EMAIL,subject:'HT Quality | '+subject,text})})
 if(res.ok){await update({state:'accepted',result:'OK'});continue}
 result='HTTP '+res.status
 }catch{}
 await update({state:j.attempts>=5?'failed':'waiting',result,due:new Date(Date.now()+300000*j.attempts).toISOString()})
 }
}
