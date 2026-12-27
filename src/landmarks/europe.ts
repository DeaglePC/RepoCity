import {
  type Structure, type Point, type Finish, paint, range, radial,
  stone, ivory, steel, dark, glass, gilt, lamp, beacon, jade, water, slate, sand, terracotta, tau, pi, sin, cos,
} from './structure'

import {doorway,pediment,stairs,cypress} from './details'

// Span a real void with a coffered vault. Each paired curve closes to the
// block above it, leaving a pickable opening through the entire depth.
function vault(s:Structure,y:number,r:number,rise:number,depth:number,body:Finish,n=12){
  for(let i=0;i<n;i++){
    const a=pi*i/n,b=pi*(i+1)/n
    const arch=(theta:number,z:number):Point=>[r*cos(theta),y+rise*sin(theta),z]
    for(const z of [-depth/2,depth/2])s.panel([arch(a,z),arch(b,z),[r*cos(b),y+rise+.009,z],[r*cos(a),y+rise+.009,z]],body)
    s.panel([arch(a,depth/2),arch(a,-depth/2),arch(b,-depth/2),arch(b,depth/2)],body)
  }
}

function colosseum(s:Structure){
  const travertine=paint('#e2bc8c'),clay=paint('#a9653e'),interior=paint('#b78159')
  s.oval([0,.049,0],[.29,.032,.224],sand)
  const cell=(a:number,r:number,y:number):Point=>[sin(a)*r,y,cos(a)*r*.795]
  const count=38
  for(let i=0;i<count;i++){
    const a=tau*i/count,b=tau*(i+1)/count
    // Stepped seating and the exposed radial walls of the hypogeum.
    for(let j=0;j<7;j++){
      const r=.207+j*.024,y=.064+j*.044
      s.panel([cell(a,r,y),cell(b,r,y),cell(b,r+.025,y),cell(a,r+.025,y)],j%2?interior:travertine)
      s.panel([cell(a,r,.038),cell(b,r,.038),cell(b,r,y),cell(a,r,y)],clay)
    }
    const tiers=i<7||i>31?2:i===7||i===31?3:4
    for(let k=0;k<tiers;k++){
      const y=.026+k*.233,r=.439-.004*k
      const span=2*r*sin(pi/count)*(1-.205*sin(a)**2)
      const [x,,z]=cell((a+b)/2,r,0)
      const angle=Math.atan2(sin(a)+sin(b),.795*(cos(a)+cos(b)))
      const tanAngle=Math.atan2(.795*sin((a+b)/2),cos((a+b)/2))
      s.at([x,y,z],tanAngle,()=>{
        if(k<3){
          for(const sign of [-1,1])s.box([sign*span*.408,.104,0],[span*.21,.2,.061],travertine)
          vault(s,.127,span*.313,.065,.061,travertine,6)
          s.column([-span*.494,.097,.033],.007,.006,.184,stone,7)
        }else{
          s.box([0,.101,0],[span*1.08,.202,.062],travertine)
          if(i%2===0)s.box([0,.114,.032],[.024,.059,.007],slate)
          s.box([-span*.407,.137,.035],[.011,.19,.009],stone)
        }
        s.box([0,.209,0],[span*1.1,.024,.079],stone)
        s.box([0,.225,0],[span*1.11,.015,.082],sand)
        if(k===3&&i%3)s.box([-.019,.247,.027],[.014,.051,.021],travertine)
      })
      if(k===0)s.at(cell(a,.396,.209),angle,()=>s.box([0,0,0],[.013,.358,.088],interior))
    }
  }
  for(let i=-4;i<5;i++){
    const d=.106*Math.sqrt(1-(i/5)**2)
    s.box([i*.033,.081,0],[.012,.042,2*d],clay)
  }
  for(const z of [-.061,0,.061])s.box([0,.091,z],[.277,.032,.013],interior)
}

