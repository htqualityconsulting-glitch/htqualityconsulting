import {route} from '../operations.mjs'
import assert from 'node:assert/strict'
const id='f24c722a-8873-4bbc-835f-fba7e1bfa629'
const env={SUPABASE_URL:'https://test.supabase.co',SUPABASE_SECRET_KEY:'sb_secret_demo',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_demo',ADMIN_USER_ID:id}
const post=(p,d)=>route(new Request('https://example.org/api/'+p,{method:'POST',headers:{origin:'https://example.org',authorization:'Bearer test','content-type':'application/json'},body:JSON.stringify(d)}),env,{})
let last
globalThis.fetch=async(url,opts)=>{
 if(url.endsWith('/auth/v1/user'))return Response.json({id})
 if(url.includes('ht_slots?')){assert(url.includes('select=id,starts,channel&'));return Response.json([])}
 last=JSON.parse(opts.body)
 return Response.json(url.endsWith('ht_submit')?id:true)
}
const starts='2031-01-01T08:15:00Z'
const quote={client:'Sample',lang:'en',service:'1',message:'Test',email:'demo@example.org',consent:'on'}
for(const channel of ['phone','zalo','viber','whatsapp']){
 assert.equal((await post('inquiries',{...quote,channel,phone:'123'})).status,400)
 assert.equal((await post('inquiries',{...quote,channel,phone:'0912 345 678'})).status,201)
 assert.equal(last.payload.phone,'+84912345678')
 assert.equal((await post('manage',{action:'slot',starts,channel})).status,200)
 assert.equal(last.meeting,'')
 assert.equal((await post('manage',{action:'accept',id,starts,channel,phone:'+1 (202) 555-0123'})).status,200)
 assert.equal(last.num,'+12025550123')
}
assert.equal((await post('manage',{action:'slot',starts,channel:'choice'})).status,200)
assert.equal((await post('manage',{action:'slot',starts,channel:'video'})).status,400)
assert.equal((await post('manage',{action:'slot',starts,channel:'video',meeting:'https://example.org/call'})).status,200)
assert.equal((await route(new Request('https://example.org/api/slots'),env,{})).status,200)
console.log('Contact API tests passed')
