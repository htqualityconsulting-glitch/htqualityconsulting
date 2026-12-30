import {bindings} from './bindings.mjs'
import {database} from './operations.mjs'
const json=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'private, no-store'}})
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v)
// Only call after Supabase has verified this same bearer token with /user.
export async function checkMember(db,authorization,uid,section=''){
 let key
 try{let segment=authorization.slice(7).split('.')[1].replace(/-/g,'+').replace(/_/g,'/')
 key=JSON.parse(atob(segment.padEnd(Math.ceil(segment.length/4)*4,'='))).session_id}catch{return 'denied'}
 if(!uuid(key))return 'denied'
 const result=await db('rpc/ht_member_check',{uid,session_key:key,section})
 return ['fresh','valid'].includes(result)?result:'denied'
}
export async function members(req,env){
 const {url,pub,headers,owner,adminIssues}=bindings(env),origin=new URL(req.url).origin
 const fail=(status,code)=>json({code},status)
 if(adminIssues.length||!uuid(owner))return fail(503,'settings')
 if(req.method==='GET')return json({url,pub})
 if(req.method!=='POST'||req.headers.get('origin')!==origin||!req.headers.get('content-type')?.startsWith('application/json'))return fail(403,'origin')
 const authorization=req.headers.get('authorization')||''
 if(!authorization.startsWith('Bearer '))return fail(401,'session')
 if(Number(req.headers.get('content-length'))>4096)return fail(413,'size')
 const d=await req.json().catch(()=>null)
 if(!d||typeof d.action!=='string')return fail(400,'input')
 const db=database(env),auth=url+'/auth/v1'
 try{
 const r=await fetch(auth+'/user',{headers:{authorization,apikey:pub},redirect:'manual'})
 if(!r.ok)return fail(401,'session')
 const u=await r.json()
 if(!uuid(u.id)||!u.email_confirmed_at)return fail(401,'session')
 const isOwner=u.id===owner
 if(d.action==='visit'||d.action==='me'){
 const area=d.action==='visit'&&['member','store','academy','mine','home','library','findings'].includes(d.area)?d.area:''
 const ok=await checkMember(db,authorization,u.id,isOwner?'admin':area)
 if(ok==='denied')return fail(401,'session')
 return json(d.action==='me'?{email:u.email,name:String(u.user_metadata?.full_name||'').slice(0,100),joined:u.created_at,login:u.last_sign_in_at}:{ok:true})
 }
 if(!isOwner)return fail(403,'owner')
 const status=await checkMember(db,authorization,owner,'admin')
 if(status==='denied')return fail(401,'session')
 if(d.action==='report')return json(await db('rpc/ht_member_report',{owner_id:owner,days:[7,30,90].includes(d.days)?d.days:30,term:String(d.term||'').slice(0,100),skip_rows:Number.isSafeInteger(d.offset)?Math.min(1000000,Math.max(0,d.offset)):0}))
 if(status!=='fresh')return fail(403,'fresh')
 if(!['lock','unlock','password','reset'].includes(d.action)||!uuid(d.id)||d.id.toLowerCase()===owner)return fail(400,'input')
 if(d.action==='password'&&(typeof d.password!=='string'||d.password.length<12||new TextEncoder().encode(d.password).length>72))return fail(400,'password')
 const target=auth+'/admin/users/'+d.id
 const lookup=await fetch(target,{headers,redirect:'manual'})
 if(!lookup.ok)return fail(lookup.status===404?404:502,'lookup')
 const member=await lookup.json()
 if(member.id!==d.id||member.role!=='authenticated'||member.is_super_admin||!member.email||member.email!==d.email)return fail(409,'changed')
 if(['password','reset'].includes(d.action)&&(!member.email_confirmed_at||Date.parse(member.banned_until)>Date.now()))return fail(409,'inactive')
 const [log]=await db('ht_member_admin',{actor:owner,member:d.id,action:d.action})
 const reset=d.action==='reset'
 const res=await fetch(reset?auth+'/recover?redirect_to='+encodeURIComponent(origin+'/member/'):target,{
 method:reset?'POST':'PUT',redirect:'manual',headers:reset?{apikey:pub,'Content-Type':'application/json'}:headers,
 body:JSON.stringify(reset?{email:member.email}:d.action==='password'?{password:d.password}:{ban_duration:d.action==='lock'?'876000h':'none'})})
 try{await db('ht_member_admin?id=eq.'+log.id,{outcome:res.ok?'success':'failed'},'PATCH')}catch{return fail(502,'audit')}
 if(!res.ok)return fail(res.status===429?429:422,reset?'mail':'provider')
 return json({ok:true})
 }catch{return fail(503,'service')}
}
