(()=>{
 const link=document.querySelector('.memberLink')
 const label=window.htMemberLabel=()=>{
 const vi=document.documentElement.lang==='vi',signed=!!sessionStorage.htBuyer
 link.textContent=signed?(vi?'Tài khoản':'Account'):(vi?'Thành viên':'Members')
 link.title=signed?(vi?'Tài khoản của tôi':'My account'):(vi?'Đăng nhập / Đăng ký':'Sign in / Register')
 }
 new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
 label()
 const visit=window.htVisit=async area=>{
 const key=sessionStorage.htBuyer
 if(!key)return
 try{
 const r=await fetch('/api/members',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify({action:'visit',area})})
 if(r.status===401&&key===sessionStorage.htBuyer){delete sessionStorage.htBuyer;label()}
 }catch{}
 }
 const path=location.pathname.split('/')[1],view=new URLSearchParams(location.search).get('view')
 visit(path==='learn'?(['academy','mine'].includes(view)?view:'store'):path||'home')
})()
