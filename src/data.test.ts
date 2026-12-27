import { describe, expect, it, vi, afterEach } from 'vitest'
import { CAP, fileUrl, language, liveRepo, parseRepo, prioritize } from './data'
import { layout, promenade } from './layout'
import { crossings, groundContact } from './quays'
import { buildingGeometry,profileNames } from './buildings'
import { Ferries } from './ferries'
import { createTerrain } from './terrain'
import { buildingScale, facadePaint, fileSignature, fitHeight } from './architecture'
import { shoreDistances } from './water'

describe('repository references',()=>{
  it.each(['owner/repo',' https://github.com/owner/repo/ ','https://github.com/owner/repo.git'])('parses %s',input=>expect(parseRepo(input)).toBe('owner/repo'))
  it.each(['github.com/owner/repo','https://github.com.evil/owner/repo','owner/repo/tree/main','owner/..','owner/%2e','https://github.com/owner/repo?x=1','https://github.com@elsewhere.example/owner/repo','https://github.com/owner/repo#other','owner/repo\\extra'])('rejects %s',input=>expect(()=>parseRepo(input)).toThrow())
  it('encodes untrusted path segments',()=>expect(fileUrl({repo:'owner/repo',ref:'branch/name',files:[]},'a/b#c ?.js')).toBe('https://github.com/owner/repo/blob/branch%2Fname/a/b%23c%20%3F.js'))
})
describe('city model',()=>{
  it('keeps contact shading local to the actual foundation',()=>{
    const plan=layout([{path:'src/main.ts',size:4100}])
    const b=plan.buildings[0]
    const texture=groundContact(plan)
    const {data,width}=texture.image
    if(!(data instanceof Uint8Array))throw Error('Expected an 8-bit contact map')
    const center=Math.floor((b.z/plan.side+.5)*width)*width
    const column=(x:number)=>Math.floor((x/plan.side+.5)*width)
    const edge=b.x+b.w/2
    const base=data[center+column(b.x)]
    const penumbra=data[center+column(edge+.27)]
    expect(base).toBe(255)
    expect(penumbra).toBeLessThan(base)
    expect(penumbra).toBeGreaterThan(0)
    expect(data[center+column(edge+1.9)]).toBe(0)
    texture.dispose()
  })
  it('preserves file picking and varied relief on a continuous terrain surface',()=>{
    const items=Array.from({length:30},(_,i)=>({
      name:'range'+i,path:'src/range'+i,folder:i<8,count:i<8?Math.ceil(900/(i+1)):1,size:10000-i*123,
    }))
    const terrain=createTerrain(items,'source/root')
    try{
      expect(terrain.summits).toHaveLength(items.length)
      for(const [i,summit] of terrain.summits.entries()){
        expect(summit.y).toBeGreaterThan(0)
        expect(terrain.at(summit)).toBe(i)
      }
      expect(terrain.forest.count).toBeGreaterThan(100)
      expect(terrain.summits[0].y).toBeGreaterThan(terrain.summits.at(-1)!.y)
      expect(new Set(terrain.summits.map(p=>p.z.toFixed(2))).size).toBeGreaterThan(15)
    }finally{
      for(const part of [terrain.land,terrain.water,terrain.forest]){
        part.geometry.dispose()
        part.material.dispose()
      }
      terrain.depth.dispose()
      terrain.forest.dispose()
    }
  })
  it('keeps the perimeter path clear and the roofline inside each lot',()=>{
    const files=Array.from({length:750},(_,i)=>({path:'src/d'+i%9+'/scripts/m'+i+'.js',size:i*50}))
    const {islands,buildings}=layout(files)
    for(const b of buildings){
      const island=islands.find(r=>b.x>=r.x&&b.x<r.x+r.w&&b.z>=r.z&&b.z<r.z+r.d)!
      expect(island).toBeDefined()
      const margin=promenade(island)
      expect(b.x-b.w/2).toBeGreaterThanOrEqual(island.x+margin)
      expect(b.x+b.w/2).toBeLessThanOrEqual(island.x+island.w-margin)
      expect(b.z-b.d/2).toBeGreaterThanOrEqual(island.z+margin)
      expect(b.z+b.d/2).toBeLessThanOrEqual(island.z+island.d-margin)
    }
    for(const profile of profileNames){
      const geometry=buildingGeometry(profile)
      geometry.computeBoundingBox()
      expect(geometry.boundingBox!.min.x).toBeGreaterThanOrEqual(-.5)
      expect(geometry.boundingBox!.max.x).toBeLessThanOrEqual(.5)
      expect(geometry.boundingBox!.min.z).toBeGreaterThanOrEqual(-.5)
      expect(geometry.boundingBox!.max.z).toBeLessThanOrEqual(.5)
      expect(geometry.boundingBox!.max.y).toBeCloseTo(profile==='landmark'?1.16:1,2)
      geometry.dispose()
    }
  })
  it('keeps the entire ferry route outside the archipelago',()=>{
    const ferries=new Ferries({value:0})
    for(let t=0;t<235;t++){
      ferries.update(t,100)
      for(const wake of ferries.wakes)expect(Math.abs(wake.x)>52||Math.abs(wake.y)>43).toBe(true)
    }
    ferries.mesh.geometry.dispose()
    ferries.mesh.material.dispose()
    ferries.mesh.dispose()
  })
  it('spans the main channel without running a bridge through an intervening island',()=>{
    const plan=layout([{path:'a.js',size:3}])
    plan.side=100
    plan.islands=[0,16,32].map((x,i)=>({x,z:2,w:6,d:8,count:1,depth:0,path:String(i)}))
    const bridges=crossings(plan)
    expect(bridges.map(bridge=>[bridge.start,bridge.end])).toEqual([[6,16],[22,32]])
  })
  it('reports a mixed directory once and includes all nested files in its count',()=>{
    const {districts}=layout(['src/a.ts','src/b.ts','src/lib/test.ts'].map(path=>({path,size:1})))
    expect(districts.filter(d=>d.path==='src')).toHaveLength(1)
    expect(districts.find(d=>d.path==='src')?.count).toBe(3)
  })
  it('keeps facade paint stable and gives repositories with one language a broader district palette',()=>{
    const examples=Array.from({length:40},(_,i)=>'src/district-'+i+'/code.ts')
    const paints=examples.map(path=>facadePaint(path,path.split('/').slice(0,2).join('/'),fileSignature(path),false))
    expect(new Set(paints).size).toBeGreaterThan(5)
    expect(facadePaint(examples[0],'src/district-0',fileSignature(examples[0]),false)).toBe(paints[0])
    expect(language(examples[0])[0]).toBe('TypeScript')
  })
  it('generates a sheltered coast field from actual island footprints',()=>{
    const texture=shoreDistances([{x:-10,z:-10,w:20,d:20}],100)
    const {data,width}=texture.image
    if(!(data instanceof Uint8Array))throw Error('Shore texture must store byte distances')
    const mid=width/2
    const sample=(x:number,z:number)=>data[z*width+x]
    expect(sample(mid,mid)).toBe(0)
    expect(sample(mid+27,mid)).toBeGreaterThan(0)
    expect(sample(mid+40,mid)).toBeGreaterThan(sample(mid+27,mid))
    expect(sample(0,0)).toBe(255)
    texture.dispose()
  })
  it('varies identical payloads and softly compresses narrow lots without a height plateau',()=>{
    const files=Array.from({length:70},(_,i)=>({path:'src/component-'+i+'.tsx',size:70000}))
    const plan=layout(files)
    const heights=plan.buildings.map(building=>building.h)
    expect(new Set(heights).size).toBe(files.length)
    expect(Math.max(...heights)/Math.min(...heights)).toBeGreaterThan(1.15)
    expect(fitHeight(101,3,2)).toBeGreaterThan(fitHeight(100,3,2))
  })
  it('gives upper-tail files substantially more height without reversing the file size scale',()=>{
    const sizes=[0,1,20,120,400,1800,6000,70000,1000000]
    const height=buildingScale(sizes.map((size,i)=>({path:'file'+i,size})),260)
    const heights=sizes.map(size=>height(size,false))
    expect(heights).toEqual([...heights].sort((a,b)=>a-b))
    expect(heights.at(-1)!).toBeGreaterThan(heights[4]*8)
  })
  it('subdivides a dominant nested directory into disjoint waterfront blocks',()=>{
    const files=Array.from({length:1800},(_,i)=>({path:'apps/registry/variant-'+i%5+'/component-'+i+'.tsx',size:i*40}))
    const {islands,districts,buildings}=layout(files)
    expect(islands.length).toBeGreaterThan(5)
    expect(districts.some(d=>d.path==='apps/registry/variant-0')).toBe(true)
    expect(buildings).toHaveLength(files.length)
    for(const [i,a] of islands.entries())for(const b of islands.slice(i+1)){
      expect(a.x+a.w<=b.x||b.x+b.w<=a.x||a.z+a.d<=b.z||b.z+b.d<=a.z).toBe(true)
    }
  })
  it('does not overlap buildings and keeps them within the archipelago',()=>{
    const plan=layout(Array.from({length:650},(_,i)=>({path:'d'+i%7+'/s'+i%17+(i%6?'/q'+i%11:'')+'/file'+i+'.ts',size:i*55})))
    expect(plan.buildings).toHaveLength(650)
    for(const [i,a] of plan.buildings.entries()){
      expect(Math.abs(a.x)+a.w/2).toBeLessThanOrEqual(plan.side*.5)
      expect(Math.abs(a.z)+a.d/2).toBeLessThanOrEqual(plan.side*.41)
      for(const b of plan.buildings.slice(i+1)) {
        if(Math.abs(a.x-b.x)<(a.w+b.w)/2 && Math.abs(a.z-b.z)<(a.d+b.d)/2) throw Error('Overlapping buildings: '+a.path+' and '+b.path)
      }
    }
  })
  it('preserves the true total and prioritizes entrypoints under the cap',()=>{
    const files=Array.from({length:CAP+100},(_,i)=>({path:'src/components/f'+i+'.js',size:4000}))
    files.push({path:'src/components/index.ts',size:2})
    expect(prioritize(files)[0].path).toBe('src/components/index.ts')
    const plan=layout(files)
    expect(plan.total).toBe(files.length)
    expect(plan.buildings).toHaveLength(CAP)
  })
  it('maps paired extensions to a consistent language and color',()=>{
    expect(language('src/App.TSX')).toEqual(language('other.ts'))
    expect(language('README.md')).toEqual(['Markdown','#a998ba'])
    expect(language('test.xyz')).toEqual(['Other','#9aa39f'])
  })
})
describe('GitHub tree loading',()=>{
  afterEach(()=>vi.unstubAllGlobals())
  it('walks incomplete tree segments and sends a token only to GitHub API',async()=>{
    const payloads=[
      {full_name:'owner/repo',default_branch:'main'},
      {truncated:true,sha:'root',tree:[{type:'blob',path:'part.ts',size:2}]},
      {truncated:false,sha:'root',tree:[{type:'blob',path:'README.md',size:4},{type:'tree',path:'src',sha:'src'}]},
      {truncated:false,sha:'src',tree:[{type:'blob',path:'index.ts',size:6}]},
    ]
    const fetch=vi.fn((_url:string,_opts:RequestInit)=>Promise.resolve(Response.json(payloads.shift())))
    vi.stubGlobal('fetch',fetch)
    const repo=await liveRepo('owner/repo','test-only',new AbortController().signal)
    expect(repo.files).toEqual([{path:'README.md',size:4},{path:'src/index.ts',size:6}])
    expect(fetch.mock.calls).toHaveLength(4)
    for(const [url,options] of fetch.mock.calls){
      expect(new URL(url).hostname).toBe('api.github.com')
      expect(options.redirect).toBe('error')
      expect(options.credentials).toBe('omit')
      expect(options.cache).toBe('no-store')
      expect(options.headers).toMatchObject({Authorization:'Bearer test-only'})
    }
  })
  it('expands nested truncated trees and counts identical subtrees at each real path',async()=>{
    const fetch=vi.fn(async(url:string)=>{
      const trees='/repos/team/project/git/trees/'
      const key=new URL(url).pathname+new URL(url).search
      const blob={type:'blob',path:'index.ts',size:18}
      const responses:Record<string,unknown>={
        '/repos/team/project':{full_name:'team/project',default_branch:'main'},
        [trees+'main?recursive=1']:{truncated:true,sha:'root',tree:[blob]},
        [trees+'root']:{truncated:false,tree:[{type:'tree',path:'a',sha:'shared'},{type:'tree',path:'b',sha:'shared'}]},
        [trees+'shared?recursive=1']:{truncated:true,tree:[blob]},
        [trees+'shared']:{truncated:false,tree:[{type:'tree',path:'nested',sha:'child'}]},
        [trees+'child?recursive=1']:{truncated:false,tree:[blob]},
      }
      return Response.json(responses[key])
    })
    vi.stubGlobal('fetch',fetch)
    const repo=await liveRepo('team/project','',new AbortController().signal)
    expect(repo.files.map(file=>file.path).sort()).toEqual(['a/nested/index.ts','b/nested/index.ts'])
    expect(fetch).toHaveBeenCalledTimes(6)
    expect(layout(repo.files,1).total).toBe(2)
  })
  it('fails instead of reporting an incomplete count if a direct tree is truncated',async()=>{
    const payloads=[{full_name:'team/project',default_branch:'main'},{truncated:true,sha:'root',tree:[]},{truncated:true,tree:[]}]
    vi.stubGlobal('fetch',vi.fn(()=>Promise.resolve(Response.json(payloads.shift()))))
    await expect(liveRepo('team/project','',new AbortController().signal)).rejects.toThrow('A full file count is unavailable.')
  })
})
