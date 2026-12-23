const {PGlite}=require('@electric-sql/pglite'),assert=require('node:assert/strict'),fs=require('fs')
;(async()=>{
 const db=new PGlite()
 await db.exec('create role anon;create role authenticated;create role service_role bypassrls;')
 for(const n of ['setup','02-profile','03-v4','04-calendar','04-calendar','05-06-contact','05-06-contact'])await db.exec(fs.readFileSync(__dirname+'/../supabase/'+n+'.sql','utf8'))
 const q=async(s,...args)=>(await db.query(s,args)).rows
 await db.exec('set role anon')
 await assert.rejects(q("select ht_accept(null,null,null)"))
 await db.exec('reset role;set role service_role')
 const start=Math.ceil(Date.now()/3600000)*3600000+48*3600000+900000
 const submit=async(proposed,slot)=>(await q('select ht_submit($1) id',JSON.stringify({email:'test@example.org',client:'Test',language:'en',service:'SOP',message:'test',proposed,slot})))[0].id
 const accept=async(id,t)=>(await q("select ht_accept($1,$2,'https://example.org/test') ok",id,new Date(t)))[0].ok
 const id=await submit(new Date(start))
 assert.equal(await accept(id,start+900000),false)
 assert(await accept(id,start))
 assert.equal(await accept(id,start),false)
 assert.equal(await accept(await submit(new Date(start+900000)),start+900000),false)
 const jobs=await q("select * from ht_outbox where state='waiting' and inquiry=$1 order by due",id)
 assert.equal(jobs.length,4)
 assert.equal(+jobs[2].due,start-86400000)
 assert.equal(+jobs[3].due,start-3600000)
 await q("select ht_cancel(slot_id) from ht_inquiries where id=$1",id)
 assert.equal((await q("select * from ht_outbox where event like 'reminder%' and state='waiting'")).length,0)
 const [slot]=await q("insert into ht_slots(starts,meeting) values($1,'https://example.org/test') returning id",new Date(start+900000))
 await submit(null,slot.id)
 assert.equal((await q("select * from ht_outbox where event like 'reminder%' and state='waiting'")).length,2)
 console.log('Calendar SQL tests passed')
 const phone='+84912345678'
 for(const [i,channel] of ['zalo','phone','whatsapp','viber'].entries()){
 const date=new Date(start+(i+1)*7200000)
 const payload={client:'Test',email:channel+'@example.org',message:'Sample',language:'vi',service:'SOP',phone,channel,proposed:date}
 const [proposal]=await q("select ht_submit($1) id",JSON.stringify(payload))
 assert((await q("select ht_confirm($1,$2,'',$3,$4) ok",proposal.id,date,channel,phone))[0].ok)
 const [r]=await q("select s.channel,s.meeting,i.phone from ht_inquiries i join ht_slots s on i.slot_id=s.id where i.id=$1",proposal.id)
 assert.deepEqual(r,{channel,meeting:'',phone})
 const [open]=await q("insert into ht_slots(starts,meeting,channel) values($1,'',$2) returning id",new Date(+date+3600000),i===0?'choice':channel)
 const book={...payload,slot:open.id,proposed:null}
 await assert.rejects(q("select ht_submit($1)",JSON.stringify({...book,channel:'video'})))
 await q("select ht_submit($1)",JSON.stringify(book))
 assert.equal((await q("select channel from ht_slots where id=$1",open.id))[0].channel,channel)
 }
 console.log('Channel booking and approval tests passed')
 await db.close()
})().catch(e=>{console.error(e.message,e.position);process.exit(1)})
