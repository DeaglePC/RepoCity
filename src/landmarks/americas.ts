import {
  type Structure, type Point, paint, range, radial, stone,
  ivory, steel, dark, glass, gilt, lamp, beacon, bronze, water, grass, slate, tau, pi, sin, cos,
} from './structure'

import {doorway,pediment,stairs} from './details'

const copper=paint('#418e80',.07),patina=paint('#64ab96',.09),fold=paint('#31665e',.048)

// A star fort, rusticated pedestal and a pleated figure with a separate
// crown, tablet, sleeve, gauntlet, torch basket and gilded flame.
function liberty(s:Structure){
  for(let i=0;i<11;i++){
    const a=tau*i/11
    s.at([0,0,0],a,()=>{
      s.taper([0,.042,.331],.18,.217,.16,.157,.045,bronze)
      s.taper([0,.072,.325],.173,.146,.151,.136,.018,grass)
    })
  }
  s.column([0,.074,0],.351,.299,.071,stone,11)
  s.box([0,.129,0],[.438,.064,.438],stone)
  s.taper([0,.234,0],.386,.373,.268,.269,.163,paint('#cbb28c'))
  for(const [y,w] of [[.158,.433],[.251,.341],[.321,.359],[.36,.341],[.383,.278]])s.box([0,y,0],[w,.016,w],ivory)
  for(let j=0;j<4;j++)s.at([0,0,0],j*pi/2,()=>{
    s.box([0,.338,.12],[.249,.043,.026],slate)
    for(let k=-2;k<=2;k++)s.box([k*.046,.343,.143],[.021,.043,.039],stone)
    s.box([0,.211,.171],[.122,.047,.016],dark)
    for(let k=-1;k<=1;k++)s.box([k*.041,.21,.181],[.012,.049,.012],stone)
  })
  // The weight rests on one leg, shifting the folds away from the tablet.
  const robe=(a:number,t:number):Point=>{
    const r=.144-.062*t+.031*t**7+.014*sin(a*13+t*3)*(1-t*.7)
    return [.021-.043*t+r*sin(a),.392+.354*t,.007+r*cos(a)*.754+.031*sin(a*2+.79)*sin(t*pi)]
  }
  s.grid(52,14,(u,t)=>robe(u*tau,t),copper)
  for(let j=0;j<12;j++)s.rail(range(7,t=>robe(tau*j/12+.13*t,t)),.004,patina)
  s.oval([0,.73,.006],[.133,.043,.087],copper)
  for(let j=0;j<5;j++)s.rail([[-.116,.729-.027*j,.044],[.011,.681-j*.031,.118],[.117,.712-j*.026,.058]],.009,patina)
  s.column([-.018,.782,0],.044,.036,.068,copper,10)
  s.oval([-.018,.814,.009],[.069,.043,.073],copper)
  s.oval([-.018,.808,.047],[.048,.032,.047],patina)
  s.taper([-.018,.809,.097],.015,.015,.007,.008,.014,copper)
  for(const side of [-1,1])s.oval([-.018+side*.023,.816,.086],[.012,.002,.006],fold)
  s.ring(.832,.084,.018,fold,-.018)
  s.ring(.843,.086,.006,patina,-.018)
  for(let i=-3;i<=3;i++){
    const a=i*.53
    s.beam([-.018+.068*sin(a),.839,.014],[-.018+.158*sin(a),.849+.052*cos(a),.021],.008,patina)
    s.box([-.018+.077*sin(a),.833,.077*cos(a)],[.009,.016,.009],gilt,a)
  }
  s.beam([.078,.727,0],[.156,.629,.087],.05,copper)
  s.beam([.15,.632,.087],[.135,.702,.147],.034,patina)
  s.box([.128,.718,.142],[.143,.099,.03],fold,-.56)
  s.box([.128,.766,.142],[.144,.006,.033],patina,-.56)
  s.oval([.121,.686,.163],[.034,.012,.019],copper)
  s.beam([-.107,.741,.006],[-.181,.798,.027],.052,copper)
  s.beam([-.178,.794,.027],[-.209,.899,.054],.029,patina)
  s.oval([-.207,.894,.059],[.039,.018,.043],copper)
  s.column([-.209,.91,.066],.019,.021,.088,fold,8)
  s.column([-.209,.934,.066],.043,.067,.029,copper,12)
  s.ring(.945,.067,.007,gilt,-.209,.066)
  s.turn(-.209,.066,[[.946,.019],[.958,.042],[.973,.037],[.979,.017],[.999,.002]],paint('#f6b537',.92),12)
}

