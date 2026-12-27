import {
  type Structure, type Point, paint, rect, range, radial,
  stone, ivory, steel, dark, glass, gilt, lamp, water, grass, slate, sand, tau, pi, sin, cos,
} from './structure'

import {doorway,stairs} from './details'

const limestone=paint('#d9ab70',.066), ochre=paint('#b97e48',.06)
const sandstone=paint('#d99655',.057), shadow=paint('#66422c')

// Cut the limestone head from a sequence of octagonal sections. The
// headdress drops behind both ears into two separate folded side panels.
function sphinx(s:Structure){
  s.oval([0,.081,0],[.346,.064,.483],sand)
  s.taper([0,.172,-.083],.447,.689,.359,.529,.214,ochre)
  s.taper([0,.247,.175],.296,.223,.245,.18,.269,limestone)
  s.oval([0,.279,-.117],[.192,.162,.319],limestone)
  for(const sign of [-1,1]){
    s.oval([sign*.166,.273,-.258],[.107,.166,.167],ochre)
    s.oval([sign*.212,.166,-.115],[.077,.079,.18],sandstone)
    s.taper([sign*.116,.189,.294],.132,.364,.111,.333,.127,limestone)
    for(let j=-1;j<=1;j++)s.oval([sign*.116+j*.039,.184,.443],[.022,.057,.049],sandstone)
    s.oval([sign*.111,.328,.186],[.072,.188,.114],sandstone)
  }
  s.taper([0,.476,.148],.351,.276,.206,.189,.296,limestone)
  const head=(y:number,w:number,d:number,z:number):Point[]=>[
    [-w*.57,y,z+d],[w*.57,y,z+d],[w,y,z+.25*d],[w,y,z-.63*d],
    [w*.5,y,z-d],[-w*.5,y,z-d],[-w,y,z-.63*d],[-w,y,z+.25*d],
  ]
  s.loft([head(.597,.068,.068,.226),head(.664,.101,.091,.204),head(.798,.125,.111,.183),head(.899,.119,.104,.175)],limestone)
  s.loft([head(.796,.144,.135,.116),head(.913,.177,.149,.136),head(.983,.118,.119,.129)],sandstone)
  for(const sign of [-1,1]){
    s.oval([sign*.117,.752,.194],[.028,.067,.022],ochre)
    s.oval([sign*.047,.777,.296],[.026,.011,.004],shadow)
    s.beam([sign*.016,.809,.303],[sign*.071,.803,.293],.006,ochre)
    s.loft([rect(sign*.148,.446,.129,.154,.223),rect(sign*.151,.635,.115,.123,.194),rect(sign*.121,.879,.105,.074,.188)],sandstone)
    for(let i=0;i<7;i++)s.beam([sign*.095,.474+i*.037,.242-i*.005],[sign*(.22-i*.007),.479+i*.037,.226-i*.005],.004,ochre)
  }
  s.taper([0,.744,.295],.029,.019,.014,.017,.085,limestone)
  s.oval([0,.683,.296],[.038,.009,.008],ochre)
  s.taper([0,.723,.029],.15,.133,.21,.093,.289,sandstone,0,-.014)
  s.oval([0,.937,.29],[.014,.052,.014],gilt)
  s.rail([[0,.16,-.423],[.219,.135,-.416],[.274,.156,-.239],[.216,.14,.075]],.021,ochre)
}

