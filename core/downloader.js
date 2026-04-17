import fs from 'fs';
import path from 'path';
import ytSearch from 'yt-search';
import YTDlpWrap from 'yt-dlp-wrap';
import ffmpegPath from 'ffmpeg-static';

export async function searchAndDownload(query, destDir) {
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }

  const lrcPath = path.join(destDir, 'temp.lrc');
  const mp3Path = path.join(destDir, 'temp.mp3');

  // 1. Search LRCLIB for synced lyrics
  const url = `https://lrclib.net/api/search?q=${encodeURIComponent(query)}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch lyrics: ${response.statusText}`);
  }
  
  const results = await response.json();
  const bestMatch = results.find(r => r.syncedLyrics);
  
  if (!bestMatch) {
    throw new Error('No synced lyrics found for this song.');
  }

  const { trackName, artistName, syncedLyrics } = bestMatch;
  fs.writeFileSync(lrcPath, syncedLyrics, 'utf-8');

  // 2. Search YouTube for audio
  // We prioritize the "Provided to YouTube by" auto-generated uploads, 
  // because these perfectly match the album timings used by LRCLIB.
  const ytQuery = `${artistName} ${trackName} provided to youtube`;
  let ytResult = await ytSearch(ytQuery);
  
  if (!ytResult || !ytResult.videos.length) {
    // Fallback to "official audio" if the distributor upload isn't found
    const fallbackQuery = `${artistName} ${trackName} official audio`;
    ytResult = await ytSearch(fallbackQuery);
    
    if (!ytResult || !ytResult.videos.length) {
        throw new Error('Could not find audio on YouTube.');
    }
  }

  const videoUrl = ytResult.videos[0].url;

  // 3. Download Audio using yt-dlp
  // Ensure we have the binary
  if (!fs.existsSync(path.join(process.cwd(), 'yt-dlp.exe')) && !fs.existsSync(path.join(process.cwd(), 'yt-dlp'))) {
    await YTDlpWrap.default.downloadFromGithub();
  }

  const ytDlpWrap = new YTDlpWrap.default();
  
  await new Promise((resolve, reject) => {
    let ytDlpEventEmitter = ytDlpWrap.exec([
        videoUrl,
        '-f', 'bestaudio',
        '-x',
        '--audio-format', 'mp3',
        '--ffmpeg-location', ffmpegPath,
        '-o', mp3Path
    ])
    .on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`yt-dlp exited with code ${code}`));
    })
    .on('error', (err) => reject(err));
  });

  return {
    songPath: mp3Path,
    lyricsPath: lrcPath,
    title: trackName,
    artist: artistName
  };
}