function arc(s:Structure){
  const limestone=paint('#ead4ae'),relief=paint('#c39b6d')
  s.ring(.032,.477,.029,stone)
  for(const side of [-1,1]){
    const x=side*.293
    for(const sign of [-1,1]){
      s.box([x,.317,sign*.157],[.241,.548,.164],limestone)
      s.box([x,.095,sign*.157],[.253,.084,.179],stone)
    }
    s.at([x,0,0],pi/2,()=>vault(s,.225,.075,.085,.241,limestone))
    s.box([x,.46,0],[.241,.293,.199],limestone)
    s.box([x,.644,0],[.241,.135,.476],limestone)
    for(const sign of [-1,1])s.at([x,0,0],sign<0?pi:0,()=>{
      s.box([0,.31,.243],[.17,.282,.016],relief)
      s.box([0,.17,.258],[.188,.026,.044],stone)
      for(let j=-1;j<=1;j++){
        const h=j===0?.189:.132
        s.taper([j*.046,.178+h*.5,.264],.048,.046,.033,.021,h,limestone,j*.009)
        s.oval([j*.05,.192+h,.265],[.019,.019,.021],stone)
      }
      s.rail([[-.069,.429,.269],[0,.364,.28],[.071,.458,.263]],.012,stone)
      s.box([0,.498,.246],[.183,.049,.018],stone)
    })
  }
  vault(s,.52,.173,.18,.478,limestone,24)
  s.box([0,.75,0],[.826,.087,.478],limestone)
  for(const sign of [-1,1]){
    s.rail(range(28,t=>[.182*cos(t*pi),.52+.188*sin(t*pi),sign*.241]),.012,ivory)
    for(let j=-13;j<=13;j++)s.box([j*.029,.757,sign*.242],[.013,.047,.01],relief)
  }
  s.box([0,.814,0],[.88,.052,.526],ivory)
  s.box([0,.894,0],[.825,.116,.46],limestone)
  for(let i=0;i<4;i++)s.at([0,0,0],i*pi/2,()=>{
    const n=i%2?3:6
    for(let j=-n;j<=n;j++)s.box([j*.062,.892,i%2?.415:.234],[.047,.076,.016],relief)
  })
  s.box([0,.957,0],[.87,.028,.497],stone)
  s.box([0,.979,0],[.799,.024,.43],slate)
}

function bridge(s:Structure){
  const blue=paint('#268fbc',.16),masonry=paint('#dac9ae'),caps=paint('#234764')
  s.box([0,.052,0],[.973,.069,.651],water)
  for(const side of [-1,1]){
    const x=side*.205
    s.box([side*.461,.147,0],[.06,.211,.208],masonry)
    s.box([side*.461,.231,0],[.071,.025,.215],stone)
    s.oval([x,.123,0],[.099,.074,.191],stone)
    for(const z of [-.091,.091]){
      s.taper([x,.458,z],.131,.093,.111,.08,.59,masonry)
      for(const dx of [-.055,.055]){
        s.box([x+dx,.487,z],[.022,.647,.091],stone)
        s.column([x+dx,.844,z],.029,.003,.118,caps,4)
        s.oval([x+dx,.907,z],[.008,.019,.008],gilt)
      }
      for(let i=0;i<4;i++){
        const y=.312+i*.109
        s.box([x,y,z],[.146,.016,.099],ivory)
        for(const offset of [-.021,.021])s.box([x+offset,y+.048,z*1.483],[.016,.061,.016],dark)
      }
      s.column([x,.852,z],.077,.013,.22,caps,4)
      s.beam([x,.944,z],[x,.997,z],.004,gilt)
    }
    s.box([x,.563,0],[.111,.306,.198],masonry)
    s.at([x,0,0],pi/2,()=>vault(s,.402,.058,.085,.124,masonry))
    s.box([side*.342,.254,0],[.3,.032,.17],blue)
    for(const z of [-.082,.082]){
      const cable=(t:number):Point=>[side*(.222+.26*t),.676-.371*t-.12*sin(pi*t),z]
      s.rail(range(14,cable),.009,blue)
      for(let k=1;k<=9;k++){
        const p=cable(k/10)
        s.beam(p,[p[0],.254,z],.003,ivory)
      }
    }
    s.box([side*.099,.254,0],[.197,.029,.166],slate)
  }
  for(const z of [-.073,.073]){
    s.box([0,.653,z],[.32,.048,.033],blue)
    s.box([0,.687,z],[.32,.009,.037],ivory)
    for(let i=-5;i<=5;i++)s.beam([i*.027,.633,z*1.24],[(i+.8)*.027,.679,z*1.24],.004,ivory)
    s.box([0,.273,z],[.971,.012,.008],ivory)
  }
}