function golden(s:Structure){
  const vermilion=paint('#c24020',.17),oxide=paint('#9c301f',.093)
  s.box([0,.052,0],[.988,.057,.623],water)
  for(const side of [-1,1]){
    const x=.251*side
    s.oval([x,.116,0],[.079,.066,.147],stone)
    for(const z of [-.084,.084]){
      s.taper([x,.542,z],.048,.061,.026,.033,.848,vermilion)
      s.box([x,.971,z],[.031,.041,.043],oxide)
      s.oval([x,.994,z],[.007,.005,.007],beacon)
      for(const dx of [-.011,.011])s.box([x+dx,.639,z],[.004,.68,.033],oxide)
    }
    for(const y of [.21,.339,.49,.628,.769,.918]){
      s.box([x,y,0],[.029,.044,.147],vermilion)
      s.box([x,y-.018,0],[.034,.011,.149],oxide)
    }
    s.taper([side*.467,.145,0],.062,.19,.049,.142,.173,stone)
  }
  s.box([0,.289,0],[.984,.053,.137],oxide)
  s.box([0,.319,0],[.986,.014,.143],slate)
  for(let i=-12;i<=12;i++)s.box([i*.039,.329,0],[.016,.004,.005],ivory)
  for(const sign of [-1,1]){
    const z=sign*.076
    s.box([0,.328,z],[.979,.026,.01],vermilion)
    const cable=(t:number):Point=>{
      const x=(t-.5)*.974
      const a=Math.abs(x)
      const h=a<.251?.415+.54*(a/.251)**2:.945-3.083*(a-.251)
      return [x,h,z]
    }
    s.rail(range(52,cable),.0063,vermilion)
    for(let j=3;j<50;j++){
      const [x,y]=cable(j/52)
      if(y>.354)s.beam([x,.336,z],[x,y,z],.0019,vermilion)
    }
  }
}

function capitol(s:Structure){
  const marble=paint('#fff2d9',.126),roof=paint('#4a6c76'),windows=paint('#3a5467',.13)
  s.box([0,.081,0],[.93,.116,.371],stone)
  s.box([0,.181,0],[.879,.166,.343],marble)
  s.box([0,.253,0],[.917,.021,.374],ivory)
  for(const sign of [-1,1]){
    s.box([sign*.348,.253,0],[.208,.074,.481],stone)
    s.taper([sign*.347,.318,0],.218,.448,.172,.283,.072,roof)
    for(const dir of [-1,1]){
      const z=dir*.192
      for(let i=-2;i<=2;i++){
        const x=sign*.347+i*.036
        s.box([x,.171,dir*.178],[.017,.086,.015],windows)
        s.column([x,.193,dir*.217],.009,.008,.145,marble,10)
      }
      for(let j=0;j<5;j++)s.box([sign*(.128+j*.025),.175,z],[.013,.067,.021],windows)
      s.box([sign*.348,.262,dir*.216],[.218,.024,.062],ivory)
    }
    for(let j=-4;j<=4;j++)s.column([j*.028,.221,sign*.253],.01,.009,.184,ivory,12)
    pediment(s,0,.304,sign*.224,.289,.082,.113,stone)
    s.box([0,.189,sign*.179],[.258,.232,.075],marble)
    s.at([0,0,0],sign<0?pi:0,()=>stairs(s,0,.023,.228,.276,.117,.19,11,marble))
  }
  s.column([0,.391,0],.156,.146,.252,marble)
  s.ring(.448,.145,.114,windows)
  for(let j=0;j<24;j++){
    const a=tau*j/24
    s.column(radial(a,.154,.456),.008,.007,.149,ivory,10)
    s.rail(range(9,t=>radial(a,.136*cos(t*pi/2),.626+.23*sin(t*pi/2))),.004,stone)
    s.at(radial(a,.134,.58),a,()=>s.box([0,0,0],[.018,.048,.019],roof))
  }
  for(const [y,w] of [[.386,.172],[.527,.168],[.543,.161],[.618,.15]])s.ring(y,w,.018,stone)
  s.ring(.582,.138,.079,marble)
  s.oval([0,.622,0],[.136,.236,.136],marble)
  s.ring(.867,.04,.071,glass)
  for(const y of [.845,.9])s.ring(y,.049,.012,ivory)
  s.column([0,.926,0],.043,.006,.047,roof)
  s.column([0,.967,0],.017,.009,.053,slate,7)
  s.oval([0,.988,0],[.01,.01,.01],slate)
}

