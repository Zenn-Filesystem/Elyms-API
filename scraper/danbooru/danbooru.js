// danbooru.js

import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';

const BASE_URL = 'https://danbooru.donmai.us';

const USER_AGENT = 'MyDanbooruBot/1.0';

// ============================================================
// HTTP
// ============================================================

async function request(endpoint, params = {}) {
  const url = new URL(`${BASE_URL}${endpoint}`);

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      url.searchParams.set(key, value);
    }
  }

  const res = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      'Accept': 'application/json'
    }
  });

  if (!res.ok) {
    throw new Error(
      `Danbooru API error: ${res.status} ${res.statusText}`
    );
  }

  return res.json();
}

// ============================================================
// TAGS
// ============================================================

/**
 * Search tags.
 *
 * @param {string} query
 * @param {object} options
 * @param {number} options.limit
 * @param {number} options.category
 */
export async function searchTags(
  query,
  {
    limit = 20,
    category
  } = {}
) {
  if (!query || typeof query !== 'string') {
    throw new TypeError('query harus berupa string');
  }

  const params = {
    'search[name_matches]':
      query.endsWith('*') ? query : `${query}*`,
    limit
  };

  if (category !== undefined) {
    params['search[category]'] = category;
  }

  const data = await request('/tags.json', params);

  return data.map(tag => ({
    id: tag.id,
    name: tag.name,
    postCount: tag.post_count,
    category: tag.category,
    deprecated: tag.is_deprecated,
    words: tag.words
  }));
}

// ============================================================
// POSTS
// ============================================================

/**
 * Search posts using Danbooru tag syntax.
 *
 * Example:
 * searchPosts('azusa_(blue_archive)')
 * searchPosts('blue_archive azusa_(blue_archive)')
 */
export async function searchPosts(
  tags,
  {
    limit = 20,
    page
  } = {}
) {
  if (!tags || typeof tags !== 'string') {
    throw new TypeError('tags harus berupa string');
  }

  const params = {
    tags,
    limit
  };

  if (page !== undefined) {
    params.page = page;
  }

  return request('/posts.json', params);
}

// ============================================================
// GET SINGLE POST
// ============================================================

export async function getPost(id) {
  if (!id) {
    throw new TypeError('id post wajib diisi');
  }

  const data = await request(`/posts/${id}.json`);

  return data;
}

// ============================================================
// DOWNLOAD
// ============================================================

/**
 * Download file dari post.
 *
 * @param {object} post Danbooru post object
 * @param {string} outputDir folder tujuan
 */
export async function downloadPost(
  post,
  outputDir = './downloads'
) {
  if (!post || typeof post !== 'object') {
    throw new TypeError('post harus berupa object');
  }

  if (!post.file_url) {
    throw new Error(
      `Post ${post.id} tidak memiliki file_url`
    );
  }

  await fs.promises.mkdir(outputDir, {
    recursive: true
  });

  const filename =
    `${post.id}.${post.file_ext || 'bin'}`;

  const filepath = path.join(
    outputDir,
    filename
  );

  const res = await fetch(post.file_url, {
    headers: {
      'User-Agent': USER_AGENT
    }
  });

  if (!res.ok) {
    throw new Error(
      `Download gagal: HTTP ${res.status}`
    );
  }

  if (!res.body) {
    throw new Error('Response tidak memiliki body');
  }

  const stream = Readable.fromWeb(res.body);

  const output = fs.createWriteStream(filepath);

  await new Promise((resolve, reject) => {
    stream.pipe(output);

    output.on('finish', resolve);
    output.on('error', reject);
    stream.on('error', reject);
  });

  return filepath;
}

// ============================================================
// DOWNLOAD BY POST ID
// ============================================================

export async function downloadPostById(
  id,
  outputDir = './downloads'
) {
  const post = await getPost(id);

  return downloadPost(
    post,
    outputDir
  );
}

// ============================================================
// FORMAT POST
// ============================================================

/**
 * Mengubah object post mentah menjadi
 * metadata yang lebih gampang dipakai.
 */
export function formatPost(post) {
  if (!post) return null;

  return {
    id: post.id,

    url: post.file_url,

    preview: post.preview_file_url,

    large: post.large_file_url,

    ext: post.file_ext,

    size: post.file_size,

    width: post.image_width,

    height: post.image_height,

    duration: post.media_asset?.duration ?? null,

    rating: post.rating,

    score: post.score,

    tags: post.tag_string,

    tagsGeneral:
      post.tag_string_general,

    tagsCharacter:
      post.tag_string_character,

    tagsCopyright:
      post.tag_string_copyright,

    tagsArtist:
      post.tag_string_artist,

    tagsMeta:
      post.tag_string_meta
  };
}

// ============================================================
// SEARCH + FORMAT
// ============================================================

export async function search(
  tags,
  options = {}
) {
  const posts = await searchPosts(
    tags,
    options
  );

  return posts.map(formatPost);
}

// ============================================================
// SEARCH + DOWNLOAD
// ============================================================

export async function searchAndDownload(
  tags,
  {
    limit = 5,
    outputDir = './downloads'
  } = {}
) {
  const posts = await searchPosts(
    tags,
    { limit }
  );

  const results = [];

  for (const post of posts) {
    try {
      const filepath =
        await downloadPost(
          post,
          outputDir
        );

      results.push({
        success: true,
        id: post.id,
        filepath,
        post
      });
    } catch (error) {
      results.push({
        success: false,
        id: post.id,
        error: error.message,
        post
      });
    }
  }

  return results;
}