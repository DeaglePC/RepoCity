import { mkdir, writeFile } from 'node:fs/promises'

await mkdir('src/snapshots', { recursive: true })
for (const repo of ['shadcn-ui/ui', 'stablyai/orca', 'mrdoob/three.js']) {
  const api = 'https://api.github.com/repos/' + repo
  const get = async path => {
    const response = await fetch(api + path, { redirect:'error', headers: process.env.GITHUB_TOKEN ? {Authorization: 'Bearer ' + process.env.GITHUB_TOKEN} : {} })
    if (!response.ok) throw Error(repo + ' HTTP ' + response.status)
    return response.json()
  }
  const metadata = await get('')
  const branch = metadata.default_branch
  const commit = await get('/commits/' + encodeURIComponent(branch))
  const tree = await get('/git/trees/' + commit.commit.tree.sha + '?recursive=1')
  if (tree.truncated) throw Error('Snapshot tree is incomplete')
  const directories = new Map()
  let total=0
  for(const {type,path,size} of tree.tree){
    if(type!=='blob')continue
    const slash=path.lastIndexOf('/')
    const directory=path.slice(0,slash+1)
    if(!directories.has(directory))directories.set(directory,[])
    directories.get(directory).push([path.slice(slash+1),size])
    total++
  }
  const snapshot=JSON.stringify({repo:metadata.full_name, ref:branch, commit:commit.sha, tree:tree.sha, source:api, total, directories:[...directories]})
  // JSON escapes preserve real GitHub paths while keeping the distributed source ASCII.
  await writeFile('src/snapshots/' + repo.split('/')[1] + '.json',snapshot.replace(/[^\x20-\x7e]/g,character=>'\\u'+character.charCodeAt(0).toString(16).padStart(4,'0')))
  console.log(repo, total, commit.sha)
}
