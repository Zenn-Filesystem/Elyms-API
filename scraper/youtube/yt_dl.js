//scraper/youtube/yt_dl.js
import ytDlpWrapPkg from 'yt-dlp-wrap';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { randomUUID } from 'crypto';

const YTDlpWrap = ytDlpWrapPkg.default ?? ytDlpWrapPkg;
const ytDlp = new YTDlpWrap('/usr/bin/yt-dlp'); // atau path.join(process.cwd(), 'bin/yt-dlp')();

export async function getFormats(url) {
  const output = await ytDlp.execPromise([
    url,
    '--dump-single-json',
    '--no-playlist'
  ]);

  return JSON.parse(output);
}

export async function streamVideo(url, format = 'bv*[vcodec*=avc1]+ba[acodec*=mp4a]/b[ext=mp4]') {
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

export async function streamAudio(url, format = 'bestaudio') {
  const file = path.join(os.tmpdir(), randomUUID())

  await ytDlp.execPromise([
    url,
    '-f', format,
    '--no-playlist',
    '-x',
    '--audio-format', 'mp3',
    '-o', `${file}.%(ext)s`
  ])

  const stream = fs.createReadStream(`${file}.mp3`)

  stream.on('close', () => {
    fs.unlink(`${file}.mp3`, () => {})
  })

  return stream
}
