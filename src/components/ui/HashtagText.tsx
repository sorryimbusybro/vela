import { Link } from 'react-router'

/** Caption text with #hashtags turned into links to the tag page. */
export function HashtagText({
  text,
  className,
  linkClassName = 'text-accent hover:underline',
}: {
  text: string
  className?: string
  linkClassName?: string
}) {
  const parts = text.split(/(#[A-Za-z0-9_]+)/g)
  return (
    <span className={className}>
      {parts.map((part, index) =>
        /^#[A-Za-z0-9_]+$/.test(part) ? (
          <Link key={index} to={`/tag/${part.slice(1).toLowerCase()}`} className={linkClassName}>
            {part}
          </Link>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </span>
  )
}
