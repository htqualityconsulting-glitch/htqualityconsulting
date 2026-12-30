import {members} from './members.mjs'
import {daily,watch} from './watch.mjs'
import {discovery} from './insights.mjs'
import {commerce} from './commerce.mjs'
import {profile} from './profile.mjs'
import {route,database} from './operations.mjs'
import {flush} from './mail.mjs'
export default {
 async fetch(request,env,ctx){
 const path=new URL(request.url).pathname
 if(path==='/api/members')return members(request,env)
 if(path==='/api/watch')return watch(request,env)
 if(path==='/api/fda-index')return discovery(request,ctx)
 if(path==='/api/commerce')return commerce(request,env,ctx)
 if(path==='/api/profile'||path==='/api/admin')return profile(request,env)
 if(path.startsWith('/api/'))return route(request,env,ctx)
 return env.ASSETS.fetch(request)
 },
 async scheduled(event,env,ctx){ctx.waitUntil(event.cron==='0 0 * * *'?daily(env):flush(env,database(env)))}
}
