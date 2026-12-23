import { SHORT_SIZE, VIDEO_SIZE, imageMedia, videoMedia, type MediaDims } from '../../lib/media'
import { extractHashtags } from '../../lib/tags'
import type { Aspect, ContentItem, Mood } from '../../types/models'

const PEXELS = 'Pexels (pexels.com), Pexels License'
const MIXKIT = 'Mixkit (mixkit.co), Mixkit Free License'
const PHOTO_45: MediaDims = { width: 1080, height: 1350, aspect: '4:5' }

const SOUND_IDS = [
  'snd_kitchen_light',
  'snd_slow_morning',
  'snd_neon_rain',
  'snd_park_bench',
  'snd_interval',
  'snd_pine_static',
  'snd_low_tide',
  'snd_sunday_drive',
] as const

/** Every seed post, short and video carries a bundled sound so each one shows a credit. */
function soundFor(id: string): string {
  let hash = 0
  for (let index = 0; index < id.length; index += 1) hash = (hash * 31 + id.charCodeAt(index)) >>> 0
  return SOUND_IDS[hash % SOUND_IDS.length]
}

type PhotoRef = [file: string, alt: string]

interface PostOpts {
  title?: string | null
  topic?: string | null
  mood?: Mood[]
  createdAt: string
  aspect?: Aspect
  soundId?: string | null
}

function post(id: string, authorId: string, photos: PhotoRef[], caption: string, opts: PostOpts): ContentItem {
  const aspect = opts.aspect ?? '4:5'
  return {
    id,
    kind: 'post',
    authorId,
    media: photos.map(([file, alt], index) =>
      imageMedia(`${id}_m${index + 1}`, file, alt, { ...PHOTO_45, aspect }, `${PEXELS} · photo ${file}`),
    ),
    title: opts.title ?? null,
    caption,
    hashtags: extractHashtags(caption),
    mood: opts.mood ?? ['chill'],
    durationSec: null,
    aspect,
    topic: opts.topic ?? null,
    soundId: opts.soundId ?? soundFor(id),
    threadId: id,
    groupId: null,
    sourceItemId: null,
    visibility: 'public',
    createdAt: opts.createdAt,
    status: 'ready',
  }
}

interface ClipOpts {
  shortTitle?: never
  title?: string
  caption: string
  mood: Mood[]
  topic?: string | null
  soundId?: string | null
  createdAt: string
  durationSec: number
  aspect?: Aspect
  expiresAt?: string
}

function short(id: string, authorId: string, file: string, alt: string, opts: ClipOpts): ContentItem {
  return {
    id,
    kind: 'short',
    authorId,
    media: [videoMedia(`${id}_m1`, 'shorts', file, alt, SHORT_SIZE, `${MIXKIT} · clip ${file}`)],
    title: null,
    caption: opts.caption,
    hashtags: extractHashtags(opts.caption),
    mood: opts.mood,
    durationSec: opts.durationSec,
    aspect: '9:16',
    topic: opts.topic ?? null,
    soundId: opts.soundId ?? soundFor(id),
    threadId: id,
    groupId: null,
    sourceItemId: null,
    visibility: 'public',
    createdAt: opts.createdAt,
    status: 'ready',
  }
}

function video(id: string, authorId: string, file: string, alt: string, opts: ClipOpts): ContentItem {
  return {
    id,
    kind: 'video',
    authorId,
    media: [videoMedia(`${id}_m1`, 'videos', file, alt, VIDEO_SIZE, `${MIXKIT} · clip ${file}`)],
    title: opts.title ?? null,
    caption: opts.caption,
    hashtags: extractHashtags(opts.caption),
    mood: opts.mood,
    durationSec: opts.durationSec,
    aspect: '16:9',
    topic: opts.topic ?? null,
    soundId: opts.soundId ?? soundFor(id),
    threadId: id,
    groupId: null,
    sourceItemId: null,
    visibility: 'public',
    createdAt: opts.createdAt,
    status: 'ready',
  }
}

function story(id: string, authorId: string, media: ContentItem['media'], caption: string, createdAt: string): ContentItem {
  return {
    id,
    kind: 'story',
    authorId,
    media,
    title: null,
    caption,
    hashtags: extractHashtags(caption),
    mood: ['chill'],
    durationSec: media[0]?.type === 'video' ? 10 : null,
    aspect: '9:16',
    topic: null,
    soundId: null,
    threadId: id,
    groupId: null,
    sourceItemId: null,
    visibility: 'public',
    createdAt,
    status: 'ready',
    expiresAt: '2026-12-21T23:59:59.000Z',
  }
}

