import assert from 'node:assert/strict'
import {extract,discovery} from '../insights.mjs'
import fs from 'node:fs'
const form='<table><tr><td>11/13/2026</td><td>Molecular PharmaGroup LLC</td><td>3014413265</td><td><a href="/media/197442/download">483</a></td><td>New Jersey</td><td></td><td>Outsourcing Facility</td><td>12/22/2026</td><td></td></tr></table>'
const letter='<tr><td>12/22/2026</td><td>12/10/2026</td><td><a href="/inspections-compliance-enforcement-and-criminal-investigations/warning-letters/sss-company-738500-international">S.S.S. Company - International</a></td><td>CDER</td><td>CGMP</td></tr>'
assert.equal(extract(form,'483')[0].posted,'2026-12-22')
assert.equal(extract(letter,'Warning Letter')[0].date,'2026-12-10')
for(const bad of [form.replace('483','EIR'),form.replace('/media','https://example.org/media'),form.replace('12/22/2026',''),form.replace('11/13','02/31'),letter])assert.deepEqual(extract(bad,'483'),[])
const req=new Request('https://example.org/api/fda-index')
globalThis.fetch=async u=>new Response(u.includes('foia')?form:letter)
let r=await discovery(req)
assert.equal(r.headers.get('cache-control'),'public, max-age=21600')
assert.ok((await r.json()).feeds.every(f=>f.ok))
globalThis.fetch=async()=>{throw Error()}
r=await discovery(req)
assert.ok((await r.json()).feeds.every(f=>!f.ok))
assert.equal(r.headers.get('cache-control'),'public, max-age=600')
const data=JSON.parse(fs.readFileSync('dist/insights/records.js','utf8').split(' = ')[1].trim().replace(/;$/,''))
assert.equal(new Set(data.map(x=>x.id)).size,data.length)
for(const x of data)assert.ok(x.en&&x.vi&&x.url.startsWith('https://')&&!!x.ask===!!x.vn)
console.log('FDA fixtures, failure recovery and bilingual records passed')
