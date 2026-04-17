import fs from 'fs';
import path from 'path';
import { parseLrc } from './core/parser.js';
import { TimingEngine } from './core/engine.js';
import { startServer } from './server/index.js';
import { TerminalPlayer } from './cli/player.js';
import { searchAndDownload } from './core/downloader.js';
import sound from 'sound-play';
import readline from 'readline';

const args = process.argv.slice(2);
const params = {};
const positionalArgs = [];

args.forEach(arg => {
    if (arg.startsWith('--')) {
        const [key, value] = arg.slice(2).split('=');
        params[key] = value;
    } else {
        positionalArgs.push(arg);
    }
});

let songPath, lyricsPath, title, artist;

async function main() {
    if (params.song && params.lyrics) {
        songPath = path.resolve(params.song);
        lyricsPath = path.resolve(params.lyrics);
        title = path.basename(songPath, path.extname(songPath)).replace(/[-_]/g, ' ');
        artist = "🎵 Now Playing 🎵";
    } else if (positionalArgs.length > 0) {
        const query = positionalArgs.join(' ');
        console.log(`\n🔍 Searching for "${query}"...`);
        console.log('⏳ Downloading audio and synced lyrics. This may take a minute...');
        
        try {
            const destDir = path.join(process.cwd(), 'temp');
            const result = await searchAndDownload(query, destDir);
            songPath = result.songPath;
            lyricsPath = result.lyricsPath;
            title = result.title;
            artist = `🎵 ${result.artist} 🎵`;
        } catch (err) {
            console.error(`\n❌ Error: ${err.message}`);
            process.exit(1);
        }
    } else {
        console.error("Usage: node cli.js --song=./song.mp3 --lyrics=./song.lrc");
        console.error("   Or: node cli.js <Song Name Artist>");
        process.exit(1);
    }

    const lrcContent = fs.readFileSync(lyricsPath, 'utf-8');
    const parsedLyrics = parseLrc(lrcContent);

    const server = startServer(3000);

    const player = new TerminalPlayer(parsedLyrics, `🙏🏾 ${title.toUpperCase()} 🙏🏾`, artist);

    server.setLyrics(parsedLyrics);

    const engine = new TimingEngine(parsedLyrics, (line, index) => {
        player.onLineChange(line, index);
        server.broadcast({ type: 'line', index, line });
    });

    process.on('SIGINT', () => {
        player.stop();
        server.close();
        process.exit(0);
    });

    // Clear terminal
    readline.cursorTo(process.stdout, 0, 0);
    readline.clearScreenDown(process.stdout);
    console.log('Starting LyricFlow...');
    console.log('Open http://localhost:3000 in your browser for the cinematic view.');

    setTimeout(async () => {
        // Slight delay before playback starts to allow browser to connect
        setTimeout(() => {
            engine.start();
            sound.play(songPath).then(() => {
                engine.stop();
                player.stop();
                server.close();
                process.exit(0);
            }).catch((error) => {
                console.error("Audio playback error:", error);
                player.stop();
                server.close();
                process.exit(1);
            });
        }, 500);

    }, 2000);
}

main();