function guggenheim(s:Structure){
  const white=paint('#fff5de',.16),glazing=paint('#244452',.12)
  // A continuous expanding helix with a thin recessed band of glass.
  s.column([.08,.136,.083],.236,.222,.202,glazing)
  s.box([-.102,.422,-.28],[.647,.757,.178],stone)
  for(let i=0;i<9;i++)s.box([-.106,.106+.074*i,-.376],[.561,.019,.018],glazing)
  s.at([.083,0,.071],0,()=>{
    const edge=(t:number,q:number,offset=0):Point=>{
      const r=.227+.143*t+.024*q+offset
      return radial(tau*5*t,r,.139+.707*t+.138*q)
    }
    for(const [a,b,finish] of [[0,.138,glazing],[.14,1,white]] as const){
      s.grid(180,3,(u,v)=>edge(u,a+(b-a)*v),finish,true)
    }
    for(const k of [0,1])s.rail(range(180,t=>edge(t,k)),.006,ivory)
    s.column([0,.919,0],.353,.396,.129,white,48)
    s.ring(.984,.396,.014,white)
    s.ring(.994,.281,.01,glazing)
    for(let i=0;i<20;i++)s.beam([0,.998,0],radial(i*pi*.1,.279,.998),.003,steel)
    s.ring(.999,.044,.007,ivory)
  })
  s.column([-.304,.227,.107],.147,.174,.392,white)
  s.ring(.375,.178,.047,glazing,-.304,.107)
  s.ring(.448,.179,.098,white,-.304,.107)
  s.box([-.094,.099,.297],[.442,.117,.097],glazing)
  s.box([-.094,.166,.324],[.48,.026,.144],white)
}

function castillo(s:Structure){
  const cream=paint('#d2ad78'),clay=paint('#b2885a')
  s.box([0,.037,0],[.975,.038,.975],grass)
  for(let j=0;j<9;j++){
    const w=.843-.065*j,y=.091+j*.072
    s.taper([0,y,0],w,w,w-.045,w-.045,.073,clay)
    s.box([0,y+.033,0],[w-.029,.014,w-.029],cream)
    for(let k=0;k<4;k++)s.at([0,0,0],k*pi/2,()=>{
      for(let i=-3;i<=3;i++)s.box([i*w*.116,y,w*.49],[w*.081,.036,.007],cream)
    })
  }
  for(let k=0;k<4;k++)s.at([0,0,0],k*pi/2,()=>{
    stairs(s,0,.056,.112,.093,.659,.334,39,stone)
    for(const sign of [-1,1]){
      s.beam([sign*.059,.065,.455],[sign*.059,.728,.115],.013,cream)
      s.oval([sign*.059,.073,.45],[.024,.039,.043],stone)
    }
    s.box([0,.826,.107],[.071,.171,.016],dark)
    for(const dx of [-.054,.054])s.column([dx,.822,.116],.014,.014,.175,cream,8)
  })
  s.box([0,.823,0],[.208,.24,.207],clay)
  s.box([0,.928,0],[.232,.052,.227],cream)
  s.box([0,.972,0],[.225,.03,.214],stone)
}

