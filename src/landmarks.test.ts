import { describe, expect, it } from 'vitest'
import { Box3,Vector3 } from 'three'
import { type Building,layout } from './layout'
import { drawLandmarks,landmarks,updateHistory } from './landmarks'
import { matchesLandmark,searchText } from './landmarks/catalog'
import { monumentGeometry } from './monuments'
import { unpackSnapshot } from './data'
import snapshot from './snapshots/ui.json'

const {files}=unpackSnapshot(snapshot)
const opening=drawLandmarks([],()=>.37)
const originals=layout(files,undefined,opening)
const specials=(city:typeof originals)=>city.buildings.filter(b=>b.monument)

describe('landmark planning',()=>{
  it('assigns distinct real files repeatably and keeps every plot disjoint',()=>{
    const icons=specials(originals)
    expect(icons.length).toBe(6)
    expect(new Set(icons.map(b=>b.monument!.id)).size).toBe(icons.length)
    expect(specials(layout(files,undefined,opening))).toEqual(icons)
    expect(originals.buildings.map(b=>b.path).sort()).toEqual(files.map(b=>b.path).sort())
    for(const b of icons){
      expect(files.some(f=>f.path===b.path&&f.size===b.size)).toBe(true)
      const other=originals.buildings.find(a=>a!==b&&Math.abs(a.x-b.x)<(a.w+b.w)/2&&Math.abs(a.z-b.z)<(a.d+b.d)/2)
      expect(other).toBeUndefined()
    }
  })

  it('changes the collection without moving file centers or rebuilding other neighborhoods',()=>{
    const other=layout(files,undefined,opening,1)
    const positions=(plan:typeof originals)=>plan.buildings.map(b=>[b.path,b.x,b.z])
    expect(positions(other)).toEqual(positions(originals))
    expect(other.buildings.filter(b=>!b.monument)).toEqual(originals.buildings.filter(b=>!b.monument))
    const selected=specials(originals)
    expect(specials(other).every((b,i)=>b.monument!.id!==selected[i].monument!.id)).toBe(true)
  })

  it('makes all models available on a single-file repository',()=>{
    const single=[{path:'README.md',size:654}]
    const ids=landmarks.map((_,i)=>{
      const city=layout(single,undefined,opening,i)
      const [building]=city.buildings
      expect(building.h).toBeGreaterThan(city.side*.24)
      expect(building.h).toBeLessThan(city.side*.56)
      return building.monument?.id
    })
    expect(new Set(ids).size).toBe(landmarks.length)
    const first=layout(single,undefined,opening).buildings[0].monument!
    const next=drawLandmarks([first.id],()=>.37)
    expect(layout(single,undefined,next).buildings[0].monument).not.toEqual(first)
    expect(layout([],undefined,opening).buildings).toEqual([])
  })

  it('draws a different set at opening, even if the random source repeats',()=>{
    const before=specials(originals)
    const previous=before.map(b=>b.monument!.id)
    const next=drawLandmarks(previous,()=>.37)
    const after=specials(layout(files,undefined,next))
    expect(after.filter(b=>!previous.includes(b.monument!.id))).toHaveLength(6)
    expect(after.map(b=>[b.path,b.x,b.z])).toEqual(before.map(b=>[b.path,b.x,b.z]))
    expect(after.filter(b=>b.monument!.aspect<2)).toHaveLength(2)
    expect(after.some(b=>b.h>originals.side*.14)).toBe(true)
  })

  it('keeps the full catalog available with a new random order each visit',()=>{
    const sequences=new Set<string>()
    for(let i=0;i<12;i++){
      const order=drawLandmarks([],()=>i/12)
      expect(new Set(order)).toEqual(new Set(landmarks))
      sequences.add(order.map(m=>m.id).join(','))
    }
    expect(sequences.size).toBe(12)
  })

  it('opens dense neighborhoods with a tower and keeps every model in the rotation',()=>{
    const dense=Array.from({length:90},(_,i)=>({path:'lib/module-'+i+'.ts',size:i*256}))
    const deck=[...landmarks].reverse()
    const designs=landmarks.map((_,round)=>specials(layout(dense,undefined,deck,round))[0].monument!)
    expect(designs[0].aspect).toBeGreaterThan(2)
    expect(new Set(designs)).toEqual(new Set(landmarks))
  })
})

