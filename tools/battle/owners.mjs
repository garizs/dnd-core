// Пути выдачи до проверки прав через Book. Вне Core нужны только сгенерированные данные листа.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { book, load, kit, ref as id, add } from "./core.mjs";
const { roster } = await load("skills/mobs/roster");
export const { itemRules } = await load("skills/items");
const itemSources = new Map(Object.values(itemRules).map(i => [i.skill, i]));
const { entries } = book;
const read=file=>JSON.parse(readFileSync(new URL('../../../'+file,import.meta.url)))
const data=name=>read('dnd-sheet/src/data/gen/'+name+'.json')
const toMap=rows=>new Map(rows.map(x=>[x.id,x]))
const records=read('dnd-core/tools/skills/records.json')
const modules=new Map(await Promise.all([...new Set(records.map(x=>x.file))].map(async f=>[f,await load('skills/'+f)])))
const bindings=new Map(records.map(r=>[modules.get(r.file)[r.name],r]))
assert.equal(bindings.size,records.length)
const index=new Set(entries)
for(const x of bindings.keys()) assert(index.has(x))
const feats=toMap(data('feats')),features=toMap(data('features')),classes=toMap(data('classes'))
const spells=toMap(data('spells')),traits=toMap(data('traits')),subclasses=data('subclasses')
const lineages=[...data('races'),...data('subraces')]
// Открытые списки берём у действующего справочника листа, без проверки ходов.
const {grantedChoices}=await load('featureOptions')
const grants=[...features.values()].filter(f=>f.level<=12).flatMap(f=>grantedChoices(f,{classes:Object.fromEntries(classes)}).map(g=>({f,g})))
const legendaryRoutes=new Map(), viaMagic=new Map(), viaAction=new Map()
export const stats=roster.map(({creature,stats:s,loadouts,forms})=>({
  id:creature.id, type:s.type.id, kinds:s.kinds?.map(x=>x.id), size:s.size.id, step:s.size.step,
  cr:s.cr, inorganic:s.inorganic, speeds:Object.keys(s.speeds), senses:Object.keys(s.senses),
  gear:loadouts?.map(pack=>pack.map(x=>({ref:x.item.id,for:x.use?.id,hands:x.hands}))),
  forms:forms?.map(x=>x.id)
}))
export const scenarios=[],roots=[],issues=[]
const part=(p,owner,origin)=>scenarios.push({p,owner,origin})
for(const card of roster){
  const mob=card.creature.id
  const actions=(key,rows,form)=>rows?.forEach((skill,n)=>add(viaAction,skill,{mob,key,n,form}))
  for(const field of ['actions','traits','reactions']) actions(field,card[field])
  if(card.legendaryResistance)actions('legendaryResistance',[card.legendaryResistance.skill])
  card.forms?.forEach(f=>{
    actions('actions',f.actions,f.id)
    actions('keepFeatures',f.keepFeatures,f.id)
    actions('ifAvailable',f.ifAvailable,f.id)
    f.multiattack?.forEach((p,i)=>part(p,{mob,form:f.id},'forms.multiattack.'+i))
    f.parts.forEach((p,i)=>part(p,{mob,form:f.id},'forms.parts.'+i))
    f.mods.forEach((mod,i)=>part(mod,{mob,form:f.id},'forms.mods.'+i))
  })
  card.guards.forEach((mod,i)=>part(mod,{mob},'guards.'+i))
  card.multiattack?.forEach((p,i)=>part(p,{mob},'multiattack.'+i))
  card.changeForm?.forEach((p,i)=>part(p,{mob},'changeForm.'+i))
  card.legendary?.parts.forEach((p,i)=>add(legendaryRoutes,p,{mob,key:'legendary',n:i}))
  card.spells?.forEach((m,i)=>m.parts.forEach((p,j)=>{
    const origin='spells.'+i+'.'+j
    part(p,{mob},origin)
    for(const step of p.do??[])if(step.do==='again'&&Array.isArray(step.what))
      for(const spell of step.what)if(spell.kind==='spell')add(viaMagic,spell,{mob,origin,level:step.level,slots:m.slots?.map(x=>x.id)})
  }))
}
const traitFor=t=>{
  const path=[]
  while(t){
    assert(!path.includes(t.id))
    path.unshift(t.id)
    t=traits.get(t.parent)
  }
  return lineages.filter(c=>c.traits.includes(path[0])).map(c=>({race:c.race??c.id,subrace:c.race?c.id:undefined,path}))
}
const compactRequirement=r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,typeof v==='string'?v.split('/').at(-1):v]))
const eligible=(cls,level,min=1)=>classes.get(cls)?.levels.filter(l=>l.level>=min&&l.level<=12&&
    (level===0?l.spell?.cantrips:l.spell?.slots.slice(level-1).some(n=>n>0))).map(x=>x.level)??[]
