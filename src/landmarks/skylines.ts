import {
  type Structure, type Point, paint, rect, range, radial,
  stone, ivory, steel, dark, glass, gilt, lamp, beacon, jade, slate, tau, pi, sin, cos,
} from './structure'

// Nine sky gardens behind a twisting, rounded triangular curtain wall.
function shanghai(s:Structure){
  const blue=paint('#4587a4',.08,.76),sea=paint('#7dbfcc',.08,.67)
  s.ring(.041,.452,.046,steel)
  const skin=(a:number,t:number,extra=0):Point=>{
    const r=(.368-.125*t)*(.94+.08*cos(a*3)) + extra
    return radial(a+2.094*t-.15,r,.057+t*.922)
  }
  for(let i=0;i<30;i++){
    const a=tau*i/30,b=tau*(i+1)/30
    for(let j=0;j<27;j++){
      const t=j/27,u=(j+1)/27
      s.panel([skin(a,t),skin(b,t),skin(b,u),skin(a,u)],i%10<3?sea:blue,false)
      if(j%3===0)s.beam(skin(a,t),skin(b,t),.009,steel)
    }
    if(i%2===0)s.rail(range(18,t=>skin(a,t,.004)),i%10===0?.012:.005,i%10===0?ivory:steel)
    s.beam(skin(a,1),skin(b,1),.014,ivory)
    s.panel([skin(a,1),skin(b,1),[0,.976,0]],dark)
  }
  s.ring(.977,.154,.01,steel)
  s.ring(.984,.127,.013,glass)
  s.ring(.991,.079,.006,ivory)
  s.oval([0,.995,0],[.018,.004,.018],lamp)
}

// Two families of straight, crossing members form the waisted hyperboloid.
function canton(s:Structure){
  const pink=paint('#cf6b92',.19),violet=paint('#845685',.22)
  s.ring(.032,.484,.028,stone)
  s.column([0,.383,0],.075,.063,.68,violet)
  const hip=(a:number,t:number,skew=1):Point=>{
    const b=a+skew*2.52
    return [.42*(1-t)*sin(a)+.29*t*sin(b),.045+t*.718,.37*(1-t)*cos(a)+.263*t*cos(b)]
  }
  const steps=20
  for(let i=0;i<steps;i++){
    const a=tau*i/steps
    s.beam(hip(a,0),hip(a,1),.012,ivory)
    s.beam(hip(a,0,-1),hip(a,1,-1),.007,pink)
    for(let k=0;k<=20;k++){
      const t=k/20
      s.beam(hip(a,t),hip(a+tau/steps,t),.0058,k%5?pink:lamp)
    }
    s.oval(radial(a,.258,.777),[.023,.0055,.023],dark)
  }
  s.column([0,.696,0],.16,.235,.131,paint('#8f456e',.2,1))
  for(let i=0;i<6;i++)s.ring(.654+i*.021,.181+i*.015,.003,steel)
  s.ring(.766,.301,.01,ivory)
  s.column([0,.842,0],.047,.022,.161,steel,12)
  for(let i=0;i<7;i++)s.ring(.849+i*.02,.035-.0036*i,.02,i%2?ivory:beacon)
  s.beam([0,.968,0],[0,.996,0],.008,steel)
  s.oval([0,.996,0],[.013,.003,.013],beacon)
}

// Four independent triangular shafts step away from the two roof masts.
function boc(s:Structure){
  const navy=paint('#295477',.05,.95),sky=paint('#548eab',.04,.95)
  s.box([0,.053,0],[.85,.07,.85],slate)
  const vertices=rect(0,0,0,.598,.598)
  const heights=[.42,.638,.844,.531]
  for(let i=0;i<4;i++){
    const a=vertices[i],b=vertices[(i+1)%4]
    const h=heights[i]
    const foot:Point[]=[a,b,[0,0,0]].map(v=>[v[0],.076,v[2]])
    const top:Point[]=foot.map(([x,,z],k)=>[x,h-(k===1?.09:0),z])
    s.loft([foot,top],i%2?navy:sky)
    for(let k=0;k<3;k++){
      s.beam(foot[k],top[k],.014,steel)
      s.beam(top[k],top[(k+1)%3],.016,ivory)
    }
    const tiers=i===0?2:i===2?4:i===1?3:2
    for(let j=0;j<tiers;j++){
      const edge=(side:number,t:number):Point=>[foot[side][0],.078+t*(top[side][1]-.078),foot[side][2]]
      const from=j/tiers,to=(j+1)/tiers
      s.beam(edge(0,from),edge(1,to),.013,ivory)
      s.beam(edge(1,from),edge(0,to),.013,ivory)
      s.beam(edge(0,from),edge(1,from),.008,steel)
    }
    if(i===2){
      for(const k of [0,1]){
        const [x,,z]=top[k]
        const low=k===0?.624:.514
        s.beam([x,low,z],top[2],.013,ivory)
        s.beam([0,low,0],top[k],.013,ivory)
        s.beam([0,low,0],[x,low,z],.012,steel)
      }
      for(const t of [.21,.71]){
        const x=top[0][0]*(1-t),z=top[0][2]*(1-t)
        s.column([x,.919,z],.014,.008,.159,steel,8)
      }
    }
  }
}

