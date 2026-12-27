# RepoCity

[Open RepoCity on GitHub Pages](https://deaglepc.github.io/RepoCity/) · [All 62 landmarks](screenshots/landmarks.png) · [Location index](LANDMARKS.md)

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
- Landmarks appear automatically when the city opens. Select a skyline nameplate to fly to a building, or press **L** to see the landmarks in this city. The label toggle hides the nameplates. **Shuffle landmarks** advances the collection and **Original set** restores the group drawn when you opened this city.
- Press **H** to hide or restore controls. **Escape** clears the selection or stops a tour.
- In drone mode, click the city for mouse look and move with **WASD** or the arrow keys. Use **Q** to descend, **E** or **Space** to ascend, **Shift** for speed, and **Escape** to return to orbit. On touchscreens, drag to look around and use the on-screen flight controls.

## Explore the world catalog

Choose **World catalog** under **Landmarks** to browse 62 procedural miniatures across six continents. Search by name, local alias, city, country, or continent. Selecting **Place** swaps the design on the main plaza and flies to its file. Selecting a building already in the city takes you to its current lot. Use the arrows in the inspector to visit neighboring landmarks.

The 50 additions to the original collection are grouped into five illustrated sheets.

1. [Modern skylines](screenshots/landmarks-new-1.png)
2. [Asian landmarks](screenshots/landmarks-new-2.png)
3. [European monuments](screenshots/landmarks-new-3.png)
4. [Africa and Oceania](screenshots/landmarks-new-4.png)
5. [The Americas](screenshots/landmarks-new-5.png)

Every landmark represents a real file chosen for its role, size, and location. Opening a repository, choosing a preset, or reloading the page draws a new collection. The city accommodates up to eight landmarks, subject to the number and spacing of suitable sites. Narrow lots favor towers. Larger cities also reserve waterfront sites for broader structures. At most two nameplates appear in the opening view. Browsing, changing the light, and exporting preserve the selection. Switching designs leaves files and streets in place.

The app keeps the last 18 landmark IDs for each repository in sessionStorage to favor different designs on the next visit. With storage blocked it can remember them only until you reload. The models are original, stylized geometry generated locally. The catalog preview sprite is rendered from the same meshes.

## More views and controls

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

The run saves the three desktop themes, phone overview, inspected facade, landmark close-up, waterfront view, and performance report in `screenshots/`. The moving-camera test deliberately includes detailed towers and temples, counting each distinct file in the instanced buildings and shared landmark mesh. It includes shadow and reflection draws.

Run `node scripts/render-icons.mjs` before building if you change the catalog or geometry. After building, run `node scripts/verify-landmarks.mjs` against the preview to select, focus and raycast each of the 62 designs. This captures the complete collection and the five new sheets. The portraits use the same single-file island to keep the skyline clear. The public site has no dependency on the test harness.

Run `node scripts/verify-catalog.mjs` for a second check using only the visible interface. It visits all 62 models in the populated city, checks the actual file links, and tests the phone and offline layouts. It also works with `REPOCITY_URL` set to the deployed site.

The ignored `output/` directory contains a downloaded share card and eight-second WebM, decoded flythrough frames, fixed-camera water motion samples, and alternate preset and close-up views. The Open Graph cover comes from the live WebGL canvas and is saved to `public/og-cover.png`. Run `npm run build` again to copy the updated cover into `dist/`.

To test an ordinary refresh from an earlier release, set `REPOCITY_PRIOR_DIST` to its preserved production build and run `npm run verify:upgrade` after the final build. The test switches from the old build to the current one on a temporary localhost origin and verifies a returning browser can refresh and then use the updated presets offline.

## GitHub Pages

The [deployment workflow](.github/workflows/deploy.yml) tests, type-checks, and builds each push to `main`, then publishes only `dist/` on GitHub Pages. To deploy your own fork, enable **GitHub Actions** under **Settings → Pages → Build and deployment** and run **Deploy RepoCity to GitHub Pages** from the Actions tab.

The deployment base URL supplies the absolute Open Graph and Twitter card image URLs. Set `PAGES_BASE_URL` to the canonical site URL when building for another static host. Asset links use a relative base so the app works in a project subdirectory.

After a successful first online visit, the production service worker caches the application and presets. Live repository requests still need access to GitHub.
