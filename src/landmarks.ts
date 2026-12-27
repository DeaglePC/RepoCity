import type { FileEntry } from './data'
import { entrypoint } from './data'
import { fileSignature } from './architecture'
import type { Building, Rect } from './layout'

// Aspect is the visual height / footprint of the miniature, including its crown.
export const landmarks = [
  {id:'eiffel',name:'Eiffel Tower',city:'Paris',aspect:2.68,tint:'#b37649'},
  {id:'petronas',name:'Petronas Twin Towers',city:'Kuala Lumpur',aspect:2.76,tint:'#78afc0'},
  {id:'pearl',name:'Oriental Pearl Tower',city:'Shanghai',aspect:4.18,tint:'#ca536b'},
  {id:'clock',name:'Big Ben',city:'London',aspect:4.20,tint:'#c99755'},
  {id:'taipei',name:'Taipei 101',city:'Taipei',aspect:5.14,tint:'#209384'},
  {id:'needle',name:'Space Needle',city:'Seattle',aspect:3.83,tint:'#db8051'},
  {id:'khalifa',name:'Burj Khalifa',city:'Dubai',aspect:5.28,tint:'#568fb4'},
  {id:'empire',name:'Empire State Building',city:'New York',aspect:3.79,tint:'#ba905c'},
  {id:'pisa',name:'Leaning Tower of Pisa',city:'Pisa',aspect:2.65,tint:'#d0a178'},
  {id:'opera',name:'Sydney Opera House',city:'Sydney',aspect:.61,tint:'#539caa'},
  {id:'taj',name:'Taj Mahal',city:'Agra',aspect:1.03,tint:'#b39260'},
  {id:'giza',name:'Great Pyramid of Giza',city:'Giza',aspect:.71,tint:'#bd8548'},
] as const

export type Monument=typeof landmarks[number]
export type Plot={files:FileEntry[],rect:Rect,path:string}

// Draw once when a repository opens. Prefer new silhouettes to those on the
// previous visit, while retaining a full deck for the gallery's shuffle action.
export function drawLandmarks(previous:readonly string[]=[],random=Math.random):Monument[] {
  const deck=[...landmarks]
  for(let i=deck.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1))
    const swap=deck[i]
    deck[i]=deck[j]
    deck[j]=swap
  }
  const seen=new Set(previous)
  return deck.sort((a,b)=>Number(seen.has(a.id))-Number(seen.has(b.id)))
}

// Match the gallery order to the left-to-right skyline, including its arrows.
export function bySkyline(a:Building,b:Building) {
  return (a.x-b.x)*.878-(a.z-b.z)*.48
}

export function buildingTop(b:Building) {
  return b.h*(b.landmark&&!b.monument?1.16:1)
}

function bestFile(files:FileEntry[]) {
  const weight=(file:FileEntry)=>{
    const name=file.path.split('/').at(-1)!
    const source=/\.(?:ts|tsx|js|jsx|java|py|go|rs|cpp|cs|swift|vue|rb)$/i.test(name)
    return (entrypoint.test(name)?18:0)+(source?6:0)+Math.log2(1+file.size)
  }
  return files.reduce((best,file)=>weight(file)>weight(best)?file:best)
}

function anchor(plot:Plot,side:number,room:number) {
  const {x,z,w,d}=plot.rect
  const short=Math.min(w,d),long=Math.max(w,d)
  const across=plot.files.length===1?short*.88:Math.min(short*.86,long*.60)
  const capacity=Math.min(across,side*(.083+.41*room))
  const file=bestFile(plot.files)
  const role=entrypoint.test(file.path.split('/').at(-1)!)?1.28:1
  const importance=Math.log2(file.size+16)+Math.log2(plot.files.length+1)*.36
  const scenic=1+(z+.5*d)/side*.94
  const score=importance*role*scenic*capacity/side
  // Approximate the camera's horizontal screen axis to avoid hiding one
  // silhouette directly behind another from the home viewpoint.
  const north=w*1.62<d && x<-side*.15 && z<0
  const cx=x+w-capacity*.52,cz=north?z+capacity*.52:z+d-capacity*.52
  const screen=(cx*.82-cz*.58)/(side*1.12-cx*.58-cz*.82)
  return {plot,file,capacity,score,screen,x:cx,z:cz,north,room}
}

export type Site=ReturnType<typeof anchor>&{monument:Monument}