function sagrada(s:Structure){
  const honey=paint('#c48e50'),rock=paint('#c9ad8e'),tiles=[terracotta,jade,gilt,glass]
  s.box([0,.135,0],[.641,.227,.725],rock)
  for(let i=0;i<4;i++)s.at([0,0,0],i*pi/2,()=>{
    for(let j=-3;j<=3;j++){
      const x=j*.087
      s.taper([x,.203,.32],.094,.083,.011,.017,.292,honey)
      const apex=.349+.022*cos(j*2.1)
      s.column([x,apex-.071,.336],.042,.002,.144,j%2?honey:rock,7)
      s.oval([x,apex,.336],[.017,.012,.017],tiles[(j+3)%4])
      if(Math.abs(j)>=2){
        doorway(s,x,.054,.37,.049,.133,stone)
        s.beam([x,.069,.411],[x,.284,.341],.012,honey)
        s.taper([x,.098,.397],.023,.044,.012,.023,.16,stone)
      }
    }
    for(let k=-1;k<=1;k++){
      s.taper([k*.113,.184,.387],.14,.118,.009,.026,.311,rock)
      doorway(s,k*.114,.032,.445,.08,.133,honey,dark)
      for(const side of [-1,1])s.beam([k*.114+side*.041,.128,.449],[k*.114,.202,.417],.009,stone)
    }
    s.dial([0,.238,.411],.064,[0,0,1],gilt)
    s.dial([0,.238,.423],.054,[0,0,1],glass)
    for(let n=0;n<10;n++)s.beam([0,.238,.433],[.051*sin(n*tau/10),.238+.034*cos(n*tau/10),.433],.003,stone)
    s.column([0,.297,.382],.026,.004,.163,gilt,8)
  })
  // The Nativity and Passion facades each have four pierced pinnacles.
  const pinnacle=(x:number,z:number,h:number,r:number,accent:Finish,main=false)=>{
    s.at([x,.204,z],0,()=>{
      const n=main?10:6
      s.turn(0,0,[[0,r],[h*.22,r*.989],[h*.526,r*.78],[h*.72,r*.55],[h*.87,r*.24]],honey,14)
      for(let i=0;i<n;i++)s.at([0,0,0],tau*i/n,()=>{
        for(let j=0;j<6;j++){
          const a=j/6,y=h*(.22+.092*j)
          const depth=r*(1.03-.392*a-.171*a*a)
          s.taper([0,y,depth],r*.302,.009,r*.242,.009,h*.063,slate,0,-r*.052)
        }
        s.rail([[0,h*.083,r],[0,h*.362,r*.93],[0,h*.69,r*.62],[0,h*.875,r*.25]],r*.067,stone)
      })
      s.column([0,h*.87,0],r*.33,r*.108,h*.119,gilt,8)
      s.oval([0,h*.939,0],[r*.32,.026*h,r*.32],accent)
      if(main){
        s.box([0,h*.976,0],[.021,.056,.024],ivory)
        for(const a of [0,pi/2])s.box([0,h*.978,0],[.088,.012,.014],ivory,a)
      }else s.column([0,h*.97,0],r*.15,.002,h*.052,accent,6)
    })
  }
  for(const dir of [-1,1])for(const side of [-1,1]){
    pinnacle(dir*.222,side*.286,.399,.06,tiles[side+1])
    pinnacle(dir*.084,side*.286,.498,.056,tiles[dir+2])
    pinnacle(dir*.109,side*.112,.546,.061,ivory)
    pinnacle(dir*.298,side*.087,.407,.052,gilt)
  }
  pinnacle(0,0,.784,.096,ivory,true)
  pinnacle(0,-.204,.689,.071,steel)
}