// Three splayed legs resolve into a circular lattice and two flared observatories.
function skytree(s:Structure){
  s.ring(.034,.477,.032,steel)
  s.column([0,.372,0],.132,.075,.662,slate)
  const station=(a:number,t:number):Point=>{
    const r=(.119+.252*(1-t)**2)*(1+cos(3*a)*.156*(1-t))
    return radial(a,r,.044+.631*t)
  }
  for(let i=0;i<12;i++){
    const a=tau*i/12,b=tau*(i+1)/12
    for(let j=0;j<13;j++){
      const t=j/13,u=(j+1)/13
      s.beam(station(a,t),station(a,u),i%4?.008:.016,ivory)
      s.beam(station(a,t),station(b,t),.006,steel)
      s.beam(station(a,t),station(b,u),.005,ivory)
      if(j<8)s.beam(station(b,t),station(a,u),.005,steel)
    }
  }
  for(const [y,r,h] of [[.553,.251,.056],[.693,.182,.054]]){
    s.column([0,y-h*.39,0],r*.58,r,h,ivory)
    s.ring(y+h*.24,r,.018,dark)
    s.ring(y+h*.44,r+.01,.005,steel)
    s.ring(y+h*.61,r*.78,.013,glass)
  }
  s.column([0,.779,0],.094,.064,.139,steel)
  for(let j=0;j<=8;j++)s.ring(.729+j*.014,.107-.003*j,.005,j%3?ivory:gilt)
  s.column([0,.919,0],.048,.01,.159,ivory)
  for(let j=0;j<8;j++)s.ring(.864+.017*j,.043-.004*j,.003,beacon)
}

function lotte(s:Structure){
  // Rounded square plan, widening vertical reveals and two separate tips.
  const silver=paint('#a9c7d7',.075,.9),blue=paint('#5587a7',.1,.83)
  s.taper([0,.048,0],.921,.89,.79,.80,.06,steel)
  const edge=(a:number,t:number):Point=>{
    const r=(.382-.099*t-.169*t*t)*(1-.093*cos(a*4))
    const notch=Math.pow(Math.abs(cos(a)),12)*Math.pow(t,8)
    return [r*sin(a),.074+.923*t-.123*notch,r*cos(a)]
  }
  for(let i=0;i<32;i++){
    const a=tau*i/32,b=tau*(i+1)/32
    for(let j=0;j<16;j++){
      const t=j/16,u=(j+1)/16
      const seam=i%16===0||i%16===15
      s.panel([edge(a,t),edge(b,t),edge(b,u),edge(a,u)],seam?dark:i%8<3?blue:silver,false)
      if([3,7,11,14].includes(j))s.beam(edge(a,t),edge(b,t),.008,steel)
    }
    s.rail(range(12,t=>edge(a,t)),.0048,steel)
    s.beam(edge(a,1),edge(b,1),.009,ivory)
    s.panel([edge(a,1),edge(b,1),[0,.885,0]],slate)
  }
  for(const a of [0,pi])for(const sign of [-1,1]){
    s.rail(range(18,t=>edge(a+sign*(.02+t*t*.225),t)),.011,ivory)
  }
}

