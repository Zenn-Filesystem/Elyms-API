// scraper/yt_meta.js
import { Innertube, Log } from 'youtubei.js';
Log.setLevel(Log.Level.ERROR);
import { parseYouTubeUrl } from './handler.js';

let ytInstance = null;

export async function getYT(options = {}) {
  if (!ytInstance) {
    ytInstance = await Innertube.create(options);
  }
  return ytInstance;
}

export async function getVideoInfo(url) {
  const { videoId } = parseYouTubeUrl(url);
  const yt = await getYT();
  const info = await yt.getInfo(videoId);

  return {
    id: info.basic_info?.id,
    title: info.basic_info?.title,
    description: info.basic_info?.short_description,
    channel: info.basic_info?.author,
    duration: info.basic_info?.duration,
    viewCount: info.basic_info?.view_count,
    thumbnail: info.basic_info?.thumbnail?.[0]?.url ?? null,
    url: `https://www.youtube.com/watch?v=${videoId}`,
  };
}

export async function searchVideos(query, options = {}) {
  try {
    if (typeof query !== 'string' || !query.trim()) {
      return [];
    }

    const { limit = 7, ...ytOptions } = options;
    const parsedLimit = Number(limit);
    const max = Number.isFinite(parsedLimit)
      ? Math.max(0, Math.floor(parsedLimit))
      : 7;

    if (!max) return [];

    const yt = await getYT(ytOptions);
    const results = await yt.search(query.trim());

    return (results?.videos ?? [])
      .slice(0, max)
      .map((v) => {
        const id = v.id ?? v.video_id ?? null;

        return {
          id,
          title: v.title?.text ?? null,
          channel: v.author?.name ?? null,
          duration: v.duration?.text ?? null,
          thumbnail:
            v.best_thumbnail?.url ??
            v.thumbnails?.[0]?.url ??
            (id
              ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
              : null),
          url: v.url ??
            (id
              ? `https://www.youtube.com/watch?v=${id}`
              : null),
        };
      });
  } catch (err) {
    console.error('[searchVideos]', err.message);
    return [];
  }
}

export async function getPlaylistInfo(url, options = {}) {
  const { playlistId } = parseYouTubeUrl(url)
  const yt = await getYT(options);
  const playlist = await yt.getPlaylist(playlistId);

  return {
    id: playlistId,
    title: playlist.info?.title ?? null,
    videoCount: playlist.videos?.length ?? 0,
    videos: (playlist.videos ?? []).map((v) => ({
      id: v.id,
      title: v.title?.text ?? null,
      channel: v.author?.name ?? null,
      url: v.url ?? (v.id ? `https://www.youtube.com/watch?v=${v.id}` : null),
    })),
  };
}

//deprecated!
export async function getChannelInfo(url, options = {}) {
  const { handle } = parseYouTubeUrl(url)
  const yt = await getYT(options);
  const channel = await yt.getChannel(handle);

  return {
    id: handle,
    title: channel.metadata?.title ?? null,
    description: channel.metadata?.description ?? null,
    subscribers: channel.metadata?.subscriber_count ?? null,
    url: channel.metadata?.url ?? null,
  };
}

export async function resetYT() {
  ytInstance = null;
}