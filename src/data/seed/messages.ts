import type { SeedChatReaction, SeedConversation, SeedMessageRequest } from '../../types/models'

/** Seed direct messages for the demo user (u_me). Written by hand, one conversation per person. */
export const CONVERSATIONS: SeedConversation[] = [
  {
    userId: 'u_maya',
    unread: 1,
    online: true,
    messages: [
      { id: 'dm_01', senderId: 'u_maya', text: 'That harbor photo is the one. Which pier did you shoot it from?', createdAt: '2026-12-20T09:12:00.000Z' },
      { id: 'dm_02', senderId: 'u_me', text: 'The small one behind the fish market. Low tide only, or you stand in the water.', createdAt: '2026-12-20T09:20:00.000Z' },
      { id: 'dm_03', senderId: 'u_maya', text: 'Noted. I will trade you a bag of the Ethiopian for the exact spot.', createdAt: '2026-12-20T09:24:00.000Z' },
      { id: 'dm_11', senderId: 'u_maya', text: 'Shared a post', kind: 'content', contentId: 'c_p02', createdAt: '2026-12-20T09:27:00.000Z' },
    ],
  },
  {
    userId: 'u_sam',
    unread: 2,
    messages: [
      { id: 'dm_04', senderId: 'u_sam', text: 'Trail notes from the wet side: the ridge was clear this morning.', createdAt: '2026-12-19T15:02:00.000Z' },
      { id: 'dm_05', senderId: 'u_sam', text: 'If you come on Saturday, bring a warmer jacket than you think you need.', createdAt: '2026-12-19T15:04:00.000Z' },
    ],
  },
  {
    userId: 'u_lena',
    unread: 0,
    online: true,
    messages: [
      { id: 'dm_06', senderId: 'u_lena', text: 'There is a container of pasta with your name on it. Bring the bread.', createdAt: '2026-12-19T19:40:00.000Z' },
      { id: 'dm_07', senderId: 'u_me', text: 'Deal. Sourdough or the seeded one?', createdAt: '2026-12-19T19:52:00.000Z' },
      { id: 'dm_08', senderId: 'u_lena', text: 'Seeded. Mochi has opinions about the crust.', createdAt: '2026-12-19T19:55:00.000Z' },
      { id: 'dm_12', senderId: 'u_lena', text: '🥹', kind: 'sticker', createdAt: '2026-12-19T19:56:00.000Z' },
    ],
  },
  {
    userId: 'u_diego',
    unread: 0,
    messages: [
      { id: 'dm_09', senderId: 'u_me', text: 'What is the quietest route for a 5k near the harbor?', createdAt: '2026-12-18T07:10:00.000Z' },
      { id: 'dm_10', senderId: 'u_diego', text: 'Along the water to the lighthouse and back. Before 7am it is empty.', createdAt: '2026-12-18T07:22:00.000Z' },
    ],
  },
]

/** Seed reactions: the other person reacted to one of your messages, or you reacted to theirs. */
export const SEED_CHAT_REACTIONS: Record<string, SeedChatReaction> = {
  dm_02: { theirs: '❤️' },
  dm_03: { mine: '😂' },
}

/** Message requests from people the demo user does not follow. */
export const MESSAGE_REQUESTS: SeedMessageRequest[] = [
  {
    id: 'mr_01',
    userId: 'u_kenji',
    text: 'Hey, I saw your harbor shot. Would it be okay if I used it as a cover for a loop I made?',
    createdAt: '2026-12-21T18:15:00.000Z',
  },
  {
    id: 'mr_02',
    userId: 'u_noor',
    text: 'Do you still shoot film? I have two rolls of 400 going spare if you want them.',
    createdAt: '2026-12-20T09:40:00.000Z',
  },
  {
    id: 'mr_03',
    userId: 'u_devon',
    text: 'That spreadsheet template you posted, is it still online anywhere?',
    createdAt: '2026-12-18T21:05:00.000Z',
  },
]
