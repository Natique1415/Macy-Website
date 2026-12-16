# Macy portfolio

The site uses vanilla HTML, CSS and JavaScript. Node.js 24 and npm are used for the build.

## Build

```sh
npm ci --ignore-scripts
npm run build
```

Serve `dist/` over HTTP to preview the published version. The build replaces this directory each time. Edit source files in the repository root instead.

The build checks HTML parsing, CSS syntax and declarations, JavaScript syntax and local asset paths. It adds version parameters to local URLs so browsers request updated assets. External links are left unchanged.

Add documents under `desktop-files/`. Each top-level folder becomes a desktop folder, with nested files listed together. The mobile résumé link in `index.html` must match the résumé filename exactly. The build generates `dist/manifest.json` automatically.

## Publish

In **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**. The repository already includes the workflow.

Pull requests targeting `main` run the build. Pushes to `main` publish the validated `dist/` artifact. To redeploy manually, select **Actions → Validate and deploy Pages → Run workflow** on `main`.