function hassan(s:Structure){
  const tile=paint('#11705c',.132),wall=paint('#ecdfbf'),turquoise=paint('#2ca79b',.25)
  s.box([0,.038,0],[.976,.037,.957],water)
  s.box([0,.077,.012],[.936,.063,.796],stone)
  s.box([-.068,.201,-.043],[.659,.213,.48],wall)
  s.taper([-.068,.361,-.04],.698,.521,.43,.061,.117,tile)
  s.box([-.068,.423,-.041],[.466,.01,.052],gilt)
  for(const sign of [-1,1]){
    for(let i=0;i<8;i++){
      const x=-.348+.08*i
      s.at([x,.117,-.042+sign*.24],sign===1?0:pi,()=>doorway(s,0,0,.001,.043,.112,tile))
    }
    for(let i=0;i<6;i++)s.at([-.068+sign*.332,.117,-.232+i*.074],sign*pi*.5,()=>doorway(s,0,0,0,.04,.109,stone))
    s.taper([-.068,.269,-.042+sign*.23],.696,.113,.683,.027,.042,tile)
  }
  s.at([.304,0,.198],0,()=>{
    s.box([0,.136,0],[.224,.108,.219],stone)
    s.taper([0,.465,0],.184,.183,.16,.161,.67,wall)
    for(let side=0;side<4;side++)s.at([0,0,0],side*pi*.5,()=>{
      doorway(s,0,.147,.094,.084,.166,tile)
      s.box([0,.548,.086],[.119,.396,.009],tile)
      for(let k=0;k<6;k++){
        const y=.394+k*.055
        s.rail([[-.051,y,.092],[0,y+.047,.092],[.051,y,.092]],.004,stone)
        s.rail([[-.051,y,.093],[0,y-.047,.093],[.051,y,.093]],.003,turquoise)
      }
      for(let k=-1;k<=1;k++)s.box([k*.04,.778,.083],[.024,.031,.015],turquoise)
      s.box([0,.853,.054],[.066,.075,.006],tile)
    })
    for(const h of [.324,.368,.734,.803])s.box([0,h,0],[.198,.013,.198],ivory)
    s.box([0,.851,0],[.11,.089,.11],stone)
    s.taper([0,.918,0],.141,.141,.009,.009,.071,tile)
    s.beam([0,.941,0],[0,.995,0],.006,gilt)
    for(const y of [.956,.971,.985])s.oval([0,y,0],[.011,.007,.011],gilt)
  })
  for(let j=0;j<9;j++)s.box([-.404+j*.068,.113,.31],[.046,.006,.108],j%2?tile:ivory)
}

function djenne(s:Structure){
  const adobe=paint('#bb7044'),clay=paint('#cb8451'),timber=paint('#573627')
  s.taper([0,.083,0],.96,.889,.913,.81,.127,sand)
  s.taper([0,.281,-.042],.857,.59,.829,.562,.296,adobe)
  function buttress(x:number,z:number,h:number,r:number,tower=false){
    s.taper([x,.145+h*.45,z],r*2,r*1.72,r*1.19,r*1.067,h*.9,clay)
    s.column([x,.142+h*.91,z],r*.768,.005,h*.188,clay,8)
    if(tower)s.oval([x,.144+h, z],[.014,.024,.014],ivory)
    const n=tower?6:3
    for(let j=0;j<n;j++){
      const t=(j+.5)/n
      for(const sign of [-1,1])s.beam([x+sign*r*.319,.178+h*.76*t,z],[x+sign*r*.319,.178+h*.76*t,z+r+.034],.006,timber)
    }
  }
  for(let i=-6;i<=6;i++){
    const x=.063*i
    if(i%4===0){
      const h=i===0?.817:.718
      buttress(x,.262,h,.071,true)
      for(const sign of [-1,1])buttress(x+sign*.057,.269,h*.842,.024)
      s.box([x,.233,.323],[.032,.161,.014],shadow)
      s.box([x,.683,.302],[.021,.063,.021],shadow)
    }else buttress(x,.245,.366+(i%2)*.036,.031)
    s.taper([x,.381,-.322],.049,.063,.014,.027,.297,clay)
    for(let j=-2;j<=2;j++)s.column([x,.46,j*.078-.079],.014,0,.084,clay,6)
  }
  for(const side of [-1,1])for(let i=0;i<7;i++){
    const z=i*.079-.248
    s.at([side*.413,0,z],side*pi/2,()=>buttress(0,0,.413,.033))
  }
  for(const sign of [-1,1]){
    stairs(s,.149*sign,.141,.323,.105,.079,.152,6,limestone)
    doorway(s,.149*sign,.184,.279,.088,.16,ochre,shadow)
  }
}

