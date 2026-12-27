import '@fontsource-variable/dm-sans'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './style.css'
import { City, themes } from './city'
import { fileUrl, language, liveRepo, unpackSnapshot, type Repo } from './data'
import { layout, type Building, type District } from './layout'
import { bySkyline,drawLandmarks,landmarks,updateHistory,type Monument } from './landmarks'
import {matchesLandmark,searchText} from './landmarks/catalog'
import { fileSignature } from './architecture'
import ui from './snapshots/ui.json'
import fixDuration from 'fix-webm-duration'

const icon = (path:string) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>'
const icons = {
  arrow:icon('<path d="M4 12h15m-6-6 6 6-6 6"/>'),
  gallery:icon('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
  search:icon('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.3 15.3 5 5"/>'),
  eye:icon('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>'),
  key:icon('<circle cx="8" cy="15" r="4.4"/><path d="m11 12 8.5-8.5m-2.5 2.5 3 3m-6 0 2 2"/>'),
  sun:icon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>'),
  aurora:icon('<path d="M3 17c4-13 6-13 9 0 2-6 4-7 9-11M4 21c4-9 6-9 8 0 3-6 5-6 9-9 M14 4v5m-2.5-2.5h5"/>'),
  moon:icon('<path d="M20 15A8.5 8.5 0 0 1 9 4a8.5 8.5 0 1 0 11 11Z"/><path d="M18 3v5m-2.5-2.5h5"/>'),
  home:icon('<path d="M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5"/><circle cx="12" cy="12" r="3"/>'),
  drone:icon('<path d="m3 11 18-8-8 18-2.7-7.3L3 11Z M10.3 13.7 21 3"/>'),
  play:icon('<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor"/>'),
  stop:icon('<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>'),
  snap:icon('<path d="M2 9q0-2 2-2h3l2-3h6l2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2Z"/><circle cx="12" cy="13" r="3.6"/>'),
  record:icon('<circle cx="12" cy="12" r="8.8"/><circle cx="12" cy="12" r="4.15" stroke="none" fill="#e46b55"/>'),
  close:icon('<path d="m6 6 12 12M6 18 18 6"/>'),
  label:icon('<path d="M3 4h10l8 8-9 9-9-9z"/><circle cx="8" cy="9" r="1.4"/>'),
  terrain:icon('<path d="m3 17 6-11 5 8 3-5 5 10H2zM7 10l2 1 2-1"/>'),
  branch:icon('<circle cx="6" cy="5" r="2.3"/><circle cx="6" cy="19" r="2.3"/><circle cx="18" cy="5" r="2.3"/><path d="M6 7.5v9m12-9c0 7-8 3-10 10"/>'),
  book:icon('<path d="M6.5 3h12v18h-12a2.5 2.5 0 0 1-2.5-2.5v-13A2.5 2.5 0 0 1 6.5 3Zm12 13h-12A2.5 2.5 0 0 0 4 18.5 M9 3v6l2-1.5L13 9V3"/>'),
  folder:icon('<path d="M3 6a2 2 0 0 1 2-2h5l2.5 3H19q2 0 2 2v9q0 2-2 2H5q-2 0-2-2Z"/>'),
  file:icon('<path d="M5 3h9l5 5v13H5Zm9 0v6h5M9 13h6M9 16.5h4"/>'),
  external:icon('<path d="M7 17 18 6M8 6h10v10"/>'),
  orbit:icon('<circle cx="12" cy="12" r="3"/><path d="M3 15a10 6 0 1 0 .3-7M3 3v5h5"/>'),
  scroll:icon('<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>'),
  back:icon('<path d="M20 12H5m6-6-6 6 6 6"/>'),
  monument:icon('<path d="M12 2v3m-1 0h2c.5 6 2.7 12 6 16h-4a3.2 3.2 0 0 0-6 0H5c3.4-4 5.5-10 6-16Z"/><path d="M9 11h6m-8 5h10"/>'),
  shuffle:icon('<path d="M3 6h2.3c5.1 0 7.3 12 12.5 12H21m-3-3 3 3-3 3M3 18h2.3c1.9 0 3.4-1.6 4.7-3.4m4-5.3C15.3 7.4 16.3 6 18 6h3m-3-3 3 3-3 3"/>'),
  next:icon('<path d="m9 6 6 6-6 6"/>'),
  previous:icon('<path d="m15 6-6 6 6 6"/>'),
}
const firstRepo=unpackSnapshot(ui)
const presets = [async()=>firstRepo,async()=>unpackSnapshot((await import('./snapshots/orca.json')).default),async()=>unpackSnapshot((await import('./snapshots/three.js.json')).default)]
const q = <E extends HTMLElement = HTMLElement>(id:string) => document.getElementById(id) as E
const button=(id:string,name:string,glyph:string)=>`<button id="${id}" class="tool" type="button" aria-label="${name}" title="${name}">${glyph}</button>`
const shortcut=/Mac|iPhone|iPad/.test(navigator.platform)?'⌘ K':'Ctrl K'
const outlines:Partial<Record<Monument['id'],string>>={
  eiffel:icons.monument,
  petronas:icon('<path d="M4 21V9l2-3 1-4 1 4 2 3v12Zm10 0V9l2-3 1-4 1 4 2 3v12ZM10 13h4m-4 2h4M4 11h6m4 0h6"/>'),
  pearl:icon('<path d="M12 2v3m0 5v3m-4 8 2-2m6 2-2-2M7 16h10M9 7h6"/><circle cx="12" cy="7.5" r="2.5"/><circle cx="12" cy="16.5" r="4"/>'),
  clock:icon('<path d="M7 22V9l5-7 5 7v13Zm0-13h10M10 18v4m4-4v4"/><circle cx="12" cy="13" r="2.5"/><path d="M12 11.7V13l1 .6"/>'),
  taipei:icon('<path d="M8 21v-3l-2-4h2l-2-4h2L6 6h12l-2 4h2l-2 4h2l-2 4v3ZM12 2v4m-4 4h8m-8 4h8m-8 4h8"/>'),
  needle:icon('<path d="M12 2v4M9 9c2 5 1 8-1 12h8c-2-4-3-7-1-12M4 8l8-3 8 3-3 2H7Z"/>'),
  khalifa:icon('<path d="M6 21v-7h3V8h2V4h2v6h2v6h3v5ZM12 2v2m0 8v9"/>'),
  empire:icon('<path d="M5 21v-5h2V9h2V5h6v4h2v7h2v5ZM12 2v3m-1 5v7m3-7v7"/>'),
  pisa:icon('<g transform="rotate(7 12 12)"><path d="M7 21V6h10v15Zm2-15V3h6v3m-9 4h12M6 14h12M6 18h12M10 6v12m4-12v12"/></g>'),
  opera:icon('<path d="M2 20h20m-17-3L2 10q9 1 10 7Zm7 0Q11 7 7 4q10 2 10 13Zm5-1q0-5 5-7l-2 8h-3"/>'),
  taj:icon('<path d="M3 21h18M4 21V9m16 12V9M7 21v-9h10v9M12 2c0 3-7 5-4 10h8c3-5-4-7-4-10Zm-2 19v-4q2-3 4 0v4"/>'),
  giza:icon('<path d="M2 18 11 5l11 13-7 2Zm9-13 4 15m-7-10 5 1 2-1"/>'),
}
const presetNames=['shadcn/ui','Orca','three.js']

function thumbnail(model:Monument) {
  const index=landmarks.indexOf(model)
  const x=(index%8)*100/7,y=Math.floor(index/8)*100/7
  return '<i class="model-preview" aria-hidden="true" style="background-position:'+x+'% '+y+'%"></i>'
}

q('app').innerHTML=`
<div id="hud">
  <div id="map-pins" hidden></div>
  <div id="landmark-pins" hidden></div>
  <header class="command">
    <div class="glass address">
      <div class="wordmark"><img src="./mark.svg" alt=""><span>RepoCity</span></div>
      <form id="repo-form" class="repo-form">
        <label class="sr" for="repo-input">Public GitHub repository</label>
        ${icons.book}<input id="repo-input" placeholder="owner/repository" autocomplete="off" spellcheck="false" required>
        ${button('token','GitHub session token',icons.key)}
        <button class="tool" id="load" type="submit" aria-label="Load repository" title="Load repository">${icons.arrow}</button>
      </form>
    </div>
    <div class="presets" aria-label="Repository presets">
      ${presetNames.map((name,i)=>`<button type="button" data-preset="${i}"><i></i>${name}</button>`).join('')}
    </div>
  </header>
  <aside class="overview">
    <div class="glass stats">
      <button id="browse-files" class="stat" type="button" title="Browse files"><strong id="file-count"></strong><span id="file-unit"></span></button>
      <button id="browse-districts" class="stat" type="button" title="Browse districts"><strong id="district-count"></strong><span id="district-unit"></span></button>
      ${button('hide','Hide controls (H)',icons.eye)}
    </div>
    <div class="utilities glass">
      <button id="find" class="tool" type="button" aria-label="Find a file or folder" title="Find a file or folder (${shortcut})">${icons.search}<span>Find file</span><kbd>${shortcut}</kbd></button>
      ${button('labels','Toggle district and landmark labels',icons.label)}
      ${button('worlds','Terrain and mechanical views',icons.terrain)}
    </div>
  </aside>
  <section class="index-card glass" aria-live="polite">
    <div class="index-meta"><i></i><span id="source">Repository snapshot</span></div>
    <a id="repo-name" target="_blank" rel="noopener noreferrer" title="Open repository on GitHub"></a>
    <div class="index-meta">${icons.branch}<span id="detail"></span></div>
    <button type="button" id="browse-landmarks" title="Browse landmarks (L)">${icons.monument}<span id="landmark-count"></span>${icons.next}</button>
  </section>
  <div id="district-focus" class="glass" hidden>
    ${button('leave-district','Return to overview',icons.back)}
    <div><strong id="district-path"></strong><span id="district-detail"></span></div>
    ${button('in-district','Search this district',icons.search)}
  </div>
  <div class="navigation">
    <div id="hint" class="glass"></div>
    <button id="north" class="glass" type="button" aria-label="View city from above" title="View city from above (M)">
      <span id="needle"><span>N</span><svg viewBox="0 0 28 32" aria-hidden="true"><path d="M14 1L6 21L14 17L22 21Z" fill="#e1664b"/><path d="M14 31L6 21L14 17L22 21Z" fill="currentColor"/></svg></span>
    </button>
  </div>
  <div class="touch-flight glass" hidden>
    <button type="button" data-move="KeyA" aria-label="Move left">←</button>
    <button type="button" data-move="KeyW" aria-label="Fly forward">↑</button>
    <button type="button" data-move="KeyD" aria-label="Move right">→</button>
    <button type="button" data-move="KeyQ" aria-label="Descend">−</button>
    <button type="button" data-move="KeyS" aria-label="Fly backward">↓</button>
    <button type="button" data-move="KeyE" aria-label="Ascend">+</button>
  </div>
  <nav class="toolbar glass" aria-label="City controls">
    <div class="themes" aria-label="Lighting theme">
      ${themes.map((t,i)=>`<button type="button" class="theme" data-theme="${i}" aria-label="${t.name}" title="${t.name}">${[icons.sun,icons.aurora,icons.moon][i]}<span>${t.name}</span></button>`).join('')}
    </div>
    <div class="tools">
      ${button('home','Reset camera',icons.home)}
      ${button('drone','Toggle drone mode',icons.drone)}
      <button id="tour" class="tool" type="button" title="Cinematic flythrough">${icons.play}<span>Tour</span></button>
    </div>
    <div class="tools">${button('snap','Snap share card (PNG)',icons.snap)}${button('record','Record 8-second flythrough (WebM)',icons.record)}</div>
  </nav>
</div>
<button id="restore" class="glass tool" type="button" aria-label="Show controls (H)" title="Show controls (H)">${icons.eye}</button>
<aside id="inspector" class="glass" hidden aria-live="polite">
  <div id="monument-title" hidden><div><strong id="monument-name"></strong><span id="monument-city"></span></div>
    <div class="monument-nav">
      ${button('previous-monument','Previous landmark',icons.previous)}
      ${button('monument-gallery','Show landmarks (L)',icons.gallery)}
      ${button('next-monument','Next landmark',icons.next)}
    </div>
  </div>
  <div class="inspect-top"><span id="language"></span>${button('close-inspector','Close file inspector',icons.close)}</div>
  <strong id="file-name"></strong><div id="file-path"></div><p id="file-meta"></p>
  <div class="inspect-actions"><button id="focus-file" type="button">${icons.home} Focus</button>
  <a id="file-link" target="_blank" rel="noopener noreferrer">Open on GitHub ${icons.external}</a></div>
</aside>
<div class="toast glass" id="status" role="status" hidden></div>
<dialog id="search-dialog" class="glass" aria-label="Explore repository">
  <div class="dialog-head">${icons.search}<input aria-label="Find a file or folder" id="query" placeholder="Find a file or folder…" autocomplete="off">${button('close-search','Close search',icons.close)}</div>
  <div id="search-tools"><div id="scope"></div><button type="button" data-filter="all">All</button><button type="button" data-filter="folders">Districts</button><button type="button" data-filter="files">Files</button><button type="button" data-filter="landmarks">Landmarks</button></div>
  <section id="landmark-modes" hidden>
    <div class="collection-tabs" role="group" aria-label="Landmark collection">
      <button type="button" id="city-catalog">In this city</button>
      <button type="button" id="world-catalog">World catalog · ${landmarks.length}</button>
    </div>
    <p id="catalog-hint" hidden>Choose a landmark to place on the main plaza and fly there.</p>
  </section>
  <ul id="results"></ul>
  <div id="landmark-actions" hidden>
    <button type="button" id="shuffle-landmarks">${icons.shuffle} Shuffle landmarks</button>
    <button type="button" id="reset-landmarks">Original set</button>
  </div>
</dialog>
<dialog id="token-dialog" class="glass"><div class="dialog-head"><strong>GitHub session token</strong>${button('close-token','Close token settings',icons.close)}</div><form id="token-form"><p>Optional. Stored for this tab and sent only to api.github.com.</p><label for="pat">Personal access token</label><input type="password" id="pat" autocomplete="off" spellcheck="false"><div class="dialog-buttons"><button type="button" id="clear-token">Clear token</button><button type="submit">Save for this session</button></div></form></dialog>
`
q('restore').hidden=true

const repoInput=q<HTMLInputElement>('repo-input')
const searchDialog=q<HTMLDialogElement>('search-dialog')
const tokenDialog=q<HTMLDialogElement>('token-dialog')
const query=q<HTMLInputElement>('query')
let repo:Repo=firstRepo
let city:City
try { city=new City(q('viewport')) }
catch {
  q('status').hidden=false
  q('status').textContent='WebGL 2 is required to explore RepoCity. Enable graphics acceleration and reload.'
  throw new Error('WebGL 2 unavailable')
}
let active=0
let pinned:Building|undefined
let request:AbortController|undefined
let toastTimer:number|undefined
let exporting=false
let hidden=false
let district:District|undefined
let touring=false
let landmarkDeck:Monument[]
let landmarkRound=0
let featuredModel:Monument|undefined
let browsingWorld=false
const recentLandmarks=new Map<string,string[]>()
const landmarkKey=()=> 'repocity-landmarks-'+fileSignature(repo.repo.toLowerCase())
const count=new Intl.NumberFormat('en-US')

// File URLs and privacy settings can block tab storage. A missing entry
// returns null, while undefined means storage is unavailable.
function readSession(key:string) {
  try{return sessionStorage.getItem(key)}catch{return undefined}
}
function writeSession(key:string,value:string) {
  try{
    if(value)sessionStorage.setItem(key,value)
    else sessionStorage.removeItem(key)
    return true
  }catch{return false}
}

// Only the home camera has nameplates. Keep the orbit, drone, and
// export canvas unobstructed and recompute pins after a resize.
const landmarkPins=q('landmark-pins')
let pinFrame=0
function updateLandmarkPins(){
  if(!city.overview||!city.labelVisible){
    if(!landmarkPins.hidden)landmarkPins.hidden=true
    return
  }
  if(pinFrame)return
  pinFrame=requestAnimationFrame(()=>{
    pinFrame=0
    const anchors=city.landmarkAnchors()
    landmarkPins.replaceChildren()
    if(!anchors.length)return
    const wide=innerWidth>=1080&&innerHeight>=670
    const controls=Array.from(document.querySelectorAll('.address,.presets,.stats,.utilities,.repo-form,.wordmark'),
      el=>el.getBoundingClientRect())
    const chosen:number[]=[]
    for(const {building,x,y,height} of anchors){
      const model=building.monument!
      const half=32+model.name.length*3.5
      const left=Math.max(half+9,Math.min(x,innerWidth-half-9))
      if(y<68||height<23||Math.abs(left-x)>half-26)continue
      if(controls.some(r=>r.width&&left+half>r.left&&left-half<r.right&&y-64<r.bottom&&y>r.top))continue
      if(chosen.some(other=>Math.abs(left-other)<Math.max(220,innerWidth*.165)))continue
      const pin=document.createElement('button')
      pin.type='button'
      pin.className='glass'
      pin.innerHTML=outlines[model.id]??thumbnail(model)
      pin.append(model.name)
      pin.title='Fly to '+model.name+' in '+model.city
      pin.style.setProperty('--monument',model.tint)
      pin.style.left=left+'px'
      pin.style.setProperty('--stem-x',(x-left)+'px')
      pin.style.top=y+'px'
      pin.onclick=()=>focusOn(building)
      landmarkPins.append(pin)
      chosen.push(left)
      if(chosen.length>=(wide?2:1))break
    }
    landmarkPins.hidden=chosen.length===0
  })
}
city.orbit.addEventListener('start',updateLandmarkPins)
city.onViewChange=(bearing,overhead)=>{
  updateLandmarkPins()
  if(!overhead)q('map-pins').hidden=true
  q('needle').style.transform='rotate('+bearing+'rad)'
  q('north').setAttribute('aria-pressed',String(overhead))
  q('north').title=overhead?'Return to perspective (M)':'View city from above (M)'
  q('north').setAttribute('aria-label',q('north').title)
}

city.onMapReady=()=>{
  const pins=q('map-pins')
  const anchors=city.mapAnchors()
  pins.hidden=anchors.length===0
  pins.replaceChildren()
  for(const {district,x,y,halfWidth} of anchors){
    const pin=document.createElement('button')
    pin.type='button'
    pin.className='glass'
    pin.title=district.path
    const name=document.createElement('span')
    name.textContent=district.path.split('/').at(-1)!
    const total=document.createElement('small')
    total.textContent=count.format(district.count)
    pin.append(name,total)
    pin.style.left=x+'px'
    pin.style.top=y+'px'
    pin.style.maxWidth=halfWidth*2+'px'
    pin.onclick=()=>focusOn(district)
    pins.append(pin)
  }
}

function clearSelection() {
  district=undefined
  pinned=undefined
  q('district-focus').hidden=true
  q('inspector').hidden=true
  city.mark()
}

async function showWorlds(mode:'terrain'|'machine'='terrain'){
  if(exporting||city.paused)return
  request?.abort()
  status('')
  if(!pinned)q('inspector').hidden=true
  if(city.drone)city.setDrone(false)
  else city.cancelPath()
  updateDrone()
  city.paused=true
  try{
    const {openWorlds}=await import('./worlds')
    openWorlds(repo,()=>{city.paused=false},mode)
  }catch{
    city.paused=false
    status('The experimental views could not be opened.')
  }
}
q('worlds').onclick=()=>void showWorlds()

function status(message:string, persistent=false) {
  clearTimeout(toastTimer)
  q('status').textContent=message
  q('status').hidden=!message
  if (!persistent && message) toastTimer=window.setTimeout(()=>q('status').hidden=true,4100)
}

function selectRepo(next:Repo,index:number) {
  if(exporting)return
  repo=next
  active=index
  const key=landmarkKey()
  const previous=recentLandmarks.get(key)??readSession(key)?.split(',')
  if(previous)recentLandmarks.set(key,previous)
  landmarkDeck=drawLandmarks(previous??city.monuments?.files.map(b=>b.monument!.id))
  setCollection(0)
}

function setCollection(round:number,featured?:Monument){
  if(exporting)return
  landmarkRound=round
  featuredModel=featured
  clearSelection()
  if(searchDialog.open)searchDialog.close()
  const plan=layout(repo.files,undefined,landmarkDeck,round,featured)
  city.load(plan)
  const ids=city.monuments?.files.map(b=>b.monument!.id)??[]
  const history=updateHistory(ids,recentLandmarks.get(landmarkKey()))
  recentLandmarks.set(landmarkKey(),history)
  writeSession(landmarkKey(),history.join(','))
  const monuments=ids.length
  q('browse-landmarks').hidden=!monuments
  q('landmark-count').textContent=monuments+(monuments===1?' landmark':' landmarks')
  repoInput.value=repo.repo
  q('repo-name').textContent=repo.repo
  q<HTMLAnchorElement>('repo-name').href='https://github.com/'+repo.repo
  q('file-count').textContent=count.format(repo.files.length)
  q('file-unit').textContent=repo.files.length===1?'File':'Files'
  const islands=plan.districts.filter(d=>d.depth===0).length
  q('district-count').textContent=count.format(islands)
  q('district-unit').textContent=islands===1?'District':'Districts'
  q('source').textContent=active===-1?'Live on GitHub':active===-2?'Verification model':'Repository snapshot'
  const capped=plan.total>plan.buildings.length
  q('detail').textContent=capped ? count.format(plan.buildings.length)+' of '+count.format(plan.total)+' files displayed' : repo.ref+(plan.islands.length>islands?' · '+count.format(plan.islands.length)+' islands':'')
  q('detail').classList.toggle('capped',capped)
  document.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach(el=>el.setAttribute('aria-pressed',String(Number(el.dataset.preset)===active)))
  updateDrone()
}

function updateDrone() {
  q('drone').setAttribute('aria-pressed',String(city.drone))
  document.querySelector<HTMLElement>('.touch-flight')!.hidden=!city.drone
  document.documentElement.dataset.drone=String(city.drone)
  q('hint').innerHTML=city.drone
    ? '<span><kbd>WASD</kbd> Fly <kbd>Q / E</kbd> Height</span><span><kbd>Click</kbd> Look around</span>'
    : `<span>${icons.orbit} Drag to orbit</span><span>${icons.scroll} Scroll to zoom</span>`
}

for(const control of document.querySelectorAll<HTMLButtonElement>('[data-move]')){
  const code=control.dataset.move!
  control.addEventListener('pointerdown',event=>{
    event.preventDefault()
    control.setPointerCapture(event.pointerId)
    city.keys.add(code)
  })
  control.addEventListener('lostpointercapture',()=>city.keys.delete(code))
}

function theme(index:number) {
  city.theme=index
  document.documentElement.dataset.night=String(index!==0)
  document.querySelectorAll<HTMLButtonElement>('[data-theme]').forEach(el=>el.setAttribute('aria-pressed',String(Number(el.dataset.theme)===index)))
}

function showInspector(building:Building|undefined,x:number,y:number,isPinned=false) {
  const card=q('inspector')
  if (!building || hidden || exporting) {card.hidden=true;return}
  const [lang,accent]=language(building.path)
  const monument=building.monument
  q('monument-title').hidden=!monument
  if(monument){
    q('monument-name').textContent=monument.name
    q('monument-city').textContent=monument.city
    q('monument-title').style.setProperty('--monument',monument.tint)
    document.querySelector<HTMLElement>('.monument-nav')!.hidden=!isPinned
    q('previous-monument').hidden=q('next-monument').hidden=(city.monuments?.files.length??0)<2
  }
  q('language').textContent=lang
  q('language').style.setProperty('--language',accent)
  q('file-name').textContent=building.path.split('/').at(-1)!
  const path=q('file-path')
  path.replaceChildren()
  building.path.split('/').forEach((part,i)=>{
    if(i)path.append('/',document.createElement('wbr'))
    path.append(part)
  })
  const bytes=building.size
  const size=bytes<1024?bytes+' B':bytes<1048576?(bytes/1024).toFixed(1)+' KB':(bytes/1048576).toFixed(1)+' MB'
  q('file-meta').textContent=size+' · '+building.district.split('/').at(-1)
  q<HTMLAnchorElement>('file-link').href=fileUrl(repo,building.path)
  card.hidden=false
  card.dataset.pinned=String(isPinned)
  const left=x+card.offsetWidth+23>innerWidth?x-card.offsetWidth-16:x+16
  card.style.left=Math.max(12,Math.min(left,innerWidth-card.offsetWidth-12))+'px'
  card.style.top=Math.max(12,Math.min(y+16,innerHeight-card.offsetHeight-12))+'px'
}

function focusOn(item:Building|District) {
  if(hidden)hideHud(false)
  clearSelection()
  city.focus(item)
  updateDrone()
  if('h' in item){
    pinned=item
    showInspector(item,innerWidth*.67,innerHeight*.43,true)
  }else{
    district=item
    q('district-path').textContent=item.path
    q('district-detail').textContent=count.format(item.count)+(item.count===1?' file':' files')
    q('district-focus').hidden=false
  }
}
city.hover=(building,x,y)=>{
  if(!pinned){
    if(searchDialog.open||tokenDialog.open||city.paused)q('inspector').hidden=true
    else showInspector(building,x,y)
  }
}
city.click=(building,x,y)=>{
  if(hidden||exporting)return
  clearSelection()
  pinned=building
  city.mark(building)
  showInspector(building,x,y,true)
}
q('close-inspector').onclick=clearSelection
q('focus-file').onclick=()=>{if(pinned)focusOn(pinned)}
function jumpLandmark(offset:number) {
  const files=city.monuments?.files
  if(!pinned||!files)return
  focusOn(files[(files.indexOf(pinned)+files.length+offset)%files.length])
}
q('previous-monument').onclick=()=>jumpLandmark(-1)
q('next-monument').onclick=()=>jumpLandmark(1)
document.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach(el=>el.onclick=async()=>{
  if (exporting) return
  request?.abort()
  const controller=new AbortController()
  request=controller
  const index=Number(el.dataset.preset)
  try {
    const next=await presets[index]()
    if(controller.signal.aborted)return
    selectRepo(next,index)
    status('')
  } catch {
    if(!controller.signal.aborted)status('This preset could not be opened. Reconnect and reload the page.')
  }
})
document.querySelectorAll<HTMLButtonElement>('[data-theme]').forEach(el=>el.onclick=()=>theme(Number(el.dataset.theme)))
q('repo-form').onsubmit=async e=>{
  e.preventDefault()
  if(exporting)return
  request?.abort()
  const controller=new AbortController()
  request=controller
  repoInput.blur()
  status('Reading the GitHub tree…',true)
  try {
    const next=await liveRepo(repoInput.value,readSession('repocity-token')??'',controller.signal)
    if(!controller.signal.aborted) {selectRepo(next,-1);status('')}
  } catch(error) {
    if(!controller.signal.aborted)status(error instanceof Error && error.name!=='TypeError' ? error.message : 'GitHub could not be reached. Preset cities are available offline.',true)
  }
}
type Filter='all'|'folders'|'files'|'landmarks'
let filter:Filter='all'
let scope:District|undefined
const openSearch=(mode:Filter='all',within?:District)=>{
  if(exporting || searchDialog.open)return
  if(city.drone){city.setDrone(false);updateDrone()}
  filter=mode
  browsingWorld=false
  scope=within
  query.value=''
  updateResults()
  searchDialog.showModal()
  query.focus()
}
q('find').onclick=()=>openSearch()
q('browse-files').onclick=()=>openSearch('files')
q('browse-districts').onclick=()=>openSearch('folders')
q('browse-landmarks').onclick=q('monument-gallery').onclick=()=>openSearch('landmarks')
for(const id of ['city-catalog','world-catalog']){
  q(id).onclick=()=>{
    browsingWorld=id==='world-catalog'
    query.value=''
    updateResults()
    query.focus()
  }
}
q('shuffle-landmarks').onclick=()=>setCollection(landmarkRound+1)
q('reset-landmarks').onclick=()=>setCollection(0)
q('in-district').onclick=()=>openSearch('all',district)
document.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach(el=>el.onclick=()=>{
  filter=el.dataset.filter as Filter
  browsingWorld=false
  updateResults()
  query.focus()
})
q('close-search').onclick=()=>searchDialog.close()
q('close-token').onclick=()=>tokenDialog.close()
tokenDialog.addEventListener('close',()=>{q<HTMLInputElement>('pat').value=''})
q('token').onclick=()=>{
  const token=readSession('repocity-token')
  if(token===undefined){status('Enable session storage to use a GitHub token.');return}
  q<HTMLInputElement>('pat').value=token??''
  tokenDialog.showModal()
}
function updateToken(token:string){
  const saved=writeSession('repocity-token',token)
  tokenDialog.close()
  if(!saved){status('Session storage is unavailable. The token was not updated.');return}
  status(token?'Session token saved.':'Session token cleared.')
}
q('token-form').onsubmit=e=>{
  e.preventDefault()
  updateToken(q<HTMLInputElement>('pat').value.trim())
}
q('clear-token').onclick=()=>updateToken('')

let chosen:HTMLButtonElement[]=[]
let highlighted=0

function showModel(model:Monument){
  searchDialog.close()
  const placed=()=>city.monuments?.files.find(b=>b.monument===model)
  if(!placed())setCollection(landmarkRound,model)
  const building=placed()
  if(building)focusOn(building)
}

function catalogRow(model:Monument,inCity:boolean){
  const row=document.createElement('li'),control=document.createElement('button')
  control.type='button'
  control.dataset.catalogId=model.id
  control.innerHTML=thumbnail(model)
  const meta=document.createElement('div'),title=document.createElement('strong'),location=document.createElement('span')
  title.textContent=model.name
  location.textContent=model.city+' · '+model.country
  meta.append(title,location)
  const status=document.createElement('small')
  status.textContent=inCity?'In city':'Place'
  status.className=inCity?'in-city':'place'
  control.title=(inCity?'Fly to ':'Place and fly to ')+model.name
  control.append(meta,status)
  control.onclick=()=>showModel(model)
  row.append(control)
  q('results').append(row)
  return control
}

function updateResults() {
  const term=query.value.toLowerCase().trim()
  const plan=city.plan!
  const inScope=(item:Building|District)=>{
    if(!scope)return true
    if(scope.path==='Root files')return 'h' in item&&!item.path.includes('/')
    return item.path.startsWith(scope.path+'/')
  }
  const rank=(item:Building|District)=>{
    if('h' in item&&item.monument?.name.toLowerCase()===term)return 0
    const path=item.path.toLowerCase(), base=path.split('/').at(-1)!
    if(path===term)return 0
    if(base===term)return 1
    if(base.startsWith(term))return 2
    if(base.includes(term))return 3
    return 4
  }
  const matches=(item:Building|District)=>{
    if(!inScope(item))return false
    if(item.path.toLowerCase().includes(term))return true
    return 'h' in item&&item.monument&&matchesLandmark(item.monument,term)
  }
  const onlyLandmarks=filter==='landmarks'
  const catalog=onlyLandmarks&&browsingWorld&&!scope
  const present=new Set(city.monuments?.files.map(b=>b.monument!.id))
  query.placeholder=onlyLandmarks?(innerWidth<400?'Search landmarks…':'Find a landmark, city, or country…'):'Find a file or folder…'
  query.setAttribute('aria-label',onlyLandmarks?'Find a landmark, city, or country':'Find a file or folder')
  q('landmark-modes').hidden=!onlyLandmarks||Boolean(scope)
  q('city-catalog').textContent='In this city · '+present.size
  q('city-catalog').setAttribute('aria-pressed',String(!catalog))
  q('world-catalog').setAttribute('aria-pressed',String(catalog))
  q('catalog-hint').hidden=!catalog
  searchDialog.classList.toggle('world-catalog',catalog)
  q('landmark-actions').hidden=!onlyLandmarks||Boolean(scope)
  q('reset-landmarks').hidden=!featuredModel&&landmarkRound===0
  const folders=filter==='files'||onlyLandmarks?[]:plan.districts.filter(d=>matches(d)&&(term||d.depth===(scope?scope.depth+1:0)))
  const files=filter==='folders'||catalog?[]:plan.buildings.filter(b=>(!onlyLandmarks||b.monument)&&matches(b))
  if(!term){
    folders.sort((a,b)=>b.count-a.count)
    files.sort(onlyLandmarks?bySkyline:(a,b)=>b.size-a.size)
  }
  const options:(Building|District)[]=[...folders,...files]
  if(term)options.sort((a,b)=>rank(a)-rank(b)||a.path.length-b.path.length||a.path.localeCompare(b.path))
  const badge=q('scope')
  badge.textContent=scope?.path??repo.repo
  badge.title=badge.textContent
  for(const el of document.querySelectorAll<HTMLButtonElement>('[data-filter]')){
    el.setAttribute('aria-pressed',String(el.dataset.filter===filter))
  }
  const list=q('results')
  list.replaceChildren()
  list.scrollTop=0
  chosen=options.slice(0,80).map(item=>{
    const row=document.createElement('li'), control=document.createElement('button'), label=document.createElement('span'), meta=document.createElement('small')
    control.type='button'
    const file='h' in item
    const monument=file?item.monument:undefined
    control.innerHTML=monument?thumbnail(monument):file?icons.file:icons.folder
    label.textContent=item.path
    meta.textContent=file?language(item.path)[0]:count.format(item.count)+(item.count===1?' file':' files')
    if(monument){
      control.dataset.monument=monument.id
      control.style.setProperty('--monument',monument.tint)
      const details=document.createElement('div')
      const title=document.createElement('strong')
      title.textContent=monument.name
      details.append(title,label)
      control.append(details)
      meta.textContent=monument.city
    }else control.append(label)
    control.append(meta)
    control.onclick=()=>{
      searchDialog.close()
      focusOn(item)
    }
    row.append(control)
    list.append(row)
    return control
  })
  if(!scope&&(catalog||term.length>=2&&(onlyLandmarks||filter==='all'))){
    const world=landmarks.filter(m=>(catalog||!present.has(m.id))&&matchesLandmark(m,term))
    const key=searchText(term)
    world.sort((a,b)=>Number(searchText(b.name)===key)-Number(searchText(a.name)===key)||a.name.localeCompare(b.name,'en'))
    for(const model of world)chosen.push(catalogRow(model,present.has(model.id)))
  }
  if(!chosen.length||options.length>80){
    const note=document.createElement('li')
    note.textContent=chosen.length
      ? 'Showing the first 80 of '+count.format(options.length)+' file and folder matches. Type to narrow the list.'
      : onlyLandmarks?'No landmarks match this search.':'No matching files or folders.'
    list.append(note)
  }
  highlighted=0
  chosen[0]?.classList.add('highlighted')
}
query.oninput=updateResults
query.onkeydown=e=>{
  if(!chosen.length)return
  if(e.key==='Enter'){e.preventDefault();chosen[highlighted].click()}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault()
    chosen[highlighted].classList.remove('highlighted')
    highlighted=(highlighted+chosen.length+(e.key==='ArrowDown'?1:-1))%chosen.length
    chosen[highlighted].classList.add('highlighted')
    chosen[highlighted].scrollIntoView({block:'nearest'})
  }
}

