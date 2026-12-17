import type { IncomingMessage, ServerResponse } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { uxEvents } from '../src/escolher/events';

export function createMetrics(path?: string, origin = 'https://arenacards.com.br') {
  let db: DatabaseSync | undefined;
  return {
    close() { db?.close(); db = undefined; },
    async handle(req: IncomingMessage, res: ServerResponse) {
      const finish = (status: number) => {
        res.writeHead(status, { 'Cache-Control': 'no-store' });
        res.end();
      };
      if (!path) return finish(404);
      if (req.method !== 'POST') return finish(405);
      if (req.headers.origin !== origin) return finish(403);
      if (req.headers['content-type'] !== 'application/json') return finish(415);
      let event: unknown;
      try {
        let body = '';
        for await (const chunk of req) {
          if (chunk.length + body.length > 128) return finish(413);
          body += chunk;
        }
        const data = JSON.parse(body);
        if (!data || Object.keys(data).length !== 1 || !uxEvents.includes(data.event)) return finish(400);
        event = data.event;
      } catch { return finish(400); }
      try {
        db ??= new DatabaseSync(path);
        db.exec('CREATE TABLE IF NOT EXISTS ux_daily (day TEXT, event TEXT, total INTEGER, PRIMARY KEY(day,event))');
        db.prepare("INSERT INTO ux_daily VALUES(date('now'), ?, 1) ON CONFLICT(day,event) DO UPDATE SET total=total+1")
          .run(String(event));
        finish(204);
      } catch { finish(503); }
    },
  };
}