function lalibela(s:Structure){
  const rust=paint('#a65136'),stonework=paint('#c3734a'),roof=paint('#da8659')
  // A single rock-cut Greek cross rises from an excavated trench.
  s.box([0,.05,0],[.952,.048,.949],shadow)
  for(let i=0;i<4;i++)s.at([0,0,0],i*pi/2,()=>{
    for(let j=-4;j<=4;j++){
      if(i===0&&Math.abs(j)<2)continue
      const y=.28+.038*sin(5*i+j*2)+.063*i
      s.taper([j*.105,y*.5,.432],.11,.118,.101,.092,y,ochre)
    }
    s.box([0,.311,.218],[.191,.451,.199],rust)
    s.box([0,.67,.218],[.191,.296,.199],stonework)
    for(const y of [.168,.405,.633,.793])s.box([0,y,.219],[.202,.024,.21],sandstone)
    for(let k=-1;k<=1;k++){
      const x=k*.056
      s.box([x,.299,.318],[.027,.109,.009],shadow)
      doorway(s,x,.507,.319,.033,.098,ochre,shadow)
    }
    for(const sign of [-1,1]){
      for(let k=0;k<2;k++)s.box([.098*sign,.537,.165+k*.067],[.009,.083,.021],shadow)
    }
    s.box([0,.857,.216],[.21,.102,.231],roof)
    for(let j=0;j<3;j++){
      const edge=.096-.026*j,length=.296-.029*j
      for(const sign of [-1,1])s.box([sign*edge,.915+j*.021,length/2+edge/2],[.013,.021,length-edge],j%2?rust:sand)
      s.box([0,.916+j*.021,length],[edge*2,.023,.015],j%2?rust:sand)
    }
    s.box([0,.978,.071],[.024,.018,.14],rust)
  })
  s.box([0,.495,0],[.252,.825,.252],stonework)
  s.box([0,.231,.355],[.143,.04,.102],stone)
  s.box([0,.317,.322],[.082,.164,.013],shadow)
  stairs(s,0,.069,.365,.117,.173,.121,9)
}

function simbel(s:Structure){
  const red=paint('#c77c47'),walls=paint('#d9985b'),sun=paint('#ebaf69')
  // The figures are carved into a battered cliff. The second colossal
  // statue preserves the collapsed upper section at its feet.
  for(let i=-6;i<=6;i++){
    const x=i*.069,h=.845+.122*cos(x*4)-.041*sin(i*8)
    const cliff=[rect(x,.018,-.091,.139,.702),rect(x,h*.21,-.13,.127,.606),
      rect(x,h*.442,-.157,.116,.548),rect(x,h*.49,-.166,.131,.566),rect(x,h*.68,-.172,.101,.481),
      rect(x,h*.84,-.179,.088,.424),rect(x+.018*cos(i),h,-.179,.062,.279)]
    for(let j=1;j<cliff.length;j++)s.loft(cliff.slice(j-1,j+1),[red,ochre,walls][(i*i+j)%3],j===cliff.length-1)
  }
  s.taper([0,.502,.057],.887,.257,.796,.147,.893,walls)
  s.box([0,.05,.314],[.83,.066,.274],sandstone)
  s.box([0,.93,.154],[.824,.044,.079],sun)
  for(let k=-9;k<=9;k++)s.taper([k*.041,.972,.154],.03,.031,.017,.016,.043,red)
  s.box([0,.277,.195],[.137,.458,.069],red)
  s.box([0,.259,.226],[.084,.317,.009],shadow)
  s.dial([0,.666,.167],.06,[0,0,1],sun)
  s.taper([0,.603,.173],.052,.042,.038,.023,.131,red)
  for(const x of [-.317,-.141,.141,.317]){
    s.at([x,0,0],0,()=>{
      s.box([0,.111,.307],[.173,.092,.27],ochre)
      s.box([0,.257,.233],[.163,.262,.13],sandstone)
      s.box([0,.365,.291],[.126,.091,.176],sun)
      for(const sign of [-1,1]){
        s.taper([.036*sign,.254,.353],.044,.061,.059,.079,.228,sandstone)
        s.oval([.036*sign,.374,.341],[.032,.049,.054],walls)
        s.oval([.036*sign,.178,.379],[.033,.026,.05],walls)
      }
      if(x===-.141){
        s.oval([-.081,.112,.394],[.072,.085,.083],red)
        return
      }
      s.taper([0,.496,.234],.121,.126,.143,.099,.261,walls)
      for(const sign of [-1,1]){
        s.beam([sign*.071,.561,.238],[sign*.071,.41,.267],.019,sandstone)
        s.beam([sign*.071,.419,.267],[sign*.044,.415,.342],.016,walls)
      }
      s.taper([0,.676,.219],.15,.069,.119,.083,.192,red)
      s.oval([0,.68,.256],[.049,.091,.059],sun)
      s.taper([0,.792,.214],.123,.114,.084,.091,.123,sandstone)
      s.oval([0,.719,.293],[.057,.011,.011],ochre)
      for(const sign of [-1,1])s.oval([sign*.023,.698,.309],[.012,.006,.004],shadow)
      s.taper([0,.601,.287],.021,.021,.018,.023,.091,ochre)
      s.oval([0,.669,.315],[.009,.021,.013],sandstone)
    })
  }
  stairs(s,0,.019,.231,.101,.102,.142,8)
}

