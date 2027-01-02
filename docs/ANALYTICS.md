# Vela analytics (Piece 30)

Studio at `/studio` is the creator dashboard. It shows only events that Vela records on this device. Nothing is sent to a server, there is no account key, and no demo or seed numbers are mixed in.

Source: `src/lib/analytics.ts` (event log), `src/lib/studioStats.ts` (aggregation), `src/features/studio/CreatorStudioPage.tsx` (screen), `src/features/studio/StudioCharts.tsx` (chart, sparkline, heatmap).

## 1. Storage

- Key: `vela:analytics:v1`.
- Shape: `{ "version": 1, "events": [ ... ] }`.
- Cap: newest 5000 events. When a write pushes the list past 5000, the oldest events are dropped first.
- Every read and write is inside `try/catch`. A missing key, bad JSON, wrong version, wrong shape or a full storage quota returns an empty list or drops the write. The app never breaks and never shows `NaN`.
- Session id: kept in `sessionStorage` under `vela:analytics:session`, one id per tab session. It is random (`crypto.randomUUID` when present) and falls back to a time plus random string.
- Events are stored in UTC ISO 8601 (`created_at`). Studio groups them in the profile time zone.
- Profile view marks: `sessionStorage` keys starting with `vela:analytics:pv:` hold one mark per profile per tab session. Clear analytics data removes them too.

## 2. Events

Every event has the same fields:

| Field | Type | Notes |
| --- | --- | --- |
| `event_id` | string | `evt_` plus a random id |
| `kind` | string | one of the kinds below |
| `content_id` | string | content id, or empty string for follow, unfollow and profile_view |
| `author_id` | string | author of the content, or the profile that gained or lost a follower |
| `session_id` | string | tab session id |
| `created_at` | string | UTC ISO time |
| `payload` | object | kind specific fields, `{}` when none |

Kinds and where they are recorded:

| Kind | Payload | Recorded from |
| --- | --- | --- |
| `view_start` | `{ length_sec }` when the length is known | Watch player `onPlay` (`src/features/watch/VideoPlayer.tsx`) |
| `view_end` | `{ watch_seconds }` | Watch player on pause, end, trim end and unmount |
| `like` | `{}` | Store actions `toggleLike` and the like path (covers Watch, post cards, comments bar) |
| `comment` | `{}` | Store action `addComment` (comment submit) |
| `save` | `{}` | Store action `toggleSave` (post cards and the Share sheet Save button) |
| `share` | `{ how }`: `copy_link`, `chat`, `quote` or `repost` | `ShareSheet.tsx` copy link, send in chat, quote post; store `toggleRepost` |
| `follow` | `{}` | Store action `toggleFollow` when the local user follows another profile |
| `unfollow` | `{}` | Store action `toggleFollow` when the local user unfollows, and unfollow side of a toggle |
| `profile_view` | `{}` | `ProfilePage.tsx`, once per profile per tab session |

Notes:

- Follow events have `author_id` = the followed profile id, not the local user. The local user's own follower count uses follow events where `author_id === 'u_me'`. The local app does not generate those for itself, so the Followers gained card honestly shows 0 or the net of real local records.
- `like`, `save` and `comment` events carry the content's `content_id` and `author_id`. Studio only counts events whose `author_id` is the local profile (`u_me`) and whose `content_id` belongs to the local profile's own uploads and community posts.
- Repost records `share` with `how: 'repost'` only when the repost is switched on.

### View recording in the Watch player

- `view_start` is recorded once per content, per tab session, per viewer local day (`recordViewStart` checks the existing list first). A second play of the same video in the same session on the same day does not add a view.
- Watch time is counted from real playback steps in `onTimeUpdate`: only forward steps of 2 seconds or less while the video is playing count. Seeks, loops and jumps are ignored.
- `view_end` is written on pause, on end, at the trim out point and on unmount, with `watch_seconds` capped at the content length (`capWatchSeconds`). Negative or non-finite values become 0 and no event is written.
- There is no view time threshold. A view counts when playback starts.

## 3. Studio time zone and ranges

- Time zone: `settings.timeZone`, default `Asia/Kathmandu`. Change it in Settings, Account, Studio time zone. Events stay in UTC; day buckets, range edges and heatmap hours use the chosen zone.
- Ranges: 7, 28 and 90 days. Default is 28.
- Each range is the last N local days ending today in Studio time zone: from local midnight N - 1 days ago to local midnight tomorrow.
- `Lifetime` appears only when the local profile is at least 30 days old (`u_me.createdAt` 2025-01-12, so it is available). Lifetime starts at local midnight of the day of the earliest own event and ends at local midnight tomorrow.
- `?range=7`, `?range=28`, `?range=90` or `?range=lifetime` is kept in the URL so the view can be reloaded. `?range=lifetime` falls back to 28 days when Lifetime is not available.
- The previous period is the same number of days directly before the current range. Lifetime has no previous period and shows no deltas.

## 4. Formulas

