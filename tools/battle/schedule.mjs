// Задания на достижение входа. Это индекс будущих проб, не симуляция.
import {plans,flags} from './paths.mjs'
import {roots,stats} from './owners.mjs'
import assert from 'node:assert/strict'

const index=new Map(roots.map(r=>[r.ref,r]))
const rows=new Map(plans.map(r=>[r.key,r]))
const byMob=new Map(stats.map(s=>[s.id,s]))
const problems=[]
const stateFor=(t,owner,form)=>{
  const setup={...owner}
  if(form)setup.form=form
  if(t.routes?.length)setup.routes=t.routes.filter(r=>r.form===form).map(r=>[r.key,r.n])
  return setup
}
function routes(r) {
  const owner=r.owner,root=index.get(owner.ref)
  if(!root)return [owner]
  if(root.mode==='mob'){
    const row=root.routes.find(t=>t.mob===owner.mob&&r.origin.startsWith(t.path+'.'))
    assert(row,r.key)
    const choices=new Set(row.routes.map(t=>t.form))
    const possibleGear=byMob.get(owner.mob).gear?.flatMap((q,i)=>q.some(g=>g.for===root.ref.slice(6))?[i]:[])
    const actor=possibleGear?.length?{...owner,loadouts:possibleGear}:owner
    return [...choices].map(form=>stateFor(row,actor,form))
  }
  if(root.mode!=='spell')return root.routes
  // Все источники остаются в catalog. В основной выборке берём один класс и каждого
  // действительного владельца из бестиария. Не подменяем высокий круг героем.
  const classRoute=root.routes.find(t=>t.entry==='list')??root.routes.find(t=>t.entry==='grant')??root.routes.find(t=>t.cls)
  const viaCards=root.routes.filter(t=>t.mob).map(t=>({...t,via:'roster/'+t.mob+'/'+t.origin}))
  return [...(classRoute?[classRoute]:[]),...viaCards]
}
function trialMin(route,alt){
  const check=route.cls?'class:'+route.cls:undefined
  let min=route.min
  if(!route.mob)for(const t of alt.terms){
    if(t.if==='level'&&typeof t.min==='number'&&(!t.cls||t.cls===check))min=Math.max(min??1,t.min)
  }
  return min
}
const events=p=>!p.on?[]:Array.isArray(p.on)?p.on:[p.on]
function parents(r){
  const out=[]
  while(r.parent){out.unshift(r.parent);r=rows.get(r.parent)}
  return out
}
const flagged=new Set(flags.map(t=>t.key))
export const jobs=[]
for(const p of plans){
  const via=routes(p)
  if(!via.length){problems.push({key:p.key,reason:'noOwner'});continue}
  const path=parents(p)
  const inputs=p.inputs.length?p.inputs:[{alternatives:[{terms:[]}]}]
  const domain=index.get(p.owner.ref)?.use??(p.owner.mob?'fight':'state')
  for(const [i,owner] of via.entries()){
    const prerequisites=[...owner.via?[owner.via]:[],...path]
    for(const k of prerequisites)assert(rows.has(k),k)
    if(owner.form)assert(byMob.get(owner.mob).forms.includes(owner.form))
    for(const [j,input] of inputs.entries())for(const [k,alt] of input.alternatives.entries()){
      const trigger=events(p)[input.trigger]
      const key=p.key+'@'+[i,j,k].join('.')
      const minLevel=trialMin(owner,alt)
      if(minLevel>12)problems.push({key,reason:'highLevel'})
      jobs.push({key,plan:p.key,domain,owner,via:prerequisites.length?prerequisites:undefined,
        minLevel,input:p.inputs.length?j:undefined,alternative:p.inputs.length?k:undefined,
        event:trigger?.at,ownerCheck:!!owner.checkSheet||!!owner.choice||!!owner.selected||!!owner.form||!!owner.loadouts,
        needsCustom:flagged.has(p.key)||undefined})
    }
  }
}
// Текст и лист проверяются отдельно даже при пустом списке частей.
const viaParts=new Set(plans.map(x=>x.owner.ref))
export const withoutParts=roots.filter(t=>!viaParts.has(t.ref)).flatMap(t=>{
  if(!['sheet','text'].includes(t.use))problems.push({ref:t.ref,reason:'noPart'})
  return t.routes.map((owner,i)=>({key:t.ref+'@'+i,ref:t.ref,domain:t.use,owner}))
})
assert.equal(jobs.length,new Set(jobs.map(x=>x.key)).size)
assert.equal(withoutParts.length,new Set(withoutParts.map(x=>x.key)).size)
export {problems}