function fallingwater(s:Structure){
  const concrete=paint('#ebc189'),rock=paint('#947654'),mullion=paint('#932d1d'),pine=paint('#395c41')
  const stonework=(x:number,y:number,z:number,w:number,h:number,d:number)=>{
    s.box([x,y+h/2,z],[w,h,d],rock)
    for(let k=0;k<Math.round(h*24);k++){
      const offset=sin(k*31)*.009
      s.box([x+offset,y+.038*k,z],[w+.012,.027,d+.014],paint(k%2?'#ad9470':'#816747'))
    }
  }
  s.box([0,.052,0],[.964,.053,.954],water)
  for(let i=-3;i<=3;i++)for(let j=0;j<4;j++){
    if(j>1&&Math.abs(i)<2)continue
    const h=.32+.072*sin(i*3.3+j*.8)-j*.067
    const x=i*.127,z=j*.189-.32
    s.taper([x,.066+h/2,z],.175,.256,.146,.188,h,paint((i+j)%2?'#7f7963':'#777247'),sin(i+j)*.024)
    s.taper([x,.053+h*.74,z+.018],.192,.245,.146,.194,.043,paint('#a5957d'))
    s.oval([x,.045+h,z],[.096,.032,.107],pine)
  }
  s.box([-.058,.252,.018],[.294,.033,.339],water)
  s.grid(19,6,(u,v)=>[-.192+u*.256,.272-.205*v,.178+.131*Math.sqrt(v)+.015*sin(39*u)],paint('#a9d8d7',.1),true)
  for(let j=0;j<14;j++){
    const x=-.188+j*.019
    s.rail(range(5,t=>[x,.271-.188*t,.206+.118*Math.sqrt(t)]),.0035,ivory)
    s.oval([x,.082,.319+.02*sin(j)],[.019,.015,.041],steel)
  }
  stonework(-.099,.286,-.168,.129,.687,.146)
  stonework(.181,.112,.042,.095,.633,.166)
  stonework(-.239,.125,.082,.089,.439,.101)
  const floor=(x:number,z:number,w:number,d:number,y:number)=>{
    s.box([x,y,z],[w,.049,d],concrete)
    s.box([x,y+.097,z-.03],[w*.67,.162,d*.67],dark)
    for(const sign of [-1,1]){
      s.box([x,y+.047,z+sign*(d/2-.01)],[w,.059,.022],concrete)
      s.box([x+sign*(w/2-.011),y+.047,z],[.021,.059,d],concrete)
      for(let j=-4;j<=4;j++)s.box([x+j*.074*w,y+.108,z-.03+sign*d*.34],[.008,.155,.011],mullion)
    }
  }
  floor(.021,.12,.747,.412,.332)
  floor(-.101,.138,.655,.292,.548)
  floor(.048,-.041,.511,.285,.736)
  s.box([.061,.896,-.048],[.538,.031,.323],concrete)
  s.box([-.099,.963,-.174],[.163,.055,.163],rock)
  for(let k=0;k<9;k++){
    const x=k%2?.393:-.398,z=-.339+k*.084,y=k<4?.248:.108
    s.column([x,y+.146,z],.013,.008,.346,rock,6)
    for(let i=0;i<3;i++)s.column([x,y+.312+i*.068,z],.086-.013*i,0,.241,i%2?pine:grass,9)
  }
}

// Head, hair, hands, broad cloak and belt are separate carved volumes.
function redeemer(s:Structure){
  const robe=paint('#d1dfcd',.146),shade=paint('#81a09c'),stonework=paint('#736f6b')
  s.column([0,.057,0],.321,.319,.069,stonework,8)
  s.taper([0,.157,0],.268,.245,.213,.177,.156,slate)
  s.box([0,.231,0],[.262,.035,.219],stonework)
  doorway(s,0,.097,.116,.065,.09,stone)
  for(const sign of [-1,1]){
    stairs(s,sign*.149,.022,.167,.093,.06,.119,5)
    s.at([sign*.115,0,0],0,()=>{
      for(let i=0;i<4;i++)s.box([sign*.054,.142,-.071+i*.053],[.041,.087,.014],stone)
    })
  }
  const drape=(angle:number,t:number):Point=>{
    const r=.119-.042*t+.014*sin(angle*11+t*1.85)+.048*t**8
    return [r*sin(angle),.241+.519*t,r*.684*cos(angle)+t*.005]
  }
  s.grid(60,16,(u,v)=>drape(u*tau,v),robe)
  for(let k=0;k<11;k++){
    const a=k*tau/11
    s.rail(range(10,t=>drape(a-.163*t,t)),.004,ivory)
  }
  for(const side of [-1,1]){
    // Wide sleeves slope gently down from the shoulder to the wrist.
    const elbow=(t:number,u:number):Point=>[
      side*(.064+t*.338),.793-.008*t-u*(.214-.119*t)-.011*sin(t*pi),
      .012+.041*sin(pi*u)+.011*cos(t*28)-.011*t,
    ]
    s.grid(18,6,elbow,robe,true)
    s.grid(18,6,(t,u)=>{const [x,y,z]=elbow(t,u);return [x,y,-z]},robe,true)
    s.rail(range(12,t=>elbow(t,1)),.01,stone)
    s.beam([side*.073,.779,0],[side*.392,.768,0],.039,robe)
    s.oval([side*.433,.771,0],[.057,.013,.019],robe)
    s.beam([side*.411,.782,.012],[side*.43,.796,.019],.007,robe)
  }
  s.oval([0,.761,0],[.106,.055,.075],robe)
  s.column([0,.831,0],.043,.038,.087,robe,12)
  s.oval([0,.917,-.016],[.069,.073,.072],shade)
  s.oval([0,.907,.034],[.061,.059,.062],robe)
  s.oval([0,.864,.067],[.037,.022,.021],shade)
  s.taper([0,.901,.097],.018,.01,.008,.01,.026,stone)
  for(const sign of [-1,1]){
    s.oval([sign*.025,.919,.089],[.018,.004,.007],shade)
    s.oval([sign*.055,.883,-.013],[.019,.044,.04],shade)
    s.beam([sign*.062,.788,.054],[0,.721,.08],.009,ivory)
  }
  s.oval([0,.746,.084],[.016,.014,.009],gilt)
}