function neuschwanstein(s:Structure){
  const chalk=paint('#fff1cd'),roof=paint('#43698c'),tile=paint('#a94523')
  s.taper([0,.099,0],.947,.824,.778,.702,.161,paint('#8e9178'))
  const tower=(x:number,z:number,h:number,r:number)=>{
    const body=h*.733
    s.column([x,body/2+.153,z],r,r*.943,body,chalk,14)
    for(const t of [.46,.86,.985])s.column([x,.153+t*body,z],r*1.08,r*1.08,.015,stone,16)
    for(let i=0;i<8;i++)s.at([x,0,z],i*pi/4,()=>{
      for(let j=0;j<3;j++)s.box([0,.151+(.36+j*.256)*body,r*.95],[r*.286,h*.062,.007],dark)
    })
    s.column([x,.154+h*.86,z],r*1.24,.004,h*.254,roof,16)
    s.beam([x,.15+h*.961,z],[x,.17+h,z],.004,gilt)
  }
  const keep=(x:number,z:number,w:number,d:number,h:number,body:Finish)=>{
    s.box([x,.158+h*.5,z],[w,h,d],body)
    s.box([x,.159+h*.93,z],[w+.023,.018,d+.023],stone)
    s.taper([x,.227+h,z],w+.055,d+.04,w*.847,.004,.157,roof)
    for(const side of [-1,1])for(let i=-3;i<=3;i++){
      for(let k=0;k<4;k++)s.box([x+i*w*.125,.205+h*.207*k,z+side*d*.503],[.019,.041,.01],dark)
      if(i%2===0)s.column([x+i*w*.112,.155+h*1.16,z+side*d*.377],.038,.001,.085,roof,4)
    }
  }
  keep(-.077,-.087,.559,.266,.408,chalk)
  keep(.159,.189,.295,.148,.192,tile)
  doorway(s,.16,.153,.269,.069,.129,ivory)
  for(const [x,z,h,r] of [[-.305,-.21,.627,.065],[-.282,.013,.823,.079],[.164,-.187,.715,.063],[.337,.181,.479,.052],[.049,.178,.416,.044],[-.358,.213,.354,.063]]){
    tower(x,z,h,r)
  }
  for(let i=0;i<11;i++){
    const x=-.405+i*.081
    if(Math.abs(x-.16)>.09)cypress(s,x,.088,.361,.145+.04*sin(i*2),.031)
    s.taper([x,.12,-.36],.112,.201,.046,.134,.145+.055*sin(i*3),paint(i%2?'#848270':'#a9a38b'))
  }
  stairs(s,.164,.158,.258,.101,.031,.115,6)
  stairs(s,.164,.027,.37,.109,.153,.105,7)
}

