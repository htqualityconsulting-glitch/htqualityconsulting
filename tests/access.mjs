import {commerce} from '../commerce.mjs'
import assert from 'node:assert/strict'
const id=crypto.randomUUID(),buyer=crypto.randomUUID()
const env={SUPABASE_URL:'https://test.supabase.co',SUPABASE_SECRET_KEY:'sb_secret_test',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test',ADMIN_USER_ID:crypto.randomUUID()}
const order={completed:0,snapshot:{category:'Academy',lessons:[{title:'Case',correct:1},{title:'Case II',correct:0}]}}
let allowed=false
globalThis.fetch=async(url,opt)=>{
 if(url.includes('/rpc/ht_member_check'))return Response.json('valid')
 if(url.includes('/auth/'))return Response.json({id:buyer,email:'test@example.org',email_confirmed_at:'2026-01-01'})
 if(url.includes('/ht_orders?')){
 assert(url.includes('buyer=eq.'+buyer)&&url.includes('state=eq.active'))
 if(opt.method==='PATCH')Object.assign(order,JSON.parse(opt.body))
 return Response.json(allowed?[order]:[])
 }
 if(url.includes('/ht_assets?'))return Response.json([{content:btoa('file'),filename:'demo.pdf'}])
 throw Error()
}
const post=(action,index=0,choice=0)=>commerce(new Request('https://test.local/api/commerce',{method:'POST',headers:{origin:'https://test.local',authorization:'Bearer test.'+btoa(JSON.stringify({session_id:crypto.randomUUID()}))+'.test','content-type':'application/json'},body:JSON.stringify({action,index,choice,id})}),env,{})
for(const a of ['manager','save','decision','preview','read'])assert.equal((await post(a)).status,403)
allowed=true
assert.equal((await post('read',1)).status,403)
assert(!('correct' in (await (await post('read')).json()).lesson))
assert.equal((await (await post('answer',0,0)).json()).pass,false)
assert.equal((await (await post('answer',0,1)).json()).pass,true)
assert.equal((await post('read',1)).status,200)
assert.equal((await post('answer',1,0)).status,200)
assert(order.finished_at)
order.snapshot={category:'SOP',asset:id}
assert.equal(await (await post('read')).text(),'file')
allowed=false
assert.equal((await post('read')).status,403)
console.log('Access tests passed')
