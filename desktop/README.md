# Portable Windows launcher

From the project root, run `npm ci`, then `sh desktop/windows.sh` with Zig 0.13.0 on PATH. For the standalone HTML alone, run `node desktop/bundle.mjs`. Both outputs go in dist/portable.

The unsigned Windows x64 launcher writes the embedded editor to `%LOCALAPPDATA%\Shoe Baby Design Lab\editor.html` on each launch. It opens that local file in Edge or Chrome app mode and falls back to the system HTML handler. It does not run a server. A current browser with WebGL 2 and local file access is required. Designs live in browser storage for this path and profile. Export important work before clearing browser data, changing browsers, or moving the HTML file.

The square source artwork is `public/icon.png`. After changing it, run `sh desktop/icons.sh` with ImageMagick installed and commit the updated PNG and ICO files. The web app and portable builds share these icons.