// Eight satellite chapels surround the central tented church. The spiral
// stripes follow the swelling onion profile instead of a projected texture.
function basil(s:Structure){
  const red=paint('#ad3423'),malachite=paint('#19825f'),blue=paint('#167da2')
  const colors=[[malachite,ivory],[red,gilt],[blue,ivory],[jade,gilt],[red,ivory],[blue,gilt],[malachite,ivory],[red,jade]]
  s.column([0,.103,0],.416,.411,.164,red,8)
  s.column([0,.208,0],.382,.369,.126,ivory,8)
  for(let i=0;i<16;i++)s.at([0,0,0],i*pi/8,()=>{
    doorway(s,0,.04,.405,.083,.109,stone)
    s.box([0,.166,.398],[.106,.019,.047],ivory)
  })
  const church=(r:number,h:number,index:number)=>{
    const [a,b]=colors[index]
    s.column([0,.158+h*.248,0],r*.94,r*.873,h*.562,red,8)
    for(let j=0;j<8;j++)s.at([0,.143,0],tau*(j+.5)/8,()=>{
      s.box([0,h*.221,r*.864],[r*.117,h*.382,.013],ivory)
      s.box([0,h*.404,r*.779],[r*.281,h*.141,.018],dark)
      s.beam([-r*.312,h*.443,r*.783],[0,h*.545,r*.836],.007,ivory)
      s.beam([r*.312,h*.443,r*.783],[0,h*.545,r*.836],.007,ivory)
    })
    const y=.152+h*.513
    for(let j=0;j<3;j++)s.column([0,y+h*.029*j,0],r*(1.09-j*.13),r*(.96-j*.13),h*.033,j===1?malachite:ivory,8)
    const start=y+h*.063
    const profile=[.56,.879,1,1.018,.947,.765,.531,.293,.117,.012]
    const ring=(j:number,angle:number):Point=>radial(angle+j*(index%2?.152:.087),r*profile[j],start+j*h*.03)
    for(let j=0;j<9;j++)for(let k=0;k<20;k++){
      const t=tau*k/20,u=tau*(k+1)/20
      const shade=(k+(index===4?j:0))%2?a:b
      s.panel([ring(j,t),ring(j,u),ring(j+1,u),ring(j+1,t)],shade,false)
    }
    s.beam([0,start+h*.255,0],[0,start+h*.404,0],.004,gilt)
    s.beam([-r*.177,start+h*.359,0],[r*.177,start+h*.359,0],.004,gilt)
  }
  for(let i=0;i<8;i++){
    const t=i*tau/8
    s.at(radial(t,.298,0),t,()=>church(i%2?.079:.111,i%2?.414:.588,i))
  }
  s.column([0,.386,0],.183,.138,.464,red,8)
  s.column([0,.683,0],.156,.054,.331,malachite,8)
  for(let k=0;k<8;k++)s.beam(radial(k*pi/4,.157,.517),radial(k*pi/4,.038,.859),.009,ivory)
  for(let j=0;j<7;j++)s.ring(.558+j*.041,.148-.013*j,.007,gilt)
  s.oval([0,.878,0],[.058,.066,.058],gilt)
  s.beam([0,.919,0],[0,.994,0],.005,gilt)
  s.beam([-.024,.969,0],[.024,.969,0],.006,gilt)
  stairs(s,0,.02,.407,.14,.146,.073,6)
}