export const POSTS: ContentItem[] = [
  post('c_p01', 'u_maya', [
    ['p01', 'A pour-over coffee filter set in a glass server on a wooden counter.'],
    ['p02', 'Hands pouring hot water in slow circles over a pour-over coffee filter.'],
  ], 'Two pours, one bag of washed Ethiopian. 15g in, 250g out, and I still cannot pour a straight circle. Second photo is the bloom at 30 seconds. #coffee #pourover', {
    topic: 'Food',
    mood: ['chill', 'learn'],
    createdAt: '2026-12-20T07:12:00.000Z',
  }),
  post('c_p02', 'u_maya', [
    ['p03', 'A cup of coffee with leaf-shaped latte art beside scattered coffee beans.'],
  ], 'Finally got the leaf to sit still. Three years of practice and it still depends on the milk. #latteart #coffee', {
    topic: 'Food',
    mood: ['chill'],
    createdAt: '2026-12-19T08:05:00.000Z',
  }),
  post('c_p03', 'u_maya', [
    ['p04', 'A glass pour-over brewer standing on a digital scale while coffee drips through.'],
  ], 'Scale, timer, kettle, done. The whole setup fits on one shelf if you stack the cups. #coffee #kitchen', {
    topic: 'Food',
    mood: ['learn'],
    createdAt: '2026-12-17T07:40:00.000Z',
  }),
  post('c_p04', 'u_lena', [
    ['p05', 'A market stall piled with red, orange and yellow heirloom tomatoes.'],
    ['p06', 'Red tomatoes in a woven basket at a farmers market stall.'],
  ], 'Saturday market haul. Six kinds of tomatoes, and the woman at the stall threw in a handful of basil because I looked cold. Soup tonight. #market #tomatoes', {
    topic: 'Food',
    mood: ['chill'],
    createdAt: '2026-12-20T11:20:00.000Z',
  }),
  post('c_p05', 'u_lena', [
    ['p07', 'A plate of creamy pasta with fresh tomatoes and herbs on a wooden table.'],
  ], 'Creamy tomato pasta with the market tomatoes. I know the photo is not fancy. It tasted like a Sunday. #pasta #homecooking', {
    topic: 'Food',
    mood: ['chill', 'funny'],
    createdAt: '2026-12-19T18:45:00.000Z',
  }),
  post('c_p06', 'u_lena', [
    ['p08', 'A rustic plate of pasta with vegetables and parmesan on a wooden table.'],
  ], 'Made too much. There is always too much. Bring a container. #pasta #leftovers', {
    topic: 'Food',
    mood: ['funny'],
    createdAt: '2026-12-18T19:10:00.000Z',
  }),
  post('c_p07', 'u_lena', [
    ['p09', 'A round loaf of sourdough bread on a dark flour-dusted surface.'],
    ['p10', 'A seeded sourdough loaf on a rustic wooden table.'],
  ], 'Loaf number nine. The crust finally sings when it comes out of the oven. Crumb shot next time, I promise. #sourdough #baking', {
    topic: 'Food',
    mood: ['learn', 'chill'],
    createdAt: '2026-12-14T16:30:00.000Z',
  }),
  post('c_p08', 'u_priya', [
    ['p11', 'A film camera, a roll of Kodak film and photography books on a desk with a brass lamp.'],
    ['p12', 'Old film cameras and a paper manual on a dark workbench.'],
  ], 'Cleaned the desk and found a roll I never sent off, plus the old camera manual. Some weekends are for developing and some are just for looking. #filmphotography #35mm', {
    topic: 'Film',
    mood: ['chill', 'learn'],
    createdAt: '2026-12-19T13:25:00.000Z',
  }),
  post('c_p09', 'u_priya', [
    ['p13', 'A classic Canon film camera on a wooden surface in warm light.'],
  ], 'My grandfather\'s Canon. The light meter is wrong by a stop, so I just shoot and hope. #film #camera', {
    topic: 'Film',
    mood: ['learn'],
    createdAt: '2026-12-16T10:15:00.000Z',
  }),
  post('c_p10', 'u_priya', [
    ['p14', 'A sunlit balcony filled with potted plants.'],
    ['p15', 'Houseplants in front of a bright window.'],
  ], 'Balcony is officially full. The basil has opinions. Watering day is Sunday, if I remember. #plants #balcony', {
    mood: ['chill'],
    createdAt: '2026-12-13T09:50:00.000Z',
  }),
  post('c_p11', 'u_noor', [
    ['p16', 'An open sketchbook with doodles next to pens on a dark desk.'],
  ], 'Sketchbook at 1am. Nothing good on the page yet, but the desk feels right. #latenight #sketch', {
    mood: ['latenight'],
    createdAt: '2026-12-20T01:05:00.000Z',
  }),
  post('c_p12', 'u_noor', [
    ['p17', 'An open sketchbook with pens and coloured markers on a wooden desk.'],
  ], 'Found a box of old markers in the back of the closet. Half of them still work. #art #markers', {
    mood: ['chill', 'latenight'],
    createdAt: '2026-12-17T22:30:00.000Z',
  }),
  post('c_p13', 'u_noor', [
    ['p28', 'A full moon rising over a city skyline at dusk, reflected in water.'],
  ], 'Moon over the buildings from the studio window. Took this with my phone and did not touch it after. #moon #latenight', {
    mood: ['latenight'],
    createdAt: '2026-12-15T23:15:00.000Z',
  }),
  post('c_p14', 'u_kenji', [
    ['p18', 'The headstock of an electric guitar resting on a red vinyl record.'],
  ], 'Red vinyl, red pick. The headstock of the Telecaster I bought with my first paycheck. #guitar #vinyl', {
    topic: 'Music',
    mood: ['hype'],
    createdAt: '2026-12-19T20:05:00.000Z',
  }),
  post('c_p15', 'u_kenji', [
    ['p19', 'Vinyl records spread around a turntable on a wooden floor.'],
  ], 'Sunday listening session. No phone, just whatever is on top of the pile. #vinyl #music', {
    topic: 'Music',
    mood: ['chill'],
    createdAt: '2026-12-14T11:40:00.000Z',
  }),
  post('c_p16', 'u_kenji', [
    ['p20', 'A musician lying on the floor with an electric guitar, surrounded by vinyl records.'],
  ], 'Trying to learn a solo by ear. It is going slowly, which is the point. #guitar #practice', {
    topic: 'Music',
    mood: ['learn', 'chill'],
    createdAt: '2026-12-12T17:55:00.000Z',
  }),
  post('c_p17', 'u_ava', [
    ['p21', 'Two dancers practising in a bright studio with mirrored walls.'],
  ], 'Empty studio, ten minutes before class. I always stand here for a minute and breathe. #dance #studio', {
    topic: 'Sport',
    mood: ['chill'],
    createdAt: '2026-12-19T07:55:00.000Z',
  }),
  post('c_p18', 'u_ava', [
    ['p22', 'A pair of white sneakers moving across a smooth indoor floor.'],
  ], 'New shoes. White for about one class. #dance #sneakers', {
    topic: 'Sport',
    mood: ['funny', 'hype'],
    createdAt: '2026-12-16T14:20:00.000Z',
  }),
  post('c_p19', 'u_marcus', [
    ['p23', 'A cup of tea next to a stack of books on a wooden table.'],
  ], 'Rainy afternoon setup. One cup of tea, one book, no notifications. #reading #tea', {
    topic: 'Study',
    mood: ['chill'],
    createdAt: '2026-12-20T15:10:00.000Z',
  }),
  post('c_p20', 'u_marcus', [
    ['p24', 'A cup of tea, glasses and a stack of books beside a rainy window.'],
    ['p25', 'Dimly lit shelves stacked with books in a library.'],
  ], 'Library run. The shelf on the third floor is where the quiet ones live. #library #books', {
    topic: 'Study',
    mood: ['learn', 'chill'],
    createdAt: '2026-12-18T12:30:00.000Z',
  }),
  post('c_p21', 'u_me', [
    ['p26', 'Sailboats reflecting in calm water at a harbor at sunset.'],
    ['p27', 'A row of sailboats docked at a marina at sunset.'],
  ], 'Harbor at sunset. I keep coming back to this spot when a build is breaking. Something about boats lined up and waiting. #harbor #sailing', {
    topic: 'Travel',
    mood: ['chill'],
    createdAt: '2026-12-19T17:35:00.000Z',
  }),
  post('c_p22', 'u_diego', [
    ['p29', 'Modern skyscrapers with a full moon at dusk.'],
  ], 'The city at 5:40pm, from the office window I only see on camera days. Usually I am out running at this hour. #city #dusk', {
    topic: 'Travel',
    mood: ['chill'],
    createdAt: '2026-12-18T17:42:00.000Z',
  }),
  post('c_p23', 'u_diego', [
    ['p30', 'Running shoes on a track beside the lane markings.'],
  ], 'Lane four. Track club has me doing 400s again. I forgot how long 400 meters can feel. #running #track', {
    topic: 'Sport',
    mood: ['hype'],
    createdAt: '2026-12-16T18:05:00.000Z',
  }),
  post('c_p24', 'u_sam', [
    ['p32', 'A tent pitched on a hillside with mountains behind it at sunset.'],
  ], 'Camp is set up and the wind has stopped. That is the whole update. #camping #mountains', {
    topic: 'Travel',
    mood: ['chill'],
    createdAt: '2026-12-19T19:00:00.000Z',
  }),
  post('c_p25', 'u_sam', [
    ['p33', 'A tent opening looking out at mountains with a cup of coffee in hand.'],
  ], 'Morning coffee with this view. Instant coffee never tasted so good. #camping #coffee', {
    topic: 'Travel',
    mood: ['chill'],
    createdAt: '2026-12-20T06:35:00.000Z',
  }),
  post('c_p26', 'u_sam', [
    ['p34', 'A man enjoying coffee by a campfire in a forest.'],
  ], 'Someone asked what the camp coffee setup is. One pot, one scoop, a lot of patience. #camping #coffee', {
    topic: 'Travel',
    mood: ['learn', 'chill'],
    createdAt: '2026-12-15T08:20:00.000Z',
  }),
  post('c_p27', 'u_diego', [
    ['p31', 'A silhouetted runner on a track at sunset with puddles reflecting the sky.'],
  ], 'Track at sunset, done for the day. #running #sunset', {
    topic: 'Sport',
    mood: ['chill'],
    createdAt: '2026-12-13T17:50:00.000Z',
  }),
]

