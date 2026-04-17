import YTDlpWrap from 'yt-dlp-wrap';

async function test() {
    console.log("Downloading binary...");
    await YTDlpWrap.default.downloadFromGithub();
    console.log("Done downloading binary.");
}
test().catch(console.error);