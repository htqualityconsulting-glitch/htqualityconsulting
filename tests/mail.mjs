import assert from 'node:assert/strict'
import {flush} from '../mail.mjs'
const env={ADMIN_EMAIL:'admin@example.org',MAIL_FROM:'notify@example.org',RESEND_API_KEY:'mock'}
const sent=[],states=[]
globalThis.fetch=async (url,options)=>{sent.push(JSON.parse(options.body));return Response.json({})}
const row={client:'Client',email:'client@example.org',language:'en',service:'CAPA',id:'example-id',ht_slots:{starts:new Date(Date.now()+3600000),state:'booked',meeting:'https://example.org/room'}}
async function run(event,recipient){
 await flush(env,async(path,patch)=>path==='rpc/ht_claim'?[{event,recipient,id:event,inquiry:row.id}]:path.startsWith('ht_inquiries')?[row]:states.push(patch.state))
}
await run('reminder1','admin')
assert.deepEqual(sent[0].to,[env.ADMIN_EMAIL])
assert(sent[0].text.includes(row.ht_slots.meeting))
await run('booked','client')
assert(sent[1].subject.includes('confirmed'))
row.ht_slots.state='cancelled'
await run('reminder1','admin')
assert.equal(states.at(-1),'skipped')
row.proposed_at=row.ht_slots.starts;row.ht_slots=null
await run('request','client')
assert(sent[2].subject.includes('pending approval'))
assert(!sent[2].text.includes('/room'))
console.log('Mock mail passed')
row.phone='+84912345678'
row.channel='zalo'
row.ht_slots={starts:row.proposed_at,state:'booked',channel:'zalo',meeting:''}
await run('booked','client')
assert(sent.at(-1).text.includes('Zalo')&&!sent.at(-1).text.includes(row.phone)&&!sent.at(-1).text.includes('Join:'))
await run('reminder1','admin')
assert(sent.at(-1).text.includes(row.phone))
row.ht_slots.meeting='+84987654321'
await run('booked','client')
assert(sent.at(-1).text.includes(row.ht_slots.meeting))
console.log('Contact email tests passed')
