import assert from 'node:assert/strict'
import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import {members} from '../members.mjs'
const owner=crypto.randomUUID(),uid=crypto.randomUUID(),sid=crypto.randomUUID(),adminSid=crypto.randomUUID()
const pg=new PGlite()
await pg.exec(`create role anon;create role authenticated;create role service_role bypassrls;
create schema auth;
create table auth.users(id uuid primary key, email text,raw_user_meta_data jsonb,role text default 'authenticated',is_super_admin boolean,deleted_at timestamptz,email_confirmed_at timestamptz default now(),created_at timestamptz default now(),last_sign_in_at timestamptz,banned_until timestamptz);
create table auth.sessions(id uuid,user_id uuid,created_at timestamptz default now(),not_after timestamptz);
insert into auth.users(id,email) values ('${uid}','member@example.org'),('${owner}','admin@example.org');
insert into auth.sessions(id,user_id) values ('${sid}','${uid}'),('${adminSid}','${owner}');`)
const sql=readFileSync('supabase/14-members.sql','utf8')
await pg.exec(sql);await pg.exec(sql)
await pg.exec('set role anon')
await assert.rejects(pg.query('select * from ht_member_activity'))
await pg.exec('set role authenticated')
await assert.rejects(pg.query("select ht_member_report(null,30,'',0)"))
await pg.exec('set role service_role')
const check=async(key=sid)=>(await pg.query("select ht_member_check($1,$2,'home') as s",[uid,key])).rows[0].s
assert.equal(await check(),'valid');await check()
assert.equal(await check(adminSid),'denied')
const report=async()=>(await pg.query("select ht_member_report($1,30,'',0) as x",[owner])).rows[0].x
const x=await report();assert.equal(x.total,1);assert.equal(x.logins,1);assert.equal(x.usage,2)
await pg.query("insert into ht_member_admin(actor,member,action,outcome) values($1,$2,'lock','success')",[owner,uid])
assert.equal(await check(),'denied')
await pg.close()
const env={ADMIN_USER_ID:owner,SUPABASE_URL:'https://test.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test',SUPABASE_SECRET_KEY:'sb_secret_test'}
let who=uid,state='fresh',changes=[],audit=[]
globalThis.fetch=async(url,o)=>{
 const b=JSON.parse(o.body||'{}')
 if(url.endsWith('/user'))return Response.json({id:who,email_confirmed_at:'ok'})
 if(url.includes('rpc/ht_member_check'))return Response.json(state)
 if(url.includes('ht_member_admin')){audit.push(b);return Response.json([{id:1}])}
 if(url.includes('admin/users/')&&!o.method)return Response.json({id:uid,email:'member@example.org',email_confirmed_at:'ok',role:'authenticated'})
 if(url.includes('admin/users/')||url.includes('/recover?')){changes.push(b);return Response.json({})}
 throw Error()
}
const post=(action,id=uid,origin='https://test.local')=>members(new Request('https://test.local/api/members',{method:'POST',headers:{origin,'Content-Type':'application/json',authorization:'Bearer test.'+btoa(JSON.stringify({session_id:sid}))+'.test'},body:JSON.stringify({action,id,email:'member@example.org',password:'sample placeholder'})}),env)
assert.equal((await post('report')).status,403)
assert.equal((await post('lock')).status,403)
who=owner
assert.equal((await post('lock',owner)).status,400)
assert.equal((await post('lock',uid,'https://other.local')).status,403)
state='valid'
assert.equal((await post('password')).status,403)
state='fresh'
for(const action of ['lock','unlock','reset','password'])assert.equal((await post(action)).status,200)
assert.equal(changes[1].ban_duration,'none')
assert.equal(changes[2].email,'member@example.org')
assert.ok(!JSON.stringify(audit).includes('sample placeholder'))
console.log('Members SQL, restricted access, session counts, lock, unlock, reset, password and audit checks passed')
