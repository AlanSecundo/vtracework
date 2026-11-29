import type { Server } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { streamSSE } from 'hono/streaming';
import chokidar from 'chokidar';
import pc from 'picocolors';
import { loadArchitecture } from './loader.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function startServer(rootDir: string, port: number): Promise<string> {
  const app = new Hono();
  const clients = new Set<(payload: string) => void>();

  // 1. API endpoint returning validated config, modules, and validation issues
  app.get('/api/architecture', async (c) => {
    const data = await loadArchitecture(rootDir);
    return c.json(data);
  });

  let stopped = false;

  // 2. SSE endpoint for live reload when AI edits .vtracework/*.json
  app.get('/api/events', (c) => {
    return streamSSE(c, async (stream) => {
      const sendUpdate = (payload: string) => {
        void stream.writeSSE({ event: 'reload', data: payload }).catch(() => {});
      };

      clients.add(sendUpdate);
      stream.onAbort(() => {
        clients.delete(sendUpdate);
      });

      try {
        while (!stopped) {
          await stream.sleep(25000);
          if (stopped) break;
          await stream.writeSSE({ event: 'ping', data: 'ok' });
        }
      } catch {
        clients.delete(sendUpdate);
      }
    });
  });

  // 3. Serve pre-built React UI static files from dist/ui
  const uiDistPath = path.resolve(__dirname, '../ui');
  app.use(
    '/*',
    serveStatic({
      root: path.relative(process.cwd(), uiDistPath),
    })
  );

  // 4. Watch .vtracework/ directory for real-time updates
  const watchPath = path.join(rootDir, '.vtracework');
  const watcher = chokidar.watch(watchPath, { ignoreInitial: true }).on('all', (event, filePath) => {
    const relPath = path.relative(rootDir, filePath);
    console.log(pc.dim(`[vtracework] ${event}: ${relPath}`));
    const payload = JSON.stringify({ event, filePath: relPath, ts: Date.now() });
    clients.forEach((notify) => notify(payload));
  });

  const server = serve({ fetch: app.fetch, port });

  // 5. Ctrl+C on Git Bash (MINGW) delivers SIGINT inside the Windows console
  // control handler. process.exit() from that handler deadlocks and the shell
  // never gets the prompt back (nodejs/node#33661). Tear sockets down, then
  // exit on a later turn.
  let shuttingDown = false;

  const forceExit = () => {
    setImmediate(() => {
      process.exit(0);
    });
  };

  const shutdown = () => {
    if (shuttingDown) {
      forceExit();
      return;
    }
    shuttingDown = true;
    stopped = true;

    console.log(pc.dim('\n[vtracework] Shutting down local server...'));
    clients.clear();

    const httpServer = server as Server;
    try {
      httpServer.closeAllConnections?.();
      httpServer.closeIdleConnections?.();
    } catch {
      // Server may already be closing.
    }

    void watcher.close().catch(() => {});

    try {
      httpServer.close(() => {
        forceExit();
      });
    } catch {
      forceExit();
    }

    setTimeout(forceExit, 300);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  if (process.platform === 'win32') {
    process.on('SIGBREAK', shutdown);
  }

  return `http://localhost:${port}`;
}