function hideHud(value:boolean) {
  hidden=value
  q('hud').hidden=value
  q('restore').hidden=!value
  q('inspector').hidden=true
  if(!value&&pinned)showInspector(pinned,innerWidth*.67,innerHeight*.43,true)
}
q('hide').onclick=()=>hideHud(true)
q('restore').onclick=()=>hideHud(false)
window.addEventListener('keydown',e=>{
  if(city.paused)return
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!tokenDialog.open){e.preventDefault();openSearch()}
  if(e.target instanceof HTMLInputElement||searchDialog.open||tokenDialog.open||exporting||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.key.toLowerCase()==='h')hideHud(!hidden)
  if(e.key.toLowerCase()==='m')overhead()
  if(e.key.toLowerCase()==='l'){
    e.preventDefault()
    openSearch('landmarks')
  }
  if(e.key==='Escape'){
    clearSelection()
    city.cancelPath()
    if(city.drone){city.setDrone(false);updateDrone()}
  }
})
q('labels').onclick=()=>{
  city.labelVisible=!city.labelVisible
  updateLandmarkPins()
  if(city.labels)city.labels.visible=city.labelVisible
  city.onMapReady?.()
  q('labels').setAttribute('aria-pressed',String(city.labelVisible))
}
q('labels').setAttribute('aria-pressed','true')
function overview() {
  clearSelection()
  city.setDrone(false)
  city.home()
  updateDrone()
}
function overhead() {
  clearSelection()
  city.mapView()
  updateDrone()
}
q('north').onclick=overhead
q('home').onclick=overview
q('leave-district').onclick=overview
q('drone').onclick=()=>{clearSelection();city.setDrone(!city.drone);updateDrone()}
q('tour').onclick=async()=>{
  if(touring){city.cancelPath();return}
  touring=true
  clearSelection()
  q('tour').innerHTML=icons.stop+'<span>Stop</span>'
  const animation=city.tour()
  updateDrone()
  await animation
  q('tour').innerHTML=icons.play+'<span>Tour</span>'
  touring=false
}