function brasilia(s:Structure){
  const sky=paint('#439dd1',.26),frame=paint('#f3f1dd',.21)
  s.ring(.057,.464,.069,water)
  s.ring(.098,.397,.048,stone)
  const neck=(a:number,t:number,dr=0):Point=>{
    const radius=.151+.223*(1-t)**3+.076*t**8+dr
    return radial(a,radius,.104+.746*t)
  }
  for(let i=0;i<16;i++){
    const a=i*tau/16,b=(i+1)*tau/16
    s.grid(4,12,(u,t)=>neck(a+(b-a)*u,t*.753,-.017),i%2?sky:paint('#79babe',.16),true)
    const rib=(t:number,k:number)=>{
      const r=.017+.021*sin(t*pi)
      const w=(.051-.039*t)*.53
      const [x,y,z]=neck(a,t)
      return [x+(k<2?r:-r)*sin(a)+(k===1||k===2?w:-w)*cos(a),y,z+(k<2?r:-r)*cos(a)-(k===1||k===2?w:-w)*sin(a)] as Point
    }
    s.loft(Array.from({length:18},(_,j)=>Array.from({length:4},(_,k)=>rib(j/17,k))),frame)
    for(let j=1;j<8;j++)s.beam(neck(a,j*.091,-.014),neck(b,j*.091,-.014),.0023,steel)
  }
  s.ring(.668,.166,.022,glass)
  s.ring(.684,.159,.012,steel)
  s.box([0,.822,0],[.012,.343,.013],steel)
  s.box([0,.928,0],[.112,.012,.014],steel)
  s.box([-.389,.221,-.189],[.028,.254,.026],frame)
  for(let i=0;i<4;i++){
    const y=.178+i*.055
    s.box([-.395,y,-.189],[.144,.009,.012],frame)
    s.column([-.347,y-.017,-.189],.019,.012,.031,bronze,10)
  }
}

function machu(s:Structure){
  const granite=paint('#928d6b'),moss=paint('#517649'),lawn=paint('#87a04e')
  s.taper([0,.139,-.164],.962,.581,.803,.318,.22,granite)
  const point=(u:number,v:number):Point=>{
    const x=(u-.5)*.969,z=-.47+.463*v
    const hill=(a:number,b:number,w:number,d:number)=>Math.exp(-(((x-a)/w)**2+((z-b)/d)**2))
    const summit=hill(.063,-.302,.156,.108)
    const ridge=hill(-.217,-.251,.201,.112)
    const ripple=sin(57*x+9*z)*.021+cos(26*x-15*z)*.045
    const y=.129+.223*(v*.99)+.679*summit+.364*ridge+ripple
    return [x,y,z]
  }
  const n=29
  for(let i=0;i<n;i++){
    for(let j=0;j<n;j++){
      const a=point(i/n,j/n),b=point((i+1)/n,j/n),c=point((i+1)/n,(j+1)/n),d=point(i/n,(j+1)/n)
      const rock=Math.abs(a[1]-b[1])+Math.abs(a[1]-d[1])>.112
      s.panel([a,c,b],rock?granite:moss)
      s.panel([a,d,c],rock?paint('#72714e'):paint('#607640'))
    }
    for(const side of [0,1]){
      const a=point(side,i/n),b=point(side,(i+1)/n)
      s.panel([a,b,[b[0],.019,b[2]],[a[0],.019,a[2]]],granite)
      const c=point(i/n,side),d=point((i+1)/n,side)
      s.panel([c,d,[d[0],.036,d[2]],[c[0],.036,c[2]]],granite)
    }
  }
  for(let row=0;row<8;row++){
    const x=-.018+.018*sin(row*.61),w=.892-row*.021,z=.406-row*.049,y=.091+.042*row
    s.box([x,y*.5,z],[w,y,.106],granite)
    s.box([x,y,z+.022],[w,.016,.064],lawn)
    if(row>2)for(let j=-3;j<=3;j++){
      if(j===0||j===2&&row===5||row===3&&j<2||row===4&&j===-2)continue
      const xx=x+j*.099+.051*sin(row*2+j),h=.032+.034*(.5+.5*sin(row*23+j))
      s.at([xx,y+.011,z+.018],(j%2)*.32,()=>{
        s.box([0,h/2,0],[.063,h,.012],granite)
        s.box([-.026,h/2,.019],[.012,h,.05],stone)
        s.box([.024,h*.32,.027],[.012,h*.64,.063],stone)
        if(row===7&&j<0||row===5&&j===3)pediment(s,0,h,.013,.07,.043,.067,granite,stone)
      })
    }
    if(row<4)s.taper([-.285,y+.033,z-.015],.134,.066,.119,.044,.052,granite)
  }
  stairs(s,.027,.114,.041,.052,.305,.425,24,stone)
  s.box([-.283,.334,.193],[.087,.137,.072],stone)
  pediment(s,-.283,.413,.193,.1,.046,.102,paint('#725538'),bronze)
}

