// Only server-side code imports this file. Never return the binding object to a browser.
function clean(value,name){
 if(typeof value!=='string')return ''
 const s=value.trim().replace(new RegExp('^'+name+'\\s*=\\s*'),'')
 return s.replace(/^(['"])(.*)\1$/,'$2').trim()
}
export function bindings(env){
 const read=k=>clean(env[k],k)
 const url=read('SUPABASE_URL').replace(/\/+$/,'').toLowerCase()
 const key=read('SUPABASE_SECRET_KEY')
 const pub=read('SUPABASE_PUBLISHABLE_KEY')
 const owner=read('ADMIN_USER_ID').toLowerCase()
 const issues=[]
 if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url))issues.push('SUPABASE_URL')
 const legacy=/^eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(key)
 if(!legacy&&!/^sb_secret_[\w-]+$/.test(key))issues.push('SUPABASE_SECRET_KEY')
 const adminIssues=issues.slice()
 if(!/^sb_publishable_[\w-]+$/.test(pub))adminIssues.push('SUPABASE_PUBLISHABLE_KEY')
 if(!owner)adminIssues.push('ADMIN_USER_ID')
 const headers={apikey:key,'Content-Type':'application/json'}
 if(legacy)headers.Authorization='Bearer '+key
 return {url,pub,owner,headers,issues,adminIssues}
}