function download(blob:Blob,filename:string) {
  const url=URL.createObjectURL(blob)
  const anchor=document.createElement('a')
  anchor.href=url
  anchor.download=filename
  anchor.click()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
}
const slug=()=>repo.repo.replace('/','-')

function snap(width=1600,height=900,caption=true) {
  const renderer=city.renderer, previousAspect=city.camera.aspect, ratio=renderer.getPixelRatio()
  const viewport=renderer.domElement
  const previousWidth=viewport.clientWidth,previousHeight=viewport.clientHeight
  const previousPosition=city.camera.position.clone(), previousTarget=city.orbit.target.clone()
  const selected=city.selection.visible
  const view=document.createElement('canvas')
  view.width=width;view.height=height
  const ctx=view.getContext('2d')!
  try {
    renderer.setPixelRatio(1)
    renderer.setSize(width,height,false)
    city.setAspect(width/height)
    if(city.overview)city.home()
    city.selection.visible=false
    city.render()
    ctx.drawImage(renderer.domElement,0,0)
  } finally {
    city.setAspect(previousAspect)
    city.camera.position.copy(previousPosition)
    city.orbit.target.copy(previousTarget)
    city.selection.visible=selected
    if(!city.drone)city.orbit.update()
    renderer.setPixelRatio(ratio)
    renderer.setSize(previousWidth,previousHeight,false)
    city.render()
  }
  if(caption){
    const scale=width/1600
    const fileUnit=q('file-unit').textContent!.toLowerCase()
    const districtUnit=q('district-unit').textContent!.toLowerCase()
    const stats=' · '+q('file-count').textContent+' '+fileUnit+' · '+q('district-count').textContent+' '+districtUnit
    ctx.save()
    ctx.translate(Math.round(30*scale),height-Math.round(60*scale))
    ctx.scale(scale,scale)
    ctx.font='600 18px "DM Sans Variable", sans-serif'
    const titleWidth=Math.min(1180,ctx.measureText(repo.repo).width)
    ctx.font='400 17px "DM Sans Variable", sans-serif'
    ctx.beginPath()
    ctx.roundRect(0,0,titleWidth+ctx.measureText(stats).width+29,36,6)
    ctx.fillStyle='rgba(17,35,37,.88)'
    ctx.fill()
    ctx.textBaseline='middle'
    ctx.fillStyle='#c5ddd8'
    ctx.fillText(stats,14+titleWidth,18)
    ctx.font='600 18px "DM Sans Variable", sans-serif'
    ctx.fillStyle='#fff7e9'
    ctx.fillText(repo.repo,14,18,titleWidth)
    ctx.restore()
  }
  return new Promise<Blob>((resolve,reject)=>view.toBlob(blob=>blob?resolve(blob):reject(Error('PNG export failed.')),'image/png'))
}
q('snap').onclick=async()=>{
  try{download(await snap(),slug()+'-repocity.png');status('Share card downloaded.')}
  catch{status('The share card could not be exported.')}
}
q('record').onclick=async()=>{
  if(exporting)return
  const mimeType=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(type=>window.MediaRecorder?.isTypeSupported(type))
  if(!mimeType||!city.renderer.domElement.captureStream){status('WebM recording is unavailable in this browser.');return}
  const beforeHidden=hidden, selection=city.selection.visible
  request?.abort()
  exporting=true
  city.recording=true
  city.orbit.enabled=false
  hideHud(true)
  q('restore').hidden=true
  q('status').hidden=true
  city.selection.visible=false
  let stream:MediaStream|undefined
  try{
    stream=city.renderer.domElement.captureStream(60)
    const recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:8000000})
    const chunks:BlobPart[]=[]
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
    const result=new Promise<Blob>((resolve,reject)=>{
      recorder.onstop=()=>resolve(new Blob(chunks,{type:'video/webm'}))
      recorder.onerror=()=>reject(Error('Recording failed'))
    })
    recorder.start(250)
    const started=performance.now()
    await city.tour()
    if(recorder.state!=='inactive')recorder.stop()
    const duration=performance.now()-started
    const video=await fixDuration(await result,duration,{logger:false})
    download(video,slug()+'-3d-flythrough.webm')
    status('Flythrough downloaded.')
  } catch { status('The flythrough could not be recorded.') }
  finally {
    stream?.getTracks().forEach(track=>track.stop())
    exporting=false
    city.recording=false
    city.orbit.enabled=true
    city.selection.visible=selection
    hideHud(beforeHidden)
    updateDrone()
  }
}

selectRepo(firstRepo,0)
theme(0)
city.render()
performance.mark('repocity-first-render')
const params=new URLSearchParams(location.search)
const view=params.get('view')
if(view==='terrain'||view==='machine')void showWorlds(view)
if(params.has('verify')&&['localhost','127.0.0.1'].includes(location.hostname)) {
  // Reproducible heavy geometry for the moving-camera test, using the
  // same planner, buffers, materials, shadow passes and picker as a visit.
  const draw=(ids:string[])=>{
    const chosen=ids.map(id=>landmarks.find(m=>m.id===id)!)
    if(chosen.some(m=>!m)||new Set(chosen).size!==ids.length)throw Error('Invalid selection')
    landmarkDeck=[...chosen,...landmarks.filter(m=>!chosen.includes(m))]
    setCollection(0)
  }
  Object.assign(window,{repoCity:{city,snap,selectRepo,theme,landmarks,draw}})
}
if(import.meta.env.PROD && 'serviceWorker' in navigator){
  navigator.serviceWorker.register(new URL('sw.js',document.baseURI),{updateViaCache:'none'}).catch(()=>{})
}
