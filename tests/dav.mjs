import {article,collect,scanDAV,davText} from '../dav.mjs'
import assert from 'node:assert/strict'
const slug='quyet-dinh-so-290qd-qld-ve-viec-cong-bo-danh-muc-thuoc-biet-duoc-goc-dot-2---nam-2026-n5322.html'
const url='https://dav.gov.vn/'+slug
assert.equal(article('/'+slug+'?x=1').url,url)
for(const path of ['https://fake.test/'+slug,'//dav.gov.vn.fake.test/'+slug,'https://abc@dav.gov.vn/'+slug,'/thong-bao-cn1.html','javascript:alert(1)'])assert.equal(article(path),null)
const html='<a href="/'+slug+'">Quyết định số 290...</a><a href="'+url+'" title="Quyết định số 290/QĐ-QLD về việc công bố Danh mục thuốc biệt dược gốc"><span>Danh mục</span></a>'
const items=collect(html,'Tin')
assert.equal(items.length,1);assert.match(items[0].title,/biệt dược gốc/)
globalThis.fetch=async u=>u.includes('cn81')?new Response('',{status:503}):new Response(html)
const feeds=await scanDAV()
assert.equal(feeds.length,5);assert.equal(feeds.filter(f=>f.ok).length,4);assert.equal(feeds.flatMap(x=>x.rows).length,1)
await assert.rejects(davText('https://example.com/'+slug))
console.log('DAV domain, duplicate, partial failure and title tests passed')
