import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile, unlink } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:net';
import { spawnSync } from 'node:child_process';
import { openAccountsDb } from './db';
import { createVault } from './vault';

const privateDir = join(homedir(), '.arenacards', 'contas-v1');
const isWindows = process.platform === 'win32';

// A chave local nunca entra no Vite, na linha de comando ou nos logs.
function windowsKey(input: Buffer, protect: boolean) {
  const result = spawnSync(
    'powershell.exe',
    [
      '-NonInteractive',
      '-NoProfile',
      '-Command',
      "$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Security; " +
        '$bytes = [Convert]::FromBase64String([Console]::In.ReadToEnd()); ' +
        '[Console]::Write([Convert]::ToBase64String([Security.Cryptography.ProtectedData]::' +
        (protect ? 'Protect' : 'Unprotect') +
        '($bytes,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)))',
    ],
    { input: input.toString('base64'), windowsHide: true }
  );
  if (result.status !== 0) throw new Error('Proteção da chave local indisponível.');
  return Buffer.from(result.stdout.toString().trim(), 'base64');
}

async function localKey(store: string) {
  const file = join(privateDir, isWindows ? 'key.dpapi' : 'key');
  if (!existsSync(file)) {
    if (existsSync(store)) throw new Error('Banco existente sem chave.');
    const seed = randomBytes(32);
    await writeFile(file, isWindows ? windowsKey(seed, true) : seed, { flag: 'wx', mode: 0o600 });
  }
  const bytes = await readFile(file);
  return isWindows ? windowsKey(bytes, false) : bytes;
}

async function localLock() {
  await mkdir(privateDir, { recursive: true, mode: 0o700 });
  const file = join(privateDir, 'exclusive.pid');
  const busy = new Error(
    'Banco local ocupado. Encerre o processo de contas antes de executar outra operação.'
  );
  // Named pipe: o próprio Windows libera a exclusão se o processo for interrompido.
  if (isWindows) {
    const scope = createHash('sha256').update(privateDir.toLowerCase()).digest('hex');
    const lock = createServer((socket) => socket.destroy());
    await new Promise<void>((resolve, reject) => {
      lock.once('error', () => reject(busy));
      lock.listen('\\\\.\\pipe\\arenacards-contas-' + scope, resolve);
    });
    const release = () => new Promise<void>((resolve) => lock.close(() => resolve()));
    // Respeite uma instância da primeira versão que ainda use trava em arquivo.
    try {
      if (existsSync(file)) {
        const owner = Number(await readFile(file, 'utf8'));
        if (!Number.isSafeInteger(owner) || owner <= 0) throw busy;
        try {
          process.kill(owner, 0);
          throw busy;
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== 'ESRCH') throw busy;
        }
        await unlink(file);
      }
      return release;
    } catch (error) {
      await release();
      throw error;
    }
  }
  try {
    await writeFile(file, String(process.pid), { flag: 'wx', mode: 0o600 });
  } catch {
    throw busy;
  }
  return () => unlink(file);
}

export async function runtime() {
  const url = process.env.AC_COUNTS_DATABASE_URL;
  const prod = process.env.NODE_ENV === 'production';
  if ((prod || url) && (!url || !process.env.AC_COUNTS_MASTER_KEY))
    throw new Error('Configure o PostgreSQL de contas e a chave exclusiva.');
  const release = url ? async () => {} : await localLock();
  const store = join(privateDir, 'pgdata');
  try {
    const vault = createVault(
      url ? Buffer.from(process.env.AC_COUNTS_MASTER_KEY!, 'base64') : await localKey(store)
    );
    const db = await openAccountsDb(store, url);
    try {
      const signature = vault.key('database', 'accounts-v1');
      await db.query('INSERT INTO ac_identity(singleton,signature) VALUES(true,$1) ON CONFLICT DO NOTHING', [
        signature,
      ]);
      const result = await db.query('SELECT signature FROM ac_identity WHERE singleton');
      if (result.rows[0]?.signature !== signature) throw new Error('Chave não corresponde ao banco.');
    } catch (error) {
      await db.close();
      throw error;
    }
    return {
      db,
      vault,
      async close() {
        try {
          await db.close();
        } finally {
          await release();
        }
      },
    };
  } catch (error) {
    await release();
    throw error;
  }
}