function alexandria(s:Structure){
  const granite=paint('#ba9b7a'),aluminum=paint('#dce3d8'),pool=paint('#418ea2',.12)
  s.box([0,.056,0],[.965,.061,.957],pool)
  const circle=(a:number,h:number,r=.418):Point=>[r*sin(a),h,r*cos(a)]
  const slope=(z:number)=>.579-z*.951
  s.grid(72,1,(u,v)=>circle(u*tau,.069+v*(slope(.418*cos(u*tau))-.069)),granite)
  s.grid(72,2,(u,v)=>circle(u*tau,slope(.418*v*cos(u*tau)),.418*v),paint('#476f83',.1),true)
  // The tilted roof is divided into parallel fins and rows of north lights.
  for(let j=-10;j<=10;j++){
    const z=j*.039,x=Math.sqrt(.416**2-z*z)
    s.box([0,slope(z)+.018,z],[x*2,.037,.012],aluminum)
    for(let k=-6;k<6;k++){
      const xk=k*.069+.033
      if(xk*xk+(Math.abs(z)+.028)**2>.413**2)continue
      s.panel([[xk-.028,slope(z)+.012,z],[xk+.026,slope(z)+.012,z],
        [xk+.026,slope(z+.03)+.008,z+.03],[xk-.028,slope(z+.03)+.008,z+.03]],aluminum)
    }
  }
  for(let i=0;i<58;i++){
    const a=i*tau/58
    s.at(circle(a,0),a,()=>{
      for(let j=0;j<8&&.18+.094*j<slope(.418*cos(a));j++){
        const y=.137+.094*j
        const sign=(i+j)%2?1:-1
        s.beam([-.012,y+.021*sign,.002],[.01,y-.015*sign,.002],.0035,slate)
        if(i%3)s.beam([-.009,y-.018,.002],[.007,y-.017,.002],.003,slate)
      }
    })
  }
  s.oval([-.319,.208,.325],[.096,.151,.096],slate)
  s.ring(.156,.105,.018,steel,-.319,.325)
  s.box([.03,.129,.39],[.451,.047,.128],stone)
}