function owners(d,key){
  const src=d.from
  if(d.kind==='spell'){
    const spell=spells.get(key)
    const routes=[...(viaMagic.get(d)??[])]
    if(d.level<=6){
      for(const cls of spell.classes){
        const levels=eligible(cls,d.level)
        if(levels.length)routes.push({cls,min:levels[0],entry:'list'})
      }
      for(const s of subclasses)for(const grant of s.spells??[])if(grant.spell===spell.id&&grant.level<=12){
        routes.push({cls:s.class,sub:s.id,min:grant.level,entry:s.spellMode??'subclass',selected:grant.feature})
      }
      for(const {f,g} of grants){
        if(g.specific||g.book||g.ritualOnly||g.list&&!g.arcanum)continue
        if(g.list&&!spell.classes.includes(g.list))continue
        if(g.min<=d.level&&d.level<=g.max)routes.push({cls:f.class,sub:f.subclass??undefined,min:f.level,entry:'grant',choice:g.key,arcanum:g.arcanum})
      }
    }
    return routes
  }
  if(src.item) {
    const item = itemSources.get(d);
    assert.ok(item, d.id);
    return [{item:item.id, cls:item.scroll === undefined ? kit.fighter.id : kit.wizard.id}];
  }
  if(src.everyone)return [{everyone:true}]
  const local=key.split(':').at(-1)
  if(src.feat)return [{feat:src.feat===true?local:src.feat,requirements:feats.get(src.feat===true?local:src.feat).prereq.map(compactRequirement),checkSheet:true}]
  if(src.race)return traitFor(traits.get(local))
  const feature=features.get(local)
  return [{cls:(src.cls??src.sub.of).id,sub:src.sub?.id,min:src.level,selected:src.selected,parent:feature.parent??undefined,
    requirements:feature.prereq?.map(compactRequirement),checkSheet:src.selected}]
}
const pair=new Set()
for(const d of entries){
  const b=bindings.get(d)??{file:d.from?.item?'items':'heroes/common',key:d.id}
  const row={...b,ref:id(d),use:d.use,kind:d.kind,mode:d.variants?'mob':d.kind==='spell'?'spell':d.from.item?'item':d.from.everyone?'common':'hero'}
  assert(!pair.has(row.ref),row.ref)
  pair.add(row.ref)
  roots.push(row)
  if(d.variants){
    row.routes=[]
    d.variants.forEach((variant,i)=>variant.of.forEach(c=>{
      const routes=(viaAction.get(d)??[]).filter(x=>x.mob===c.id)
      for(const p of variant.parts)for(const r of legendaryRoutes.get(p)??[])if(r.mob===c.id){
        routes.push(r)
        r.linked=true
      }
      const path='variants.'+i
      const route={mob:c.id,routes,path}
      row.routes.push(route)
      if(!routes.length)issues.push({ref:id(d),mob:c.id,reason:'noDirectCardPath'})
      variant.parts.forEach((p,j)=>part(p,{ref:id(d),mob:c.id},path+'.parts.'+j))
    }))
  }else{
    row.routes=owners(d,b.key)
    if(!row.routes.length)issues.push({ref:id(d),reason:'noGrant'})
    if(d.kind==='spell'){row.level=d.level;row.classes=spells.get(b.key).classes}
    d.parts.forEach((p,i)=>part(p,{ref:id(d)},'parts.'+i))
    if(!d.parts.length&&d.use==='card')part({card:true,how:d.how??d.cast,cost:d.cost,concentration:d.concentration},{ref:id(d)},'card')
  }
}
for(const [p,list] of legendaryRoutes)for(const {mob,n,linked} of list)if(!linked)part(p,{mob},'legendary.'+n)
for(const state of [...Object.values(kit.conditions),kit.exhaustion])part(state,{state:id(state)},'state')
export {records,entries,kit,roster,bindings,classes,features,spells,traits,id,add};
