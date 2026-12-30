const $=s=>document.querySelector(s),page=$('#content'),params=new URLSearchParams(location.search)
let vi=localStorage.htLang!=='en',view=params.get('view')||'store',filter='',catalog,orders=[],busy=false
const hash=new URLSearchParams(location.hash.slice(1))
if(hash.has('access_token'))sessionStorage.htBuyer=hash.get('access_token')
if(location.hash)history.replaceState(null,'',location.pathname+location.search)
const t=(v,e)=>vi?v:e
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const cash=x=>x?x.toLocaleString('vi-VN')+' ₫':t('Miễn phí','Free')
const btn=(act,label,cls='buy')=>'<button class="'+cls+'" data-action="'+act+'">'+esc(label)+'</button>'
const note=x=>{$('#notice').textContent=x}
const signed=()=>!!sessionStorage.htBuyer
async function api(data,binary=false){
 const r=await fetch('/api/commerce',{method:'POST',headers:{Authorization:'Bearer '+sessionStorage.htBuyer,'Content-Type':'application/json'},body:JSON.stringify(data)})
 if(r.status===401){delete sessionStorage.htBuyer;window.htMemberLabel?.();page.replaceChildren();chromeBar();login();throw Error(t('Vui lòng đăng nhập lại.','Please sign in again.'))}
 if(!r.ok)throw Error(r.status===409?t('Trạng thái đã thay đổi hoặc chưa có thông tin thanh toán. Hãy tải lại.','Status changed or payment is unavailable. Refresh and try again.'):t('Không truy cập được. Kiểm tra quyền hoặc tải lại.','Access unavailable. Check your order or reload.'))
 return binary?r:r.json()
}
function chromeBar(){
 $('#reg').textContent=t('Thư viện quy định ↗','Regulatory library ↗')
 $('#ins').textContent=t('Phát hiện thanh tra ↗','Inspection findings ↗')
 document.documentElement.lang=vi?'vi':'en'
 $('#language').textContent=vi?'EN':'VI'
 $('#account').textContent=signed()?t('Đăng xuất','Sign out'):t('Đăng nhập','Sign in')
 $('#sections').innerHTML=[['store',t('Tài liệu','Resources')],['academy','Henry Quality Academy'],['mine',t('Tủ sách & khóa học','My library')]].map(([k,v])=>btn(k,v,view===k?'current':'')).join('')
}
function login(){
 const d=$('#login')
 d.querySelector('h2').textContent=t('Tài khoản thành viên','Member account')
 $('#passwordLogin').textContent=t('Đăng nhập hoặc đăng ký','Sign in or register')
 d.querySelector('p').textContent=t('Hoặc nhận liên kết qua email. Lần đầu đăng nhập sẽ tạo tài khoản.','Or request a sign-in link by email. First use creates your account.')
 d.querySelector('.buy').textContent=t('Gửi liên kết','Send link')
 d.querySelector('[type=button]').textContent=t('Đóng','Close')
 d.querySelector('[role=status]').textContent=''
 if(!d.open)d.showModal()
}
$('#login [type=button]').onclick=()=>$('#login').close()
$('#login form').onsubmit=async e=>{
 e.preventDefault()
 const b=e.submitter,msg=$('#login [role=status]');b.disabled=true
 try{
 const redirect=location.origin+'/learn/?view=mine'
 const r=await fetch(catalog.url+'/auth/v1/otp?redirect_to='+encodeURIComponent(redirect),{method:'POST',headers:{apikey:catalog.pub,'Content-Type':'application/json'},body:JSON.stringify({email:$('#login input').value.trim(),create_user:true})})
 if(!r.ok)throw Error()
 msg.textContent=t('Kiểm tra hộp thư và mở liên kết để tiếp tục.','Check your email and open the sign-in link.')
 }catch{msg.textContent=t('Chưa gửi được. Kiểm tra email hoặc thử lại sau.','Could not send. Check your address or try later.')}
 finally{b.disabled=false}
}
$('#account').onclick=async()=>{
 if(!signed())return login()
 const auth=sessionStorage.htBuyer;delete sessionStorage.htBuyer;orders=[];window.htMemberLabel?.();page.replaceChildren();view='store';render()
 await fetch(catalog.url+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:catalog.pub,Authorization:'Bearer '+auth}}).catch(()=>{})
}
$('#language').onclick=()=>{vi=!vi;localStorage.htLang=vi?'vi':'en';render()}
function hero(title,desc){return '<div class="splash"><small>HT QUALITY CONSULTING</small><h1>'+esc(title)+'</h1><p>'+esc(desc)+'</p></div>'}
function listing(){
 const course=view==='academy'
 const list=catalog.items.filter(p=>(p.category==='Academy')===course&&(!filter||course||p.category===filter))
 page.innerHTML=hero(course?'Henry Quality Academy':t('Tài liệu QA & QC','QA & QC resources'),course?t('Học theo tình huống, trả lời câu hỏi và tiếp tục từ bài gần nhất.','Work through cases, check your understanding and resume your lessons.'):t('Chọn biểu mẫu phù hợp với công việc của nhóm. Xem mô tả và giá trước khi đặt.','Explore editable templates and workbooks for your team.'))+
 (course?'':'<div class="tools filters">'+['','SOP','CAPA','OOS','Excel'].map(k=>btn('filter:'+k,k||t('Tất cả','All'),filter===k?'current':'')).join('')+'</div>')+
 '<div class="shelves">'+list.map(p=>'<article class="product"><div class="cover c'+p.category+'"><strong>'+esc(p.category)+'</strong><span>HTQC</span></div><div class="inside"><h2>'+esc(p.title)+'</h2><p>'+esc(p.summary)+'</p><div class="tools">'+(p.visibility==='live'?'<b>'+cash(p.price)+'</b>'+btn('buy:'+p.id,course?t('Đăng ký','Enroll'):t('Đặt tài liệu','Get resource')):'<b>'+t('Sắp mở bán','Coming soon')+'</b>')+'</div></div></article>').join('')+'</div>'+(!list.length?t('Chưa có nội dung.','No items yet.'):'')
}
const code=o=>o.id.slice(0,8).toUpperCase()
async function library(){
 if(!signed()){page.innerHTML=hero(t('Tủ sách của tôi','My library'),t('Đăng nhập để xem đơn hàng và tiến độ học.','Sign in to see your orders and progress.'))+btn('login',t('Đăng nhập','Sign in'));return}
 const m=await api({action:'mine'});if(!signed()||view!=='mine')return
 orders=m.orders
 page.innerHTML=hero(t('Tủ sách của tôi','My library'),m.email)+'<div class="tools">'+btn('mine',t('Làm mới','Refresh'),'plain')+'</div>'+(!orders.length?t('Chưa có đơn hàng. Chọn Tài liệu hoặc Henry Quality Academy để bắt đầu.','No orders yet. Choose Resources or Henry Quality Academy to get started.'):'')+orders.map(o=>{
 const academy=o.category==='Academy'
 return '<article class="order"><small>'+esc(o.category)+' · #'+code(o)+' · '+cash(o.amount)+'</small><h2>'+esc(o.title)+'</h2>'+
 (o.state==='pending'?'<p>'+t('Chờ xác nhận thanh toán. Nội dung chuyển khoản','Awaiting payment verification. Transfer reference')+' <b>HTQC-'+code(o)+'</b></p><p class="instructions">'+esc(m.instructions)+'</p>'+btn('cancel:'+o.id,t('Hủy đơn chưa thanh toán','Cancel unpaid order'),'plain'):o.state==='active'?(academy?'<p>'+(o.finished_at?t('Đã hoàn thành','Completed'):t('Số bài đã hoàn thành','Lessons completed')+' · '+o.completed)+'</p>'+btn('study:'+o.id+':'+(o.finished_at?0:o.completed),o.finished_at?t('Ôn tập','Review'):t('Vào học','Study')):btn('download:'+o.id,t('Tải tài liệu','Download'))):o.state==='revoked'?t('Đã thu hồi quyền','Access revoked'):t('Đã hủy','Cancelled'))+'</article>'
 }).join('')
}
async function study(id,index){
 const r=await api({action:'read',id,index}),l=r.lesson
 if(!signed())return
 page.innerHTML='<div class="lesson"><div class="syllabus">'+btn('mine',t('← Tủ sách','← Library'),'plain')+'<h2>Henry Quality Academy</h2><progress value="'+r.completed+'" max="'+r.titles.length+'"></progress><p>'+r.completed+' / '+r.titles.length+'</p>'+r.titles.map((v,i)=>'<button '+(i>r.completed?'disabled':'')+' class="'+(i===index?'current':'')+'" data-action="study:'+id+':'+i+'">'+(i<r.completed?'✓ ':'')+(i+1)+'. '+esc(v)+'</button>').join('')+'</div><article class="reading"><h1>'+esc(l.title)+'</h1>'+(l.video?'<a class="plain" target="_blank" rel="noopener noreferrer" href="'+esc(l.video)+'">'+t('Xem video ↗','Watch video ↗')+'</a>':'')+'<p>'+esc(l.body)+'</p><h2>'+esc(l.question)+'</h2>'+l.options.map((v,i)=>btn('answer:'+id+':'+index+':'+i,v,'option')).join('')+'<div id="feedback" role="status"></div>'+(index<r.completed?(index+1<r.titles.length?btn('study:'+id+':'+(index+1),t('Bài tiếp theo','Next lesson')):btn('mine',t('Đã hoàn thành · Tủ sách','Completed · Library'))):'')+'</article></div>'
 window.scrollTo(0,0)
}
async function render(){
 note('');chromeBar()
 if(!catalog)return
 try{if(view==='mine')await library();else listing()}catch(e){note(e.message)}
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-action]');if(!b||busy)return
 const [a,id,i,c]=b.dataset.action.split(':')
 busy=true;b.disabled=true;note('')
 try{
 if(['store','academy','mine'].includes(a)){view=a;window.htVisit?.(a);filter='';history.replaceState(null,'','?view='+view);return await render()}
 if(a==='filter'){filter=id;return listing()}
 if(a==='login'||!signed())return login()
 if(a==='buy'){
 const p=catalog.items.find(x=>x.id===id)
 if(!confirm(p.title+' · '+cash(p.price)+'\n'+(p.price?t('Đặt đơn và xem hướng dẫn chuyển khoản? Henry sẽ xác nhận thủ công.','Place order and view transfer instructions? Henry will verify payment manually.'):t('Thêm vào tủ sách?','Add to library?'))))return
 await api({action:'purchase',id,rev:p.revision});view='mine';history.replaceState(null,'','?view=mine');await render();window.scrollTo(0,0)
 }
 if(a==='cancel'&&confirm(t('Chỉ hủy nếu chưa chuyển khoản. Tiếp tục?','Cancel only if unpaid. Continue?'))){await api({action:a,id});await render()}
 if(a==='download'){
 const r=await api({action:'read',id},true),link=document.createElement('a')
 link.download=r.headers.get('Content-Disposition').split('"')[1];link.href=URL.createObjectURL(await r.blob());link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
 }
 if(a==='study')await study(id,+i)
 if(a==='answer'){
 const o=orders.find(x=>x.id===id)
 if(+i<o.completed){$('#feedback').textContent=t('Bài này đã hoàn thành.','Lesson already completed.');return}
 const r=await api({action:'answer',id,index:+i,choice:+c})
 if(!r.pass){$('#feedback').textContent=t('Chưa đúng. Hãy xem lại tình huống và thử lại.','Review the case and try again.');return}
 o.completed++;await study(id,+i);$('#feedback').textContent=t('Chính xác. Đã lưu tiến độ.','Correct. Progress saved.')
 }
 }catch(err){note(err.message);window.scrollTo(0,0)}finally{busy=false;b.disabled=false}
})
;(async()=>{chromeBar();try{const r=await fetch('/api/commerce');if(!r.ok)throw Error();catalog=await r.json();await render()}catch{note(t('Chưa tải được danh mục. Vui lòng thử lại sau.','Catalog unavailable. Try again later.'))}})()
