import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

// This self-contained function is also embedded in the offline preview.
export function sceneAt(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata', hour: '2-digit', hourCycle: 'h23'
  }).format(now))
  return hour >= 6 && hour < 18 ? 'day' : 'night'
}

// Only change the four paths inside the marked masthead. Preserve all other
// Markdown, including edits made directly on GitHub and the line endings.
export function withScene(markdown, scene) {
  if (!['day', 'night'].includes(scene)) throw new Error('Invalid scene')
  const start = '<!-- profile-clock:start -->'
  const end = '<!-- profile-clock:end -->'
  const from = markdown.indexOf(start)
  const to = markdown.indexOf(end)
  if (from < 0 || to <= from || from !== markdown.lastIndexOf(start) || to !== markdown.lastIndexOf(end)) {
    throw new Error('Expected a single marked profile-clock header')
  }
  const variants = new Set()
  const prefix = scene === 'night' ? 'kolkata-night' : 'kolkata'
  const header = markdown.slice(from, to).replace(
    /("\.\/assets\/)kolkata(?:-night)?((?:-mobile)?\.(?:gif|jpg))"/g,
    (_, path, suffix) => {
      if (variants.has(suffix)) throw new Error('Duplicate header variant')
      variants.add(suffix)
      return path + prefix + suffix + '"'
    }
  )
  if (variants.size !== 4) throw new Error('Expected four Kolkata header paths')
  return markdown.slice(0, from) + header + markdown.slice(to)
}

export function syncHeader(directory, now = new Date()) {
  const names = readdirSync(directory, {withFileTypes: true})
    .filter(file => file.isFile() && /^readme\.md$/i.test(file.name))
  if (names.length !== 1) throw new Error('Expected one README in the repository root')
  const name = names[0].name
  const filename = join(directory, name)
  const current = readFileSync(filename, 'utf8')
  const updated = withScene(current, sceneAt(now))
  for (const edition of ['kolkata', 'kolkata-night']) {
    for (const suffix of ['.gif', '.jpg', '-mobile.gif', '-mobile.jpg']) {
      const path = join(directory, 'assets', edition + suffix)
      if (!existsSync(path)) throw new Error('Missing header image: ' + path)
    }
  }
  if (current !== updated) writeFileSync(filename, updated)
  return name
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(syncHeader(process.cwd()))
}
