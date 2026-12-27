import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const expected={
  'ui.json':'shadcn-ui/ui',
  'orca.json':'stablyai/orca',
  'three.js.json':'mrdoob/three.js',
}
const roots=['src','scripts','.github','public','dist']
const textFile=/\.(?:ts|js|mjs|json|css|ya?ml|html|svg)$/

async function authoredFiles() {
  const files=['README.md','LANDMARKS.md','index.html','vite.config.ts','package.json']
  for(const root of roots) {
    const entries=await readdir(root,{recursive:true,withFileTypes:true})
    for(const entry of entries)if(entry.isFile()&&textFile.test(entry.name))files.push(resolve(entry.parentPath,entry.name))
  }
  for(const file of files) assert(!/\p{Script=Han}/u.test(await readFile(file,'utf8')),'Unexpected Han characters in '+file)
  return files.length
}

async function githubJson(url) {
  const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(25000)})
  assert(response.ok,url+' returned HTTP '+response.status)
  return response.json()
}

export async function auditSnapshots(compareRemote) {
  const checked=[]
  for(const [name,repo] of Object.entries(expected)){
    const snapshot=JSON.parse(await readFile('src/snapshots/'+name,'utf8'))
    const api='https://api.github.com/repos/'+repo
    assert.equal(snapshot.repo,repo)
    assert.equal(snapshot.source,api)
    assert.match(snapshot.commit,/^[a-f0-9]{40}$/)
    assert.match(snapshot.tree,/^[a-f0-9]{40}$/)
    const local=new Map(snapshot.directories.flatMap(([prefix,entries])=>entries.map(([name,size])=>[prefix+name,size])))
    assert.equal(local.size,snapshot.total)
    if(compareRemote){
      const [commit,tree]=await Promise.all([
        githubJson(api+'/git/commits/'+snapshot.commit),
        githubJson(api+'/git/trees/'+snapshot.tree+'?recursive=1'),
      ])
      assert.equal(commit.sha,snapshot.commit)
      assert.equal(commit.tree.sha,snapshot.tree)
      assert.equal(tree.sha,snapshot.tree)
      assert.equal(tree.truncated,false)
      const remote=tree.tree.filter(entry=>entry.type==='blob')
      assert.equal(remote.length,local.size)
      for(const {path,size} of remote)assert.equal(local.get(path),size,repo+': '+path)
    }
    checked.push({repo,files:local.size,commit:snapshot.commit,tree:snapshot.tree,verifiedAgainstGithub:compareRemote})
  }
  return {literalHanCharacters:0,textFiles:await authoredFiles(),snapshots:checked}
}
