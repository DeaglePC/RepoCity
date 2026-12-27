import {type FileEntry, prioritize, entrypoint} from './data'
import { buildingScale, fileSignature, fitHeight } from './architecture'
import { chooseSites,landmarks,placeSite,type Monument,type Plot } from './landmarks'

export type Rect = {x: number, z: number, w: number, d: number}
export type Building = Rect & FileEntry & {h: number, district: string, landmark: boolean, signature: number, monument?: Monument}
export type District = Rect & {path: string, count: number, depth: number}
export type Avenue = Rect & {alongX:boolean}
type Node = {files: FileEntry[], children: Map<string,Node>, count: number}
const makeNode = (): Node => ({files:[],children:new Map(),count:0})

// Reserve the same waterfront strip for paths and trees that the renderer uses.
export function promenade(r:Rect) {
  return Math.min(1.85,Math.min(r.w,r.d)*.074)
}

function buildableArea(r:Rect) {
  const margin=promenade(r)
  return {x:r.x+margin,z:r.z+margin,w:r.w-2*margin,d:r.d-2*margin}
}

function treemap<T>(items: {value:T,weight:number}[], bounds: Rect, place:(item:T,rect:Rect)=>void) {
  const queue = [...items].sort((a,b)=>b.weight-a.weight)
  const rect = {...bounds}
  const scale = rect.w * rect.d / queue.reduce((s,i)=>s+i.weight,0)
  let cursor = 0
  while (cursor < queue.length) {
    const vertical = rect.w >= rect.d
    const side = vertical ? rect.d : rect.w
    const start = cursor++
    const largest = queue[start].weight * scale
    let area = largest
    const worst = (sum:number, smallest:number) => Math.max(side*side*largest/(sum*sum), sum*sum/(side*side*smallest))
    while (cursor < queue.length) {
      const next = queue[cursor].weight * scale
      if (worst(area+next,next) > worst(area,queue[cursor-1].weight*scale)) break
      area += next
      cursor++
    }
    const thickness = area / side
    let offset = 0
    for (let i=start;i<cursor;i++) {
      const breadth = queue[i].weight*scale/thickness
      place(queue[i].value,vertical ? {x:rect.x,z:rect.z+offset,w:thickness,d:breadth} : {x:rect.x+offset,z:rect.z,w:breadth,d:thickness})
      offset += breadth
    }
    if (vertical) { rect.x += thickness; rect.w -= thickness }
    else { rect.z += thickness; rect.d -= thickness }
  }
}

