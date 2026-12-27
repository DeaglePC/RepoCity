import {type Structure,type Finish,type Point,paint,range,sin,cos,pi,stone,dark,ivory} from './structure'

// A recessed round-headed opening on a wall facing local +Z.
export function doorway(s:Structure,x:number,y:number,z:number,w:number,h:number,frame:Finish=ivory,glass:Finish=dark){
  const spring=y+h*.69
  s.box([x,(y+spring)*.5,z],[w,spring-y,.006],glass)
  for(const sign of [-1,1])s.box([x+sign*w*.54,(y+spring)*.5,z],[w*.105,spring-y,.011],frame)
  const crown=range(10,t=>[x+w*.5*cos(t*pi),spring+h*.31*sin(t*pi),z+.003])
  s.panel(crown,glass)
  s.rail(crown,w*.054,frame)
}

export function stairs(s:Structure,x:number,y:number,z:number,w:number,h:number,run:number,n:number,finish:Finish=stone){
  for(let j=0;j<n;j++){
    const depth=run*(n-j)/n
    s.box([x,y+(j+.5)*h/n,z+depth/2],[w,h/n,depth],finish)
  }
}

export function pediment(s:Structure,x:number,y:number,z:number,w:number,h:number,d:number,finish:Finish,trim:Finish=ivory){
  for(const sign of [-1,1]){
    const face=z+sign*d/2
    const triangle:Point[]=[[x-w/2,y,face],[x,y+h,face],[x+w/2,y,face]]
    s.panel(triangle,finish)
    s.rail(triangle,.007,trim)
    s.box([x,y,face],[w+.015,.011,.012],trim)
    s.panel([[x,y+h,z-d/2],[x,y+h,z+d/2],[x+sign*w/2,y,z+d/2],[x+sign*w/2,y,z-d/2]],finish)
  }
}

export function cypress(s:Structure,x:number,y:number,z:number,h:number,r:number,shade='#337355'){
  s.column([x,y+h*.17,z],r*.22,r*.18,h*.34,paint('#71563e'),6)
  s.column([x,y+h*.53,z],r*.62,r,h*.56,paint(shade),8)
  s.column([x,y+h*.87,z],r,.006,h*.18,paint(shade),8)
}
