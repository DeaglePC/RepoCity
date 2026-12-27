# RepoCity

[Open RepoCity on GitHub Pages](https://deaglepc.github.io/RepoCity/) · [Explore the twelve landmarks](screenshots/landmarks.png)

[![A waterfront city generated from the files in shadcn-ui/ui](public/og-cover.png)](https://deaglepc.github.io/RepoCity/)

RepoCity turns a public GitHub repository into a WebGL island city. Top-level directories form districts, and substantial nested folders open into smaller islands linked by bridges. Size shapes each building, and file languages and district palettes inform its paint. Entrypoints gain spires. Ferries circle the harbor past tree-lined quays and illuminated bridges. Water reflections, ripples and shallows follow the coastline.

## Run locally

Use Node.js 22.12 or later and a browser with WebGL 2. GitHub is contacted directly from the browser when you open a live repository. The three bundled presets work without GitHub API access.

```sh
npm ci
npm run dev
```

For a self-contained preview, run `npm run portable` and open `output/RepoCity.html` in a WebGL-enabled browser. It includes the presets, landmark models, fonts, and experimental views. Live repository requests and links to GitHub still require a connection. After installing Chromium, use `node scripts/verify-portable.mjs` to check this file without networking.

Enter `owner/repository` or its GitHub URL. Drag to orbit, scroll or pinch to zoom, and select a building to inspect its file. Choose **Focus** to fly closer or **Open on GitHub** to read its source.

- Choose the compass or press **M** for an overhead map. Select a district label to focus the area. Its search button limits results to that directory.
- Use **Ctrl+K** or **Cmd+K** for repository search, or select the file and district counts to open a filtered list.
- Landmarks appear automatically when the city opens. Select a skyline nameplate to fly to the building, or press **L** to browse all landmarks by name, city, or file. The label toggle hides the nameplates. **Shuffle landmarks** changes the collection and **Original set** restores the group drawn when you opened this city.
- Press **H** to hide or restore controls. **Escape** clears the selection or stops a tour.
- In drone mode, click the city for mouse look and move with **WASD** or the arrow keys. Use **Q** to descend, **E** or **Space** to ascend, **Shift** for speed, and **Escape** to return to orbit. On touchscreens, drag to look around and use the on-screen flight controls.

Each city can host up to six of twelve world landmarks. They are procedural miniatures with stylized proportions. Each one represents a real file chosen for its role, size, and location. Opening a repository, selecting a preset, or reloading the page draws a random collection. A wide waterfront lot can host a low building such as the Sydney Opera House. Narrow lots favor towers. Browsing, changing light, and exporting keep that collection in place. The app remembers the last landmark IDs for each repository in sessionStorage to favor different designs on the next visit. If storage is blocked, it can remember them only until you reload. Landmark designs can change without moving files or streets.

The mountain icon opens two experimental views of the selected repository. Terrain maps the current folder onto an alpine shoreline, with higher ridges for larger folders. Select a region or its name to explore it. Mechanical Cutaway shows the same items as components on a board. Both views support file search and breadcrumb navigation. Direct links use `?view=terrain` and `?view=machine`.

The bottom dock switches lighting, resets the camera, starts a cinematic tour, exports a 1600 × 900 PNG, or records an eight-second WebM. WebM recording depends on browser support for captureStream and MediaRecorder.

A GitHub session token is optional. RepoCity stores it in sessionStorage, attaches it only to requests to `api.github.com`, and disables redirects and HTTP caching for authenticated requests. Use the key icon to save or clear it. When GitHub truncates a recursive tree, RepoCity discards the partial result and walks the root and nested subtrees to count every file blob. Identical trees count once per real path. If GitHub also truncates a direct directory listing, RepoCity reports that a full count is unavailable. The model displays up to 12,000 files, prioritizing entrypoints, shallower paths, and larger files. Directory counts describe the top-level districts in the visible model.

## Snapshot provenance

The presets contain file paths and byte counts from public GitHub Git trees. Their JSON metadata records the repository, default branch, commit SHA, root tree SHA, source API URL, and file count. Snapshot file links open the pinned commit.

| Repository | Files | Commit |
| --- | ---: | --- |
| shadcn-ui/ui | 6,580 | `7d685c2bd1f478c9227ccf762c5724d98d15bbcd` |
| stablyai/orca | 48,934 | `717119b29839c46cc607c3ace8669b78add6997d` |
| mrdoob/three.js | 6,065 | `0fe7e6bb91025073059da5e532e569a2e0f377a0` |

Run `npm run snapshots` to refresh all three from their current default branches. The script accepts an optional `GITHUB_TOKEN` environment variable and fails if a returned tree is incomplete. Preset file counts and screenshot baselines can change when snapshots are refreshed.

## Verify the production build

```sh
npm test
npx tsc --noEmit
npm run build
npx playwright install chromium
npm run preview -- --host 127.0.0.1
```

With preview running in another terminal, run `npm run verify`. Set `REPOCITY_URL` if preview uses a different port. Set `REPOCITY_BROWSER=chrome` to use installed Google Chrome. Set `REPOCITY_LIVE_REPO=octocat/Hello-World` for a live GitHub smoke test and `REPOCITY_VERIFY_SNAPSHOTS=1` to compare all three pinned commit trees and every bundled file size with GitHub. Use localhost or HTTPS so the browser can activate the offline cache.

The check verifies WebGL, preset switching, lighting, picking, file and district search, the overhead map, touch and keyboard flight, label and HUD toggles, PNG and WebM downloads, GitHub rate-limit handling, token storage, and offline presets. It measures full-frame draw calls and browser frame intervals while moving the camera through a 10,000-building synthetic city. Chromium reports its actual graphics adapter in `screenshots/verification.json`. Frame intervals depend on the browser, GPU, viewport, and display configuration. Run `node scripts/verify-worlds.mjs` with the same preview URL to test both experimental views.

The run saves the three desktop themes, phone overview, inspected facade, landmark close-up, waterfront view, and performance report in `screenshots/`. Run `node scripts/verify-landmarks.mjs` to visit all twelve designs in the actual inspector, check their file associations, and render `screenshots/landmarks.png`. The performance test counts every distinct file across the instanced buildings and the shared landmark mesh. It includes shadow and reflection draws.

The ignored `output/` directory contains a downloaded share card and eight-second WebM, decoded flythrough frames, fixed-camera water motion samples, and alternate preset and close-up views. The Open Graph cover comes from the live WebGL canvas and is saved to `public/og-cover.png`. Run `npm run build` again to copy the updated cover into `dist/`.

To test an ordinary refresh from an earlier release, set `REPOCITY_PRIOR_DIST` to its preserved production build and run `npm run verify:upgrade` after the final build. The test switches from the old build to the current one on a temporary localhost origin and verifies a returning browser can refresh and then use the updated presets offline.

## GitHub Pages

The [deployment workflow](.github/workflows/deploy.yml) tests, type-checks, and builds each push to `main`, then publishes only `dist/` on GitHub Pages. To deploy your own fork, enable **GitHub Actions** under **Settings → Pages → Build and deployment** and run **Deploy RepoCity to GitHub Pages** from the Actions tab.

The deployment base URL supplies the absolute Open Graph and Twitter card image URLs. Set `PAGES_BASE_URL` to the canonical site URL when building for another static host. Asset links use a relative base so the app works in a project subdirectory.

After a successful first online visit, the production service worker caches the application and presets. Live repository requests still need access to GitHub.
