const reply=(status,data={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
const integer=(x,max)=>Number.isInteger(x)&&x>=1&&x<=max
export async function profile(request,env){
 const url=(env.SUPABASE_URL||'').trim().replace(/\/$/,'')
 const key=(env.SUPABASE_SECRET_KEY||'').trim()
 const pub=(env.SUPABASE_PUBLISHABLE_KEY||'').trim()
 const owner=(env.ADMIN_USER_ID||'').trim().toLowerCase()
 const {pathname,origin}=new URL(request.url)
 const admin=pathname==='/api/admin'
 if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)||!key.startsWith('sb_secret_'))return reply(503)
 if(!admin&&request.method!=='GET')return reply(405)
 if(admin&&(!pub.startsWith('sb_publishable_')||!owner))return reply(503)
 if(admin&&request.method==='GET')return reply(200,{url,pub})
 let method='GET',body,filter=''
 try{
 if(admin){
 if(!['POST','PUT'].includes(request.method))return reply(405)
 if(request.headers.get('origin')!==origin)return reply(403)
 const authorization=request.headers.get('authorization')||''
 if(!authorization.startsWith('Bearer '))return reply(401)
 const user=await fetch(url+'/auth/v1/user',{headers:{apikey:pub,authorization},redirect:'error'})
 if(!user.ok)return reply(401)
 if((await user.json()).id!==owner)return reply(403)
 if(request.method==='PUT'){
 if(Number(request.headers.get('content-length'))>1024)return reply(413)
 const d=await request.json().catch(()=>null)
 if(!d||!integer(d.years,99)||!integer(d.staff,999999)||!integer(d.sites,9999)||typeof d.plus!=='boolean'||!integer(d.revision,2147483646))return reply(400)
 method='PATCH';filter='&revision=eq.'+d.revision
 body=JSON.stringify({years:d.years,plus:d.plus,staff:d.staff,sites:d.sites,revision:d.revision+1})
 }}
 const db=await fetch(url+'/rest/v1/ht_profile?id=eq.1&select=years,plus,staff,sites,revision'+filter,{method,body,headers:{apikey:key,'Content-Type':'application/json',Prefer:'return=representation'},redirect:'error',cache:'no-store'})
 if(!db.ok)return reply(502)
 const [row]=await db.json()
 return row?reply(200,row):reply(method==='PATCH'?409:502)
 }catch{return reply(502)}
}