function parthenon(s:Structure){
  const marble=paint('#efe0c2'),ochre=paint('#ad7851')
  for(let j=0;j<3;j++)s.box([0,.05+j*.054,0],[.608-.04*j,.054,.981-.028*j],stone)
  s.box([0,.403,0],[.299,.457,.573],ochre)
  for(const side of [-1,1]){
    s.box([0,.385,side*.286],[.118,.391,.009],slate)
    s.box([0,.595,side*.29],[.14,.027,.019],stone)
  }
  // Eight Doric columns across the facade, seventeen in each long row.
  for(let i=0;i<8;i++)for(let j=0;j<17;j++){
    if(i!==0&&i!==7&&j!==0&&j!==16)continue
    const x=(i-3.5)*.065,z=(j-8)*.052
    s.column([x,.411,z],.021,.016,.451,marble,12)
    s.column([x,.645,z],.017,.026,.044,marble,12)
    s.box([x,.672,z],[.05,.025,.051],stone)
  }
  for(const side of [-1,1]){
    s.box([0,.712,side*.406],[.529,.083,.077],marble)
    s.box([0,.766,side*.404],[.569,.035,.115],stone)
    s.box([side*.226,.712,0],[.086,.083,.745],marble)
    s.box([side*.233,.766,0],[.099,.035,.698],stone)
    s.panel([[side*.258,.79,-.438],[side*.112,.89,-.438],[side*.112,.89,.438],[side*.258,.79,.438]],stone)
  }
  for(let j=-8;j<=8;j++)for(const side of [-1,1])s.box([side*.264,.713,j*.053],[.012,.053,.022],ochre)
  // A broken cella roof, open to the sky as in the ruins.
  for(const sign of [-1,1]){
    const z=sign*.428
    const t:Point[]=[[-.274,.782,z],[0,.974,z],[.27,.782,z]]
    s.panel(t,stone)
    s.rail(t,.013,marble)
    for(let k=-3;k<=3;k++){
      const h=.1-.023*Math.abs(k)
      s.taper([k*.057,.79+h/2,z+sign*.016],.034,.024,.024,.018,h,marble)
      s.oval([k*.057,.799+h,z+sign*.016],[.011,.018,.013],marble)
    }
    s.beam([sign*.253,.797,-.426],[sign*.253,.797,.426],.013,stone)
  }
}

function atomium(s:Structure){
  const silver=paint('#a8c1d2',.099)
  // Body-centred cubic unit cell balanced on a single vertex.
  const nodes:Point[]=[[0,.115,0],[0,.896,0],[0,.505,0]]
  for(let i=0;i<6;i++)nodes.push(radial(i*pi/3+.12,.345,i%2?.643:.37))
  for(let i=0;i<6;i++){
    const origin=nodes[i+3]
    s.beam(origin,nodes[(i+1)%6+3],.022,steel)
    s.beam(origin,nodes[i%2],.023,silver)
    s.beam(origin,nodes[2],.026,silver)
    if(!(i%2))s.beam(origin,radial(i*pi/3+.12,.281,.035),.026,slate)
  }
  s.beam(nodes[0],nodes[1],.031,steel)
  for(const [x,y,z] of nodes){
    s.ballAt([x,y,z],.121,silver)
    s.ring(y,.122,.009,glass,x,z)
    s.ring(y+.022,.118,.004,ivory,x,z)
    s.rail(range(20,t=>[x+.12*sin(t*tau),y+.084*cos(t*tau),z]),.004,steel)
  }
  s.ring(.047,.226,.055,glass)
  s.ring(.081,.23,.013,ivory)
  s.oval([0,.986,0],[.012,.011,.012],beacon)
}

function hagia(s:Structure){
  const pink=paint('#c77658'),lead=paint('#677487'),white=paint('#f7deb7')
  const dome=(x:number,z:number,y:number,r:number,h:number)=>{
    s.column([x,y-h*.228,z],r,r,h*.49,white,24)
    s.oval([x,y,z],[r,h,r],lead)
    s.column([x,y+.013,z],r*1.04,r*1.04,.018,steel,24)
    for(let i=0;i<16;i++){
      const a=i*pi/8
      s.at([x,y,z],a,()=>{
        s.box([0,-.046,r],[r*.095,h*.249,.008],slate)
        s.rail(range(6,t=>[0,h*sin(pi*t*.5),r*cos(pi*t*.5)]),.0038,steel)
      })
    }
    s.beam([x,y+h*.87,z],[x,y+h+.06,z],.006,gilt)
    s.oval([x,y+h+.061,z],[.013,.015,.013],gilt)
  }
  s.box([0,.246,0],[.687,.425,.688],pink)
  s.box([0,.431,0],[.535,.303,.463],white)
  for(const side of [-1,1]){
    dome(0,side*.24,.474,.171,.153)
    for(const sign of [-1,1]){
      const x=side*.412,z=sign*.391
      s.column([x,.117,z],.061,.05,.189,pink,8)
      s.column([x,.486,z],.038,.021,.585,side===1?white:pink,12)
      for(let i=0;i<3;i++)s.ring(.685+.051*i,.039,.021,ivory,x,z)
      s.column([x,.889,z],.042,0,.213,lead,12)
      dome(side*.195,sign*.28,.324,.103,.128)
      s.taper([side*.278,.293,sign*.182],.184,.083,.08,.086,.536,pink)
    }
    for(let i=-3;i<=3;i++)doorway(s,i*.081,.063,side*.351,.043,.137,white)
    for(let j=-3;j<=3;j++){
      s.box([side*.339,.244,j*.09],[.081,.411,.04],white)
      for(let k=0;k<3;k++)s.box([side*.381,.12+.116*k,j*.09],[.01,.063,.022],dark)
    }
    s.rail(range(18,t=>[side*.274,.323+.234*sin(t*pi),.161*cos(t*pi)]),.014,pink)
  }
  dome(0,0,.628,.237,.23)
}

