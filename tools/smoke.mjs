import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { crearServidor } from './serve.mjs';

const CHROME_PATH = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PATRON_ERROR = /Uncaught|SyntaxError|ReferenceError|TypeError/;

function ejecutarChrome(url, perfilTmp) {
    const args = [
        '--headless=new',
        '--disable-gpu',
        '--no-sandbox',
        `--user-data-dir=${perfilTmp}`,
        '--enable-logging=stderr',
        '--v=0',
        '--virtual-time-budget=8000',
        '--dump-dom',
        url,
    ];

    return new Promise((resolve, reject) => {
        execFile(CHROME_PATH, args, { maxBuffer: 16 * 1024 * 1024, timeout: 30000 }, (err, stdout, stderr) => {
            if (err && !stdout && !stderr) {
                reject(err);
                return;
            }
            resolve({ stdout: stdout || '', stderr: stderr || '', code: err ? err.code : 0 });
        });
    });
}

async function main() {
    const servidor = crearServidor();
    await new Promise((resolve) => servidor.listen(0, '127.0.0.1', resolve));
    const { port } = servidor.address();
    const url = `http://127.0.0.1:${port}/`;
    const perfilTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'powerapp-smoke-'));

    try {
        const { stdout, stderr } = await ejecutarChrome(url, perfilTmp);
        const lineasError = stderr
            .split(/\r?\n/)
            .filter((linea) => PATRON_ERROR.test(linea));

        let fallo = false;
        if (lineasError.length > 0) {
            console.error('Errores detectados en consola de Chrome:');
            for (const linea of lineasError) console.error(linea);
            fallo = true;
        }

        if (!stdout.includes('data-app-listo="1"')) {
            console.error('El DOM volcado no contiene data-app-listo="1".');
            fallo = true;
        }

        if (fallo) {
            process.exitCode = 1;
            return;
        }

        console.log('SMOKE OK');
    } finally {
        await new Promise((resolve) => servidor.close(resolve));
        try {
            fs.rmSync(perfilTmp, { recursive: true, force: true });
        } catch {
            // Windows puede retener bloqueos breves sobre el perfil temporal de Chrome.
        }
    }
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
