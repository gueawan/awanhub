import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {transformSync} from 'esbuild';
import fs from 'fs';
import type {IncomingMessage, ServerResponse} from 'http';
import path from 'path';
import {pathToFileURL} from 'url';
import {defineConfig} from 'vite';

const MAX_API_BODY_BYTES = 1024 * 1024; // 1 MB (aman untuk payload 4 foto WebP Photo Booth)

interface VercelLikeRequest extends IncomingMessage {
  query: Record<string, string | string[]>;
  body: unknown;
}

interface VercelLikeResponse extends ServerResponse {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => VercelLikeResponse;
  send: (data: unknown) => VercelLikeResponse;
}

function parseQueryParams(rawUrl: string): Record<string, string | string[]> {
  const parsed = new URL(rawUrl, 'http://localhost');
  const query: Record<string, string | string[]> = {};
  for (const [key, value] of parsed.searchParams.entries()) {
    const existing = query[key];
    if (existing === undefined) {
      query[key] = value;
    } else if (Array.isArray(existing)) {
      existing.push(value);
    } else {
      query[key] = [existing, value];
    }
  }
  return query;
}

async function readRequestBody(req: IncomingMessage): Promise<unknown> {
  const method = (req.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return undefined;
  }
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let overflow = false;
    req.on('data', (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total > MAX_API_BODY_BYTES) {
        overflow = true;
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      if (overflow) {
        reject(new Error('BODY_TOO_LARGE'));
        return;
      }
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw.trim()) {
        resolve(undefined);
        return;
      }
      const contentType = String(req.headers['content-type'] || '').toLowerCase();
      if (contentType.includes('application/json') || raw.trim().startsWith('{') || raw.trim().startsWith('[')) {
        try {
          resolve(JSON.parse(raw));
          return;
        } catch {
          resolve(raw);
          return;
        }
      }
      resolve(raw);
    });
    req.on('error', reject);
  });
}

