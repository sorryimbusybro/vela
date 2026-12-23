import type { Notification } from '../../types/models'

/** Notifications for the demo user (u_me). */
export const NOTIFICATIONS: Notification[] = [
  { id: 'nt_01', type: 'like', actorId: 'u_maya', contentId: 'c_p21', read: false, createdAt: '2026-12-20T08:02:00.000Z' },
  { id: 'nt_02', type: 'comment', actorId: 'u_diego', contentId: 'c_p21', commentId: 'cm_21', read: false, createdAt: '2026-12-19T18:10:00.000Z' },
  { id: 'nt_03', type: 'follow', actorId: 'u_sam', read: false, createdAt: '2026-12-19T12:25:00.000Z' },
  { id: 'nt_04', type: 'upload', actorId: 'u_maya', contentId: 'c_v01', read: false, createdAt: '2026-12-18T07:00:00.000Z' },
  { id: 'nt_05', type: 'upload', actorId: 'u_sam', contentId: 'c_v04', read: true, createdAt: '2026-12-16T06:50:00.000Z' },
  { id: 'nt_06', type: 'reply', actorId: 'u_lena', contentId: 'c_p06', commentId: 'cm_09', read: true, createdAt: '2026-12-19T12:44:00.000Z' },
  { id: 'nt_07', type: 'mention', actorId: 'u_wren', contentId: 'c_s12', read: true, createdAt: '2026-12-16T17:00:00.000Z' },
  { id: 'nt_08', type: 'like', actorId: 'u_ava', contentId: 'c_p21', read: true, createdAt: '2026-12-20T07:15:00.000Z' },
  { id: 'nt_09', type: 'follow', actorId: 'u_devon', read: true, createdAt: '2026-12-17T10:05:00.000Z' },
  { id: 'nt_10', type: 'comment', actorId: 'u_marcus', contentId: 'c_p21', read: true, createdAt: '2026-12-19T18:45:00.000Z' },
]
