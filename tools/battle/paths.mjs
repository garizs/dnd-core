import {scenarios,entries,add,stats,id} from './owners.mjs'

// Ссылки только по виду и id. Сценарий хранит путь, не текст книги.
const ref=x=>x?.kind==='skill'&&!x.use?'test:'+x.id:id(x)
const compact=(x,expand=false)=>{
  if(x===Infinity)return 'Infinity'
  if(Array.isArray(x))return x.map(v=>compact(v))
  if(!x||typeof x!=='object')return x
  if(x.kind&&x.id&&!expand)return ref(x)
  const out={}
  for(const [k,v] of Object.entries(x))if(!['text','name','description','desc','message','hint'].includes(k))out[k]=compact(v)
  return out
}
const list=x=>!x?[]:Array.isArray(x)?x:[x]
const card=new Map(entries.map(d=>[id(d),d]))
const role=v=>v?.kind==='role'?v.id:undefined
const partObject=x=>!!(x?.how?.kind&&x.name&&!x.kind)
const shapeKeys=['if','m','do','check','a','s','n','c','t']
const tags=new Map()
export const plans=[],flags=[],edges=[]
for(const k of shapeKeys)tags.set(k,new Map())
export {tags}
const mark=(kind,code,s,root)=>{
  if(!tags.has(kind))tags.set(kind,new Map())
  const table=tags.get(kind)
  if(!table.has(code))table.set(code,{paths:0,parts:new Set(),sources:new Set()})
  const entry=table.get(code)
  entry.paths++
  entry.parts.add(s.key)
  entry.sources.add(root)
}
export const nodes=new Map(), rows=new Map();
const parents=new Map(), rowIndex=rows, declared=new Map(), borrowed=[]
const refTarget=x=>x?.kind&&x.id&&['spell','skill','effect','zone','being','form','choice','pool','item','act','creature'].includes(x.kind)&&!(x.kind==='skill'&&!x.use)
const fieldOf=x=>shapeKeys.find(k=>typeof x[k]==='string'&&(k!=='n'||!x.do&&!x.c&&!x.m))
const keyFor=(owner,origin)=>[owner.ref??owner.state??'roster',owner.mob,owner.form,origin].filter(Boolean).join('/')
const save=(r)=>{
  if(rowIndex.has(r.key))throw new Error('Повтор пути '+r.key)
  plans.push(r)
  rowIndex.set(r.key,r)
}
function choice(exp){
  return {ref:ref(exp),from:exp.from.map(ref),spells:compact(exp.spells),inBook:compact(exp.inBook),count:compact(exp.count),kept:exp.kept,
    byDie:exp.byDie,who:role(exp.who),except:exp.except?.map(ref),direction:exp.direction}
}
function* allOf(terms,neg=false,at=0){
  if(at===terms.length){yield [];return}
  for(const h of clauses(terms[at],neg))for(const rest of allOf(terms,neg,at+1))yield h.concat(rest)
}
function* clauses(c,neg=false){
  if(c.if==='not'){yield* clauses(c.of,!neg);return}
  if(c.if==='all'||c.if==='any'){
    if((c.if==='all')!==neg)yield* allOf(c.of,neg)
    else for(const q of c.of)yield* clauses(q,neg)
  }else yield [{c,neg}]
}
function passesStatic(q,s){
  switch(q.if){
    case 'type': if(list(q.of).every(x=>x.kind==='type'))return list(q.of).some(x=>s.type===x.id);break
    case 'isOne':return list(q.of).some(x=>x.id===s.id)
    case 'kind':return list(q.of).some(x=>s.kinds?.includes(x.id))
    case 'inorganic':return !!s.inorganic
    case 'size':return s.step>=(q.min?.step??-Infinity)&&s.step<=(q.max?.step??Infinity)
  }
}
export const constraints = new WeakMap();
function variants(conditions,state,suffix){
  const out=[]
  for(const seq of allOf(conditions)){
    const byRole=new Map(), terms=[],negative=new Set(),positive=new Set(),conflicts=[]
    for(const {c,neg} of seq){
      const t=compact(c), key=JSON.stringify(t), r=role(c.who)
      terms.push(neg?{not:t}:t)
      if((neg?positive:negative).has(key))conflicts.push('opposite')
      ;(neg?negative:positive).add(key)
      if(r&&['type','isOne','kind','size','inorganic'].includes(c.if))add(byRole,r,{c,neg})
      if(c.if==='level'&&!neg&&typeof c.min==='number'&&c.min>12)conflicts.push('aboveHeroLimit')
    }
    const sample={}
    for(const [r,qs] of byRole){
      const candidates=stats.filter(s=>qs.every(({c,neg})=>{
        const pass=passesStatic(c,s)
        return pass===undefined||pass!==neg
      }))
      sample[r]={n:candidates.length,first:candidates.slice(0,3).map(x=>x.id)}
      if(!candidates.length&&!(r==='target'&&state.target?.a==='object'))conflicts.push('needsOtherActor:'+r)
    }
    if(conflicts.length)flags.push({key:state.key,suffix,branch:out.length,conflicts})
    const alternative={terms,sample:Object.keys(sample).length?sample:undefined}
    constraints.set(alternative,seq)
    out.push(alternative)
  }
  return out
}
function collectInput(x,r){
  if(x.card)return
  const events=list(x.on)
  const aims=x.at?.a==='either'?x.at.of:[x.at]
  for(const [i,on] of (events.length?events:[null]).entries())for(const [j,at] of aims.entries()){
    const terms=[...x.needs??[],...on?.if??[],...at?.if??[]]
    r.inputs.push({trigger:on?i:undefined,aim:x.at?.a==='either'?j:undefined,
      alternatives:variants(terms,r,'start.'+i+'.'+j)})
  }
}
function scanUnit(x,owner,origin,parent,container){
  const key=keyFor(owner,origin),root=owner.ref??owner.state??'mob:'+owner.mob
  const d=card.get(root)
  const unit={key,owner,origin,parent,container,kind:x.card?'card':x.m?'guard':x.kind==='effect'?'state':'part',
    how:x.how?.id??x.how?.kind,by:role(x.by),helpers:x.helpers,needs:compact(x.needs),on:compact(x.on),
    target:compact(x.at),check:compact(x.check),cost:compact(x.cost),choose:x.choose?.map(choice),
    inputs:[],points:[],tags:new Set(),linked:new Set(),roles:new Set()}
  nodes.set(key,x)
  save(unit)
  add(declared,x,key)
  if(parent)add(parents,parent,key)
  if(unit.kind==='part')collectInput(x,unit)
  if(unit.how)mark('how',unit.how,unit,root)
  const edge=(path,relation,what)=>{
    const row={key,path,relation,what}
    edges.push(row)
    unit.linked.add(relation+':'+what)
  }
  const tag=(kind,value)=>{
    mark(kind,value,unit,root)
    unit.tags.add(kind+':'+value)
  }
  const point=(path,event,params={})=>unit.points.push({path,event,...params})
  const branch=(path,event,choices)=>point(path,event,{choices})
  if(!parent&&d?.choose)for(const c of d.choose)edge('choose','grant',ref(c))
  if(!parent&&d?.act)edge('act','offers',ref(d.act))
  if(!parent&&d)edge('root','offers',ref(d))
  const trail=new Set()
  if(x.kind==='effect')edge('state','offers',ref(x))
  function inspect(v,path,relation,expose=false,context=container){
    if(!v||typeof v!=='object')return
    if(Array.isArray(v)){v.forEach((x,i)=>inspect(x,path+'.'+i,relation,expose,context));return}
    if(v.n==='named'){
      edge(path,relation==='tunes'?'tunes':'offers','named:'+v.id)
      if(relation==='tunes')return
    }
    if(v!==x&&partObject(v)){
      if(relation==='tunes'||relation==='orders'){
        borrowed.push({v,edge,path,relation})
        return
      }
      scanUnit(v,owner,origin+'.'+path,key,context)
      return
    }
    if(role(v))unit.roles.add(v.id)
    if(v.kind==='creature'&&v.custom)point(path,'custom',{what:ref(v)})
    if(refTarget(v)&&v!==x){
      edge(path,relation??'needs',ref(v))
      if(!expose)return
      context=ref(v)
    }
    if(trail.has(v)){point(path,'loop');return}
    trail.add(v)
    const kind=fieldOf(v)
    if(kind)tag(kind,v[kind])
    if(v.kind==='event'){
      tag('event',v.at)
      if(path!=='on'&&!path.startsWith('on.'))point(path,'event',{when:compact(v)})
    }
    if(v.kind==='choice'&&expose)point(path,'choice',{choice:choice(v)})
    if(v.kind==='effect'||v.kind==='zone'||v.kind==='form'||v.kind==='being'){
      point(path,'enter',{host:ref(v),needs:compact(v.needs),ends:compact(v.ends)})
    }
    if(v.kind==='pool'&&expose)point(path,'pool',{pool:ref(v),renew:v.renew,starts:compact(v.starts),max:compact(v.max),shared:v.sharedWith?.id})
    if(v.check&&typeof v.check==='object'){
      const save=v.check.check==='save'
      branch(path,'outcome',save?['fail','pass']:['pass','fail'])
    }
    if(v.if&&Array.isArray(v.if)&&v.if.length)point(path,'if',{alternatives:variants(v.if,unit,path)})
    if(v.do==='when'){
      branch(path,'when',['then','otherwise'])
      point(path,'otherwise',{alternatives:variants([{if:'not',of:{if:'all',of:v.if}}],unit,path+'.otherwise')})
    }
    if(v.do==='pick')branch(path,'pick',v.from.map(y=>ref(y.option)))
    if(v.do==='table')branch(path,'table',v.rows.map((y,i)=>({low:i?v.rows[i-1].to+1:1,high:y.to})))
    if(v.c==='either'||v.a==='either')branch(path,v.c?'price':'aim',v.of.map((_,i)=>i))
    if(v.n==='byLevel'||v.t==='bySlot')point(path,'threshold',{basis:v.n?'level':'slot',cls:v.cls?.id,steps:Object.keys(v.steps).map(Number)})
    if(v.n==='above')point(path,'threshold',{basis:'slot',base:v.base,per:v.per})
    if(v.kind==='fromBook'||v.kind==='form'&&v.from){
      const f=v.from??v
      const poss=stats.filter(s=>(!f.one||f.one.some(t=>t.id===s.id))&&(!f.types||f.types.some(t=>t.id===s.type))&&
        (!f.kinds||f.kinds.some(t=>s.kinds?.includes(t.id)))&&!f.notKinds?.some(t=>s.kinds?.includes(t.id))&&
        (typeof f.maxCr!=='number'||s.cr<=f.maxCr)&&(typeof f.minCr!=='number'||s.cr>=f.minCr)&&
        (!f.maxSize||s.step<=f.maxSize.step)&&(!f.noFly||!s.speeds.includes('fly'))&&(!f.noSwim||!s.speeds.includes('swim')))
      point(path,'creatures',{filter:compact(f),n:poss.length,first:poss.slice(0,4).map(x=>x.id)})
    }
    if(v.do==='again')for(const [i,target] of v.what.entries())if(!target.kind)point(path+'.what.'+i,'selector',{filter:compact(target)})
    if(v.do==='again'&&v.optional)branch(path,'optional',['take','decline'])
    if(v.do==='move'&&v.blocked)branch(path,'route',['pass','blocked'])
    if(v.do==='item')tag('item',v.how)
    if(v.m==='must')tag('must',v.do)
    if(v.do==='move')tag('move',v.how)
    if(v.check==='attack')tag('attack',v.mode)
    if(v.if==='spell')point(path,'selector',{filter:compact(v.is)})
    if(v.if==='say')point(path,'tableDecision')
    if(v.do==='apply'&&v.what.kind==='choice')for(const [n,e] of v.what.from.entries())inspect(e,path+'.what.from.'+n,'creates',true,context)
    if(v.do==='summon'&&v.what.kind==='choice')for(const [n,e] of v.what.from.entries())inspect(e,path+'.what.from.'+n,'summons',true,context)
    for(const [k,w] of Object.entries(v)){
      if(!w||typeof w!=='object')continue
      const creates=(k==='what'&&['apply','form','place','summon'].includes(v.do)&&w.kind!=='choice')||
        (v.kind==='effect'&&(k==='with'||k==='also'))||(v.kind==='zone'&&['onBreak','carries'].includes(k))||(v.m==='has'&&k==='what')
      const declares=k==='choose'
      const pool=(v.c==='spend'&&k==='from')||k==='limit'&&w.kind==='pool'
      const produces=k==='what'&&(v.do==='gain'||v.do==='item'&&v.how==='make')
      const edgeKind=creates?'creates':declares?'grant':produces?'produces':
        k==='what'&&v.do==='again'?'calls':k==='what'&&v.do==='order'?'orders':k==='what'&&v.m==='tune'?'tunes':
        k==='what'&&v.do==='end'?'ends':k==='what'&&v.kind==='event'?'after':
        v.if&&typeof v.if==='string'?'needs':v.c?'pays':v.kind==='choice'&&k==='from'?'option':'uses'
      inspect(w,path?path+'.'+k:k,edgeKind,creates||declares||pool,context)
    }
    trail.delete(v)
  }
  inspect(x,'',undefined,true)
  const fields=[...unit.tags],has=t=>fields.includes(t),g=[]
  if(has('do:gain')||has('do:lose')||has('do:tell')||has('do:learn')||has('do:damage')||has('do:heal')||has('do:kill'))g.push('1')
  if(has('do:apply')||has('do:end'))g.push('2')
  if(unit.how==='always'||fields.some(t=>t.startsWith('m:')))g.push('3')
  if(x.do?.length>1||x.orElse?.length||x.anyway?.length||['try','pick','table','when','each'].some(k=>has('do:'+k)))g.push('4')
  if(has('do:again')||has('do:spell')||has('c:either'))g.push('5')
  if(unit.how==='auto'||has('do:later'))g.push('6')
  if(parent||parents.has(key)||has('do:item'))g.push('7')
  if(list(x.on).some(t=>['hit','damageRolled','struck'].includes(t.at)&&t.by.id==='me'))g.push('8')
  if(unit.how==='react'||unit.how==='free'&&x.on||has('do:harm')||has('do:roll'))g.push('9')
  if(['do:place','do:shift','do:move','a:inside','a:area','a:around','m:aura','if:grapples'].some(has))g.push('10a')
  if(['do:summon','do:order','do:form','do:dismiss','m:control'].some(has))g.push('10b')
  unit.groups=d?.use==='card'?['V']:[...g]
  if(!unit.groups.length)unit.groups=['base']
  unit.tags=fields.sort()

  unit.roles=[...unit.roles].sort()
  return unit
}
for(const {p,owner,origin} of scenarios)scanUnit(p,owner,origin)
for(const {v,edge,path,relation} of borrowed){
  const targets=declared.get(v)
  if(!targets)throw new Error('Не найден владелец части '+path)
  for(const target of targets)edge(path,relation,'part:'+target)
}
for(const p of plans)p.linked=[...p.linked].sort()
export const prerequisites=Object.fromEntries(entries.filter(d=>!d.variants&&(d.choose?.length||d.components||d.cost||d.how)).map(d=>[ref(d),{
  choose:d.choose?.map(choice),components:d.components,material:compact(d.material),cost:compact(d.cost),cast:compact(d.cast??d.how),concentration:compact(d.concentration)
}]))
