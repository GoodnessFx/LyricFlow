import chalk from 'chalk';
import readline from 'readline';

export class TerminalPlayer {
  constructor(lyrics, title = '🙏🏾 W O R S H I P 🙏🏾', artist = '🎵 Asake - Worship Verse 1 🎵') {
    this.lyrics = lyrics;
    this.visibleLines = 4;
    this.currentLineIndex = -1;
    this.typedChars = 0;
    this.typingInterval = null;
    this.currentText = '';
    this.title = title;
    this.artist = artist;
  }

  async onLineChange(line, index) {
    this.currentLineIndex = index;
    this.currentText = line.text;
    this.typedChars = 0;

    if (this.typingInterval) clearInterval(this.typingInterval);

    const nextTime = this.lyrics[index + 1]?.time || line.time + 3000;
    const duration = Math.min(nextTime - line.time, 1500); 
    const chars = this.currentText.length;
    const speed = chars > 0 ? duration / chars : 50;

    this.typingInterval = setInterval(() => {
      if (this.typedChars < chars) {
        this.typedChars++;
        this.render();
      } else {
        clearInterval(this.typingInterval);
      }
    }, speed);

    this.render();
  }

  render() {
    // Hide cursor
    process.stdout.write('\x1B[?25l');
    
    // Clear screen
    readline.cursorTo(process.stdout, 0, 0);
    readline.clearScreenDown(process.stdout);

    console.log(chalk.yellow.bold(`\n  ${this.title}`));
    console.log(chalk.magenta(`  ${this.artist}\n`));

    let visualizer = '  ';
    const visualizerBars = '█▇▆▅▄▃▂ ';
    for(let i=0; i<30; i++) {
        visualizer += chalk.yellowBright(visualizerBars[Math.floor(Math.random() * 8)]);
    }
    console.log(visualizer + '\n');

    const start = Math.max(0, this.currentLineIndex - this.visibleLines);
    
    for (let i = start; i <= this.currentLineIndex; i++) {
      const isCurrent = i === this.currentLineIndex;
      if (isCurrent) {
        const text = this.lyrics[i].text;
        const typed = text.slice(0, this.typedChars);
        console.log(chalk.cyan.bold(`  ${typed}`));
      } else {
        console.log(chalk.gray(`  ${this.lyrics[i].text}`));
        console.log('');
      }
    }
  }

  stop() {
    if (this.typingInterval) clearInterval(this.typingInterval);
    // Show cursor again
    process.stdout.write('\x1B[?25h');
  }
}