export const SHORTS: ContentItem[] = [
  short('c_s01', 'u_maya', 's01', 'Coffee grounds poured into a Chemex filter.', {
    caption: '30 grams of coarse ground, bloom for 45 seconds, then one slow circle. #coffee #chemex',
    mood: ['chill', 'learn'],
    topic: 'Food',
    soundId: 'snd_slow_morning',
    createdAt: '2026-12-20T07:30:00.000Z',
    durationSec: 12,
  }),
  short('c_s02', 'u_maya', 's02', 'Hot water poured slowly over coffee grounds in a filter brewer.', {
    caption: 'Pouring slower than feels natural. That is the whole tip. #coffee #pourover',
    mood: ['chill', 'learn'],
    topic: 'Food',
    soundId: 'snd_kitchen_light',
    createdAt: '2026-12-18T07:35:00.000Z',
    durationSec: 12,
  }),
  short('c_s03', 'u_lena', 's03', 'A man slicing a ripe tomato on a cutting board.', {
    caption: 'Dull knife is why your tomatoes squash. Sharpen it once a week, that is all. #cooking #knife',
    mood: ['learn', 'funny'],
    topic: 'Food',
    soundId: 'snd_kitchen_light',
    createdAt: '2026-12-19T12:10:00.000Z',
    durationSec: 12,
  }),
  short('c_s04', 'u_lena', 's04', 'A plate of spaghetti bolognese set down on a table.', {
    caption: 'Sunday sauce went on at 10am. This is 4pm. Worth it. #pasta #sundaysauce',
    mood: ['chill'],
    topic: 'Food',
    soundId: 'snd_slow_morning',
    createdAt: '2026-12-15T16:40:00.000Z',
    durationSec: 12,
  }),
  short('c_s05', 'u_lena', 's05', 'A white cat with blue eyes looking at the camera.', {
    caption: 'Mochi has reviewed the tomato and found it lacking. #cat #kitchen',
    mood: ['funny'],
    topic: 'Comedy',
    soundId: 'snd_kitchen_light',
    createdAt: '2026-12-17T15:00:00.000Z',
    durationSec: 11,
  }),
  short('c_s06', 'u_priya', 's06', 'Freshly watered plant leaves against a pink background.', {
    caption: 'Watering day. The pink pot was a gift and now everything lives in pink. #plants #balcony',
    mood: ['chill'],
    soundId: 'snd_pine_static',
    createdAt: '2026-12-16T09:25:00.000Z',
    durationSec: 12,
  }),
  short('c_s07', 'u_ava', 's07', 'A woman running on a red running track, filmed from above.', {
    caption: 'Track intervals. Ten rounds of 200, and I still cannot count past six. #running #track',
    mood: ['hype'],
    topic: 'Sport',
    soundId: 'snd_interval',
    createdAt: '2026-12-19T08:30:00.000Z',
    durationSec: 10,
  }),
  short('c_s08', 'u_diego', 's08', 'A man running past the camera at ground level on a street.', {
    caption: 'Dawn miles. The city is quiet for about twenty more minutes. #running #dawn',
    mood: ['hype'],
    topic: 'Sport',
    soundId: 'snd_interval',
    createdAt: '2026-12-20T06:05:00.000Z',
    durationSec: 12,
  }),
  short('c_s09', 'u_noor', 's09', 'Colourful rain-soaked lights blurred at night.', {
    caption: 'Rain on the window and the street doing its neon thing. Stayed in the doorway for ten minutes. #rain #latenight',
    mood: ['latenight', 'chill'],
    soundId: 'snd_neon_rain',
    createdAt: '2026-12-19T23:20:00.000Z',
    durationSec: 12,
  }),
  short('c_s10', 'u_diego', 's10', 'A night walk through the lit streets of a big city.', {
    caption: 'City at 11pm. Not running this time, just walking home. #city #night',
    mood: ['latenight'],
    topic: 'Travel',
    soundId: 'snd_neon_rain',
    createdAt: '2026-12-17T23:05:00.000Z',
    durationSec: 11,
  }),
  short('c_s11', 'u_ava', 's11', 'A young woman dancing slowly beneath neon lights.', {
    caption: 'Slow dance under the neon sign next door. No music, just the hum of the fridge. #dance #neon',
    mood: ['hype', 'latenight'],
    topic: 'Music',
    soundId: 'snd_neon_rain',
    createdAt: '2026-12-18T21:45:00.000Z',
    durationSec: 12,
  }),
  short('c_s12', 'u_kenji', 's12', 'The silhouette of a guitarist playing on a bench.', {
    caption: 'One take on the park bench. The wind took the ending. #guitar #acoustic',
    mood: ['chill'],
    topic: 'Music',
    soundId: 'snd_park_bench',
    createdAt: '2026-12-16T16:15:00.000Z',
    durationSec: 12,
  }),
  short('c_s13', 'u_sam', 's13', 'A mountaineer standing at the top of a ridge looking at the horizon.', {
    caption: 'Made it above the clouds. Left at 4am and ate a cereal bar at the top. #hiking #summit',
    mood: ['hype'],
    topic: 'Travel',
    soundId: 'snd_pine_static',
    createdAt: '2026-12-18T09:10:00.000Z',
    durationSec: 12,
  }),
  short('c_s14', 'u_marcus', 's14', 'Pages of a book being turned slowly.', {
    caption: 'Flip-through of the library haul. I have read two of these. Do not tell anyone. #books #library',
    mood: ['learn', 'chill'],
    topic: 'Study',
    soundId: 'snd_slow_morning',
    createdAt: '2026-12-17T11:35:00.000Z',
    durationSec: 12,
  }),
  short('c_s15', 'u_noor', 's15', 'An artist applying paint to a canvas with a palette in hand.', {
    caption: 'Studio morning. The painting is not done but the palette looks like a sunset. #painting #studio',
    mood: ['chill'],
    soundId: 'snd_slow_morning',
    createdAt: '2026-12-14T10:45:00.000Z',
    durationSec: 12,
  }),
  short('c_s16', 'u_sam', 's16', 'Snow falling among tall pine trees.', {
    caption: 'First snow in the pines. No wind, no people, just this. #snow #forest',
    mood: ['chill'],
    topic: 'Travel',
    soundId: 'snd_pine_static',
    createdAt: '2026-12-12T08:05:00.000Z',
    durationSec: 10,
  }),
]

