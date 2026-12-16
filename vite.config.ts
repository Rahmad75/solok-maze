import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function getGameDistributionHeadScript(gameId: string): string {
  const safeId = JSON.stringify(gameId);
  return `<script type="text/javascript">
      window["GD_OPTIONS"] = {
        "gameId": ${safeId},
        "onEvent": function (event) {
          switch (event.name) {
            case "SDK_READY":
              window.dispatchEvent(new CustomEvent("gd-sdk-ready"));
              break;
            case "SDK_GAME_PAUSE":
              window.dispatchEvent(new CustomEvent("gd-game-pause"));
              break;
            case "SDK_GAME_START":
              window.dispatchEvent(new CustomEvent("gd-game-start"));
              break;
            case "SDK_REWARDED_WATCH_COMPLETE":
              window.dispatchEvent(new CustomEvent("gd-rewarded-complete"));
              break;
          }
        }
      };
      (function (d, s, id) {
        var js, fjs = d.getElementsByTagName(s)[0];
        if (d.getElementById(id)) return;
        js = d.createElement(s);
        js.id = id;
        js.src = "https://html5.api.gamedistribution.com/main.min.js";
        fjs.parentNode.insertBefore(js, fjs);
      })(document, "script", "gamedistribution-jssdk");
    </script>`;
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
  const gdGameId =
    process.env.VITE_GD_GAME_ID || 'YOUR_GAMEDISTRIBUTION_GAME_ID';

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