export function chooseSites(plots:Plot[],side:number,count:number,order:readonly Monument[],round:number) {
  if(!count||!plots.length)return []
  const budget=Math.min(6,Math.max(1,Math.ceil(Math.sqrt(count)/15)))
  // A one-file island is a plaza. Scale its centerpiece to the available
  // ground, tapering back to city proportions as the block fills up.
  const room=Math.max(0,(1/Math.sqrt(count)-.125)/.875)
  const options=plots.filter(p=>p.files.length>0).map(p=>anchor(p,side,room))
    .sort((a,b)=>b.score-a.score||a.file.path.localeCompare(b.file.path))
  const sites:ReturnType<typeof anchor>[]=[]
  let lowSite:ReturnType<typeof anchor>|undefined
  while(sites.length<budget){
    const viable=options.filter(option=>!sites.length||(
      option.capacity>=side*.014&&
      sites.every(s=>s.plot!==option.plot&&Math.hypot(s.x-option.x,s.z-option.z)>=side*.126&&
        Math.abs(s.screen-option.screen)>=.098)
    ))
    const waterfront=sites.length===1&&budget>=4?viable.filter(s=>s.z>side*.18&&s.capacity>side*.027):[]
    let best:typeof options[number]|undefined
    let high=-1
    for(const option of waterfront.length?waterfront:viable){
      const spacing=Math.min(.31,...sites.map(s=>Math.abs(s.screen-option.screen)))
      const central=sites.length?1:1.3-Math.abs(option.screen)*1.35
      const variety=sites.some(s=>s.plot.path===option.plot.path)?.40:1
      const score=option.score*spacing*central*variety*(waterfront.length?1+option.z/side:1)
      if(score>high){high=score;best=option}
    }
    if(!best)break
    if(waterfront.length)lowSite=best
    sites.push(best)
  }
  if(!sites.length)return []
  // Prefer towers when the city has no wide waterfront lot. A very small
  // repository is a plaza in its own right, with room for any silhouette.
  const low=order.filter(m=>m.aspect<2)
  const tall=order.filter(m=>m.aspect>=2)
  const plaza=sites.length===1&&sites[0].capacity>side*.24
  // On tight blocks, show the taller designs first but let manual shuffles
  // cycle through the entire collection, even with just one narrow lot.
  const deck=plaza ? order : lowSite ? tall : [...tall,...low]
  const planned:Site[]=[]
  // Advance through the shuffled deck in coprime strides so every design
  // is eventually shown even in repositories with only a single usable site.
  let next=(round*5)%deck.length
  const strength=(site:ReturnType<typeof anchor>)=>site.capacity*(1-.7*Math.abs(site.screen))
  const sorted=[sites[0],...sites.slice(1).sort((a,b)=>strength(b)-strength(a))]
  for(const site of sorted){
    const monument=site===lowSite ? low[round%low.length] : deck[next++%deck.length]
    planned.push({...site,monument})
  }
  return planned
}

// Reserve one lot in its actual parent directory. Partition the L-shaped
// remainder in proportion to area and reuse the normal street grid on both arms.
export function placeSite(site:Site,side:number,regular:(files:FileEntry[],rect:Rect,path:string)=>void):Building {
  const {plot,file,capacity,monument}=site
  const {x,z,w,d}=plot.rect
  const signature=fileSignature(file.path)
  const heightLimit=side*(.142+.045*Math.min(1,Math.log2(1+file.size)/19)+signature*.012+.31*site.room)
  const width=Math.min(capacity*.94,heightLimit/monument.aspect)
  const height=width*monument.aspect
  const remaining=plot.files.filter(item=>item!==file)
  const square=Math.min(w,d,capacity*1.04)
  let cx=x+w*.5,cz=z+d*.5
  if(remaining.length){
    cx=x+w-square*.5
    cz=site.north?z+square*.5:z+d-square*.5
    const wide=w>=d
    const main=wide
      ? {x,z,w:w-square,d}
      : {x,z:site.north?z+square:z,w,d:d-square}
    const wing=wide
      ? {x:x+w-square,z,w:square,d:d-square}
      : {x,z:site.north?z:z+d-square,w:w-square,d:square}
    const ratio=main.w*main.d/(main.w*main.d+wing.w*wing.d)
    const n=Math.max(1,Math.round(remaining.length*ratio))
    regular(remaining.slice(0,n),main,plot.path)
    if(n<remaining.length)regular(remaining.slice(n),wing,plot.path)
  }
  return {...file,x:cx,z:cz,w:width,d:width,h:height,district:plot.path,signature,
    landmark:entrypoint.test(file.path.split('/').at(-1)!),monument}
}
