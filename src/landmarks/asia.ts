import {
  type Structure, type Point, type Finish, paint, rect, range,
  radial, stone, ivory, steel, dark, glass, gilt, lamp, jade, water, grass, slate, tau, pi, sin, cos,
} from './structure'

import {cypress,doorway,pediment,stairs} from './details'

const lacquer=paint('#a42d21',.06),porcelain=paint('#17528c',.09),gold=paint('#efb54b',.3)

function heaven(s:Structure){
  for(let step=0;step<3;step++){
    const r=.43-step*.048,y=.023+step*.054
    s.ring(y+.024,r,.05,ivory)
    s.ring(y+.049,r+.007,.007,stone)
    for(let i=0;i<40;i++){
      if(i%5===0)continue
      const a=tau*(i-.5)/40
      s.column(radial(a,r-.012,y+.072),.005,.004,.047,ivory,6)
      s.beam(radial(a,r-.012,y+.088),radial(a+tau/40,r-.012,y+.088),.004,ivory)
    }
  }
  for(let k=0;k<8;k++)s.at([0,0,0],k*tau/8,()=>stairs(s,0,.02,.287,.085,.165,.19,11,stone))
  s.ring(.248,.244,.192,lacquer)
  for(let i=0;i<24;i++){
    const a=tau*i/24
    s.column(radial(a,.251,.262),.013,.013,.171,lacquer,8)
    s.at(radial(a+pi/24,.243,.262),a+pi/24,()=>{
      s.box([0,0,0],[.047,.122,.009],paint('#334f4c',.26))
      for(const y of [-.025,.025])s.box([0,y,.006],[.049,.006,.005],gold)
    })
  }
  for(const [y,r,top,r2] of [[.349,.35,.5,.194],[.55,.288,.661,.144],[.724,.235,.916,.019]]){
    s.ring(y-.031,r*.77,.078,jade)
    s.ring(y-.049,r*.794,.011,gold)
    s.ring(y-.012,r*.92,.014,lacquer)
    if(r2>.04)s.ring(top+.034,r2,.084,lacquer)
    const roof=(a:number,t:number)=>radial(a,r*(1-t)+r2*t,y+(top-y)*(.29*t+.71*t*t))
    s.grid(48,7,(u,v)=>roof(u*tau,v),porcelain,true)
    for(let i=0;i<40;i++)s.rail(range(4,t=>roof(i*tau/40,t)),.0027,paint('#287aad'))
    s.ring(y,r,.01,porcelain)
    s.ring(y-.005,r*.995,.006,gold)
  }
  s.column([0,.929,0],.032,.018,.056,gold)
  s.oval([0,.969,0],[.024,.029,.024],gold)
}

