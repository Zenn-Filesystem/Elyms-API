function normalizeHost(hostname = '') {
  return hostname
    .replace(/^www\./, '')
    .replace(/^m\./, '')
    .replace(/^music\./, '')
    .replace(/^youtube-nocookie\./, '')
    .toLowerCase();
}

function isLikelyVideoId(id) {
  return /^[a-zA-Z0-9_-]{11}$/.test(id);
}

export function parseYouTubeUrl(input) {
  // Terima juga input langsung berupa video ID
  if (typeof input === 'string' && isLikelyVideoId(input.trim())) {
    return {
      type: 'video',
      videoId: input.trim(),
      playlistId: null,
      channelId: null,
      handle: null,
      customUrl: null,
      clipId: null,
      url: null,
      raw: input,
    };
  }

  try {
    const url = new URL(input);
    const host = normalizeHost(url.hostname);
    const path = url.pathname.replace(/\/+$/, ''); // buang trailing slash
    const segments = path.split('/').filter(Boolean);

    const v = url.searchParams.get('v');
    const list = url.searchParams.get('list');

    // 1) URL video standar
    if ((host === 'youtube.com' || host === 'youtubei.com') && url.pathname === '/watch') {
      if (v) {
        return {
          type: 'video',
          videoId: v,
          playlistId: list,
          channelId: null,
          handle: null,
          customUrl: null,
          clipId: null,
          url: input,
          raw: input,
        };
      }
    }

    // 2) youtu.be/VIDEO_ID
    if (host === 'youtu.be') {
      const videoId = segments[0] || null;
      return {
        type: isLikelyVideoId(videoId) ? 'video' : 'unknown',
        videoId: isLikelyVideoId(videoId) ? videoId : null,
        playlistId: list,
        channelId: null,
        handle: null,
        customUrl: null,
        clipId: null,
        url: input,
        raw: input,
      };
    }

    // 3) shorts/VIDEO_ID
    if (segments[0] === 'shorts' && segments[1]) {
      return {
        type: 'video',
        videoId: segments[1],
        playlistId: list,
        channelId: null,
        handle: null,
        customUrl: null,
        clipId: null,
        url: input,
        raw: input,
      };
    }

    // 4) embed/VIDEO_ID
    if (segments[0] === 'embed' && segments[1]) {
      return {
        type: 'video',
        videoId: segments[1],
        playlistId: list,
        channelId: null,
        handle: null,
        customUrl: null,
        clipId: null,
        url: input,
        raw: input,
      };
    }

    // 5) live/VIDEO_ID
    if (segments[0] === 'live' && segments[1]) {
      return {
        type: 'video',
        videoId: segments[1],
        playlistId: list,
        channelId: null,
        handle: null,
        customUrl: null,
        clipId: null,
        url: input,
        raw: input,
      };
    }

    // 6) playlist
    if (host.includes('youtube.com') && url.pathname === '/playlist' && list) {
      return {
        type: 'playlist',
        videoId: v,
        playlistId: list,
        channelId: null,
        handle: null,
        customUrl: null,
        clipId: null,
        url: input,
        raw: input,
      };
    }

    // 7) /channel/UC....
    if (segments[0] === 'channel' && segments[1]) {
      return {
        type: 'channel',
        videoId: null,
        playlistId: null,
        channelId: segments[1],
        handle: null,
        customUrl: null,
        clipId: null,
        url: input,
        raw: input,
      };
    }

    // 8) /@handle
    if (segments[0]?.startsWith('@')) {
      return {
        type: 'handle',
        videoId: null,
        playlistId: null,
        channelId: null,
        handle: segments[0].slice(1),
        customUrl: null,
        clipId: null,
        url: input,
        raw: input,
      };
    }

    // 9) /c/custom-name
    if (segments[0] === 'c' && segments[1]) {
      return {
        type: 'custom',
        videoId: null,
        playlistId: null,
        channelId: null,
        handle: null,
        customUrl: segments[1],
        clipId: null,
        url: input,
        raw: input,
      };
    }

    // 10) /user/username
    if (segments[0] === 'user' && segments[1]) {
      return {
        type: 'custom',
        videoId: null,
        playlistId: null,
        channelId: null,
        handle: null,
        customUrl: segments[1],
        clipId: null,
        url: input,
        raw: input,
      };
    }

    // 11) /clip/...
    if (segments[0] === 'clip' && segments[1]) {
      return {
        type: 'clip',
        videoId: null,
        playlistId: null,
        channelId: null,
        handle: null,
        customUrl: null,
        clipId: segments[1],
        url: input,
        raw: input,
      };
    }

    // Fallback: kalau masih ada v atau list
    if (v) {
      return {
        type: 'video',
        videoId: v,
        playlistId: list,
        channelId: null,
        handle: null,
        customUrl: null,
        clipId: null,
        url: input,
        raw: input,
      };
    }

    if (list) {
      return {
        type: 'playlist',
        videoId: null,
        playlistId: list,
        channelId: null,
        handle: null,
        customUrl: null,
        clipId: null,
        url: input,
        raw: input,
      };
    }

    return {
      type: 'unknown',
      videoId: null,
      playlistId: null,
      channelId: null,
      handle: null,
      customUrl: null,
      clipId: null,
      url: input,
      raw: input,
    };
  } catch {
    return {
      type: 'unknown',
      videoId: null,
      playlistId: null,
      channelId: null,
      handle: null,
      customUrl: null,
      clipId: null,
      url: null,
      raw: input,
    };
  }
}