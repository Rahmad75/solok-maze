import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function getGameDistributionHeadScript(gameId: string): string {
  const readyText = `SDK: READY - Game ID ${gameId}`;
  return `<script>
window.__gdSdkStatusText = "SDK: LOADING...";
window.__gdGameStarted = false;
function setGdStatus(text) {
  window.__gdSdkStatusText = text;
  var el = document.getElementById("gd-sdk-status");
  if (el) { el.textContent = text; }
}
function tryGdGameStart() {
  if (window.__gdGameStarted) return;
  if (window.gdsdk && typeof window.gdsdk.gameStart === "function") {
    window.__gdGameStarted = true;
    try { window.gdsdk.gameStart(); } catch (e) {}
  }
}
window.GD_OPTIONS = {
  "gameId": ${JSON.stringify(gameId)},
  "onEvent": function(event) {
    switch (event.name) {
      case "SDK_GAME_START":
        break;
      case "SDK_GAME_PAUSE":
        break;
      case "SDK_GAME_CONTINUE":
        break;
      case "SDK_READY":
        setGdStatus(${JSON.stringify(readyText)});
        tryGdGameStart();
        break;
      case "SDK_ERROR":
        setGdStatus("SDK: ERROR");
        break;
    }
  },
};
(function(d, s, id) {
  var js, fjs = d.getElementsByTagName(s)[0];
  if (d.getElementById(id)) return;
  js = d.createElement(s);
  js.id = id;
  js.src = 'https://html5.api.gamedistribution.com/main.min.js';
  fjs.parentNode.insertBefore(js, fjs);
}(document, 'script', 'gamedistribution-jssdk'));
</script>`;
}

function getGameDistributionStatusHtml(): string {
  return `<div id="gd-sdk-status" style="position:fixed;left:10px;bottom:10px;z-index:9998;pointer-events:none;font-family:monospace;font-size:11px;line-height:1.2;color:#cbd5e1;background:rgba(15,23,42,0.75);padding:4px 8px;border-radius:4px;border:1px solid rgba(255,255,255,0.14);">SDK: LOADING...</div><script>setGdStatus(window.__gdSdkStatusText);tryGdGameStart();</script>`;
}

function inlineSingleFileBuildPlugin(isGd: boolean, gdGameId: string): Plugin {
  return {
    name: 'inline-single-file-build',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const htmlAsset = bundle['index.html'];
      if (!htmlAsset || htmlAsset.type !== 'asset') return;

      let html =
        typeof htmlAsset.source === 'string'
          ? htmlAsset.source
          : Buffer.from(htmlAsset.source).toString('utf-8');

      if (isGd) {
        html = html.replace(
          /<script[^>]*connect\.facebook\.net\/en_US\/fbinstant\.6\.3\.js[^>]*><\/script>/i,
          () => getGameDistributionHeadScript(gdGameId)
        );
        html = html.replace(/href="\/favicon\.png"/g, 'href="./favicon.png"');
        html = html.replace('</body>', () => `${getGameDistributionStatusHtml()}</body>`);
      }

      // Inline all CSS assets if any were emitted
      for (const [fileName, asset] of Object.entries(bundle)) {
        if (fileName.endsWith('.css') && asset.type === 'asset') {
          const css =
            typeof asset.source === 'string'
              ? asset.source
              : Buffer.from(asset.source).toString('utf-8');
          const escapedCss = css.replace(/<\/style>/gi, '<\\/style>');
          const linkRegex = new RegExp(
            `<link[^>]+href=["'][^"']*${fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>`,
            'i'
          );
          if (linkRegex.test(html)) {
            html = html.replace(linkRegex, () => `<style>${escapedCss}</style>`);
          } else {
            html = html.replace('</head>', () => `<style>${escapedCss}</style></head>`);
          }
          delete bundle[fileName];
        }
      }

      // Inline all JS chunks directly before </body> so #root exists
      for (const [fileName, chunk] of Object.entries(bundle)) {
        if (fileName.endsWith('.js') && chunk.type === 'chunk') {
          const escapedJs = chunk.code.replace(/<\/script>/gi, '<\\/script>');
          const scriptRegex = new RegExp(
            `<script[^>]+src=["'][^"']*${fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*><\\/script>`,
            'i'
          );
          html = html.replace(scriptRegex, '');
          html = html.replace('</body>', () => `<script>${escapedJs}</script></body>`);
          delete bundle[fileName];
        }
      }

      htmlAsset.source = html;
    },
    closeBundle() {
      if (isGd) {
        const fbConfigPath = path.resolve(process.cwd(), 'dist-gd', 'fbapp-config.json');
        if (fs.existsSync(fbConfigPath)) {
          fs.unlinkSync(fbConfigPath);
        }
      }
    },
  };
}

export default defineConfig(({ mode }) => {
  const isGd = mode === 'gamedistribution';
  const gdGameId = process.env.VITE_GD_GAME_ID || 'd59bb49d5505400fad90111940aed6ef';

  return {
    base: './',
    plugins: [react(), tailwindcss(), inlineSingleFileBuildPlugin(isGd, gdGameId)],
    build: {
      outDir: isGd ? 'dist-gd' : 'dist',
      assetsDir: 'assets',
      cssCodeSplit: false,
      rollupOptions: {
        output: {
          format: 'iife',
          inlineDynamicImports: true,
        },
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,
    },
  };
});