// A sinuous ridge with staggered watchtowers, double parapets and sloped paving.
function wall(s:Structure){
  const masonry=paint('#a68e6f'),paving=paint('#d8bc8e')
  const path=(t:number)=>-.16*cos(t*tau)+.056*sin(t*3*pi)
  const summit=(t:number)=>.235+.34*sin(t*pi)**2+.049*sin(t*4*pi)
  const terrain=(t:number,v:number):Point=>{
    const z=(v-.5)*.966
    const rise=Math.max(0,Math.cos((z-path(t))*pi*1.14))
    const noise=.025*sin(22*t+16*v)+.016*cos(39*t-14*v)
    return [(t-.5)*.97,.038+(summit(t)-.06)*rise*(.6+.4*sin(pi*v))+noise*rise,z]
  }
  for(let i=0;i<25;i++){
    const t=i/25,u=(i+1)/25
    const point=(a:number,k:number)=>terrain(a,k/20)
    for(let j=0;j<20;j++){
      const patch=[point(t,j),point(t,j+1),point(u,j+1),point(u,j)]
      const green=paint(['#618048','#64864b','#6f8c4b','#6c8c53'][(i*19+j*23)%4])
      s.panel([patch[0],patch[1],patch[2]],green)
      s.panel([patch[2],patch[3],patch[0]],green)
    }
    for(const side of [0,1]){
      const a=terrain(t,side),b=terrain(u,side)
      s.panel([a,b,[b[0],.018,b[2]],[a[0],.018,a[2]]],slate)
      const c=terrain(side,t),d=terrain(side,u)
      s.panel([c,d,[d[0],.018,d[2]],[c[0],.018,c[2]]],slate)
    }
  }
  const line=(t:number,z:number,dy=0):Point=>[(t-.5)*.942,summit(t)+dy,path(t)+z]
  for(let i=0;i<46;i++){
    const a=i/46,b=(i+1)/46
    function span(half:number,base:number,h:number,material:Finish){
      for(const sign of [1,-1]){
        const z=half*sign
        s.panel([line(a,z,base),line(b,z,base),line(b,z,h),line(a,z,h)],material)
      }
    }
    span(.055,-.202,.063,masonry)
    s.panel([line(a,-.055,.064),line(a,.055,.064),line(b,.055,.064),line(b,-.055,.064)],paving)
    for(const side of [-1,1]){
      const z=.05*side
      s.beam(line(a,z,.077),line(b,z,.077),.008,stone)
      if(i%2===0)s.beam(line(a,z,.098),line(b,z,.098),.009,masonry)
    }
  }
  for(const [t,angle] of [[.118,-.81],[.5,.55],[.882,.79]]){
    s.at(line(t,0),angle,()=>{
      s.taper([0,-.022,0],.186,.168,.145,.151,.283,masonry)
      s.box([0,.178,0],[.137,.169,.14],masonry)
      for(let k=0;k<4;k++)s.at([0,0,0],k*pi/2,()=>{
        for(let i=-1;i<=1;i++)doorway(s,i*.043,.13,.072,.023,.078,stone)
        for(let i=-1;i<=1;i++)s.box([i*.06,.298,.074],[.036,.048,.027],stone)
      })
      s.box([0,.26,0],[.165,.033,.165],stone)
      if(t===.5){
        s.box([0,.321,0],[.106,.104,.107],lacquer)
        s.taper([0,.398,0],.176,.17,.093,.008,.064,slate)
        s.box([0,.427,0],[.113,.016,.012],slate)
      }
    })
  }
  for(let i=0;i<51;i++){
    const u=(i*.381966)%1*.92+.04,v=(.14+i*.6362)%1*.89+.055
    const [x,y,z]=terrain(u,v)
    if(Math.abs(z-path(u))>.136)cypress(s,x,y-.012,z,.055+.035*sin(i*4)**2,.012,i%2?'#214f36':'#3e7039')
  }
}

function potala(s:Structure){
  const oxblood=paint('#922e20'),ochre=paint('#bf652e')
  s.taper([0,.123,0],.975,.858,.87,.576,.21,paint('#ad8d70'))
  for(let i=0;i<11;i++){
    const x=-.431+i*.084
    s.taper([x,.127,.249+.036*cos(i*4)],.115,.24,.078,.108,.199+.014*(i%4),paint(i%2?'#95765b':'#b79b7a'))
  }
  const palace=(x:number,y:number,z:number,w:number,d:number,h:number,body:Finish,n:number)=>{
    s.taper([x,y+h/2,z],w,d,w*.928,d*.9,h,body)
    s.box([x,y+h-.016,z],[w*.97,.029,d*.935],oxblood)
    s.box([x,y+h+.006,z],[w*.987,.012,d*.971],ivory)
    const bays=Math.max(3,Math.floor(w/.036))
    for(let j=0;j<n;j++)for(let i=0;i<bays;i++){
      const px=x+((i+.5)/bays-.5)*w*.86
      const a=(j+.44)/(n+.45)
      for(const dir of [-1,1])s.box([px,y+h*a,z+dir*d*.5*(1-a*.1)],[.017,.025,.008],i%6===3?gilt:dark)
    }
    for(const side of [-1,1])for(let j=0;j<n;j++)for(let k=0;k<Math.floor(d/.053);k++){
      const a=(j+.44)/(n+.45)
      s.box([x+side*w*(1-a*.072)*.5,y+h*a,z-d*.36+.042*k],[.006,.025,.018],dark)
    }
  }
  palace(0,.167,0,.866,.494,.285,ivory,4)
  for(const dir of [-1,1]){
    palace(dir*.342,.172,.062,.175,.406,dir===1?.415:.35,ivory,5)
    palace(dir*.243,.42,-.037,.17,.361,dir>0?.311:.233,ivory,3)
    palace(dir*.177,.142,.263,.145,.128,.15,stone,2)
    stairs(s,dir*.187,.024,.318,.092,.264,.163,12)
  }
  palace(-.039,.415,-.059,.374,.417,.385,oxblood,5)
  palace(-.045,.689,-.1,.29,.262,.187,oxblood,2)
  palace(.055,.296,.21,.281,.118,.156,ochre,2)
  for(let k=-2;k<=2;k++){
    const x=k*.071-.044,y=(Math.abs(k)<2?.892:.824)
    s.box([x,y,-.093],[.058,.071,.092],lacquer)
    s.taper([x,y+.054,-.093],.079,.102,.039,.019,.047,gold)
    s.beam([x,y+.071,-.093],[x,y+.104,-.093],.005,gilt)
  }
  for(let j=0;j<4;j++)s.box([-.238+.114*j,.055+.036*j,.376-.016*j],[.26,.046,.063],ivory)
}

