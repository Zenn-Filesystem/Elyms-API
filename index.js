import express from 'express'
import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'
import { getVideoInfo, getPlaylistInfo, searchVideos } from './scraper/youtube/yt_meta.js'
import { parseYouTubeUrl } from './scraper/youtube/handler.js'
import { Readable } from 'node:stream'
import * as yt from './scraper/youtube/yt_dl.js'
import * as tt from './scraper/tiktok/tt_dl.js'
import * as ig from './scraper/instagram/ig.js'
import * as db from './scraper/danbooru/danbooru.js'
import * as pin from './scraper/pinterest/pinterest.js'

dotenv.config({ path: './.env' })

const app = express()
const PORT = process.env.PORT || 3000
const BOT_URL = process.env.BOT_URL || 'http://localhost:3001'
const KEY = process.env.KEY

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

app.set('view engine', 'ejs')
app.set('views', path.join(__dirname, 'views'))

app.use(express.json())
app.use(express.static(path.join(__dirname, 'public')))

app.get('/', (req, res) => {
  res.render('index')
})

app.get('/pages/dashboard', (req, res) => {
  res.render('pages/dashboard')
})

app.get('/pages/api', (req, res) => {
  res.render('pages/api')
})

app.get('/pages/account', (req, res) => {
  res.send('<div class="panel"><div class="panel-header"><h2>Account</h2></div><div class="panel-body"><p>Isi Account di sini.</p></div></div>')
})

app.get('/api', (req, res) => {
  res.render('index')
})

app.get('/account', (req, res) => {
  res.render('index')
})

app.get('/status', async (req, res) => {
  try {
    const r = await fetch(`${BOT_URL}/status`)
    const data = await r.json()
    res.json(data)
  } catch (err) {
    res.status(503).json({
      status: 'OFFLINE',
      groups: 0,
      messages: 0,
      ram: 'Unknown'
    })
  }
})

