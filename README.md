# Macy portfolio

The site uses vanilla HTML, CSS and JavaScript. Node.js 24 and npm are used for the build.

## Build

```sh
npm ci --ignore-scripts
npm test
npm run build
```

Serve `dist/` over HTTP to preview the published version. The build replaces this directory each time. Edit source files in the repository root instead.

The build checks HTML parsing, CSS syntax and declarations, JavaScript syntax and local asset paths. It adds version parameters to local URLs so browsers request updated assets. External links are left unchanged.

## Files and folders

Add documents under `desktop-files/`. The build generates `dist/manifest.json` automatically and excludes hidden entries. To keep an empty folder in Git, add a `.gitkeep` file inside it.

Top-level files and folders appear on the desktop. Open subfolders in the same window and use Back, Forward or the folder path to navigate. Spotlight searches names and paths at every depth.

Mobile shows all top-level files using their exact names and versioned links. Tap a folder to expand it, then open nested folders full screen. Tap Search or swipe down on the home screen to search files, folders and social links.

### Google Drive video shortcuts

To link a walkthrough, create a file such as `desktop-files/Plantast-App-Walkthrough.mp4.json` with the HTTPS Google Drive file sharing link in the `url` field. The build hides the `.json` suffix and derives a preview URL from the Drive file ID. Check that signed-out visitors have permission to watch it.

Opening the shortcut loads the Drive player inside the portfolio. Press Play to start. On desktop, yellow toggles a corner player without restarting playback, green toggles zoom and red stops playback. On mobile, tap Done to return. The **Drive ↗** link opens the original video in a new tab if embedded playback is unavailable. Unrecognized Drive link formats open directly.

For a custom desktop preview, place a WebP image in `images/` and add an optional `"thumbnail": "images/plantast.webp"` field alongside `url`. Without a thumbnail, the shortcut uses the generic video icon.

### Desktop windows

Click an icon once to open it. Click empty desktop space to clear the selection. Hover over the window controls to reveal their symbols. Red closes the window, yellow minimizes it, and green toggles between the current size and a larger view.

Reopen a minimized folder from its desktop icon to return to the same subfolder. Reopen Mail from the dock to continue a minimized draft. These states last until the page reloads.

### PDF thumbnails

Add or replace a PDF at any folder depth under `desktop-files/`, then run `npm run build` to preview it locally. The build renders the first page as a WebP image in `dist/thumbnails/` and records its path in the manifest. No manual thumbnail files or configuration are needed.

The desktop loads top-level thumbnails at startup and nested thumbnails when you open their containing folder. The browser only needs the small preview image to display the icon. Opening the file still loads the original PDF. If rendering or loading a preview fails, the standard file icon stays visible.

## Contact form

Mail in the dock and Spotlight opens the same composer on desktop and mobile. Closing an unsent draft prompts you to keep editing or discard it.

The public Formspree URL is in `#contactForm[data-endpoint]` in `index.html`. Set the receiving address in Formspree. The `mailto:` link on `#contactMail` supplies the displayed address and the copy button. Keep these addresses in sync.

Formspree Formshield handles spam filtering. Send is disabled while a request is pending to prevent accidental double submissions. Tests mock network requests.

## Mobile

The mobile interface lives in `mobile/`. Edit `home.js` for folder navigation, `spotlight.js` for mobile search, `layout.css` for the portrait layout and `boot.js` for the first-visit animation. The media condition on `#mobileStyles` in `index.html` controls both the stylesheet and the JavaScript layout.

Replace `images/bg.webp` to change the wallpaper. The build uses Sharp to create a centered 1080 × 1920 portrait crop in `dist/mobile/wallpaper.webp`. Only the desktop intro loads the MP4. The mobile intro has its own visit flag and respects reduced motion and data saving.

## Publish

In **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**. The repository already includes the workflow.

Pull requests targeting `main` run the build. Pushes to `main` publish the validated `dist/` artifact. To redeploy manually, select **Actions → Validate and deploy Pages → Run workflow** on `main`.