// Ridge and eave lines both lift at the corners of the tiled hip roofs.
function himeji(s:Structure){
  const tile=paint('#34485a'),plaster=paint('#f8f4e9',.085)
  const keep=(x:number,z:number,foot:number,w:number,n:number,h:number)=>{
    s.at([x,foot,z],0,()=>{
      s.taper([0,h*.102,0],w,w*.88,w*.77,w*.643,h*.21,paint('#948672'))
      const dy=h*.74/n
      for(let j=0;j<n;j++){
        const base=.201*h+j*dy,a=w*(.845-j/n*.413),b=a*.85
        s.box([0,base+dy*.4,0],[a*.79,dy*.917,b*.79],plaster)
        for(let k=0;k<4;k++)s.at([0,0,0],k*pi/2,()=>{
          const len=(k%2?b:a),depth=(k%2?a:b)
          for(let f=-2;f<=2;f++){
            s.box([len*f*.125,base+.38*dy,depth*.396],[len*.061,dy*.22,.005],slate)
          }
          const edge=(u:number,t:number):Point=>[(u-.5)*len*(1-t*.72),base+dy*(.665+.33*t+.106*(2*u-1)**4),depth*.5*(1-t*.82)]
          s.grid(10,3,edge,tile,true)
          s.rail(range(10,t=>edge(t,0)),.004,ivory)
          if((k+j)%2===0||j===n-1)pediment(s,0,base+dy*.72,depth*.305,len*.54,dy*.38,depth*.228,plaster,tile)
        })
        s.taper([0,base+.838*dy,0],a*.938,b*.938,a*.24,b*.18,dy*.29,tile)
        if(j===n-1)s.box([0,base+1.094*dy,0],[a*.56,.013,b*.067],gilt)
      }
    })
  }
  s.taper([0,.07,0],.952,.843,.81,.691,.104,stone)
  keep(-.067,-.071,.111,.516,5,.91)
  keep(.295,.05,.09,.293,3,.493)
  keep(-.305,.215,.089,.293,3,.415)
  s.box([.057,.163,.24],[.552,.106,.117],ivory)
  s.taper([.057,.251,.24],.569,.149,.52,.008,.076,tile)
  for(let i=0;i<6;i++)cypress(s,-.179+i*.092,.11,.328,.128+.04*cos(i),.033)
}

