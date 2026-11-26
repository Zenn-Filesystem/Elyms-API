import { SnapSaver } from 'snapsaver-downloader'
import axios from 'axios'

async function getData(url) {
  const result = await SnapSaver(url)

  if (!result?.success || !result?.data?.media?.length) {
    throw new Error('Failed to fetch Instagram media')
  }

  return result.data
}

export async function info(url) {
  const data = await getData(url)

  return {
    title: data.description || '',
    preview: data.preview || null,
    medias: data.media.map((item, index) => ({
      index,
      type: item.type || (item.resolution ? 'video' : 'image'),
      resolution: item.resolution || null,
      thumbnail: item.thumbnail || null
    }))
  }
}

export async function dl(url, index = 0) {
  const data = await getData(url)

  const media = data.media[index]
  if (!media?.url) {
    throw new Error('Media not found')
  }

  const res = await axios.get(media.url, {
    responseType: 'stream'
  })

  return {
    type: media.type || (media.resolution ? 'video' : 'image'),
    stream: res.data
  }
}