const {JSDOM}=require('jsdom'),fs=require('fs'),assert=require('node:assert/strict')
const file=n=>fs.readFileSync(__dirname+'/../dist/'+n,'utf8')
const wait=()=>new Promise(r=>setImmediate(r))
let slot={id:'22222222-1111-3333-4444-555555555555',starts:'2030-01-01T08:00:00Z',state:'open',meeting:'https://example.com/test'}
let profile={staff:104,years:17,sites:3,revision:2,plus:true}
let user={id:slot.id,client:'Henry <img>',message:'<script>demo</script>',status:'new',created_at:slot.starts,email:'test@example.org',service:'SOP',notes:'ok',proposed_at:slot.starts}
const dashboard={leads:[user],views:[{day:'2026-12-22',views:8}],slots:[slot],outbox:[]}
function load(admin=false){
 const base=admin?'admin/':''
 const dom=new JSDOM(file(base+'index.html'),{runScripts:'outside-only',url:'https://demo.test/'+base})
 const w=dom.window
 w.document.querySelector('dialog')?.setAttribute('open','')
 w.HTMLDialogElement.prototype.showModal=()=>{}
 w.URL.createObjectURL=()=>'blob:test'
 w.fetch=async(url,opt={})=>{if(url==="/api/inquiries"&&opt.body)w.saved=JSON.parse(opt.body);
 w.confirm=()=>true;w.scrollTo=()=>{};const d=JSON.parse(opt.body||'{}')
 if(d.action==='slot')w.published=d;
 if(d.action==='accept'){assert.equal(d.phone,'+84912345678');assert.equal(d.channel,'whatsapp');slot.channel=d.channel;user.phone=d.phone;user.channel=d.channel;slot.state='booked';user.slot_id=slot.id;assert.equal(d.starts,slot.starts)}
 if(url==='/api/manage'&&d.action==='update'){user.notes=d.notes;user.status=d.status}
 return Response.json(url==='/api/slots'?[slot]:url==='/api/profile'?profile:url==='/api/admin'?opt.method==='GET'?{url:'https://example.supabase.co',pub:'x'}:profile:url.includes('/auth/v1/token')?{access_token:'demo'}:url==='/api/manage'?dashboard:opt.method==='POST'?{saved:true,ref:slot.id,mail:true}:{ready:true})
 }
 for(let js of ['contact.js',...admin?['admin/portal.js','admin/admin.js']:['booking.js','app.js']])new (require('vm').Script)(file(js),{filename:js}).runInContext(dom.getInternalVMContext())
 return w
}
;(async()=>{
 for(const admin of [false,true]){
 const w=load(admin),$=s=>w.document.querySelector(s)
 await wait()
 if(!admin){
 assert($('#bio').textContent.includes('104'));$('#lang').click();await wait()
 assert($('#bio').textContent.includes('104'));$('.timeList button').click()
 $('input[name=client]').value='Demo';$('input[name=email]').value='demo@example.org';$('textarea').value='Review';$('input[type=checkbox]').checked=true;$('form button').click();await wait()
 assert($('form a[download]'));console.log('booking UI passed')
 }else{
 $('#email').value='user@example.org';$('#password').value='demo';$('#enter').click();await wait();await wait()
 assert($('.bars'));assert.equal($('#page img'),null)
 $('[data-act=tab1]').click();$('details').open=true;$('textarea').value='update';$('details form[data-lead] select').value='quoted';$('details form[data-lead] button').click();await wait();await wait()
 assert.equal(user.notes,'update');assert.equal(user.status,'quoted')
 $('[data-act=tab2]').click();assert($('#slotform'))
 assert($('#slotform [name=meeting]').disabled)
 assert.equal($('#slotform select').value,'choice')
 $('#slotform [name=day]').value='2030-01-02'
 $('#slotform [name=time]').value='10:15'
 $('#slotform button').click();await wait();await wait();assert.equal(w.published.channel,'choice');assert(!w.published.meeting)
 $('#toggle').click();assert($('#slotform'))
 const method=$('[data-approve] select');method.value='whatsapp';method.dispatchEvent(new w.Event('change',{bubbles:true}))
 assert($('[data-approve] input[type=url]').disabled)
 $('[data-approve] input[type=tel]').value='0912345678';$('[data-approve] button').click();await wait();await wait()
 assert($('.month .busy'));assert($('.planner a[href^="https://wa.me/"]'));assert(!$('.proposal'));assert($('.planner').textContent.includes(user.client))
 $('[data-act="month:1"]').click();assert(!$('.month .busy'));$('[data-act="month:-1"]').click();assert($('.month .busy'))
 $('[data-act=tab3]').click();assert($('#page').textContent.includes('RESEND'))
 $('[data-act=tab4]').click();assert(!$('#edit').hidden)
 $('#exit').click();assert($('#console').hidden);console.log('dashboard tabs, escaping, update and logout passed')
 }
 }
})()
;(async()=>{
 const w=load(false),$=s=>w.document.querySelector(s)
 await wait()
 assert.equal($('#contact a[href^=mailto]').href,'mailto:htqualityconsulting@gmail.com')
 $('#zone').value='America/Los_Angeles';$('#zone').onchange()
 $('#otherTime').click()
 assert.equal($('#panel a').textContent,'htqualityconsulting@gmail.com')
 const channel=$('[name=channel]'),number=$('[name=phone]')
 for(const k of ['phone','whatsapp','viber','zalo']){
 channel.value=k;channel.dispatchEvent(new w.Event('change',{bubbles:true}))
 assert(number.required&&!number.disabled)
 }
 number.value='0912 345 678'
 assert.equal($('#prefZone').value,'America/Los_Angeles')
 const time=$('#prefTime'),date=$('#prefDate')
 for(const [d,n] of [['2030-03-10',92],['2030-11-03',100],['2030-12-25',96]]){
 date.value=d;date.onchange();assert.equal(time.options.length-1,n)
 }
 time.value='2030-12-25T18:00:00.000Z';time.onchange()
 console.log(time.selectedOptions[0].textContent,$('#converted').textContent)
 $('input[name=client]').value='Demo';$('input[name=email]').value='demo@example.org';$('input[type=checkbox]').checked=true;$('form button').click();await wait()
 assert(w.saved.message.includes('America/Los_Angeles'));assert(w.saved.message.includes('Dec 26'));assert(w.saved.message.includes('01:00'))
 assert.equal(w.saved.channel,'zalo');assert.equal(w.saved.phone,'+84912345678');assert.equal(w.saved.proposed,'2030-12-25T18:00:00.000Z')
 console.log('Preferred time sent correctly, DST tests passed')
})()