function marina(s:Structure){
  const facade=paint('#538798',.054,.98),deck=paint('#d4c39e')
  s.box([-.026,.069,0],[.877,.094,.414],stone)
  for(let i=-1;i<=1;i++){
    const x=i*.288-.044
    for(const sign of [-1,1]){
      const z=sign*.128
      s.taper([x,.45,z],.211,.111,.211,.092,.728,facade,0,-z*.75)
      for(const k of [-1,1])s.beam([x+k*.104,.09,z],[x+k*.104,.81,z*.25],.016,ivory)
      for(let j=0;j<16;j++){
        const t=j/16
        s.box([x,.124+.68*t,z*(1-t*.73)+sign*(.054-.009*t)],[.219,.007,.016],steel)
      }
    }
    for(let k=0;k<4;k++)s.box([x,.409+k*.095,0],[.203,.032,.171-.019*k],glass)
  }
  const curve=(t:number)=>.821+.255*(t-.395)**2
  const edge=(t:number,z:number,height:number):Point=>[-.486+.972*t,curve(t)+height,z*Math.sqrt(1-.988*Math.max(0,(t-.78)/.22)**2)]
  for(const side of [-1,1]){
    s.grid(32,2,(t,r)=>edge(t,side*(.099+r*.042),-.034+r*.075),deck,true)
    s.rail(range(32,t=>edge(t,side*.141,.04)),.006,ivory)
    s.rail(range(32,t=>edge(t,side*.122,.011)),.008,dark)
  }
  s.grid(32,2,(t,v)=>edge(t,(v-.5)*.28,.042),grass,true)
  s.grid(32,2,(t,v)=>edge(t,(v-.5)*.20,-.033),steel,true)
  s.grid(24,1,(t,v)=>edge(.101+.691*t,.004+.073*v,.048),water,true)
  for(const end of [0,1])s.panel([edge(end,.141,.041),edge(end,-.141,.041),edge(end,-.1,-.034),edge(end,.1,-.034)],ivory)
  for(let i=0;i<14;i++){
    const [x,y,z]=edge(.045+i*.063,-.078,.036)
    cypress(s,x,y,z,.048,.013)
  }
  s.oval([.382,.917,0],[.052,.062,.071],steel)
  s.box([-.035,.043,.244],[.834,.05,.163],water)
}

function angkor(s:Structure){
  const khmer=paint('#a78c60'),sandstone=paint('#b8996b')
  s.box([0,.041,0],[.975,.046,.95],water)
  for(let i=0;i<4;i++){
    const a=.841-i*.081
    s.taper([0,.092+i*.054,0],a,a,a-.045,a-.045,.057,i%2?khmer:stone)
  }
  for(let i=0;i<4;i++)s.at([0,0,0],i*pi/2,()=>{
    stairs(s,0,.059,.204,.109,.258,.248,13,khmer)
    s.box([0,.071,.385],[.151,.019,.218],sandstone)
    for(const side of [-1,1]){
      s.taper([side*.191,.339,.311],.271,.073,.241,.015,.068,sandstone)
      s.box([side*.191,.25,.313],[.269,.02,.09],khmer)
      for(let j=0;j<8;j++)s.column([side*(.073+j*.035),.284,.339],.007,.007,.071,stone,6)
    }
  })
  const prang=(x:number,z:number,h:number,r:number)=>{
    s.at([x,.277,z],0,()=>{
      s.box([0,h*.167,0],[r*1.5,h*.341,r*1.5],khmer)
      for(let i=0;i<4;i++)s.at([0,0,0],i*pi/2,()=>{
        s.box([0,h*.113,r*.745],[r*.52,h*.24,.011],dark)
        pediment(s,0,h*.239,r*.74,r*.91,h*.17,r*.48,khmer,sandstone)
      })
      for(let k=0;k<7;k++){
        const width=r*(.98-.09*k)
        const y=h*(.34+.076*k)
        s.column([0,y,0],width,width*.886,h*.084,k%2?khmer:sandstone,12)
        s.column([0,y,0],width*1.06,width*1.06,h*.018,stone,12)
        for(let i=0;i<8;i++)s.column(radial(i*pi/4,width*.83,y+.042*h),width*.17,width*.039,h*.127,sandstone,5)
      }
      s.turn(0,0,[[.79*h,.31*r],[.87*h,.364*r],[.94*h,.23*r],[h,.021*r]],sandstone,12)
    })
  }
  for(const x of [-.201,.201])for(const z of [-.194,.194])prang(x,z,.467,.078)
  prang(0,0,.721,.106)
}

