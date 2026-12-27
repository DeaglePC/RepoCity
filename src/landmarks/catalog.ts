// Aspect expresses the landmark's height relative to its plaza, not a surveying scale.
// Location references are listed in LANDMARKS.md. All geometry is generated locally.
export const landmarks=[
  // The original twelve
  {id:'eiffel',name:'Eiffel Tower',city:'Paris',country:'France',continent:'Europe',
    aspect:2.68,tint:'#b37649',coordinates:[48.8582,2.2945],aliases:['Paris Eiffel Tower']},
  {id:'petronas',name:'Petronas Twin Towers',city:'Kuala Lumpur',country:'Malaysia',continent:'Asia',
    aspect:2.76,tint:'#78afc0',coordinates:[3.1578,101.7117],aliases:['Petronas Towers','KLCC Twin Towers']},
  {id:'pearl',name:'Oriental Pearl Tower',city:'Shanghai',country:'China',continent:'Asia',
    aspect:4.18,tint:'#ca536b',coordinates:[31.2417,121.4947],aliases:['Oriental Pearl TV Tower']},
  {id:'clock',name:'Big Ben',city:'London',country:'United Kingdom',continent:'Europe',
    aspect:4.2,tint:'#c99755',coordinates:[51.5007,-0.1245],aliases:['Elizabeth Tower','Westminster Clock Tower']},
  {id:'taipei',name:'Taipei 101',city:'Taipei',country:'Taiwan',continent:'Asia',
    aspect:5.14,tint:'#209384',coordinates:[25.0336,121.5647],aliases:['Taipei World Financial Center']},
  {id:'needle',name:'Space Needle',city:'Seattle',country:'United States',continent:'North America',
    aspect:3.83,tint:'#db8051',coordinates:[47.6204,-122.3491],aliases:['Seattle Space Needle']},
  {id:'khalifa',name:'Burj Khalifa',city:'Dubai',country:'United Arab Emirates',continent:'Asia',
    aspect:5.28,tint:'#568fb4',coordinates:[25.1972,55.2742],aliases:['Burj Dubai']},
  {id:'empire',name:'Empire State Building',city:'New York',country:'United States',continent:'North America',
    aspect:3.79,tint:'#ba905c',coordinates:[40.7483,-73.9856],aliases:['ESB']},
  {id:'pisa',name:'Leaning Tower of Pisa',city:'Pisa',country:'Italy',continent:'Europe',
    aspect:2.65,tint:'#d0a178',coordinates:[43.7231,10.3964],aliases:['Tower of Pisa','Bell Tower of Pisa Cathedral']},
  {id:'opera',name:'Sydney Opera House',city:'Sydney',country:'Australia',continent:'Oceania',
    aspect:0.61,tint:'#539caa',coordinates:[-33.8568,151.2151],aliases:['Bennelong Point Opera House']},
  {id:'taj',name:'Taj Mahal',city:'Agra',country:'India',continent:'Asia',
    aspect:1.03,tint:'#b39260',coordinates:[27.175,78.0419],aliases:['Taj Mahal Mausoleum']},
  {id:'giza',name:'Great Pyramid of Giza',city:'Giza',country:'Egypt',continent:'Africa',
    aspect:0.71,tint:'#bd8548',coordinates:[29.9792,31.1342],aliases:['Pyramid of Khufu','Pyramid of Cheops']},

  // Modern skylines
  {id:'shanghai',name:'Shanghai Tower',city:'Shanghai',country:'China',continent:'Asia',
    aspect:3.65,tint:'#539ab2',coordinates:[31.2355,121.501],aliases:['Shanghai Center']},
  {id:'canton',name:'Canton Tower',city:'Guangzhou',country:'China',continent:'Asia',
    aspect:4.35,tint:'#b45783',coordinates:[23.1089,113.3189],aliases:['Guangzhou Tower']},
  {id:'boc',name:'Bank of China Tower',city:'Hong Kong',country:'China',continent:'Asia',
    aspect:2.98,tint:'#457d9d',coordinates:[22.2792,114.1614],aliases:['BOC Tower']},
  {id:'skytree',name:'Tokyo Skytree',city:'Tokyo',country:'Japan',continent:'Asia',
    aspect:4.68,tint:'#658aab',coordinates:[35.7101,139.8107],aliases:['Tokyo Sky Tree']},
  {id:'lotte',name:'Lotte World Tower',city:'Seoul',country:'South Korea',continent:'Asia',
    aspect:4.18,tint:'#669fc2',coordinates:[37.5125,127.1028],aliases:['Lotte Super Tower']},
  {id:'sail',name:'Burj Al Arab',city:'Dubai',country:'United Arab Emirates',continent:'Asia',
    aspect:1.78,tint:'#4b9ea9',coordinates:[25.1414,55.1853],aliases:['Burj Al Arab Jumeirah','Dubai sail']},
  {id:'chrysler',name:'Chrysler Building',city:'New York',country:'United States',continent:'North America',
    aspect:3.74,tint:'#8d96ae',coordinates:[40.7517,-73.9753],aliases:['Chrysler Tower']},
  {id:'cn',name:'CN Tower',city:'Toronto',country:'Canada',continent:'North America',
    aspect:4.91,tint:'#ae4e42',coordinates:[43.6426,-79.3871],aliases:['Canadian National Tower']},
  {id:'torso',name:'Turning Torso',city:'Malmö',country:'Sweden',continent:'Europe',
    aspect:3.42,tint:'#628995',coordinates:[55.6133,12.9764],aliases:['HSB Turning Torso']},
  {id:'gherkin',name:'The Gherkin',city:'London',country:'United Kingdom',continent:'Europe',
    aspect:2.46,tint:'#277890',coordinates:[51.5144,-0.0803],aliases:['30 St Mary Axe','Swiss Re Building']},

  // Asian landmarks
  {id:'heaven',name:'Temple of Heaven',city:'Beijing',country:'China',continent:'Asia',
    aspect:0.87,tint:'#4773a2',coordinates:[39.8822,116.4066],aliases:['Hall of Prayer for Good Harvests','Tiantan']},
  {id:'wall',name:'Great Wall at Badaling',city:'Beijing',country:'China',continent:'Asia',
    aspect:0.64,tint:'#887953',coordinates:[40.3542,116.0069],aliases:['Great Wall of China','Badaling Great Wall']},
  {id:'potala',name:'Potala Palace',city:'Lhasa',country:'China',continent:'Asia',
    aspect:0.77,tint:'#b9553c',coordinates:[29.6578,91.1169],aliases:['Red Palace']},
  {id:'himeji',name:'Himeji Castle',city:'Himeji',country:'Japan',continent:'Asia',
    aspect:1.19,tint:'#617480',coordinates:[34.8394,134.6939],aliases:['White Heron Castle','Himeji-jo']},
  {id:'marina',name:'Marina Bay Sands',city:'Singapore',country:'Singapore',continent:'Asia',
    aspect:0.86,tint:'#328a9e',coordinates:[1.2825,103.86],aliases:['MBS','Sands SkyPark']},
  {id:'angkor',name:'Angkor Wat',city:'Siem Reap',country:'Cambodia',continent:'Asia',
    aspect:0.88,tint:'#95734f',coordinates:[13.4125,103.8667],aliases:['Angkor Temple']},
  {id:'borobudur',name:'Borobudur',city:'Magelang',country:'Indonesia',continent:'Asia',
    aspect:0.63,tint:'#796c59',coordinates:[-7.608,110.204],aliases:['Candi Borobudur','Borobudur Temple']},
  {id:'lotus',name:'Lotus Temple',city:'New Delhi',country:'India',continent:'Asia',
    aspect:0.68,tint:'#759caa',coordinates:[28.5533,77.2586],aliases:['Bahai House of Worship']},
  {id:'shwedagon',name:'Shwedagon Pagoda',city:'Yangon',country:'Myanmar',continent:'Asia',
    aspect:1.44,tint:'#c78c22',coordinates:[16.7984,96.1497],aliases:['Golden Dagon Pagoda','Great Dagon Pagoda']},
  {id:'petra',name:'Al-Khazneh',city:'Petra',country:'Jordan',continent:'Asia',
    aspect:1.08,tint:'#be6844',coordinates:[30.3221,35.4515],aliases:['The Treasury','Petra Treasury']},

  // European monuments
  {id:'colosseum',name:'Colosseum',city:'Rome',country:'Italy',continent:'Europe',
    aspect:0.58,tint:'#bc8659',coordinates:[41.8903,12.4922],aliases:['Flavian Amphitheatre']},
  {id:'arc',name:'Arc de Triomphe',city:'Paris',country:'France',continent:'Europe',
    aspect:1.06,tint:'#b39263',coordinates:[48.8738,2.295],aliases:['Arc de Triomphe de l’Étoile']},
  {id:'bridge',name:'Tower Bridge',city:'London',country:'United Kingdom',continent:'Europe',
    aspect:0.69,tint:'#437d9d',coordinates:[51.5056,-0.0753],aliases:['London Tower Bridge']},
  {id:'sagrada',name:'Sagrada Família',city:'Barcelona',country:'Spain',continent:'Europe',
    aspect:1.52,tint:'#c68f40',coordinates:[41.4037,2.1743],aliases:['Basilica of the Holy Family']},
  {id:'neuschwanstein',name:'Neuschwanstein Castle',city:'Schwangau',country:'Germany',continent:'Europe',
    aspect:1.38,tint:'#6584a6',coordinates:[47.5575,10.7494],aliases:['Schloss Neuschwanstein','Hohenschwangau village']},
  {id:'basil',name:"Saint Basil's Cathedral",city:'Moscow',country:'Russia',continent:'Europe',
    aspect:1.14,tint:'#ad473f',coordinates:[55.7525,37.6231],aliases:['St Basil’s Cathedral','Cathedral of the Intercession']},
  {id:'parthenon',name:'Parthenon',city:'Athens',country:'Greece',continent:'Europe',
    aspect:0.59,tint:'#ad905e',coordinates:[37.9715,23.7266],aliases:['Acropolis of Athens']},
  {id:'atomium',name:'Atomium',city:'Brussels',country:'Belgium',continent:'Europe',
    aspect:1.43,tint:'#657f98',coordinates:[50.8947,4.3411],aliases:['Brussels Atomium']},
  {id:'hagia',name:'Hagia Sophia',city:'Istanbul',country:'Turkey',continent:'Europe',
    aspect:0.87,tint:'#be7351',coordinates:[41.0083,28.98],aliases:['Ayasofya']},
  {id:'hallgrim',name:'Hallgrímskirkja',city:'Reykjavík',country:'Iceland',continent:'Europe',
    aspect:1.68,tint:'#778899',coordinates:[64.1417,-21.9266],aliases:['Church of Hallgrímur']},

  // Africa and Oceania
  {id:'sphinx',name:'Great Sphinx of Giza',city:'Giza',country:'Egypt',continent:'Africa',
    aspect:0.7,tint:'#c48836',coordinates:[29.9753,31.1376],aliases:['The Sphinx','Abu al-Hawl']},
  {id:'hassan',name:'Hassan II Mosque',city:'Casablanca',country:'Morocco',continent:'Africa',
    aspect:1.52,tint:'#258470',coordinates:[33.6085,-7.6327],aliases:['Grande Mosquée Hassan II']},
  {id:'djenne',name:'Great Mosque of Djenné',city:'Djenné',country:'Mali',continent:'Africa',
    aspect:0.75,tint:'#ae6339',coordinates:[13.9053,-4.5556],aliases:['Djenné Mosque']},
  {id:'lalibela',name:'Church of Saint George',city:'Lalibela',country:'Ethiopia',continent:'Africa',
    aspect:0.59,tint:'#9b5d3c',coordinates:[12.0317,39.0411],aliases:['Bete Giyorgis','Church of St George']},
  {id:'simbel',name:'Great Temple of Abu Simbel',city:'Abu Simbel',country:'Egypt',continent:'Africa',
    aspect:0.83,tint:'#b17746',coordinates:[22.3369,31.6256],aliases:['Great Temple of Ramesses II','Abu Simbel Temples']},
  {id:'alexandria',name:'Bibliotheca Alexandrina',city:'Alexandria',country:'Egypt',continent:'Africa',
    aspect:0.59,tint:'#538a9c',coordinates:[31.2089,29.9092],aliases:['New Library of Alexandria']},
  {id:'harbour',name:'Sydney Harbour Bridge',city:'Sydney',country:'Australia',continent:'Oceania',
    aspect:0.56,tint:'#607886',coordinates:[-33.8522,151.2106],aliases:['The Coathanger','Sydney Harbor Bridge']},
  {id:'beehive',name:'The Beehive',city:'Wellington',country:'New Zealand',continent:'Oceania',
    aspect:1.06,tint:'#538d83',coordinates:[-41.2784,174.7767],aliases:['New Zealand Parliament Executive Wing']},
  {id:'flinders',name:'Flinders Street Station',city:'Melbourne',country:'Australia',continent:'Oceania',
    aspect:0.84,tint:'#c98936',coordinates:[-37.8181,144.9668],aliases:['Flinders Street Railway Station']},
  {id:'canberra',name:'Parliament House',city:'Canberra',country:'Australia',continent:'Oceania',
    aspect:0.65,tint:'#52785d',coordinates:[-35.3081,149.1244],aliases:['Australian Parliament House','New Parliament House']},

  // The Americas
  {id:'liberty',name:'Statue of Liberty',city:'New York',country:'United States',continent:'North America',
    aspect:2.45,tint:'#3f9482',coordinates:[40.6892,-74.0444],aliases:['Liberty Enlightening the World']},
  {id:'golden',name:'Golden Gate Bridge',city:'San Francisco',country:'United States',continent:'North America',
    aspect:0.56,tint:'#c3442d',coordinates:[37.8197,-122.4786],aliases:['Golden Gate']},
  {id:'capitol',name:'United States Capitol',city:'Washington, DC',country:'United States',continent:'North America',
    aspect:0.85,tint:'#7092b1',coordinates:[38.8897,-77.0089],aliases:['US Capitol','Capitol Building']},
  {id:'guggenheim',name:'Solomon R. Guggenheim Museum',city:'New York',country:'United States',continent:'North America',
    aspect:0.84,tint:'#9d937b',coordinates:[40.7831,-73.9589],aliases:['Guggenheim New York']},
  {id:'castillo',name:'El Castillo',city:'Chichén Itzá',country:'Mexico',continent:'North America',
    aspect:0.72,tint:'#af8140',coordinates:[20.6829,-88.5686],aliases:['Temple of Kukulcán','Pyramid of Kukulkan']},
  {id:'fallingwater',name:'Fallingwater',city:'Mill Run',country:'United States',continent:'North America',
    aspect:0.71,tint:'#997046',coordinates:[39.9063,-79.4678],aliases:['Kaufmann Residence','Bear Run']},
  {id:'redeemer',name:'Christ the Redeemer',city:'Rio de Janeiro',country:'Brazil',continent:'South America',
    aspect:1.39,tint:'#68918b',coordinates:[-22.9519,-43.2106],aliases:['Cristo Redentor']},
  {id:'brasilia',name:'Cathedral of Brasília',city:'Brasília',country:'Brazil',continent:'South America',
    aspect:0.82,tint:'#4b9ec2',coordinates:[-15.7983,-47.8756],aliases:['Metropolitan Cathedral of Brasília']},
  {id:'machu',name:'Machu Picchu',city:'Cusco Region',country:'Peru',continent:'South America',
    aspect:0.81,tint:'#74854c',coordinates:[-13.1633,-72.5456],aliases:['Machu Picchu Citadel','Urubamba','Aguas Calientes']},
  {id:'boca',name:'La Bombonera',city:'Buenos Aires',country:'Argentina',continent:'South America',
    aspect:0.61,tint:'#345997',coordinates:[-34.6356,-58.3646],aliases:['Estadio Alberto J. Armando','Boca Juniors Stadium']},
] as const

