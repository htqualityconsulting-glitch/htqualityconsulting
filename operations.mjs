import {bindings} from './bindings.mjs'
import {flush,mailReady} from './mail.mjs'
const json=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}})
const id=x=>typeof x==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(x)
const valid=(v,n)=>typeof v==='string'&&v.trim()&&v.length<=n&&!v.includes('\0')
const services=['CAPA','OOS/OOT','SOP','FMEA','Audit','Training']
const calls=['phone','whatsapp','zalo','viber']
function contact(d,mode){
 const channel=d.channel??(mode==='request'&&!d.slot?'email':'video')
 if(channel==='choice'&&mode==='slot')return {channel,meeting:''}
 if(channel==='email'&&mode==='request'&&!d.slot)return {channel}
 if(channel==='video'){
  if(mode==='request')return {channel}
  if(!valid(d.meeting,1000)||!/^https:\/\//i.test(d.meeting)||/\s/.test(d.meeting)||!URL.canParse(d.meeting))return null
  const u=new URL(d.meeting)
  return u.username||u.password?null:{channel,meeting:u.href}
 }
 if(!calls.includes(channel))return null
 if(mode==='slot'&&!d.phone)return {channel,meeting:''}
 if(typeof d.phone!=='string'||d.phone.length>40)return null
 const phone=d.phone.replace(/[\s().-]/g,'').replace(/^00/,'+').replace(/^0(?=[1-9])/,'+84')
 if(!/^\+[1-9]\d{7,14}$/.test(phone))return null
 return mode==='slot'?{channel,meeting:phone}:{channel,phone}
}
export function database(env){
 const {url,headers}=bindings(env)
 return async (path,body,method=body?'POST':'GET')=>{
 const res=await fetch(url+'/rest/v1/'+path,{method,headers:{...headers,Prefer:'return=representation','Cache-Control':'no-cache'},redirect:'manual',...(body?{body:JSON.stringify(body)}:{})})
 const data=await res.json().catch(()=>null)
 if(!res.ok)throw Error(data?.code==='23P01'||data?.message==='SLOT_TAKEN'||res.status===409?'CONFLICT':data?.message==='LIMIT_REACHED'?'LIMIT':'DATABASE')
 return data
 }
}
async function human(env,r,d){
 if(!env.TURNSTILE_SECRET&&!env.TURNSTILE_SITE_KEY)return true
 if(!env.TURNSTILE_SECRET||!env.TURNSTILE_SITE_KEY||!valid(d.challenge,2048))return false
 const res=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',redirect:'manual',body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:d.challenge})})
 const val=await res.json()
 return val.success===true&&val.hostname===new URL(r.url).hostname
}
export async function route(request,env,ctx){
 const {pathname:path,origin}=new URL(request.url)
 const {url,pub,owner,issues,adminIssues}=bindings(env)
 const db=database(env),bad=(status,error)=>json({error},status)
 const ready=!issues.length
 if(path==='/api/inquiries'&&request.method==='GET')return json({ready,siteKey:env.TURNSTILE_SITE_KEY||''})
 if(!ready)return bad(503,'CONFIG')
 const schedule=()=>{if(mailReady(env))ctx.waitUntil(flush(env,db).catch(()=>{}))}
 try{
 if(request.method==='GET'&&path==='/api/slots'){
 const from=new Date(Date.now()+900000).toISOString()
 return json(await db('ht_slots?select=id,starts,channel&state=eq.open&starts=gt.'+from+'&order=starts.asc&limit=100'))
 }
 if(request.method!=='POST')return bad(405,'METHOD')
 if(request.headers.get('origin')!==origin)return bad(403,'ORIGIN')
 if(!request.headers.get('content-type')?.startsWith('application/json'))return bad(415,'JSON')
 if(Number(request.headers.get('content-length'))>16000)return bad(413,'SIZE')
 const d=await request.json().catch(()=>null)
 if(!d||typeof d!=='object'||Array.isArray(d))return bad(400,'DATA')
 if(path==='/api/view'){
 if(request.headers.get('cf-verified-bot')!=='true')await db('rpc/ht_view',{})
 return json({ok:true})
 }
 if(path==='/api/inquiries'){
 if(d.website||d.consent!=='on'||!valid(d.client,90)||!valid(d.message,1200)||!valid(d.email,200)||!/^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(d.email)||!['vi','en'].includes(d.lang)||typeof d.service!=='string'||!/^[0-5]$/.test(d.service)||(d.slot!=null&&!id(d.slot)))return bad(400,'DATA')
 if(d.proposed!=null&&(d.slot||typeof d.proposed!=='string'||!(Date.parse(d.proposed)>Date.now())||Date.parse(d.proposed)%900000))return bad(400,'TIME')
 const pref=contact(d,'request')
 if(!pref)return bad(400,'CONTACT')
 if(!await human(env,request,d))return bad(403,'CHALLENGE')
 const ref=await db('rpc/ht_submit',{payload:{...pref,client:d.client.trim(),email:d.email,language:d.lang,service:services[d.service],message:d.message.trim(),slot:d.slot||null,proposed:d.proposed?new Date(d.proposed).toISOString():null}})
 if(!id(ref))throw Error()
 schedule()
 return json({saved:true,ref,mail:!!mailReady(env)},201)
 }
 if(path!=='/api/manage')return bad(404,'PATH')
 if(adminIssues.length)return bad(503,'CONFIG')
 const authorization=request.headers.get('authorization')||''
 if(!authorization.startsWith('Bearer '))return bad(401,'LOGIN')
 const auth=await fetch(url+'/auth/v1/user',{headers:{apikey:pub,authorization},redirect:'manual'})
 if(!auth.ok)return bad(401,'LOGIN')
 if((await auth.json()).id!==owner)return bad(403,'OWNER')
 if(d.action==='dashboard'){
 const since=new Date(Date.now()-367*86400000).toISOString().slice(0,10)
 const [views,slots,outbox,leads]=await Promise.all([
 db('ht_daily?day=gte.'+since+'&order=day.asc'),
 db('ht_slots?order=starts.desc&limit=1000'),
 db('ht_outbox?select=id,event,due,recipient,created_at,attempts,state,result,ht_inquiries(client,email)&order=created_at.desc&limit=300'),
 db('ht_inquiries?select=*,ht_slots(starts,state,meeting,channel)&order=created_at.desc,id.asc&limit=1000')])
 return json({views,slots,outbox,leads,mail:!!mailReady(env),shield:!!(env.TURNSTILE_SECRET&&env.TURNSTILE_SITE_KEY)})
 }
 if(d.action==='update'&&id(d.id)&&['new','contacted','quoted','closed'].includes(d.status)&&typeof d.notes==='string'&&d.notes.length<=2000){
 const rows=await db('ht_inquiries?id=eq.'+d.id,{status:d.status,notes:d.notes.trim()},'PATCH')
 return rows.length?json({ok:true}):bad(404,'NOT_FOUND')
 }
 if(d.action==='slot'||(d.action==='accept'&&id(d.id))){
 const start=Date.parse(d.starts),publishing=d.action==='slot'
 if(!(start>Date.now()+(publishing?900000:0))||start%900000)return bad(400,'TIME')
 const pref=contact(d,d.action)
 if(!pref)return bad(400,'CONTACT')
 const iso=new Date(start).toISOString()
 if(publishing&&pref.meeting?.startsWith('+')&&!mailReady(env))return bad(400,'MAIL')
 if(publishing)await db('ht_slots',{starts:iso,...pref})
 else{
 if(!await db('rpc/ht_confirm',{rid:d.id,requested:iso,link:pref.meeting||'',method:pref.channel,num:pref.phone||null}))return bad(409,'CONFLICT')
 schedule()
 }
 return json({ok:true})
 }
 if(d.action==='cancel'&&id(d.id)){
 if(!await db('rpc/ht_cancel',{sid:d.id}))return bad(409,'CONFLICT')
 schedule();return json({ok:true})
 }
 if(d.action==='retry'&&mailReady(env)){
 if(id(d.id))await db('ht_outbox?id=eq.'+d.id+'&state=eq.failed',{state:'waiting',attempts:0,due:new Date().toISOString()},'PATCH')
 await flush(env,db);return json({ok:true})
 }
 return bad(400,'DATA')
 }catch(e){return e.message==='CONFLICT'?bad(409,'CONFLICT'):e.message==='LIMIT'?bad(429,'LIMIT'):bad(502,'DATABASE')}
}
