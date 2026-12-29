import {PGlite} from '@electric-sql/pglite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {daily,watch,topic} from '../watch.mjs'
const pg=new PGlite()
await pg.exec('create role anon;create role authenticated;create role service_role bypassrls;')
const sql=fs.readFileSync('supabase/10-watch.sql','utf8')
await pg.exec(sql);await pg.exec(sql)
await pg.exec('set role service_role')
const run=async batch=>(await pg.query('select public.ht_watch_scan($1::jsonb) as n',[JSON.stringify(batch)])).rows[0].n
const baseline={code:'eu',ok:true,snapshot:'a',rows:[{url:'https://example.org',title:'Annex',topic:'EU GMP',kind:'Update'}]}
assert.equal(await run([baseline]),0)
assert.equal(await run([{code:'eu',ok:false}]),0)
baseline.snapshot='a\nb'
assert.equal(await run([baseline]),1)
assert.equal(await run([baseline]),0)
assert.equal((await pg.query('select evidence from ht_watch')).rows[0].evidence,'b')
const f={code:'483',ok:true,rows:[{kind:'483',topic:'OOS',title:'Test',url:'https://www.fda.gov/media/123/download',posted:'2026-10-12',date:'2026-08-13'}]}
assert.equal(await run([f]),1)
assert.equal(await run([f]),0)
assert.equal(topic('corrective action'),'CAPA')
await pg.exec('set role anon')
await assert.rejects(pg.query('select * from ht_watch'))
await pg.close()
const origin='https://example.org',env={SUPABASE_URL:'https://test.supabase.co',SUPABASE_SECRET_KEY:'sb_secret_test',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test',ADMIN_USER_ID:'owner'}
const req=(body,auth=true)=>new Request(origin+'/api/watch',{method:'POST',headers:{Origin:origin,...auth?{Authorization:'Bearer mock'}:{}},body:JSON.stringify(body)})
let id='00000000-0000-0000-0000-000000000001',item={id,revised:'1',state:'pending',kind:'483',url:f.rows[0].url},user='guest'
globalThis.fetch=async(url,opts)=>{
 if(url.endsWith('/auth/v1/user'))return Response.json({id:user})
 if(opts.method==='PATCH'){Object.assign(item,JSON.parse(opts.body));return Response.json([item])}
 if(url.includes('state=eq.published'))return Response.json([])
 return Response.json([item])
}
assert.equal((await watch(req({},false),env)).status,401)
assert.equal((await watch(req({}),env)).status,403)
user='owner'
assert.equal((await watch(req({action:'addDAV',url:'https://wrong.example/news-n123.html',title:'External URL'}),env)).status,400)
assert.equal((await watch(req({action:'addDAV',url:'https://dav.gov.vn/news-n123.html',title:'Example record'}),env)).status,200)
let body={id,revised:'1',action:'published'}
assert.equal((await watch(req(body),env)).status,400)
assert.equal((await watch(req({...body,topic:'OOS',en:'Test',vi:'Thử',ask:'Check?',vn:'Đạt?'}),env)).status,200)
assert.equal(item.state,'published')
assert.equal((await watch(req(body),env)).status,409)
let digest=false,drafted=false
globalThis.fetch=async url=>{
 if(url.includes('api.openai.com'))return Response.json({output:[{content:[{type:'output_text',text:JSON.stringify({topic:'OOS',en:'Test',vi:'Thử',ask:'Check?',vn:'Đạt?'})}]}]})
 if(url.includes('api.resend.com')){digest=true;return Response.json({id:'test'})}
 return new Response('unavailable',{status:503})
}
await daily({...env,OPENAI_API_KEY:'mock',ADMIN_EMAIL:'test@example.org',RESEND_API_KEY:'mock',MAIL_FROM:'test@example.org'},async(path,b)=>{
 if(path.includes('scan'))assert.equal(b.batch.length,14)
 if(b?.ai==='draft')drafted=true
 return [item]
})
assert.ok(digest&&drafted)
console.log('V10 SQL, deduplication, roles, publication, mock AI and digest passed')