function attachVercelResponseHelpers(res: ServerResponse): VercelLikeResponse {
  const vRes = res as VercelLikeResponse;
  vRes.status = (code: number) => {
    vRes.statusCode = code;
    return vRes;
  };
  vRes.json = (data: unknown) => {
    if (!vRes.headersSent) {
      vRes.setHeader('Content-Type', 'application/json; charset=utf-8');
    }
    vRes.end(JSON.stringify(data));
    return vRes;
  };
  vRes.send = (data: unknown) => {
    if (data === undefined || data === null) {
      vRes.end();
      return vRes;
    }
    if (typeof data === 'object' && !Buffer.isBuffer(data)) {
      return vRes.json(data);
    }
    vRes.end(data);
    return vRes;
  };
  return vRes;
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'serve-local-api-routes',
        configureServer(server) {
          const apiRoot = path.resolve(__dirname, 'api');
          server.middlewares.use(async (req, res, next) => {
            const rawUrl = req.url || '';
            const pathname = rawUrl.split('?')[0];
            if (!pathname.startsWith('/api/')) {
              next();
              return;
            }

            const vRes = attachVercelResponseHelpers(res);
            const slug = pathname.slice('/api/'.length).replace(/\/+$/, '');
            if (!/^[A-Za-z0-9_-]+$/.test(slug)) {
              vRes.status(404).json({
                ok: false,
                status: 'error',
                error: {code: 'not_found', message: 'Endpoint API tidak ditemukan.'},
              });
              return;
            }

            const apiFile = path.resolve(apiRoot, `${slug}.js`);
            if (!apiFile.startsWith(apiRoot + path.sep) || !fs.existsSync(apiFile) || !fs.statSync(apiFile).isFile()) {
              vRes.status(404).json({
                ok: false,
                status: 'error',
                error: {code: 'not_found', message: `Endpoint /api/${slug} tidak ditemukan.`},
              });
              return;
            }

            try {
              const vReq = req as VercelLikeRequest;
              vReq.query = parseQueryParams(rawUrl);
              try {
                vReq.body = await readRequestBody(req);
              } catch (bodyErr) {
                if (bodyErr instanceof Error && bodyErr.message === 'BODY_TOO_LARGE') {
                  vRes.status(413).json({
                    ok: false,
                    status: 'error',
                    error: {code: 'payload_too_large', message: 'Ukuran payload melebihi batas 1 MB.'},
                  });
                  return;
                }
                throw bodyErr;
              }

              const mtime = Math.floor(fs.statSync(apiFile).mtimeMs);
              const modUrl = `${pathToFileURL(apiFile).href}?mtime=${mtime}`;
              const mod = await import(modUrl);
              const handler = mod && typeof mod.default === 'function' ? mod.default : null;
              if (!handler) {
                vRes.status(500).json({
                  ok: false,
                  status: 'error',
                  error: {code: 'invalid_handler', message: `Handler default tidak ditemukan di api/${slug}.js.`},
                });
                return;
              }

              await handler(vReq, vRes);
              if (!vRes.writableEnded) {
                vRes.end();
              }
            } catch (err) {
              const detail = err instanceof Error ? err.message : 'Internal server error';
              if (!vRes.headersSent) {
                vRes.status(500).json({
                  ok: false,
                  status: 'error',
                  error: {code: 'dev_api_error', message: `Gagal mengeksekusi /api/${slug}: ${detail}`},
                });
              } else if (!vRes.writableEnded) {
                vRes.end();
              }
            }
          });
        },
      },
      {
        name: 'serve-raw-vendor-assets',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const rawUrl = (req.url || '').split('?')[0];
            if (!rawUrl.startsWith('/assets/vendor/')) {
              next();
              return;
            }
            const safeRel = path.normalize(rawUrl).replace(/^(\.\.[/\\])+/, '');
            const filePath = path.resolve(__dirname, safeRel.replace(/^[/\\]+/, ''));
            const vendorRoot = path.resolve(__dirname, 'assets', 'vendor');
            if (!filePath.startsWith(vendorRoot) || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
              next();
              return;
            }
            const ext = path.extname(filePath).toLowerCase();
            const mimeMap: Record<string, string> = {
              '.js': 'application/javascript; charset=utf-8',
              '.mjs': 'application/javascript; charset=utf-8',
              '.wasm': 'application/wasm',
              '.json': 'application/json; charset=utf-8',
              '.onnx': 'application/octet-stream',
            };
            res.setHeader('Content-Type', mimeMap[ext] || 'application/octet-stream');
            res.setHeader('Cache-Control', 'no-cache');
            fs.createReadStream(filePath).pipe(res);
          });
        },
      },
      {
        name: 'copy-vanilla-hub-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const foldersToCopy = ['scripts', 'tools', 'data', 'assets'];
          for (const folder of foldersToCopy) {
            const srcPath = path.resolve(__dirname, folder);
            const destPath = path.resolve(distDir, folder);
            if (fs.existsSync(distDir) && fs.existsSync(srcPath)) {
              fs.cpSync(srcPath, destPath, {recursive: true, force: true});
            }
          }
          const distScriptsDir = path.resolve(distDir, 'scripts');
          if (fs.existsSync(distScriptsDir)) {
            for (const entry of fs.readdirSync(distScriptsDir, {withFileTypes: true})) {
              if (!entry.isFile() || !entry.name.endsWith('.js')) continue;
              const scriptPath = path.resolve(distScriptsDir, entry.name);
              const rawJs = fs.readFileSync(scriptPath, 'utf8');
              const minified = transformSync(rawJs, {
                loader: 'js',
                minify: true,
                target: 'es2020',
              });
              fs.writeFileSync(scriptPath, minified.code, 'utf8');
            }
          }
          const filesToCopy = [
            'favicon.svg',
            'favicon.ico',
            'favicon-96x96.png',
            'favicon-192x192.png',
            'apple-touch-icon.png',
            'robots.txt',
            'sitemap.xml',
            'googlefefed728b30e036c.html',
          ];
          for (const file of filesToCopy) {
            const srcFile = path.resolve(__dirname, file);
            const destFile = path.resolve(distDir, file);
            if (fs.existsSync(distDir) && fs.existsSync(srcFile)) {
              fs.copyFileSync(srcFile, destFile);
            }
          }
          for (const htmlFile of ['index.html', 'admin.html']) {
            const htmlPath = path.resolve(distDir, htmlFile);
            if (fs.existsSync(htmlPath)) {
              const raw = fs.readFileSync(htmlPath, 'utf8');
              const fixed = raw
                .replace(/href="\/assets\/favicon-[A-Za-z0-9_-]+\.ico"/g, 'href="/favicon.ico"')
                .replace(/href="\/assets\/favicon-[A-Za-z0-9_-]+\.svg"/g, 'href="/favicon.svg"')
                .replace(/href="\/assets\/favicon-96x96-[A-Za-z0-9_-]+\.png"/g, 'href="/favicon-96x96.png"')
                .replace(/href="\/assets\/favicon-192x192-[A-Za-z0-9_-]+\.png"/g, 'href="/favicon-192x192.png"')
                .replace(/href="\/assets\/apple-touch-icon-[A-Za-z0-9_-]+\.png"/g, 'href="/apple-touch-icon.png"');
              fs.writeFileSync(htmlPath, fixed, 'utf8');
            }
          }
          const distAssetsDir = path.resolve(distDir, 'assets');
          if (fs.existsSync(distAssetsDir)) {
            for (const entry of fs.readdirSync(distAssetsDir, {withFileTypes: true})) {
              if (!entry.isFile()) continue;
              if (/^(favicon(?:-\d+x\d+)?-[A-Za-z0-9_-]+\.(?:ico|svg|png)|apple-touch-icon-[A-Za-z0-9_-]+\.png)$/.test(entry.name)) {
                fs.unlinkSync(path.resolve(distAssetsDir, entry.name));
              }
            }
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          admin: path.resolve(__dirname, 'admin.html'),
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