All counts are clamped at 0. Every rate is guarded against zero views and non-finite values.

- **Views:** number of `view_start` events on own content in range, deduped by `content_id` + `session_id` + viewer local day.
- **Watch time:** sum of `view_end.payload.watch_seconds` on own content in range, each event capped at the content length (`durationSec`, or the `view_start.payload.length_sec` fallback). Shown in hours, one decimal; values under 0.05 hours but above 0 show `<0.1 h`; zero shows `0 h`.
- **Average view duration:** watch time divided by views in range, rounded to one decimal, shown as `m:ss`. Shows an en dash when views are 0. Never `NaN` or `Infinity`.
- **Followers gained (net):** count of `follow` minus count of `unfollow` events where `author_id === 'u_me'` in range. Shown as `+n`, `-n` or `0`.
- **Engagement rate:** `(likes + comments + saves + shares) / views * 100`, one decimal. Likes, comments, saves and shares are counted on own content in range.
- **Delta vs previous period:** `(current - previous) / previous * 100`, one decimal, for views, watch time and average view duration. When the previous value is 0 and the current value is greater than 0 the delta says `New vs previous period`. Followers gained uses the absolute change (`current - previous`).
- **Top content:** own content with at least one counted event in range. Columns: title, date, views, watch time, likes, saves. Extra CSV columns: comments, shares, average view duration and link. Default sort is views, high to low. Ties fall back to views, then title.
- **Best time to post:** `view_start` events on own content in range, bucketed by weekday (Monday first) and hour (0 to 23) in Studio time zone. The best window is the weekday and 2 hour block (hour and the next hour, wrapping at midnight) with the most views. Ties keep the earliest weekday and hour.

## 5. Gates and empty states

| Gate | Rule | What shows below the gate |
| --- | --- | --- |
| Delta vs previous period | Previous period has at least 20 views | Delta line is hidden |
| Sparklines | Range covers at least 7 days (always true for 7, 28, 90 and Lifetime) | Sparkline is not drawn |
| Engagement rate | At least 100 views in range | "Not enough views to show this rate yet." plus current views and the formula |
| Best time to post | At least 10 posts AND at least 500 views in range | "Not enough data yet" plus current posts and views. Heatmap is hidden |
| Lifetime range | Account at least 30 days old | Lifetime pill is not shown |

Empty states:

- No events at all for own content on this device: "No data yet. Post your first video to see stats here." with a Create post button. Range pills are hidden.
- Events exist for own content but none in the selected range: a note says "No events in this range yet. Try 90 days or Lifetime, or post something new." Cards show honest zeros and guarded en dashes.
- Top content with no rows in range: "No content data in this range yet." Export CSV is disabled.

## 6. Caps and guards

- Event list cap: 5000, oldest dropped first.
- Watch seconds per event: capped at content length; negative and non-finite become 0.
- Every counter: `Math.max(0, ...)`.
- Rates: computed only when the denominator is above 0 and the result is finite, otherwise `null`.
- Titles: `item.title`, then the caption cut to 64 characters, then "Untitled".
- Every read and write of the analytics key is wrapped in `try/catch`.

## 7. Export CSV

Button in the Top content card. It builds a CSV in the browser from the current sorted rows for the selected range and downloads it as `vela-studio-top-content-<range>-<YYYY-MM-DD>.csv`. UTF-8 with BOM so spreadsheet apps read titles correctly. Cells containing commas, quotes or newlines are quoted and quotes are doubled. Header:

`Title,Date,Views,Watch time (seconds),Average view duration (seconds),Likes,Comments,Saves,Shares,Link`

## 8. Clear analytics data

Settings, Data, Clear analytics data. It asks for a confirm, then removes `vela:analytics:v1` and the profile view marks. It does not touch posts, likes, saves, follows or watch history. Studio then shows the empty state. The Data row shows the current event count.

## 9. Look and access

- Studio sits under the normal shell at `/studio` with a back top bar. The old editor moved to `/studio/edit`; `/studio?draft=...` redirects there.
- Range pills are 32px tall with a 44px hit area. Sort chips on phones are 32px tall with a 44px hit area. Table header buttons are 44px tall. Export CSV is 44px tall.
- KPI cards: radius 12, padding 16, label 13px, value 24px bold, delta 13px. Grid: 4 across at 1024 and up (min 220px), 2 at 480 to 1023, 1 below 480.
- Views per day: one line chart, 200px tall at 768 and up, 160px on phones.
- Sparklines: 60 by 24, one per KPI card, only when the range covers 7 or more days.
- Best time heatmap: 7 rows by 24 columns, accent color mixed with the surface color, readable in light and dark.
- Accessible names: the chart and heatmap wrappers have `role="img"` with a text summary in `aria-label`, and each has a visually hidden table with the same numbers. Active table headers use `aria-sort`; phone sort chips use `aria-pressed`. Phone rows are stacked cards with no sideways table scroll.
- No text under 12px. No horizontal overflow from 320px to 1440px.
