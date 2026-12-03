import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.webmanifest': 'application/manifest+json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
    '.woff2': 'font/woff2',
};

const RAIZ_PROYECTO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function crearServidor(raiz = RAIZ_PROYECTO) {
    const raizAbs = path.resolve(raiz);

    return http.createServer((req, res) => {
        const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
        const rutaRel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
        const rutaAbs = path.resolve(raizAbs, rutaRel);

        if (!rutaAbs.startsWith(raizAbs + path.sep) && rutaAbs !== raizAbs) {
            res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('Acceso denegado');
            return;
        }

        fs.stat(rutaAbs, (err, stats) => {
            if (err || !stats.isFile()) {
                res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
                res.end('No encontrado');
                return;
            }

            const ext = path.extname(rutaAbs).toLowerCase();
            const contentType = MIME_TYPES[ext] || 'application/octet-stream';
            res.writeHead(200, {
                'Content-Type': contentType,
                'Cache-Control': 'no-store',
            });
            fs.createReadStream(rutaAbs).pipe(res);
        });
    });
}

const esEjecucionDirecta =
    process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (esEjecucionDirecta) {
    const puerto = Number(process.argv[2]) || 8080;
    const servidor = crearServidor();
    servidor.listen(puerto, '127.0.0.1', () => {
        console.log(`Servidor en http://127.0.0.1:${puerto}`);
    });
}