function hallgrim(s:Structure){
  const cement=paint('#c1bda9'),shadow=paint('#777b7d')
  s.box([0,.172,-.164],[.339,.308,.531],cement)
  pediment(s,0,.315,-.152,.392,.093,.574,slate,steel)
  s.column([0,.184,-.368],.118,.118,.336,cement,12)
  s.column([0,.369,-.369],.122,.016,.094,slate,14)
  for(let i=0;i<7;i++)s.at([0,0,-.367],pi+(i-3)*.392,()=>{
    s.box([0,.196,.118],[.015,.197,.01],glass)
  })
  for(const side of [-1,1])for(let i=0;i<6;i++)s.box([side*.172,.196,-.282+i*.067],[.016,.198,.026],glass)
  for(let i=0;i<16;i++){
    const t=i/15,h=.119+.568*(1-t)**3.8
    for(const sign of [-1,1]){
      const x=sign*(.102+i*.024)
      const z=.252-.117*Math.sin(t*1.36)
      s.column([x,.021+h*.5,z],.019,.018,h,cement,6)
      s.taper([x,.023+h*.4,z-.083],.024,.155,.024,.066,h*.8,shadow,0,.043)
      if(i<7)s.column([sign*.18,.185,-.313+i*.067],.019,.016,.31,stone,6)
    }
  }
  s.taper([0,.412,.211],.226,.224,.124,.148,.772,cement)
  for(const x of [-.075,-.05,-.025,0,.025,.05,.075]){
    s.box([x,.409,.318-Math.abs(x)*.104],[.016,.434,.024],shadow)
    s.box([x,.41,.332-Math.abs(x)*.105],[.008,.427,.012],ivory)
  }
  s.box([0,.739,.211],[.149,.161,.157],cement)
  for(const sign of [-1,1]){
    s.column([sign*.074,.756,.252],.018,.017,.268,stone,6)
    s.column([sign*.074,.756,.172],.018,.017,.268,stone,6)
  }
  for(let i=0;i<4;i++)s.at([0,0,.211],i*pi/2,()=>{
    s.dial([0,.705,.083],.056,[0,0,1],dark)
    s.dial([0,.705,.093],.045,[0,0,1],lamp)
    s.beam([-.029,.714,.104],[0,.705,.104],.004,slate)
    s.beam([.014,.726,.104],[0,.705,.104],.004,slate)
    for(const x of [-.03,0,.03])s.box([x,.778,.084],[.015,.069,.018],slate)
  })
  s.column([0,.868,.211],.091,.018,.137,slate,4)
  s.beam([0,.919,.211],[0,.997,.211],.006,steel)
  s.box([0,.968,.211],[.052,.006,.011],steel)
  s.box([0,.126,.343],[.189,.172,.055],ivory)
  doorway(s,0,.039,.376,.115,.119,stone)
}

export const europeModels={colosseum,arc,bridge,sagrada,neuschwanstein,basil,parthenon,atomium,hagia,hallgrim}