// Billowing atrium, spine, helipad and the cantilevered panoramic restaurant.
function sail(s:Structure){
  const sea=paint('#116f99',.11,.96)
  s.oval([0,.039,0],[.47,.033,.36],stone)
  const mast=(t:number,z:number):Point=>[.28-.10*t,.066+t*.816,z*(1-.78*t)]
  const sailEdge=(t:number,z:number):Point=>[-.327+.52*t-.151*sin(pi*t),.066+t*.816,z*(1-.78*t)]
  for(const sign of [-1,1]){
    const z=sign*.216
    for(let i=0;i<25;i++){
      const a=i/25,b=(i+1)/25
      s.panel([sailEdge(a,z),mast(a,z),mast(b,z),sailEdge(b,z)],sea)
      s.beam(sailEdge(a,z),mast(a,z),.007,steel)
      s.beam(sailEdge(a,z),sailEdge(b,z),.021,ivory)
      if(i%5===0){
        const u=(i+5)/25
        s.beam(mast(a,z),sailEdge(u,z),.014,ivory)
        s.beam(sailEdge(a,z),mast(u,z),.014,ivory)
      }
    }
    s.beam(mast(0,z),mast(1,z),.023,ivory)
    s.beam(mast(.72,z),[.42,.758,z*.38],.018,ivory)
    s.beam([.169,.549,z*.6],[-.24,.789,z*.29],.015,ivory)
  }
  s.grid(14,24,(u,t)=>{
    const p=sailEdge(t,(2*u-1)*.216)
    p[0]-=.064*sin(pi*u)*(1-t)
    return p
  },ivory,true)
  s.grid(1,14,(u,t)=>mast(t,(2*u-1)*.216),dark,true)
  s.box([.305,.767,0],[.328,.056,.324],sea)
  s.box([.305,.797,0],[.344,.008,.34],ivory)
  s.beam([-.186,.794,0],[.234,.794,0],.026,steel)
  s.ring(.8,.124,.017,ivory,-.202)
  s.ring(.811,.108,.006,jade,-.202)
  for(const x of [-.023,.023])s.box([-.202+x,.816,0],[.013,.005,.081],ivory)
  s.box([-.202,.816,0],[.059,.005,.012],ivory)
  s.beam([.237,.078,0],[.154,.994,0],.016,ivory)
  s.oval([.154,.994,0],[.01,.005,.01],beacon)
}

// The Chrysler crown is built from overlapping, perforated sunburst fans.
function chrysler(s:Structure){
  const silver=paint('#c6d1d6',.15),brick=paint('#b08b6f',.045,.96)
  for(const [lo,hi,w] of [[.018,.112,.906],[.112,.208,.747],[.208,.292,.602],[.292,.635,.44],[.635,.719,.36]]){
    s.box([0,(lo+hi)/2,0],[w,hi-lo,w],brick)
    s.box([0,hi,0],[w+.024,.007,w+.024],silver)
    for(let i=0;i<4;i++)s.at([0,0,0],i*pi/2,()=>{
      for(let j=-3;j<=3;j++)s.box([j*w/7,(lo+hi)/2,w/2],[.014,hi-lo,.012],ivory)
      if(hi===.635||hi===.292){
        s.box([0,hi-.022,w/2],[w,.021,.018],dark)
        s.beam([w*.45,hi-.034,w*.45],[w*.75,hi+.003,w*.75],.023,silver)
        s.oval([w*.75,hi+.003,w*.75],[.041,.009,.041],steel)
      }
    })
  }
  for(let level=0;level<6;level++){
    const y=.697+level*.028,r=.204-level*.024
    s.box([0,y,0],[r*1.36,.042,r*1.36],silver)
    for(let i=0;i<4;i++)s.at([0,0,0],i*pi/2,()=>{
      const arc=(a:number,radius:number,z:number):Point=>[radius*sin(a),y+radius*cos(a)/3.74,z]
      const depth=r*.76
      for(let j=0;j<11;j++){
        const a=(j/11-.5)*pi,b=((j+1)/11-.5)*pi
        s.panel([[0,y,depth],arc(a,r,depth),arc(b,r,depth)],silver)
        s.beam(arc(a,r,depth),arc(b,r,depth),.005,ivory)
        s.panel([arc(a+.03,r*.87,depth+.002),arc(b-.03,r*.87,depth+.002),arc((a+b)/2,r*.48,depth+.002)],dark)
      }
    })
  }
  s.column([0,.883,0],.069,.023,.076,steel)
  s.column([0,.955,0],.022,.004,.087,ivory)
}