export type Monument=typeof landmarks[number]
export type MonumentId=Monument['id']

// Bearing from local +Z and elevation as rise over run. Broad plazas,
// roof gardens and sunken sites need a higher view than a street facade.
const viewpoints:Partial<Record<MonumentId,[number,number]>>={
  opera:[1.85,.39],taj:[0,.39],giza:[.64,.41],boc:[2.50,.24],torso:[1.17,.235],
  sail:[.34,.205],canton:[.57,.21],lotte:[.57,.195],marina:[.38,.376],
  shanghai:[-.73,.275],skytree:[.27,.21],cn:[.24,.22],chrysler:[.63,.254],
  heaven:[.39,.29],wall:[-.25,.53],potala:[.255,.235],himeji:[.52,.264],
  angkor:[.50,.35],petra:[.21,.178],lotus:[.54,.33],borobudur:[.47,.67],
  colosseum:[.71,.63],arc:[.54,.257],bridge:[.402,.334],sagrada:[.456,.336],
  neuschwanstein:[.53,.341],basil:[.685,.263],parthenon:[.734,.32],
  atomium:[.11,.37],hallgrim:[.23,.28],sphinx:[.84,.346],djenne:[.29,.28],
  lalibela:[.45,.846],simbel:[.316,.204],alexandria:[1.048,.497],
  harbour:[.38,.31],flinders:[-.413,.312],canberra:[.413,.559],
  liberty:[-.34,.195],golden:[.50,.29],castillo:[.58,.347],fallingwater:[.52,.312],
  redeemer:[.22,.197],machu:[-.46,.585],boca:[2.76,1.38],brasilia:[.52,.263],
}
export function viewAngle(model:Monument){
  const [yaw,pitch]=viewpoints[model.id]??(model.aspect>=2?[.38,.26]:[.392,.37])
  return {yaw,pitch}
}

export function searchText(value:string) {
  return value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
}
const searchable=new Map(landmarks.map(m=>[m.id,searchText([m.name,m.city,m.country,m.continent,...m.aliases].join(' '))]))
export function matchesLandmark(model:Monument,query:string) {
  const key=searchText(query)
  return !query||!!key&&searchable.get(model.id)!.includes(key)
}
