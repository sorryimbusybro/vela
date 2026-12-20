import { Tabs, type TabItem } from './Tabs'

/** Back-compat wrapper. New code imports Tabs directly. */
export function TabNav({ items, label, className }: { items: TabItem[]; label: string; className?: string }) {
  return <Tabs items={items} label={label} variant="inline" equal={false} className={className} />
}

export type { TabItem }