function cn(s:Structure){
  const cement=paint('#ded7c2',.085)
  s.ring(.038,.454,.04,slate)
  s.column([0,.339,0],.115,.073,.58,cement,12)
  for(let k=0;k<3;k++)s.at([0,0,0],k*tau/3,()=>{
    s.taper([0,.337,.225],.137,.362,.087,.122,.58,cement,0,-.13)
    s.taper([0,.337,.41],.072,.014,.044,.008,.58,slate,0,-.25)
    s.beam([0,.048,.409],[0,.616,.165],.009,steel)
  })
  s.column([0,.612,0],.125,.243,.042,steel)
  s.ring(.639,.269,.023,dark)
  s.ring(.65,.281,.006,beacon)
  s.column([0,.667,0],.286,.247,.032,glass)
  for(let i=0;i<26;i++)s.beam(radial(tau*i/26,.284,.652),radial(tau*i/26,.249,.681),.005,ivory)
  s.ring(.687,.251,.009,ivory)
  s.column([0,.707,0],.201,.107,.038,cement)
  s.ring(.753,.083,.089,cement)
  s.ring(.793,.131,.014,glass)
  s.ring(.801,.139,.006,ivory)
  s.column([0,.839,0],.085,.045,.073,cement)
  for(let i=0;i<10;i++)s.ring(.881+i*.0124,.043-i*.0036,.0126,i%2?beacon:ivory)
}

// Each of nine five-storey blocks turns around a common concrete service core.
function torso(s:Structure){
  s.ring(.036,.454,.035,slate)
  s.column([0,.505,0],.192,.151,.96,steel)
  const brace=(t:number,z:number):Point=>{
    const a=t*pi*.5-.59
    return [.347*cos(a)+z*sin(a),.048+.939*t,z*cos(a)-.347*sin(a)]
  }
  for(let k=0;k<9;k++){
    const a=(k+.5)*pi/18-.59,lo=.048+k*.1044
    s.at([0,0,0],a,()=>{
      const plan=(y:number):Point[]=>[[-.23,y,.302],[.244,y,.302],[.299,y,.153],[.299,y,-.29],[-.29,y,-.29],[-.29,y,.047]]
      s.loft([plan(lo),plan(lo+.099)],ivory)
      for(let j=0;j<5;j++){
        const y=lo+.008+j*.0186
        s.box([0,y+.005,.302],[.411,.009,.01],glass)
        s.box([0,y+.005,-.29],[.497,.009,.01],glass)
        for(let i=0;i<4;i++)s.box([.299,y+.005,-.234+i*.092],[.009,.01,.059],dark)
        s.box([-.291,y+.005,-.112],[.009,.009,.252],glass)
      }
      for(let i=0;i<6;i++)s.box([-.18+.072*i,lo+.045,.31],[.009,.09,.012],ivory)
    })
    const t=k/9,u=(k+.5)/9,v=(k+1)/9
    s.beam(brace(t,0),brace(v,0),.017,steel)
    for(const sign of [-1,1]){
      s.beam(brace(t,0),brace(u,sign*.237),.009,ivory)
      s.beam(brace(v,0),brace(u,sign*.237),.009,ivory)
    }
  }
  s.ring(.989,.186,.012,steel)
}

function gherkin(s:Structure){
  const blue=paint('#24658b',.12),teal=paint('#58a4ac',.14),ink=paint('#173f56',.06)
  const vertex=(i:number,j:number):Point=>{
    const t=j/22
    const r=.438*Math.sqrt(Math.max(.004,1-((t-.35)/.657)**2))
    return radial((i+j*.5)*tau/24,r,.033+t*.941)
  }
  s.ring(.027,.407,.018,dark)
  for(let j=0;j<22;j++)for(let i=0;i<24;i++){
    const a=vertex(i,j),b=vertex(i+1,j),c=vertex(i,j+1),d=vertex(i-1,j+1)
    const shade=i%4===0?ink:(i+j)%2?blue:teal
    s.panel([a,b,c],shade,false)
    s.panel([a,c,d],i%4===0?ink:teal,false)
    s.beam(a,c,.005,steel)
    s.beam(a,d,.005,steel)
    if(j%4===0)s.beam(a,b,.004,ivory)
  }
  s.oval([0,.974,0],[.079,.022,.079],steel)
}

export const skylineModels={shanghai,canton,boc,skytree,lotte,sail,chrysler,cn,torso,gherkin}
