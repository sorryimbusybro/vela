import { useSyncExternalStore } from 'react'
import { getChannelsData, subscribeChannels, type ChannelsData } from '../lib/channels'

/** Live view of the local channel store. Re-renders when a channel action writes. */
export function useChannels(): ChannelsData {
  return useSyncExternalStore(subscribeChannels, getChannelsData, getChannelsData)
}
