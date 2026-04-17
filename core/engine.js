export class TimingEngine {
  constructor(lyrics, onLineChange) {
    this.lyrics = lyrics;
    this.onLineChange = onLineChange;
    this.currentIndex = -1;
    this.startTime = null;
    this.intervalId = null;
  }

  start() {
    this.startTime = Date.now();
    this.currentIndex = -1;
    
    this.intervalId = setInterval(() => {
      this.tick();
    }, 50);
  }

  tick() {
    const elapsed = Date.now() - this.startTime;

    let newIndex = this.currentIndex;
    for (let i = this.currentIndex + 1; i < this.lyrics.length; i++) {
      if (elapsed >= this.lyrics[i].time) {
        newIndex = i;
      } else {
        break;
      }
    }

    if (newIndex !== this.currentIndex) {
      this.currentIndex = newIndex;
      this.onLineChange(this.lyrics[newIndex], newIndex);
    }
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  getCurrentTime() {
    if (!this.startTime) return 0;
    return Date.now() - this.startTime;
  }
}