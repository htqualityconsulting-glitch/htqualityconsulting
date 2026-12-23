const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
export async function onRequest({env,request:r}){
 const url=(env.SUPABASE_URL||'').trim().replace(/\/$/,'')
 const key=(env.SUPABASE_SECRET_KEY||'').trim()
 const ready=/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)&&key.startsWith('sb_secret_')
 if(r.method==='GET')return json({ready})
 const fail=code=>json({saved:false},code)
 if(r.method!=='POST')return fail(405)
 if(!ready)return fail(503)
 if(r.headers.get('origin')!==new URL(r.url).origin)return fail(403)
 if(r.headers.get('content-type')?.split(';')[0]!=='application/json')return fail(415)
 if(Number(r.headers.get('content-length'))>10000)return fail(413)
 let d
 try{let body=await r.text();if(body.length>10000)return fail(413);d=JSON.parse(body)}catch{return fail(400)}
 const valid=(v,n)=>typeof v==='string'&&v.trim().length&&v.length<=n&&!v.includes('\0')
 if(!d||d.website||d.consent!=='on'||!valid(d.client,90)||!valid(d.message,1200)||!valid(d.email,200)||!/^\S+@[^@\s]+\.[^@\s]+$/.test(d.email)||!['vi','en'].includes(d.lang)||typeof d.service!=='string'||!/^[0-5]$/.test(d.service))return fail(400)
 const row={client:d.client.trim(),email:d.email.trim(),message:d.message.trim(),language:d.lang,service:['CAPA','OOS/OOT','SOP','FMEA','Audit','Training'][d.service],consent:true}
 try{
 const result=await fetch(url+'/rest/v1/ht_inquiries',{method:'POST',headers:{apikey:key,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(row),redirect:'error'})
 return result.status===201?json({saved:true},201):fail(502)
 }catch{return fail(502)}
}
