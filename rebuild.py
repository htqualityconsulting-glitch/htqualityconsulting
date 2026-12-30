from pathlib import Path
import json,base64
d=Path('dist');h=d/'insights'
records=json.loads((h/'records.js').read_text().split(' = ',1)[1].strip().rstrip(';'))
for page,title,desc in [('library','Regulatory library','Official Vietnam DAV, ISO, EU GMP, EAEU GMP, PIC/S and FDA links and selected updates for QA and QC teams.'),('findings','Inspection findings','FDA Form 483 observations, warning letters, original documents and HTQC self-audit questions.')]:
 html=f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} | HT Quality Consulting</title><meta name="description" content="{desc}"><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/insights/hub.css?v=130">
<script defer src="/insights/records.js?v=130"></script><script defer src="/insights/hub.js?v=130"></script><link rel="stylesheet" href="/type/type.css?v=130"><link rel="stylesheet" href="/member/link.css?v=140"><script defer src="/member/link.js?v=140"></script></head>
<body data-view="{page}"><header><div class="wrap"><a href="/"><img src="/HTQC.webp" alt="HT Quality Consulting"></a><nav id="nav"><a href="/library/">Regulatory library</a><a href="/findings/">Inspection findings</a></nav><a href="/member/" class="memberLink">Members</a><a id="academy" href="/learn/?view=academy">Academy ↗</a><button id="lang">VI</button></div></header>
<main class="wrap"><section id="hero"><h1>{title}</h1><p>{desc}</p></section>
<p id="notice"></p><div class="actions"><input type="search" id="search"><select id="group"></select><select id="order" aria-label="Sort"></select><button id="reset"></button><button id="print"></button></div>
<div id="tabs"></div><div class="row meta"><span id="count" aria-live="polite"></span><span id="help"></span></div><div id="grid">'''
 from html import escape
 for x in records:
  if bool(x['ask'])==(page=='findings'):html+=f'<article><small>{x["kind"]} · {x["group"]} {x["date"]}</small><h2>{escape(x["title"])}</h2><p>{escape(x["en"])}</p><a href="{escape(x["url"])}">Official source</a></article>'
 html+='''</div><section id="feed" hidden></section></main><footer class="wrap"><small>© HT Quality Consulting · Henry H. Truong</small><a href="/#booking" id="consult">Discuss a gap with Henry →</a></footer></body></html>'''
 (d/page/'index.html').write_text(html)
 if page=='library':
  link='https://htqualityconsulting.htqualityconsulting.workers.dev/'
  preview=html.replace('<link rel="stylesheet" href="/member/link.css?v=140"><script defer src="/member/link.js?v=140"></script>','').replace('href="/','href="'+link).replace('src="/HTQC.webp','src="data:image/webp;base64,'+base64.b64encode((d/'HTQC.webp').read_bytes()).decode()).replace('<body ','<body data-preview ').replace('<link rel="stylesheet" href="'+link+'insights/hub.css?v=130">','<style>'+(h/'hub.css').read_text()+'</style>')
  for name in ['records','hub']:preview=preview.replace(f'<script defer src="/insights/{name}.js?v=130"></script>','').replace('</body>','<script>'+(h/(name+'.js')).read_text()+'</script></body>')
  css=(d/'type/type.css').read_text()
  for font in (d/'type').glob('*.woff2'):
   css=css.replace('/type/'+font.name,'data:font/woff2;base64,'+base64.b64encode(font.read_bytes()).decode())
  preview=preview.replace('<link rel="stylesheet" href="'+link+'type/type.css?v=130">','<style>'+css+'</style>')
  Path('../HTQC-V14-Library.html').write_text(preview)