describe('landmark geometry',()=>{
  it('keeps every custom silhouette inside its parcel with a pickable triangle range',()=>{
    const buildings:Building[]=landmarks.map((monument,i)=>({
      path:'symbol-'+i,size:i+1,x:i*3,z:0,w:1,d:1,h:monument.aspect,
      district:'symbols',monument,landmark:false,signature:.42,
    }))
    const {geometry,ranges}=monumentGeometry(buildings)
    const point=new Vector3()
    let cursor=0
    for(const [i,building] of buildings.entries()){
      const bounds=new Box3()
      const name=building.monument!.name
      expect(ranges[i],name).toBeGreaterThan(cursor+100)
      for(let j=cursor*3;j<ranges[i]*3;j++){
        const vertex=geometry.index!.getX(j)
        bounds.expandByPoint(point.fromBufferAttribute(geometry.attributes.position,vertex))
      }
      expect(bounds.min.x,name).toBeGreaterThanOrEqual(building.x-.5001)
      expect(bounds.max.x,name).toBeLessThanOrEqual(building.x+.5001)
      expect(bounds.min.z,name).toBeGreaterThanOrEqual(-.5001)
      expect(bounds.max.z,name).toBeLessThanOrEqual(.5001)
      expect(bounds.min.y,name).toBeGreaterThanOrEqual(-.001)
      expect(bounds.max.y/building.h,name).toBeGreaterThan(.945)
      expect(bounds.max.y/building.h,name).toBeLessThan(1.015)
      cursor=ranges[i]
    }
    expect(cursor*3).toBe(geometry.index!.count)
    geometry.dispose()
  })
})

