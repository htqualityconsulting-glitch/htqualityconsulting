import {checkMember} from './members.mjs'
import {database} from './operations.mjs'
import {bindings} from './bindings.mjs'
import {mailReady} from './mail.mjs'
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x)
const str=(x,n)=>typeof x==='string'&&x.trim().length>0&&x.length<=n&&!x.includes('\0')
const orderCols='id,email,product,amount,state,created_at,activated_at,completed,finished_at,title:snapshot->>title,category:snapshot->>category'
const notice=async(env,row,origin)=>{
 if(!mailReady(env))return
 const active=row.state==='active',ref=row.id.slice(0,8).toUpperCase()
 const subject='HTQC · '+ref+(active?' · Đã cấp quyền / Access granted':' · Đơn hàng mới / New order')
 const text=[subject,row.title,row.amount+' VND',active?'Vào Tủ sách để tải tài liệu hoặc học. / Open My library for access.':row.email,origin+(active?'/learn/?view=mine':'/admin/')].join('\n')
 const res=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'order-'+row.id+'-'+row.state},body:JSON.stringify({from:env.MAIL_FROM,to:[active?row.email:env.ADMIN_EMAIL],subject,text})})
 if(!res.ok)console.warn('Order email failed',res.status)
}
export async function commerce(req,env,ctx){
 const {url,pub,owner,adminIssues}=bindings(env),{origin}=new URL(req.url)
 const db=database(env),bad=(n=400)=>json({error:n},n)
 if(adminIssues.length)return bad(503)
 try{
 if(req.method==='GET'){
 const items=await db('ht_products?select=id,title,summary,category,price,visibility,revision&visibility=neq.draft&order=created_at.asc,id.asc')
 return json({items,url,pub})
 }
 if(req.method!=='POST'||req.headers.get('origin')!==origin||!req.headers.get('content-type')?.startsWith('application/json'))return bad(403)
 const authorization=req.headers.get('authorization')||''
 if(!authorization.startsWith('Bearer '))return bad(401)
 const auth=await fetch(url+'/auth/v1/user',{headers:{authorization,apikey:pub},redirect:'manual'})
 if(!auth.ok)return bad(401)
 const user=await auth.json()
 if(!uuid(user.id)||!user.email||!user.email_confirmed_at)return bad(403)
 const admin=user.id===owner
 if(!admin&&await checkMember(db,authorization,user.id)==='denied')return bad(401)
 const record=async area=>{if(!admin)await checkMember(db,authorization,user.id,area)}
 if(Number(req.headers.get('content-length'))>(admin?7500000:5000))return bad(413)
 const d=await req.json().catch(()=>null)
 if(!d||typeof d!=='object')return bad()
 const {action:a,id}=d
 async function download(asset){
 const [f]=await db('ht_assets?id=eq.'+asset)
 if(!f)return bad(404)
 return new Response(Uint8Array.from(atob(f.content),x=>x.charCodeAt(0)),{headers:{'Cache-Control':'private, no-store','Content-Type':'application/octet-stream','Content-Disposition':'attachment; filename="'+f.filename.replace(/[^a-zA-Z0-9_.-]/g,'_')+'"','X-Content-Type-Options':'nosniff'}})
 }
 const pay=async()=>(await db('ht_checkout?id=eq.1'))[0].instructions
 const notify=row=>ctx.waitUntil(notice(env,row,origin).catch(()=>console.warn('Order email unavailable')))
 if(a==='mine')return json({email:user.email,orders:await db('ht_orders?select='+orderCols+'&buyer=eq.'+user.id+'&order=created_at.desc'),instructions:await pay()})
 if(a==='purchase'&&uuid(id)&&Number.isInteger(d.rev)){
 const oid=await db('rpc/ht_purchase',{uid:user.id,addr:user.email,pid:id,rev:d.rev})
 if(!uuid(oid))return bad(409)
 const [row]=await db('ht_orders?select='+orderCols+'&id=eq.'+oid)
 if(row.state==='pending')notify(row)
 return json({id:oid})
 }
 if(['read','answer','cancel'].includes(a)&&uuid(id)){
 const path='ht_orders?id=eq.'+id+'&buyer=eq.'+user.id
 if(a==='cancel')return (await db(path+'&state=eq.pending',{state:'cancelled'},'PATCH')).length?json({ok:true}):bad(409)
 const [o]=await db(path+'&state=eq.active')
 if(!o)return bad(403)
 const p=o.snapshot
 if(p.category!=='Academy'){
 if(a!=='read')return bad()
 const file=await download(p.asset)
 if(file.ok)await record('download')
 return file
 }
 const i=d.index,lessons=p.lessons
 if(!Number.isInteger(i)||i<0||i>o.completed||i>=lessons.length)return bad(403)
 const {correct,...lesson}=lessons[i]
 if(a==='read')await record('lesson')
 if(a==='read')return json({lesson,titles:lessons.map(l=>l.title),completed:o.completed,finished:o.finished_at})
 if(i!==o.completed)return bad(409)
 if(d.choice!==correct)return json({pass:false})
 const patch={completed:i+1}
 if(i+1===lessons.length)patch.finished_at=new Date().toISOString()
 const updated=await db(path+'&state=eq.active&completed=eq.'+i,patch,'PATCH')
 return updated.length?json({pass:true}):bad(409)
 }
 if(!admin)return bad(403)
 if(a==='preview'&&uuid(id))return await download(id)
 if(a==='manager'){
 const offset=Number.isSafeInteger(d.offset)&&d.offset>=0?d.offset:0
 const orders=await db('ht_orders?select='+orderCols+'&order=created_at.desc,id.asc&limit=51&offset='+offset)
 return json({orders:orders.slice(0,50),more:orders.length>50,items:await db('ht_products?order=created_at.asc,id.asc'),instructions:await pay()})
 }
 if(a==='payment'&&typeof d.instructions==='string'&&d.instructions.length<=1500){
 await db('ht_checkout?id=eq.1',{instructions:d.instructions.trim()},'PATCH');return json({ok:true})
 }
 if(a==='decision'&&uuid(id)&&['active','cancelled','revoked'].includes(d.state)){
 const patch={state:d.state}
 if(d.state==='active')patch.activated_at=new Date().toISOString()
 const [row]=await db('ht_orders?id=eq.'+id+'&state=eq.'+(d.state==='revoked'?'active':'pending'),patch,'PATCH')
 if(!row)return bad(409)
 if(d.state==='active')notify({...row,title:row.snapshot.title})
 return json({ok:true})
 }
 if(a==='save'){
 if(!str(d.title,150)||!str(d.summary,1200)||!Number.isInteger(d.price)||d.price<0||d.price>2000000000||!['draft','live','preview'].includes(d.visibility)||!['SOP','CAPA','OOS','Excel','Academy'].includes(d.category))return bad()
 const row={title:d.title,summary:d.summary,category:d.category,price:d.price,visibility:d.visibility,lessons:[],asset:null}
 if(d.visibility==='live'&&d.price>0&&!await pay())return bad(422)
 if(d.category==='Academy'){
 if(!Array.isArray(d.lessons)||!d.lessons.length||d.lessons.length>60||d.lessons.some(l=>!str(l.title,180)||!str(l.body,20000)||!str(l.question,800)||!Array.isArray(l.options)||l.options.length!==3||!l.options.every(o=>str(o,300))||![0,1,2].includes(l.correct)||(l.video&&(!str(l.video,1000)||!/^https:\/\//i.test(l.video)||!URL.canParse(l.video)))))return bad()
 row.lessons=d.lessons
 }else if(d.file){
 if(!str(d.file.name,200)||!/\.(pdf|xlsx|docx|zip|pptx)$/i.test(d.file.name)||!str(d.file.data,7000000)||atob(d.file.data).length>5242880)return bad()
 row.asset=(await db('ht_assets',{filename:d.file.name,content:d.file.data}))[0].id
 }else if(uuid(d.asset))row.asset=d.asset
 else return bad()
 if(id&&(!uuid(id)||!Number.isInteger(d.rev)))return bad()
 if(id)row.revision=d.rev+1
 const result=await db('ht_products'+(id?'?id=eq.'+id+'&revision=eq.'+d.rev:''),row,id?'PATCH':'POST')
 return result.length?json({ok:true}):bad(409)
 }
 return bad()
 }catch(e){return bad(e.message==='CONFLICT'?409:502)}
}
