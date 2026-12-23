import {bindings} from './bindings.mjs'
const reply=(status,data={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
const integer=(x,max)=>Number.isInteger(x)&&x>=1&&x<=max
export async function profile(request,env){
 const {url,pub,owner,headers,issues,adminIssues}=bindings(env)
 const {pathname,origin}=new URL(request.url)
 const admin=pathname==='/api/admin'
 const fields=admin?adminIssues:issues
 if(fields.length)return reply(503,{fields})
 if(!admin&&request.method!=='GET')return reply(405)
 if(admin&&request.method==='GET')return reply(200,{url,pub})
 let method='GET',body,filter='',stage='AUTH_NETWORK'
 const fail=(code)=>reply(502,{code,fields:[code]})
 try{
 if(admin){
 if(!['POST','PUT'].includes(request.method))return reply(405)
 if(request.headers.get('origin')!==origin)return reply(403)
 const authorization=request.headers.get('authorization')||''
 if(!authorization.startsWith('Bearer '))return reply(401)
 const user=await fetch(url+'/auth/v1/user',{headers:{apikey:pub,authorization},redirect:'manual'})
 if(!user.ok)return reply(401)
 if((await user.json()).id!==owner)return reply(403)
 if(request.method==='PUT'){
 if(Number(request.headers.get('content-length'))>1024)return reply(413)
 const d=await request.json().catch(()=>null)
 if(!d||!integer(d.years,99)||!integer(d.staff,999999)||!integer(d.sites,9999)||typeof d.plus!=='boolean'||!integer(d.revision,2147483646))return reply(400)
 method='PATCH';filter='&revision=eq.'+d.revision
 body=JSON.stringify({years:d.years,plus:d.plus,staff:d.staff,sites:d.sites,revision:d.revision+1})
 }}
 stage='PROFILE_NETWORK'
 const endpoint=url+'/rest/v1/ht_profile'
 const readUrl=endpoint+'?id=eq.1&select=years,plus,staff,sites,revision'+filter
 const send=(target,verb,payload,prefer)=>fetch(target,{
   method:verb,redirect:'manual',headers:{...headers,'Cache-Control':'no-cache',Prefer:prefer},
   ...(payload===undefined?{}:{body:payload})
 })
 const read=()=>send(readUrl,method,body,'return=representation')
 const dbError=async r=>{
   const problem=await r.json().catch(()=>null)
   const code=problem?.code
   if(r.status===401)return fail('SUPABASE_SECRET_KEY')
   if(r.status===403||code==='42501')return fail('PROFILE_PERMISSION')
   if(code==='PGRST205'||code==='42P01')return fail('PROFILE_TABLE')
   if(code==='42703'||code==='PGRST204')return fail('PROFILE_COLUMNS')
   if(r.status===404)return fail('PROFILE_DATA_API')
   return fail('PROFILE_HTTP_'+r.status)
 }
 let db=await read()
 if(!db.ok)return await dbError(db)
 stage='PROFILE_RESPONSE'
 let rows=await db.json()
 if(!Array.isArray(rows))return fail(stage)
 if(!rows.length&&method==='PATCH')return reply(409)
 // Only an authenticated owner may initialize an absent singleton.
 if(!rows.length&&admin){
   stage='PROFILE_INIT'
   const seed=await send(endpoint+'?on_conflict=id','POST',JSON.stringify({
     id:1,years:17,plus:true,staff:55,sites:3,revision:1
   }),'resolution=ignore-duplicates,return=minimal')
   if(!seed.ok)return await dbError(seed)
   db=await read()
   if(!db.ok)return await dbError(db)
   rows=await db.json()
 }
 if(!rows?.[0])return fail('PROFILE_ROW_MISSING')
 const {years,plus,staff,sites,revision}=rows[0]
 if(!integer(years,99)||!integer(staff,999999)||!integer(sites,9999)||typeof plus!=='boolean'||!integer(revision,2147483647))return fail('PROFILE_COLUMNS')
 return reply(200,{years,plus,staff,sites,revision})
 }catch{return fail(stage)}
}