// Twin steel through-arches. The vertical hangers carry the road slab
// below the bottom chord, with masonry pylons outside the bearings.
function harbour(s:Structure){
  const iron=paint('#35505e',.1),silver=paint('#7c9297',.08),granite=paint('#c6af91')
  s.box([0,.048,0],[.981,.056,.684],water)
  s.box([0,.308,0],[.976,.046,.17],iron)
  s.box([0,.334,0],[.978,.012,.154],slate)
  for(let j=-10;j<=10;j++)s.box([j*.044,.343,0],[.021,.006,.004],ivory)
  for(const sign of [-1,1]){
    for(const side of [-1,1]){
      s.taper([sign*.427,.338,side*.106],.11,.091,.071,.076,.527,granite)
      s.box([sign*.427,.579,side*.106],[.091,.023,.09],stone)
      s.box([sign*.427,.529,side*.151],[.037,.06,.005],dark)
    }
    s.box([sign*.426,.204,0],[.141,.249,.302],granite)
  }
  const curve=(t:number,side:number,top:number):Point=>{
    const arch=4*t*(1-t)
    return [(t-.5)*.786,.192+arch*.692+top*(.211-.113*arch),side*.094]
  }
  for(const side of [-1,1]){
    for(let i=0;i<22;i++){
      const a=i/22,b=(i+1)/22
      for(const chord of [0,1])s.beam(curve(a,side,chord),curve(b,side,chord),.0077,iron)
      s.beam(curve(a,side,0),curve(a,side,1),.0047,iron)
      s.beam(curve(a,side,i%2),curve(b,side,1-i%2),.0049,silver)
      const [x,y,z]=curve(a,side,0)
      if(y>.33)s.beam([x,.313,z],[x,y,z],.0029,iron)
      if(side===1){
        s.beam(curve(a,1,1),curve(a,-1,1),.005,iron)
        s.beam(curve(a,i%2?1:-1,1),curve(b,i%2?-1:1,1),.003,silver)
      }
    }
    s.box([0,.353,side*.081],[.973,.013,.008],steel)
  }
}

function beehive(s:Structure){
  const copper=paint('#3b8178',.099),ribbon=paint('#255160',.053,.54),concrete=paint('#ecdfcb')
  s.taper([0,.085,-.025],.903,.814,.831,.773,.134,concrete)
  stairs(s,0,.021,.341,.47,.145,.154,12)
  s.ring(.219,.376,.136,ribbon)
  for(let j=0;j<9;j++){
    const r=.415-j*.023,y=.261+j*.066
    s.ring(y,r,.012,ivory)
    s.column([0,y+.032,0],r*.928,r*.886,.058,ribbon,32)
    for(let i=0;i<30;i++)s.beam(radial(i*tau/30,r*.982,y),radial(i*tau/30,r*.947,y+.058),.0044,concrete)
    s.ring(y+.055,r*.957,.009,steel)
  }
  s.turn(0,0,[[.844,.243],[.872,.251],[.893,.211],[.935,.159],[.968,.049],[.976,0]],copper,32)
  for(let i=0;i<24;i++)s.rail([radial(i*tau/24,.247,.868),radial(i*tau/24,.16,.933),radial(i*tau/24,.028,.975)],.003,steel)
  s.beam([0,.966,0],[0,.995,0],.005,gilt)
  for(let i=0;i<20;i++)s.column(radial(i*tau/20,.383,.205),.012,.011,.119,concrete,6)
  s.box([0,.247,.37],[.31,.022,.132],ivory)
}

