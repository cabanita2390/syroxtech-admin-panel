/**
 * Arranca el build standalone de Next (`output: 'standalone'`), como en producción.
 * `next start` no sirve para esa salida: según la documentación de Next hay que
 * ejecutar `server.js` y copiar antes `public` y `.next/static` junto a él.
 *
 * Uso: PORT=3300 node scripts/start-standalone.mjs   (después de `next build`)
 *
 * Varios servidores pueden arrancar a la vez (los tests e2e levantan dos): la copia
 * se hace una sola vez por build, protegida con un archivo de bloqueo.
 */
import { spawn } from 'node:child_process';
import {
  cpSync,
  existsSync,
  openSync,
  readFileSync,
  rmSync,
  writeFileSync,
  closeSync,
} from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const WEB = path.resolve(import.meta.dirname, '..');
const NEXT = path.join(WEB, '.next');
const STANDALONE = path.join(NEXT, 'standalone');

// En el monorepo, Next deja el servidor en standalone/apps/web/server.js.
const appDir = [path.join(STANDALONE, 'apps/web'), STANDALONE].find((dir) =>
  existsSync(path.join(dir, 'server.js')),
);
if (!appDir) {
  console.error('No hay build standalone: corre `npm run build -w @admin/web` primero.');
  process.exit(1);
}

const buildId = readFileSync(path.join(NEXT, 'BUILD_ID'), 'utf8').trim();
const marker = path.join(appDir, '.assets-build-id');
const lock = path.join(appDir, '.assets-lock');
const ready = () => existsSync(marker) && readFileSync(marker, 'utf8') === buildId;

async function prepareAssets() {
  for (let attempt = 0; !ready(); attempt++) {
    let fd;
    try {
      fd = openSync(lock, 'wx');
    } catch {
      // Otro proceso está copiando: esperar a que termine (o a que el bloqueo caduque).
      if (attempt > 100) rmSync(lock, { force: true });
      await sleep(100);
      continue;
    }
    try {
      if (!ready()) {
        // `public` puede no existir (git no guarda carpetas vacías).
        if (existsSync(path.join(WEB, 'public'))) {
          cpSync(path.join(WEB, 'public'), path.join(appDir, 'public'), { recursive: true });
        }
        cpSync(path.join(NEXT, 'static'), path.join(appDir, '.next/static'), { recursive: true });
        writeFileSync(marker, buildId);
      }
    } finally {
      closeSync(fd);
      rmSync(lock, { force: true });
    }
  }
}

await prepareAssets();
const server = spawn(process.execPath, [path.join(appDir, 'server.js')], {
  stdio: 'inherit',
  // server.js escucha en HOSTNAME, que en Linux ya trae el nombre de la máquina: se fija
  // explícito. "::" acepta IPv4 e IPv6 (localhost puede resolver a cualquiera de los dos).
  env: { ...process.env, HOSTNAME: process.env.BIND_HOST ?? '::' },
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.kill(signal));
server.on('exit', (code) => process.exit(code ?? 0));
