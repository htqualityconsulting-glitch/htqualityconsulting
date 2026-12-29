// DAV articles have an -n<number>.html suffix. Category pages use -cn<number>.html.
const origin='https://dav.gov.vn'
export const sections=[
 ['davRecall','/canh-bao-va-thu-hoi-cn81.html','Cảnh báo và thu hồi'],
 ['davPolicy','/tin-chi-dao-dieu-hanh-cn2.html','Chỉ đạo điều hành'],
 ['davEnforcement','/thong-tin-xu-ly-vi-pham-cn5.html','Xử lý vi phạm'],
 ['davNews','/thong-bao-cn1.html','Thông báo'],
 ['davHome','/','Tin trên trang chủ']
]
function decode(s){
 return s.replace(/&#(x[0-9a-f]+|\d+);/gi,(_,v)=>{
 const n=v[0].toLowerCase()==='x'?parseInt(v.slice(1),16):Number(v)
 return n>0&&n<=0x10ffff?String.fromCodePoint(n):''
 }).replace(/&nbsp;/gi,' ').replace(/&quot;/gi,'"').replace(/&amp;/gi,'&').replace(/&apos;/gi,"'").replace(/&ndash;/gi,'–').replace(/\s+/g,' ').trim().normalize('NFC')
}
export function article(value){
 try{
 if(typeof value!=='string'||!value.trim()||value.length>1200)return null
 const u=new URL(value,origin)
 if(!['http:','https:'].includes(u.protocol)||!['dav.gov.vn','www.dav.gov.vn'].includes(u.hostname)||u.port||u.username||u.password)return null
 const path=encodeURI(decodeURI(u.pathname).normalize('NFC'))
 const m=path.match(/^\/[^/]+-n(\d{1,12})\.html$/i)
 if(!m)return null
 return {url:origin+path,id:m[1]}
 }catch{return null}
}
function attr(s,name){
 const m=s.match(new RegExp('(?:^|\\s)'+name+'\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))','i'))
 return m?decode(m[1]||m[2]||m[3]||''):''
}
export function collect(html,label){
 const items=new Map()
 const body=html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'').replace(/<!--[\s\S]*?-->/g,'')
 for(const m of body.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)){
 const target=article(attr(m[1],'href'))
 if(!target)continue
 const title=[attr(m[1],'title'),decode(m[2].replace(/<[^>]+>/g,' '))].sort((a,b)=>b.length-a.length)[0].slice(0,500)
 if(title.length<9||title.length<=(items.get(target.id)?.title.length||0))continue
 items.set(target.id,{url:target.url,title,topic:'DAV',kind:'Update',subject:label+' · DAV #'+target.id})
 }
 return [...items.values()].slice(0,30)
}
async function request(path){
 const res=await fetch(origin+path,{redirect:'manual',signal:AbortSignal.timeout(10000),headers:{Accept:'text/html','Accept-Language':'vi'}})
 if(!res.ok)throw Error('DAV HTTP '+res.status)
 const bytes=await res.arrayBuffer()
 if(bytes.byteLength>4000000)throw Error('DAV large page')
 return new TextDecoder().decode(bytes)
}
export async function scanDAV(){
 const feeds=await Promise.all(sections.map(async([code,path,label])=>{
 try{
 const rows=collect(await request(path),label)
 return {code,ok:rows.length>0,rows}
 }catch{return {code,ok:false,rows:[]}}
 }))
 const seen=new Map()
 for(const f of feeds)f.rows=f.rows.filter(row=>{
 const id=article(row.url).id,old=seen.get(id)
 if(old){if(row.title.length>old.title.length)old.title=row.title;return false}
 seen.set(id,row)
 return true
 })
 return feeds
}
export async function davText(url){
 const item=article(url)
 if(!item)throw Error('Invalid article')
 const html=await request(new URL(item.url).pathname)
 const main=html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1]||html.match(/<h1\b[\s\S]*?(?=<footer|<\/body>)/i)?.[0]
 if(!main)throw Error('Manual review required')
 const text=decode(main.replace(/<(script|style|nav)\b[^>]*>[\s\S]*?<\/\1>/gi,'').replace(/<[^>]*>/g,' '))
 if(text.length<160)throw Error('Manual review required')
 return text.slice(0,8500)
}
