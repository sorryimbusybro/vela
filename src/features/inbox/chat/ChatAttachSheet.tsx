import { ImagePlus } from 'lucide-react'
import { Sheet } from '../../../components/ui/Sheet'
import type { ChatGif } from './chatUtils'
import { CHAT_GIFS, CHAT_STICKERS } from './chatUtils'

interface ChatAttachSheetProps {
  open: boolean
  onClose: () => void
  onPickPhoto: () => void
  onSticker: (sticker: string) => void
  onGif: (gif: ChatGif) => void
}

/** Photo, sticker and GIF picker for chat. Lazy chunk: loaded the first time the attach button is tapped. */
export function ChatAttachSheet({ open, onClose, onPickPhoto, onSticker, onGif }: ChatAttachSheetProps) {
  if (!open) return null
  return (
      <Sheet
        open={open}
        onClose={onClose}
        title="Send in chat"
        description="Photo, sticker or GIF"
      >
        <div className="flex flex-col gap-3 pb-1">
          <button
            type="button"
            onClick={onPickPhoto}
            className="flex w-full items-center gap-3 rounded-[16px] border border-line bg-surface-2 px-3 py-3 text-left transition-colors duration-100 hover:bg-surface-3"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent" aria-hidden="true">
              <ImagePlus size={20} strokeWidth={1.8} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-body-sm font-semibold text-text">Photo</span>
              <span className="block text-meta text-text-2">Pick one from this device</span>
            </span>
          </button>

          <div>
            <p className="mb-2 text-meta font-semibold text-text-2">Stickers</p>
            <div className="grid grid-cols-4 gap-1.5">
              {CHAT_STICKERS.map((sticker) => (
                <button
                  key={sticker}
                  type="button"
                  aria-label={`Send sticker ${sticker}`}
                  onClick={() => onSticker(sticker)}
                  className="grid aspect-square place-items-center rounded-[14px] bg-surface-2 text-[2.125rem] leading-none transition-[background-color,transform] duration-100 hover:bg-surface-3 active:scale-95"
                >
                  {sticker}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-meta font-semibold text-text-2">GIFs</p>
            <div className="grid grid-cols-2 gap-2">
              {CHAT_GIFS.map((gif) => (
                <button
                  key={gif.id}
                  type="button"
                  aria-label={`Send GIF ${gif.label}`}
                  onClick={() => onGif(gif)}
                  className="relative overflow-hidden rounded-[14px] border border-line bg-surface-2 transition-transform duration-100 active:scale-[0.97]"
                >
                  <img src={gif.poster} alt="" loading="lazy" decoding="async" className="block aspect-[4/5] w-full object-cover" />
                  <span className="absolute bottom-1.5 left-1.5 rounded-full bg-overlay px-1.5 py-0.5 text-micro font-bold uppercase leading-4 tracking-wide text-white">
                    GIF
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </Sheet>
  )
}
