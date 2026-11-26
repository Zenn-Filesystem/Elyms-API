//scraper/tt_dl.js
import ytDlpWrapPkg from 'yt-dlp-wrap';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { randomUUID } from 'crypto';

const YTDlpWrap = ytDlpWrapPkg.default ?? ytDlpWrapPkg;
const ytDlp = new YTDlpWrap('/usr/bin/yt-dlp');

export async function streamVideo(
  url,
  format = 'bv*[vcodec^=avc1]+ba[acodec^=mp4a]/b[ext=mp4]'
) {
  const file = path.join(os.tmpdir(), `${randomUUID()}.mp4`);

  await ytDlp.execPromise([
    url,
    '-f', format,
    '--no-playlist',
    '--merge-output-format', 'mp4',
    '-o', file
  ]);

  const stream = fs.createReadStream(file);

  stream.on('close', () => {
    fs.unlink(file, () => {});
  });

  return stream;
}