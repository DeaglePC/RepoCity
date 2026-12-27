import { describe, expect, it } from 'vitest'
import { Box3,Vector3 } from 'three'
import { type Building,layout } from './layout'
import { drawLandmarks,landmarks } from './landmarks'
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
    expect(after.filter(b=>!previous.includes(b.monument!.id))).toHaveLength(5)
    expect(after.map(b=>[b.path,b.x,b.z])).toEqual(before.map(b=>[b.path,b.x,b.z]))
    expect(after.filter(b=>b.monument!.aspect<2)).toHaveLength(1)
    expect(after.some(b=>b.h>originals.side*.14)).toBe(true)
  })

  it('keeps all twelve models available with a new random order each visit',()=>{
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