function borobudur(s:Structure){
  const stonework=paint('#8b7863'),moulding=paint('#bcaa8c'),niche=paint('#574d43')
  for(let j=0;j<6;j++){
    const y=.068+j*.068,w=.923-.063*j
    s.box([0,y,0],[w,.079,w],stonework)
    s.box([0,y+.019,0],[w+.009,.014,w+.009],moulding)
    for(let k=0;k<4;k++)s.at([0,0,0],k*pi/2,()=>{
      for(let p=0;p<8;p++){
        const x=(p-3.5)*w*.115
        s.box([x,y+.024,w*.494],[.034,.057,.012],niche)
        s.column([x,y+.085,w*.478],.019,.004,.067,moulding,6)
      }
    })
  }
  for(let k=0;k<4;k++)s.at([0,0,0],k*pi/2,()=>stairs(s,0,.023,.241,.079,.42,.251,22,moulding))
  for(const [n,r,y] of [[32,.252,.482],[24,.181,.563],[16,.116,.65]]){
    s.ring(y-.033,r+.034,.081,stonework)
    for(let j=0;j<n;j++){
      const [x,,z]=radial(j*tau/n,r,y)
      s.column([x,y+.029,z],.022,.012,.067,moulding,8)
      s.column([x,y+.073,z],.008,.002,.034,stonework,6)
      for(let k=0;k<4;k++)s.box([x+.014*sin(k*pi/2),y+.034,z+.014*cos(k*pi/2)],[.009,.019,.009],niche)
    }
  }
  s.turn(0,0,[[.661,.085],[.738,.081],[.822,.062],[.854,.024],[.891,.018]],stonework,24)
  for(const y of [.694,.736,.864])s.ring(y,y>.8?.028:.083,.018,moulding)
  s.column([0,.929,0],.022,.005,.127,moulding,8)
}

function lotus(s:Structure){
  const porcelain=paint('#f6f8f3',.16),vein=paint('#afc3c4',.095)
  s.ring(.042,.486,.047,grass)
  s.ring(.071,.326,.039,ivory)
  for(let i=0;i<9;i++){
    const a=i*tau/9
    s.oval(radial(a,.371,.062),[.101,.014,.091],water,a)
    s.at([0,0,0],a+pi/9,()=>s.box([0,.066,.367],[.035,.018,.196],stone))
    const petal=(layer:number,u:number,v:number):Point=>{
      const angle=a+(layer===1?pi/9:0)
      const width=[.108,.137,.124][layer]*Math.pow(sin(v*pi)*.78+.09*(1-v)+.001,.59)
      const x=width*(2*u-1)
      const r=[.258,.219,.169][layer]+[.176,.011,-.112][layer]*v+
        [.006,.084,.103][layer]*sin(pi*v)+width*.475*(1-(2*u-1)**2)
      const y=.078+v*[.435,.732,.918][layer]-(2*u-1)**2*.047*sin(pi*v)
      return [r*sin(angle)+x*cos(angle),y,r*cos(angle)-x*sin(angle)]
    }
    for(let layer=0;layer<3;layer++){
      s.grid(8,14,(u,v)=>petal(layer,u,v),porcelain,true)
      for(const edge of [0,.5,1])s.rail(range(10,v=>petal(layer,edge,v)),edge===.5?.0019:.0035,vein)
    }
    s.column(radial(a,.252,.225),.027,.015,.262,steel,6)
  }
  s.ring(.274,.227,.338,glass)
}

function shwedagon(s:Structure){
  const leaf=paint('#e8ac37',.24),shine=paint('#ffdb74',.35)
  s.ring(.06,.48,.077,ivory)
  const stupa=(x:number,z:number,y:number,h:number,r:number,n:number)=>{
    const profile:[number,number][]=[[0,1],[.118,.86],[.16,.701],[.28,.612],[.32,.564],[.38,.742],[.426,.686],[.521,.449],[.545,.33],[.641,.172],[.885,.052],[.935,.038],[1,0]]
    s.turn(x,z,profile.map(([t,w])=>[y+t*h,w*r]),leaf,n)
    for(const [t,w] of [[.12,.891],[.269,.655],[.316,.651],[.38,.78],[.437,.712],[.547,.367],[.892,.115],[.936,.079]]){
      s.column([x,y+t*h,z],w*r,w*r*.988,h*.023,shine,n)
    }
    if(n===32)for(let k=0;k<9;k++)s.ring(y+(.621+k*.023)*h,r*(.235-k*.019),.006,shine,x,z)
  }
  stupa(0,0,.095,.897,.302,32)
  for(let k=0;k<16;k++){
    const [x,,z]=radial(k*tau/16,.355,.086)
    if(k%4===0){
      s.at([x,.084,z],k*tau/16,()=>{
        s.box([0,.064,0],[.116,.122,.129],lacquer)
        doorway(s,0,.012,.066,.059,.091,leaf)
        for(let i=0;i<3;i++){
          const a=.181-i*.046
          s.taper([0,.15+i*.041,0],a,a*.887,a*.436,a*.31,.063,i%2?leaf:jade)
        }
        s.column([0,.293,0],.032,0,.113,shine,8)
      })
    }else stupa(x,z,.09,k%2?.247:.38,k%2?.057:.084,12)
  }
  s.oval([0,.991,0],[.011,.008,.011],lamp)
}

