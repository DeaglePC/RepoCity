import type {FileEntry} from './data'

export function fileSignature(path:string) {
  let hash=2166136261
  for(let i=0;i<path.length;i++)hash=Math.imul(hash^path.charCodeAt(i),16777619)
  return (hash>>>0)/4294967296
}

const harborPaint=[
  '#397fa6', '#229783', '#d4613d', '#d79435',
  '#8874ac', '#ba5260', '#739b53', '#5466a4',
]

export function facadePaint(path:string,district:string,signature:number,landmark:boolean) {
  const neighborhood=district.split('/').slice(0,6).join('/')
  const seed=Math.floor(fileSignature(neighborhood)*4294967296)
  const mixed=Math.imul(seed^(seed>>>16),0x45d9f3b)
  const family=((mixed^(mixed>>>16))>>>0)%harborPaint.length
  const alternate=(family+3+Math.floor(fileSignature(path+'/paint')*3))%harborPaint.length
  // Most lots share their district's architectural paint. Selected blocks and
  // landmarks introduce companion colors without assigning random colors to windows.
  return harborPaint[landmark||signature>.79?alternate:family]
}

export function buildingScale(files:FileEntry[], side:number) {
  const sizes=files.map(file=>Math.log2(1+file.size)).sort((a,b)=>a-b)
  const quantile=(p:number)=>sizes[Math.round((sizes.length-1)*p)]??0
  const median=quantile(.5)
  const upper=Math.max(median+2,quantile(.995))
  const heightUnit=Math.max(15,side*.238)
  return (size:number,landmark:boolean)=>{
    const mass=Math.log2(1+size)
    const lower=Math.min(1,mass/Math.max(1,median))
    const tail=Math.max(0,(mass-median)/(upper-median))
    const tower=tail**2.18/(1+.27*tail**1.63)
    return heightUnit*(.012+lower**2*.038+tower*1.14+(landmark?.071:0))
  }
}

export function fitHeight(height:number,width:number,depth:number) {
  const support=.9+Math.min(width,depth)*7.45
  // Compress an unusually tall tower on a narrow lot without a hard ceiling.
  return height/(1+(height/support)**3)**.307
}
