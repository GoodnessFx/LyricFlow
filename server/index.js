import express from 'express';
import http from 'http';
import { WebSocketServer } from 'ws';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function startServer(port = 3000) {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server });

  app.use(express.static(path.join(__dirname, '../web')));

  const clients = new Set();

  let currentLyrics = [];
  
  wss.on('connection', (ws) => {
    clients.add(ws);
    
    if (currentLyrics.length > 0) {
      ws.send(JSON.stringify({ type: 'init', lyrics: currentLyrics }));
    }

    ws.on('close', () => clients.delete(ws));
  });

  server.listen(port, () => {
    // console.log(`\nBrowser view running at http://localhost:${port}`);
  });

  return {
    setLyrics(lyrics) {
      currentLyrics = lyrics;
    },
    broadcast(data) {
      const msg = JSON.stringify(data);
      for (const client of clients) {
        if (client.readyState === 1) { // OPEN
          client.send(msg);
        }
      }
    },
    close() {
      wss.close();
      server.close();
    }
  };
}