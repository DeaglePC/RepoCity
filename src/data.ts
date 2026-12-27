export type FileEntry = { path: string, size: number }
export type Repo = { repo: string, ref: string, files: FileEntry[], commit?: string }
type Snapshot = Omit<Repo,'files'> & {directories:(string | (string | number)[][])[][]}
export function unpackSnapshot(snapshot:Snapshot): Repo {
  const {repo,ref,commit,directories}=snapshot
  const files=directories.flatMap(([directory,entries])=>(entries as (string|number)[][]).map(([name,size])=>({path:String(directory)+name,size:Number(size)})))
  return {repo,ref,commit,files}
}
export const CAP = 12000
export const entrypoint = /^(index|main|app)\.|^readme\.md$/i

export function parseRepo(input: string): string {
  const value = input.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\/$/, '').replace(/\.git$/i, '')
  if (!/^[a-z\d][a-z\d-]*\/[a-z\d_.-]+$/i.test(value) || /\/\.{1,2}$/.test(value)) throw Error('Enter a GitHub repository as owner/repo.')
  return value
}

const palette: Record<string, [string, string]> = {
  ts: ['TypeScript', '#6d9eac'], tsx: ['TypeScript', '#6d9eac'], js: ['JavaScript', '#d4ad66'], jsx: ['JavaScript', '#d4ad66'],
  md: ['Markdown', '#a998ba'], mdx: ['Markdown', '#a998ba'], css: ['CSS', '#ba8c9e'], scss: ['CSS', '#ba8c9e'],
  html: ['HTML', '#cf947b'], json: ['JSON', '#87a58c'], py: ['Python', '#738cb4'], rs: ['Rust', '#c08568'],
  go: ['Go', '#7db7ad'], svg: ['SVG', '#c49377'], png: ['Image', '#a293ae'], jpg: ['Image', '#a293ae'],
  yml: ['YAML', '#a7a17a'], yaml: ['YAML', '#a7a17a'], glsl: ['GLSL', '#84a29a'], wasm: ['WebAssembly', '#a892bd'],
}
export function language(path: string): [string, string] {
  return palette[path.split('/').at(-1)?.split('.').at(-1)?.toLowerCase() ?? ''] ?? ['Other', '#9aa39f']
}

export function prioritize(files: FileEntry[], limit = CAP) {
  if (files.length <= limit) return files
  const weight = (f: FileEntry) => (entrypoint.test(f.path.split('/').at(-1)!) ? 50 : 0) - f.path.split('/').length * 2 + Math.log10(1 + f.size)
  return files.map(file => ({file, weight: weight(file)})).sort((a,b) => b.weight - a.weight || a.file.path.localeCompare(b.file.path)).slice(0,limit).map(item=>item.file)
}

type TreeItem = FileEntry & {type: string, sha: string}
type Tree = {tree: TreeItem[], truncated: boolean, sha: string}

export async function liveRepo(input: string, token: string, signal: AbortSignal): Promise<Repo> {
  const repo = parseRepo(input)
  const api = 'https://api.github.com/repos/' + repo
  async function get<T>(url: string): Promise<T> {
    const response = await fetch(api + url, {
      signal, redirect:'error', credentials:'omit', cache:token?'no-store':'default',
      headers:{Accept:'application/vnd.github+json',...(token?{Authorization:'Bearer '+token}:{})},
    })
    if (response.status === 429 || (response.status === 403 && response.headers.get('x-ratelimit-remaining') === '0')) throw Error('GitHub rate limit reached. Try a preset or add a session token.')
    if (response.status === 401) throw Error('GitHub rejected the session token.')
    if (response.status === 404) throw Error('This public repository could not be found.')
    if (response.status === 409) throw Error('This repository is empty.')
    if (!response.ok) throw Error('GitHub returned HTTP ' + response.status + '. Try again shortly.')
    return response.json()
  }
  const meta = await get<{full_name: string, default_branch: string, private?: boolean}>('')
  if(meta.private) throw Error('RepoCity only opens public repositories.')
  const trees = '/git/trees/'
  const initial = await get<Tree>(trees + encodeURIComponent(meta.default_branch) + '?recursive=1')
  const files: FileEntry[] = []
  const collect = (entries: TreeItem[], prefix: string) => {
    for (const item of entries) if (item.type === 'blob') files.push({path:prefix + item.path, size:item.size ?? 0})
  }
  if (!initial.truncated) collect(initial.tree, '')
  else {
    const pending = [{sha:initial.sha,prefix:''}]
    const cache = new Map<string, Promise<Tree>>()
    const cached = (sha:string,recursive:boolean) => {
      const path=trees+encodeURIComponent(sha)+(recursive?'?recursive=1':'')
      let request=cache.get(path)
      if(!request){
        request=get<Tree>(path)
        cache.set(path,request)
      }
      return request
    }
    while (pending.length) {
      await Promise.all(pending.splice(0,6).map(async ({sha,prefix}) => {
        if(prefix){
          const subtree=await cached(sha,true)
          if(!subtree.truncated){collect(subtree.tree,prefix);return}
        }
        const tree=await cached(sha,false)
        if (tree.truncated) throw Error('GitHub truncated a directory listing. A full file count is unavailable.')
        collect(tree.tree,prefix)
        for (const item of tree.tree) if (item.type === 'tree') pending.push({sha:item.sha,prefix:prefix+item.path+'/'})
      }))
    }
  }
  if(!files.length) throw Error('This repository has no file blobs to display.')
  return {repo:meta.full_name, ref:meta.default_branch, files}
}

export function fileUrl(repo: Repo, path: string) {
  return 'https://github.com/' + parseRepo(repo.repo) + '/blob/' + encodeURIComponent(repo.commit ?? repo.ref) + '/' + path.split('/').map(encodeURIComponent).join('/')
}