function flinders(s:Structure){
  const ochre=paint('#e9af4b'),teal=paint('#367570'),red=paint('#942f1a'),pane=paint('#2f5a67',.11)
  s.box([0,.08,-.082],[.944,.097,.642],stone)
  for(let i=0;i<3;i++){
    const z=-.317+.165*i
    s.grid(10,1,(u,v)=>[(v-.5)*.904,.128+.149*sin(u*pi),z+.079*cos(u*pi)],pane,true)
    for(let j=0;j<10;j++)s.rail(range(8,t=>[(j-4.5)*.097,.129+.149*sin(t*pi),z+.079*cos(t*pi)]),.005,steel)
  }
  s.box([-.026,.219,.204],[.847,.364,.202],ochre)
  s.taper([-.026,.452,.204],.887,.237,.841,.014,.119,teal)
  for(let i=0;i<14;i++){
    const x=-.406+i*.059
    for(let k=0;k<2;k++)s.box([x,.215+k*.104,.307],[.034,.068,.011],pane)
    s.box([x,.222,.314],[.004,.322,.024],red)
  }
  for(let k=0;k<4;k++)s.box([-.014,.154+.081*k,.312],[.861,.013,.031],stone)
  s.at([-.284,0,.258],0,()=>{
    s.column([0,.303,0],.161,.141,.546,ochre,12)
    doorway(s,0,.042,.156,.173,.203,red,pane)
    doorway(s,0,.31,.144,.15,.188,red,pane)
    s.ring(.553,.155,.036,stone)
    s.turn(0,0,[[.571,.14],[.673,.126],[.759,.093],[.817,.033]],teal,24)
    for(let i=0;i<12;i++){
      const a=i*pi/6
      s.rail([radial(a,.141,.568),radial(a,.127,.677),radial(a,.096,.76),radial(a,.035,.815)],.004,steel)
    }
    s.column([0,.849,0],.025,.014,.083,ochre,8)
    s.oval([0,.891,0],[.027,.039,.027],teal)
    s.beam([0,.902,0],[0,.968,0],.004,gilt)
    for(let k=-3;k<=3;k++)s.dial([k*.029,.28,.163],.012,[0,0,1],lamp)
    stairs(s,0,.017,.156,.176,.053,.079,5)
  })
  s.at([.358,0,.185],0,()=>{
    s.box([0,.331,0],[.146,.594,.154],ochre)
    for(const y of [.49,.607,.79])s.box([0,y,0],[.169,.034,.173],ivory)
    s.box([0,.691,0],[.133,.158,.142],ochre)
    for(let i=0;i<4;i++)s.at([0,0,0],i*pi/2,()=>{
      s.dial([0,.701,.075],.055,[0,0,1],slate)
      s.dial([0,.701,.088],.044,[0,0,1],lamp)
      s.beam([-.026,.718,.099],[0,.696,.099],.004,dark)
      s.beam([0,.696,.099],[.022,.717,.099],.003,dark)
    })
    s.column([0,.876,0],.117,.012,.173,teal,4)
    s.beam([0,.943,0],[0,.996,0],.006,gilt)
  })
}

function canberra(s:Structure){
  const turf=paint('#769f56'),silver=paint('#c9d5da',.19)
  s.box([0,.089,0],[.967,.134,.803],grass)
  s.taper([0,.221,-.051],.812,.589,.561,.465,.168,stone)
  s.box([0,.29,.168],[.614,.183,.264],ivory)
  for(const side of [-1,1]){
    for(let j=0;j<12;j++){
      const t=j/12,x=side*(.439-.253*t),h=.145+.284*sin(t*pi*.67)
      s.box([x,h/2,-.077],[.024,h,.573-.298*t],turf)
    }
    s.box([0,.201,side*.264],[.716,.165,.046],glass)
    for(let j=-9;j<=9;j++)s.box([j*.038,.232,side*.308],[.018,.176,.041],ivory)
    s.box([0,.335,side*.308],[.746,.052,.082],stone)
    s.box([0,.356,side*.308],[.777,.016,.093],ivory)
    for(const k of [-1,1])s.taper([k*.164,.559,side*.104],.029,.044,.021,.027,.482,silver,-k*.156,-side*.091)
  }
  s.box([0,.158,.373],[.271,.023,.159],ivory)
  s.taper([0,.403,.247],.166,.088,.014,.038,.088,stone)
  s.box([0,.17,.374],[.213,.011,.132],water)
  s.box([0,.212,.322],[.187,.074,.046],dark)
  s.beam([0,.777,0],[0,.999,0],.009,steel)
  s.grid(12,3,(u,v)=>[u*.187,.866+.115*v+.009*sin(u*tau),.023*sin(u*tau)],paint('#244376'),true)
  s.box([.041,.951,.026],[.011,.051,.005],ivory)
  s.box([.041,.951,.027],[.075,.009,.005],ivory)
  for(const [x,y] of [[.051,.906],[.111,.923],[.143,.948],[.156,.889],[.17,.928]])s.oval([x,y,.023*sin(x/.187*tau)+.004],[.006,.009,.006],ivory)
}

export const southernModels={sphinx,hassan,djenne,lalibela,simbel,alexandria,harbour,beehive,flinders,canberra}