// The Treasury has a split upper pediment, a round tholos and a central urn.
function petra(s:Structure){
  const rock=paint('#b7613d'),rose=paint('#dea174'),shadow=paint('#773a2f')
  s.box([0,.461,-.105],[.773,.885,.284],rock)
  for(let i=0;i<15;i++){
    const x=-.413+i*.059
    const h=.844+.131*(.5+.5*cos(i*3.69)),z=-.222+.038*sin(i*2)
    const offset=.014*cos(i*4)
    const bands=[[.018,.12,.365],[.17,.122,.331],[.29,.116,.296],[.32,.133,.29],[.496,.117,.242],[.727,.113,.264],[.801,.102,.215],[h,.077,.138]]
    const strata=bands.map(([y,w,d],j)=>rect(x+offset*y,y,z-.037*sin(j*1.4+i*3),w,d))
    for(let j=1;j<strata.length;j++){
      const color=paint(['#a95939','#c57549','#ce8156','#b76443','#c26c48'][j===3?2:(i+j)%5])
      s.loft(strata.slice(j-1,j+1),color,j===strata.length-1)
    }
  }
  for(const side of [-1,1])for(let k=0;k<4;k++){
    const x=side*(.393+.014*k)
    s.taper([x,.464,.019+k*.037],.119,.182,.068,.098,.86+.03*(k%3),rock,.01,.024)
  }
  stairs(s,0,.018,.176,.733,.071,.177,6,rose)
  s.box([0,.463,.043],[.702,.773,.044],shadow)
  s.box([0,.236,.073],[.164,.295,.044],rose)
  s.box([0,.202,.097],[.102,.24,.012],dark)
  s.box([0,.347,.096],[.203,.024,.065],rose)
  const column=(x:number,z:number,y:number,h:number,r:number)=>{
    s.column([x,y+h/2,z],r,r*.789,h,rose,12)
    s.box([x,y,z],[r*2.5,.033,r*2.5],rose)
    s.column([x,y+h-.018,z],r*.934,r*1.37,.04,rose,12)
    s.box([x,y+h,z],[r*2.83,.014,r*2.83],stone)
  }
  for(const x of [-.29,-.208,-.116,.116,.208,.29])column(x,.154,.079,.319,.025)
  s.box([0,.427,.112],[.686,.066,.177],rose)
  s.box([0,.45,.106],[.704,.013,.209],stone)
  pediment(s,0,.461,.169,.518,.092,.075,rose,stone)
  for(const sign of [-1,1]){
    const x=.211*sign
    s.box([x,.67,.103],[.176,.32,.076],rock)
    for(const delta of [-.064,.064])column(x+delta,.162,.531,.236,.018)
    s.box([x,.786,.13],[.191,.033,.134],rose)
    s.panel([[x-sign*.085,.803,.195],[x+sign*.1,.803,.195],[x-sign*.085,.887,.195]],rose)
    s.beam([x-sign*.085,.887,.199],[x+sign*.1,.803,.199],.008,stone)
  }
  s.column([0,.667,.123],.077,.077,.238,rock)
  for(let k=0;k<8;k++){
    const [x,,z]=radial(k*pi/4,.09,0)
    column(x,z+.133,.555,.221,.012)
  }
  s.ring(.79,.111,.032,rose,0,.131)
  s.column([0,.839,.131],.121,.022,.067,rose)
  s.oval([0,.895,.131],[.029,.043,.029],rose)
  s.ring(.941,.028,.014,stone,0,.131)
  s.column([0,.963,.131],.013,.005,.04,rose,8)
}

export const asiaModels={heaven,wall,potala,himeji,marina,angkor,borobudur,lotus,shwedagon,petra}