app.get('/restart', async (req, res) => {
  try {
    const response = await fetch(`${BOT_URL}/restart?key=${KEY}`)
    const data = await response.json()
    res.json(data)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

//API Handler
//youtube section

app.get('/api/yt/video', async (req, res) => {
  try {
    const { url, format } = req.query

    if (!url) {
      return res.status(400).json({ error: 'Missing url' })
    }

    const parsed = parseYouTubeUrl(url)
    if (parsed.type !== 'video' || !parsed.videoId) {
      return res.status(400).json({ error: 'Invalid or unsupported YouTube video URL' })
    }

    const targetUrl = `https://www.youtube.com/watch?v=${parsed.videoId}`
    const stream = format ? await yt.streamVideo(targetUrl, format) : await yt.streamVideo(targetUrl)

    res.setHeader('Content-Type', 'video/mp4')
    res.setHeader('Content-Disposition', `inline; filename="${parsed.videoId}.mp4"`)

    stream.on('error', (err) => {
      console.error('Video stream error:', err)
      if (!res.headersSent) res.status(500).json({ error: 'Failed to stream video' })
      else res.destroy()
    })

    stream.pipe(res)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/yt/audio', async (req, res) => {
  try {
    const { url, format } = req.query

    if (!url) {
      return res.status(400).json({ error: 'Missing url' })
    }

    const parsed = parseYouTubeUrl(url)
    if (parsed.type !== 'video' || !parsed.videoId) {
      return res.status(400).json({ error: 'Invalid or unsupported YouTube video URL' })
    }

    const targetUrl = `https://www.youtube.com/watch?v=${parsed.videoId}`
    const stream = await yt.streamAudio(targetUrl, format || 'bestaudio')

    res.setHeader('Content-Type', 'audio/mpeg')
    res.setHeader('Content-Disposition', `inline; filename="${parsed.videoId}.mp3"`)

    stream.on('error', (err) => {
      console.error('Audio stream error:', err)
      if (!res.headersSent) res.status(500).json({ error: 'Failed to stream audio' })
      else res.destroy()
    })

    stream.pipe(res)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/yt/info', async (req, res) => {
  try {
    const { url } = req.query

    if (!url) {
      return res.status(400).json({ error: 'Missing url' })
    }

    const parsed = parseYouTubeUrl(url)
    if (parsed.type !== 'video' || !parsed.videoId) {
      return res.status(400).json({ error: 'Invalid or unsupported YouTube video URL' })
    }

    const info = await getVideoInfo(url)
    res.json(info)
  } catch (err) {
    res.status(400).json({
      error: err.message
    })
  }
})

app.get('/api/yt/playlist', async (req, res) => {
  try {
    const { url } = req.query

    if (!url) {
      return res.status(400).json({ error: 'Missing url' })
    }

    const parsed = parseYouTubeUrl(url)
    if (parsed.type !== 'playlist' || !parsed.playlistId) {
      return res.status(400).json({ error: 'Invalid or unsupported YouTube playlist URL' })
    }

    const info = await getPlaylistInfo(url)
    res.json(info)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

app.get('/api/yt/search', async (req, res) => {
  try {
    const { q, limit: rawLimit } = req.query

    if (typeof q !== 'string' || !q.trim()) {
      return res.status(400).json({
        error: 'Missing or invalid q'
      })
    }

    let limit = 7

    if (rawLimit !== undefined) {
      if (
        typeof rawLimit !== 'string' ||
        !/^\d+$/.test(rawLimit)
      ) {
        return res.status(400).json({
          error: 'Invalid limit'
        })
      }

      limit = Number(rawLimit)

      if (limit < 1 || limit > 20) {
        return res.status(400).json({
          error: 'Limit must be between 1 and 20'
        })
      }
    }

    const results = await searchVideos(q.trim(), { limit })

    return res.json(results)
  } catch (err) {
    console.error('[API:YT Search]', err)

    return res.status(500).json({
      error: 'Internal server error'
    })
  }
})

//tiktok section
app.get('/api/tt', async (req, res) => {
  try {
    const { url } = req.query

    if (!url) {
      return res.status(400).json({ error: 'Missing url' })
    }

    const stream = await tt.streamVideo(url)

    res.setHeader('Content-Type', 'video/mp4')
    stream.pipe(res)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: err.message })
  }
})

//ig section
app.get('/api/ig/info', async (req, res) => {
  try {
    const { url } = req.query

    if (!url) {
      return res.status(400).json({
        error: 'Missing url'
      })
    }

    const info = await ig.info(url)

    res.json(info)
  } catch (err) {
    res.status(400).json({
      error: err.message
    })
  }
})

app.get('/api/ig/dl', async (req, res) => {
  try {
    const { url, index = 0 } = req.query

    if (!url) {
      return res.status(400).json({
        error: 'Missing url'
      })
    }

    const { type, stream } = await ig.dl(url, Number(index))

    res.setHeader(
      'Content-Type',
      type === 'video' ? 'video/mp4' : 'image/jpeg'
    )

    res.setHeader(
      'Content-Disposition',
      `inline; filename="instagram-${index}.${type === 'video' ? 'mp4' : 'jpg'}"`
    )

    stream.on('error', err => {
      console.error('Instagram stream error:', err)

      if (!res.headersSent) {
        res.status(500).json({
          error: 'Failed to stream media'
        })
      } else {
        res.destroy()
      }
    })

    stream.pipe(res)
  } catch (err) {
    console.error(err)

    res.status(400).json({
      error: err.message
    })
  }
})

// danbooru section
app.get('/api/db/tags', async (req, res) => {
  try {
    const { query, limit = 20, category } = req.query

    if (!query) {
      return res.status(400).json({ error: 'Missing query' })
    }

    const result = await db.searchTags(query, {
      limit: Number(limit),
      category: category !== undefined ? Number(category) : undefined
    })

    res.json(result)
  } catch (err) {
    console.error(err)
    res.status(400).json({ error: err.message })
  }
})

app.get('/api/db/posts', async (req, res) => {
  try {
    const { tags, limit = 20, page } = req.query

    if (!tags) {
      return res.status(400).json({ error: 'Missing tags' })
    }

    const result = await db.searchPosts(tags, {
      limit: Number(limit),
      page: page !== undefined ? Number(page) : undefined
    })

    res.json(result)
  } catch (err) {
    console.error(err)
    res.status(400).json({ error: err.message })
  }
})

app.get('/api/db/post', async (req, res) => {
  try {
    const { id } = req.query

    if (!id) {
      return res.status(400).json({ error: 'Missing id' })
    }

    const result = await db.getPost(Number(id))
    res.json(result)
  } catch (err) {
    console.error(err)
    res.status(400).json({ error: err.message })
  }
})

app.get('/api/db/dl', async (req, res) => {
  try {
    const { id } = req.query

    if (!id) {
      return res.status(400).json({ error: 'Missing id' })
    }

    const post = await db.getPost(Number(id))

    if (!post?.file_url) {
      return res.status(404).json({ error: 'file_url not found' })
    }

    const r = await fetch(post.file_url, {
      headers: {
        'User-Agent': 'MyDanbooruBot/1.0'
      }
    })

    if (!r.ok || !r.body) {
      return res.status(502).json({ error: `Failed to fetch file: ${r.status}` })
    }

    res.setHeader('Content-Type', post.file_ext === 'mp4' ? 'video/mp4' : 'application/octet-stream')
    res.setHeader('Content-Disposition', `inline; filename="${post.id}.${post.file_ext || 'bin'}"`)

    const stream = Readable.fromWeb(r.body)

    stream.on('error', err => {
      console.error('Danbooru stream error:', err)
      if (!res.headersSent) res.status(500).json({ error: 'Failed to stream media' })
      else res.destroy()
    })

    stream.pipe(res)
  } catch (err) {
    console.error(err)
    res.status(400).json({ error: err.message })
  }
})

// pinterest section
app.get('/api/pin/search', async (req, res) => {
  try {
    const { q, limit } = req.query

    if (!q) {
      return res.status(400).json({ error: 'Missing q' })
    }

    const result = await pin.search(q, {
      limit: limit !== undefined ? Number(limit) : undefined
    })

    res.json(result)
  } catch (err) {
    console.error(err)
    res.status(400).json({ error: err.message })
  }
})

app.listen(PORT, () => console.log(`Dashboard running on :${PORT}`))