// Lists the videos of src/lib/tutorials.ts that YouTube no longer plays in another site's page, so
// they can be replaced. It needs the network, so it is run by hand and not in CI.
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../src/lib/tutorials.ts', import.meta.url), 'utf8')
const videos = [...source.matchAll(/^ {4}'?([a-z-]+)'?: '([\w-]{11})',$/gm)]
const gone = []
for (let i = 0; i < videos.length; i += 20) {
  await Promise.all(videos.slice(i, i + 20).map(async ([, slug, id]) => {
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`)
    if (!res.ok) gone.push(`${slug} ${id}: ${res.status}`)
  }))
}
console.log(`${videos.length} videos, ${gone.length} gone`)
if (gone.length) { console.log(gone.join('\n')); process.exitCode = 1 }
