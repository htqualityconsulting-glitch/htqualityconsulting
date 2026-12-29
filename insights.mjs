// Public FDA table discovery only. Do not treat table descriptions as reviewed summaries.
const fda='https://www.fda.gov'
export const sources={
 '483':fda+'/about-fda/office-inspections-and-investigations/oii-foia-electronic-reading-room',
 'Warning Letter':fda+'/inspections-compliance-enforcement-and-criminal-investigations/compliance-actions-and-activities/warning-letters'
}
function plain(s){
 return s.replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/gi,' ').replace(/&amp;/gi,'&').replace(/&#0?39;|&apos;/gi,"'").replace(/&quot;/g,'"').replace(/\s+/g,' ').trim()
}
function date(s){
 const m=s.match(/^(\d{1,2})\/(\d{1,2})\/(20\d\d)$/)
 if(!m)return ''
 const d=m[3]+'-'+m[1].padStart(2,'0')+'-'+m[2].padStart(2,'0')
 return Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)?d:''
}
export function extract(html,kind){
 const rows=[],form=kind==='483'
 for(const tr of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){
 const cells=Array.from(tr[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi),x=>x[1])
 const c=cells.map(plain)
 if(c.length<(form?8:5)||form&&!/^(?:form\s+)?(?:FDA\s+)?483$/i.test(c[3]))continue
 const link=cells[form?3:2].match(/href\s*=\s*["']([^"']+)["']/i)?.[1]
 if(!link)continue
 let u
 try{u=new URL(link.replace(/&amp;/g,'&'),fda)}catch{continue}
 if(u.origin!==fda||u.username||u.password||!(form?/^\/media\/\d+\/download\/?$/:/\/warning-letters\/[\w-]+\/?$/).test(u.pathname))continue
 const title=c[form?1:2],posted=date(c[form?7:0]),record=date(c[form?0:1])
 if(!title||!posted||!record)continue
 rows.push({kind,title:title.slice(0,180),date:record,posted,url:u.origin+u.pathname,subject:c[form?6:4].slice(0,180)})
 }
 return rows
}
export async function check(kind){
 try{
 const res=await fetch(sources[kind],{redirect:'manual',signal:AbortSignal.timeout(9000),headers:{Accept:'text/html'}})
 if(!res.ok)throw Error()
 const rows=extract(await res.text(),kind)
 return {kind,ok:rows.length>0,rows:rows.slice(0,30)}
 }catch{return {kind,ok:false,rows:[]}}
}
export async function discovery(req,ctx){
 if(req.method!=='GET')return new Response(null,{status:405})
 const cache=globalThis.caches?.default,key=new Request(new URL('/api/fda-index',req.url))
 const hit=await cache?.match(key)
 if(hit)return hit
 const feeds=await Promise.all(Object.keys(sources).map(check))
 const result=Response.json({checked:new Date().toISOString(),feeds},{headers:{'Cache-Control':'public, max-age='+(feeds.every(x=>x.ok)?21600:600)}})
 if(cache)ctx.waitUntil(cache.put(key,result.clone()))
 return result
}
