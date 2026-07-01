// Backgrounds are auto-discovered from src/renderer/src/assets at build time via
// Vite's import.meta.glob — drop any file into assets/backgrounds (images/gifs)
// or assets/videos (mp4/webm) and it's picked up automatically, in dev and prod.
const imageMods = import.meta.glob('../assets/backgrounds/*.{jpg,jpeg,png,gif,webp}', {
  eager: true,
  query: '?url',
  import: 'default'
})
const videoMods = import.meta.glob('../assets/videos/*.{mp4,webm,mov}', {
  eager: true,
  query: '?url',
  import: 'default'
})

function prettify(path) {
  const base = path.split('/').pop().replace(/\.[^.]+$/, '')
  const [set, ...rest] = base.split('-')
  let name = (rest.join('-') || set).replace(/^\d+[_-]?/, '').replace(/[_-]+/g, ' ').trim()
  return rest.length ? `${set} · ${name}` : name || set
}

function toList(mods, kind) {
  return Object.entries(mods)
    .map(([path, src]) => ({ name: prettify(path), src, kind }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export const IMAGE_BACKGROUNDS = toList(imageMods, 'image')
export const VIDEO_BACKGROUNDS = toList(videoMods, 'video')

export default function Background({ src, opacity = 1, dim = false }) {
  const isVideo = /\.(mp4|webm|mov)(\?|$)/i.test(src || '')
  // While a command runs, gently dim + desaturate so foreground output pops.
  const style = {
    opacity: dim ? Math.max(0.1, opacity * 0.55) : opacity,
    filter: dim ? 'brightness(0.6) saturate(0.7)' : 'none'
  }
  return (
    <div className="bg">
      {src &&
        (isVideo ? (
          <video
            key={src}
            className="bg-media"
            style={style}
            src={src}
            autoPlay
            loop
            muted
            playsInline
            draggable={false}
            onError={(e) => { e.currentTarget.style.display = 'none' }}
          />
        ) : (
          <img
            className="bg-media"
            style={style}
            src={src}
            alt=""
            draggable={false}
            onError={(e) => { e.currentTarget.style.display = 'none' }}
          />
        ))}
      <div className="bg-tint" />
    </div>
  )
}