export function layout(input: FileEntry[], limit?: number,order:readonly Monument[]=landmarks,round=0,featured?:Monument) {
  const root = makeNode()
  const visible = prioritize(input,limit)
  for (const file of visible) {
    let node = root
    node.count++
    for (const part of file.path.split('/').slice(0,-1)) {
      if (!node.children.has(part)) node.children.set(part,makeNode())
      node = node.children.get(part)!
      node.count++
    }
    node.files.push(file)
  }
  const buildings: Building[] = []
  const districts: District[] = []
  const islands: District[] = []
  const avenues: Avenue[] = []
  const plots:Plot[]=[]
  const side = Math.max(16,Math.min(48,9+Math.sqrt(visible.length)*5.8),Math.sqrt(visible.length)*3.35)
  const heightFor=buildingScale(visible,side)
  function localFiles(files: FileEntry[], r: Rect, path: string, terrace=true) {
    if(!files.length)return
    if(terrace && files.length>=20 && Math.min(r.w,r.d)>10){
      const byMass=[...files].sort((a,b)=>b.size-a.size||a.path.localeCompare(b.path))
      const upper=byMass.slice(0,Math.ceil(byMass.length*.10)).filter(file=>heightFor(file.size,false)>side*.071)
      if(upper.length){
        // Put larger podiums on both sides of a lower central neighborhood.
        // Cross streets interrupt each waterfront strip.
        const twoSides=upper.length>=7
        const w=r.w*(twoSides?.235:.4)
        const gap=Math.min(.95,r.w*.031)
        const rows=upper.length>=8&&r.d>12?2:1
        const blocks=rows*(twoSides?2:1)
        const depth=r.d/rows
        for(let block=0;block<blocks;block++){
          const west=twoSides&&block%2===0
          const z=r.z+Math.floor(block/(twoSides?2:1))*depth
          const lane=rows>1?Math.min(1.6,depth*.13):0
          localFiles(upper.filter((_,i)=>i%blocks===block),{x:west?r.x:r.x+r.w-w,z:z+lane,w,d:depth-lane*2},path,false)
        }
        const inset=twoSides?w+gap:0
        localFiles(byMass.slice(upper.length),{...r,x:r.x+inset,w:r.w-w-gap-inset},path,false)
        return
      }
    }
    const columns = Math.min(files.length,Math.max(1,Math.round(Math.sqrt(files.length*r.w/r.d))))
    const rows = Math.ceil(files.length/columns)
    const lane=(index:number)=>Math.floor(index/5)*.56
    const dx=r.w/(columns+lane(columns-1)),dz=r.d/(rows+lane(rows-1))
    if(dx>.72&&r.d>3)for(let col=5;col<columns;col+=5){
      avenues.push({x:r.x+(col+lane(col-1))*dx,z:r.z,w:.56*dx,d:r.d,alongX:false})
    }
    if(dz>.72&&r.w>3)for(let row=5;row<rows;row+=5){
      avenues.push({x:r.x,z:r.z+(row+lane(row-1))*dz,w:r.w,d:.56*dz,alongX:true})
    }
    const ward=fileSignature(path)
    const phase=Math.floor(ward*4)
    const cells=Array.from({length:columns*rows},(_,i)=>{
      const col=i%columns,row=Math.floor(i/columns)
      const lattice=((row%2)*2+col%2+phase)%4
      const distance=Math.hypot((col+.5)/columns-.54,(row+.5)/rows-.56)
      return {col,row,rank:lattice+distance*.42+fileSignature(path+'/'+i)*.39}
    }).sort((a,b)=>a.rank-b.rank)
    const ordered=[...files].sort((a,b)=>b.size-a.size||fileSignature(a.path)-fileSignature(b.path))
    ordered.forEach((file,i)=>{
      const landmark = entrypoint.test(file.path.split('/').at(-1)!)
      const mass = Math.log2(1+file.size)
      const signature=fileSignature(file.path)
      const width=Math.min(dx,15)*(.51+Math.min(mass,24)*.009+signature*.09)
      const depth=Math.min(dz,15)*(.48+Math.min(mass,24)*.009+fileSignature(file.path+'/depth')*.13)
      const {col,row}=cells[i]
      const tier=.81+signature*.38+(.08*(ward-.5))
      const height=fitHeight(heightFor(file.size,landmark),width,depth)*tier
      buildings.push({...file,x:r.x+(col+lane(col)+.5)*dx,z:r.z+(row+lane(row)+.5)*dz,w:width,d:depth,h:height,district:path,landmark,signature})
    })
  }
  function lots(files:FileEntry[], rect:Rect, path:string, depth:number, overWater:boolean) {
    if(files.length<=180 || !overWater){
      if(overWater)islands.push({...rect,path,count:files.length,depth})
      plots.push({files,rect:overWater?buildableArea(rect):rect,path})
      return
    }
    // Large single folders get smaller waterfront blocks without inventing folders.
    const chunks=Array.from({length:Math.ceil(files.length/150)},(_,i)=>files.slice(i*150,(i+1)*150))
    treemap(chunks.map(value=>({value,weight:value.length})),rect,(block,r)=>{
      const gap=Math.min(r.w*.08,r.d*.08,side*.009)
      const tile={x:r.x+gap,z:r.z+gap,w:r.w-gap*2,d:r.d-gap*2}
      islands.push({...tile,path,count:block.length,depth})
      plots.push({files:block,rect:buildableArea(tile),path})
    })
  }
  function visit(node: Node, rect: Rect, path: string, depth: number, overWater:boolean) {
    const groups: {value:{node?:Node,path:string},weight:number}[] = [...node.children].map(([name,child])=>({value:{node:child,path:path ? path+'/'+name : name},weight:child.count*1.13+2}))
    if (node.files.length) groups.push({value:{path:path||'Root files'},weight:node.files.length+1})
    treemap(groups,rect,({node:child,path:name},r)=>{
      const gap = Math.min(r.w*.16,r.d*.16,depth===0?side*.023:overWater?side*(depth===1?.014:.009):.32)
      const inner = {x:r.x+gap,z:r.z+gap,w:r.w-gap*2,d:r.d-gap*2}
      const district={...inner,path:name,count:child?.count ?? node.files.length,depth}
      // Direct files share their parent's record. Only the repository root
      // needs its own synthetic "Root files" district.
      if(child||depth===0)districts.push(district)
      if (child) {
        if(!child.children.size){lots(child.files,inner,name,depth,overWater);return}
        const split=overWater&&child.count>=80&&depth<4&&Math.min(inner.w,inner.d)>side*.065
        if(overWater&&!split)islands.push(district)
        visit(child,overWater&&!split?buildableArea(inner):inner,name,depth+1,split)
      } else lots(node.files,inner,name,depth,overWater)
    })
  }
  if (visible.length) visit(root,{x:-side/2,z:-side*.41,w:side,d:side*.82},'',0,true)
  const sites=chooseSites(plots,side,visible.length,order,round)
  // A catalog preview swaps only the design on the primary plaza. All
  // files keep their existing coordinates, size, district, and GitHub URL.
  if(featured&&sites.length&&!sites.some(s=>s.monument.id===featured.id))sites[0].monument=featured
  const byPlot=new Map(sites.map(site=>[site.plot,site]))
  for(const plot of plots){
    const site=byPlot.get(plot)
    if(site)buildings.push(placeSite(site,side,localFiles))
    else localFiles(plot.files,plot.rect,plot.path)
  }
  // Keep the skyline readable when most bytes are spread over very small lots.
  // This monotone adjustment preserves the order of building heights within the model.
  const peak=buildings.reduce((height,b)=>b.monument?height:Math.max(height,b.h),0)
  if(peak>0&&peak<side*.147){
    const boost=Math.min(.58,side*.147/peak-1)
    for(const building of buildings)if(!building.monument)building.h*=1+boost*(building.h/peak)**1.6
  }
  return {buildings,districts,islands,avenues,side,total:input.length}
}
export type CityPlan = ReturnType<typeof layout>