export const VIDEOS: ContentItem[] = [
  video('c_v01', 'u_maya', 'v01', 'Close-up of espresso pouring from a coffee machine into a cup.', {
    title: 'Dialing in a new espresso blend (9 bars, 3 tries)',
    caption: 'Second bag from the roaster on 5th. I pull three shots, taste all of them, and land somewhere close to balanced. Recipe at the end. #coffee #espresso',
    mood: ['learn', 'chill'],
    topic: 'Food',
    createdAt: '2026-12-18T07:00:00.000Z',
    durationSec: 98,
  }),
  video('c_v02', 'u_maya', 'v02', 'A rustic coffee cup with a cinnamon stick on a wooden table.', {
    title: 'Slow morning: one cup, no phone',
    caption: 'No recipe today. Just a cup, a cinnamon stick, and the window seat before anyone wakes up. #coffee #slowmorning',
    mood: ['chill'],
    topic: 'Food',
    createdAt: '2026-12-15T08:10:00.000Z',
    durationSec: 103,
  }),
  video('c_v03', 'u_diego', 'v03', 'Aerial view of a busy city intersection at dusk.', {
    title: 'One minute at the busiest crossing in the city',
    caption: 'I run past this corner every morning before the traffic starts. Filmed from the 12th floor at 5:30pm so you can see what I avoid. #city #running',
    mood: ['chill', 'learn'],
    topic: 'Travel',
    createdAt: '2026-12-17T17:40:00.000Z',
    durationSec: 60,
  }),
  video('c_v04', 'u_sam', 'v04', 'Sun rays coming through forest treetops in the morning.', {
    title: 'Morning light over the treeline',
    caption: 'Woke up in the tent, unzipped the door, and this was already happening. No music needed. #forest #camping',
    mood: ['chill'],
    topic: 'Travel',
    createdAt: '2026-12-16T06:50:00.000Z',
    durationSec: 71,
  }),
  video('c_v05', 'u_priya', 'v05', 'Sailboats on calm water at sunset.', {
    title: 'Chasing the last light on the water',
    caption: 'A roll of Portra 400, shot from the pier while the boats came back in. This is the digital test clip before the film scans come back. #film #harbor',
    mood: ['chill'],
    topic: 'Film',
    createdAt: '2026-12-14T17:20:00.000Z',
    durationSec: 71,
  }),
  video('c_v06', 'u_priya', 'v06', 'A dog running and playing in slow motion.', {
    title: '89 seconds of Biscuit, shot at 120fps',
    caption: 'My neighbour\'s dog does not care about frame rates. He is here for the ball. #slowmotion #dog',
    mood: ['funny', 'chill'],
    topic: 'Comedy',
    createdAt: '2026-12-12T15:30:00.000Z',
    durationSec: 89,
  }),
  video('c_v07', 'u_noor', 'v07', 'A full moon in a dark sky.', {
    title: 'Full moon, 64 seconds, no edits',
    caption: 'Set the phone on the studio railing and let it run. The clouds do one pass and then it is just the moon. #moon #latenight',
    mood: ['latenight', 'chill'],
    createdAt: '2026-12-13T22:40:00.000Z',
    durationSec: 64,
  }),
  video('c_v08', 'u_sam', 'v08', 'A short multiclip tour of a small tourist village.', {
    title: 'Postcards from a fishing village',
    caption: 'Three days in a village where the boats come in at 6am and the bakery opens around 7. A short edit from the trip. #travel #village',
    mood: ['chill', 'learn'],
    topic: 'Travel',
    createdAt: '2026-12-11T10:00:00.000Z',
    durationSec: 60,
  }),
]