function boca(s:Structure){
  const navy=paint('#17477b',.08),yellow=paint('#ffc538',.152),seats=paint('#2667a3',.089)
  s.box([0,.069,0],[.947,.09,.853],navy)
  for(let j=0;j<10;j++)s.box([-.273+j*.052,.13,0],[.052,.024,.351],j%2?grass:paint('#49834b'))
  for(const z of [-.168,.168])s.box([-.039,.15,z],[.499,.009,.006],ivory)
  for(const x of [-.285,-.036,.207])s.box([x,.15,0],[.005,.009,.339],ivory)
  s.rail(range(20,t=>[-.036+.052*sin(t*tau),.151,.052*cos(t*tau)]),.003,ivory)
  for(const side of [-1,1]){
    const x=-.036+side*.246
    s.box([x,.184,0],[.008,.01,.089],ivory)
    for(const z of [-.043,.043]){
      s.box([x,.165,z],[.005,.034,.005],ivory)
      s.box([x-side*.032,.15,z*1.85],[.068,.008,.004],ivory)
    }
    s.box([x-side*.073,.151,0],[.004,.009,.162],ivory)
  }
  // Three tiers open towards one unusually steep, vertical stack of boxes.
  const rail=(a:number,r:number,y:number):Point=>[
    -.037+(.292+r)*Math.sign(sin(a))*Math.abs(sin(a))**.576,y,
    .132+(.319+r*.88)*cos(a),
  ]
  for(let i=0;i<32;i++){
    const a=pi*.391+i*pi*1.218/32,b=a+pi*1.218/32
    for(let j=0;j<12;j++){
      const r=.011*j,y=.184+j*.048
      const finish=j===2||j===6||j===10?yellow:j%4===0?navy:seats
      s.panel([rail(a,r,y),rail(b,r,y),rail(b,r+.013,y+.044),rail(a,r+.013,y+.044)],finish)
      if(j%4===0)s.panel([rail(a,r,.109),rail(b,r,.109),rail(b,r,y),rail(a,r,y)],navy)
    }
    for(let j=0;j<6;j++){
      const y=.104+j*.109
      s.panel([rail(a,.139,y),rail(b,.139,y),rail(b,.139,y+.115),rail(a,.139,y+.115)],j===2?yellow:navy)
    }
    s.beam(rail(a,.138,.11),rail(a,.138,.757),.007,steel)
    s.beam(rail(a,.135,.751),rail(b,.135,.751),.012,yellow)
    if(i%6===1){
      const [x,,z]=rail(a,.088,0)
      s.beam([x,.593,z],[x,.968,z],.006,steel)
      s.box([x,.96,z],[.083,.059,.026],lamp,-a)
    }
  }
  s.box([-.041,.444,.324],[.832,.681,.128],navy)
  for(let k=0;k<6;k++){
    s.box([-.04,.224+k*.097,.255],[.818,.054,.021],glass)
    s.box([-.04,.273+k*.097,.316],[.861,.034,.157],yellow)
  }
  for(let k=0;k<12;k++)s.box([-.434+k*.072,.448,.386],[.032,.702,.05],seats)
}

export const americasModels={liberty,golden,capitol,guggenheim,castillo,fallingwater,redeemer,brasilia,machu,boca}
