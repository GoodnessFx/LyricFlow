export function parseLrc(lrcContent) {
  const lines = lrcContent.split('\n');
  const lyrics = [];
  
  const timeRegex = /\[(\d{2}):(\d{2})\.(\d{2,3})\](.*)/;

  for (const line of lines) {
    const match = line.match(timeRegex);
    if (match) {
      const minutes = parseInt(match[1], 10);
      const seconds = parseInt(match[2], 10);
      let ms = parseInt(match[3], 10);
      if (match[3].length === 2) ms *= 10;
      
      const timeInMs = minutes * 60 * 1000 + seconds * 1000 + ms;
      const text = match[4].trim();
      
      if (text) {
        lyrics.push({ time: timeInMs, text });
      }
    }
  }
  
  return lyrics.sort((a, b) => a.time - b.time);
}