const byId = Object.fromEntries([...POSTS, ...SHORTS, ...VIDEOS].map((item) => [item.id, item]))

export const STORIES: ContentItem[] = [
  story('c_st01', 'u_maya', byId['c_p02'].media, 'First cup of the day.', '2026-12-20T07:35:00.000Z'),
  story('c_st02', 'u_lena', byId['c_p04'].media, 'Market run.', '2026-12-20T10:05:00.000Z'),
  story('c_st03', 'u_diego', [byId['c_s08'].media[0]], 'Track done. Coffee now.', '2026-12-20T07:50:00.000Z'),
  story('c_st04', 'u_priya', [byId['c_p10'].media[0]], 'Watering day.', '2026-12-20T09:15:00.000Z'),
  story('c_st05', 'u_sam', [byId['c_p25'].media[0]], 'Tent view.', '2026-12-20T06:55:00.000Z'),
  story('c_st06', 'u_noor', [byId['c_s09'].media[0]], 'Rain again.', '2026-12-19T23:45:00.000Z'),
  story('c_st07', 'u_kenji', [byId['c_p14'].media[0]], 'New strings.', '2026-12-19T20:30:00.000Z'),
  story('c_st08', 'u_me', [byId['c_p21'].media[0]], 'Harbor walk.', '2026-12-19T17:55:00.000Z'),
]

export const ALL_SEED_CONTENT: ContentItem[] = [...POSTS, ...SHORTS, ...VIDEOS, ...STORIES]

export const CONTENT_BY_ID: Record<string, ContentItem> = Object.fromEntries(
  ALL_SEED_CONTENT.map((item) => [item.id, item]),
)