describe('world catalog',()=>{
  const originalNames=[
    ['eiffel','Eiffel Tower','Paris'],
    ['petronas','Petronas Twin Towers','Kuala Lumpur'],
    ['pearl','Oriental Pearl Tower','Shanghai'],
    ['clock','Big Ben','London'],
    ['taipei','Taipei 101','Taipei'],
    ['needle','Space Needle','Seattle'],
    ['khalifa','Burj Khalifa','Dubai'],
    ['empire','Empire State Building','New York'],
    ['pisa','Leaning Tower of Pisa','Pisa'],
    ['opera','Sydney Opera House','Sydney'],
    ['taj','Taj Mahal','Agra'],
    ['giza','Great Pyramid of Giza','Giza'],
  ]
  it('retains every original identity and adds exactly 50 different sites',()=>{
    expect(landmarks).toHaveLength(62)
    expect(landmarks.slice(0,12).map(m=>[m.id,m.name,m.city])).toEqual(originalNames)
    expect(landmarks.slice(12)).toHaveLength(50)
    expect(new Set(landmarks.map(m=>m.id)).size).toBe(62)
    expect(new Set(landmarks.map(m=>m.coordinates.join(','))).size).toBe(62)
    expect(new Set(landmarks.slice(12).map(m=>m.continent)).size).toBe(6)
    const aliases=new Map<string,string>()
    for(const m of landmarks){
      expect(m.id).toMatch(/^[a-z]+$/)
      expect(m.coordinates.every(Number.isFinite)).toBe(true)
      expect(Math.abs(m.coordinates[0])).toBeLessThan(90)
      expect(Math.abs(m.coordinates[1])).toBeLessThan(180)
      for(const word of [m.name,...m.aliases]){
        const key=searchText(word).replaceAll(' ','')
        expect(aliases.get(key)??m.id,word).toBe(m.id)
        aliases.set(key,m.id)
        expect(matchesLandmark(m,word)).toBe(true)
      }
    }
  })

  it('finds alternate names, accents, cities and countries without losing the original names',()=>{
    for(const [id,query] of [['clock','Elizabeth Tower'],['gherkin','30 St Mary Axe'],['sagrada','Sagrada Familia'],
      ['hallgrim','Reykjavik'],['borobudur','Indonesia'],['heaven','Tiantan'],['bridge','Tower Bridge'],
      ['giza','Khufu'],['boca','Boca Juniors'],['castillo','Kukulkan']]){
      expect(matchesLandmark(landmarks.find(m=>m.id===id)!,query)).toBe(true)
    }
  })

  it('reaches the full catalog in actual automatic draws, including a returning user from the twelve-model release',()=>{
    const previous=originalNames.map(m=>m[0])
    let history=previous
    const seen=new Set<string>()
    const tree=Array.from({length:1200},(_,i)=>({path:'area'+i%20+'/file'+i+'.ts',size:200+i*25}))
    let state=19
    const random=()=>((state=Math.imul(1664525,state)+1013904223)>>>0)/4294967296
    for(let visit=0;visit<240;visit++){
      const next=layout(tree,undefined,drawLandmarks(history,random))
      const ids=specials(next).map(b=>b.monument!.id)
      expect(ids.length).toBeGreaterThanOrEqual(3)
      expect(new Set(ids).size).toBe(ids.length)
      expect(ids.some(id=>history.includes(id))).toBe(false)
      for(const id of ids)seen.add(id)
      history=updateHistory(ids,history)
      expect(history.length).toBeLessThanOrEqual(18)
      if(seen.size===landmarks.length)break
    }
    expect(seen).toEqual(new Set(landmarks.map(m=>m.id)))
    expect(updateHistory(['wall'],['stale','wall','arc'])).toEqual(['wall','arc'])
  },30000)

  it('can place every catalog choice on a real file without displacing neighbors',()=>{
    const tree=files.slice(0,450)
    const before=layout(tree,undefined,opening)
    const byPath=new Map(before.buildings.map(b=>[b.path,b]))
    for(const model of landmarks){
      const next=layout(tree,undefined,opening,0,model)
      const idList=specials(next).map(b=>b.monument!.id)
      expect(idList.filter(id=>id===model.id)).toHaveLength(1)
      expect(new Set(idList).size).toBe(idList.length)
      expect(next.buildings.every(b=>{
        const original=byPath.get(b.path)!
        return b.x===original.x&&b.z===original.z&&b.size===original.size&&b.district===original.district
      })).toBe(true)
      for(const b of specials(next)){
        expect(next.buildings.some(a=>a!==b&&Math.abs(a.x-b.x)<(a.w+b.w)*.5&&Math.abs(a.z-b.z)<(a.d+b.d)*.5)).toBe(false)
      }
    }
  },20000)

  it('emits 62 distinct indexed meshes with finite attributes and no zero-area faces',()=>{
    const signatures=new Set<string>()
    const u=new Vector3(),v=new Vector3(),p=new Vector3()
    for(const [i,monument] of landmarks.entries()){
      const {geometry:g,ranges}=monumentGeometry([{monument,x:0,z:0,w:1,d:1,h:monument.aspect,
        path:'model-'+i,size:100,landmark:false,signature:.4,district:'test'}])
      for(const attr of Object.values(g.attributes)){
        expect(attr.count,monument.name).toBe(g.attributes.position.count)
        expect(attr.array.every(Number.isFinite),monument.name).toBe(true)
      }
      const pos=g.attributes.position,index=g.index!.array
      expect(index.length).toBeGreaterThan(300)
      expect(index.length%3).toBe(0)
      expect(ranges[0]).toBe(index.length/3)
      expect(index.every(n=>n>=0&&n<pos.count)).toBe(true)
      let signature=1
      for(let k=0;k<index.length;k+=3){
        p.fromBufferAttribute(pos,index[k])
        u.fromBufferAttribute(pos,index[k+1]).sub(p)
        v.fromBufferAttribute(pos,index[k+2]).sub(p)
        if(u.cross(v).lengthSq()===0)throw Error(monument.name+' contains a collapsed face')
        signature=Math.imul(31,signature)+Math.round(10000*(p.x+p.y/monument.aspect+p.z))|0
      }
      signatures.add(index.length+'-'+signature)
      expect(new Set(g.attributes.color.array).size).toBeGreaterThan(6)
      g.dispose()
    }
    expect(signatures.size).toBe(landmarks.length)
  },30000)
})
