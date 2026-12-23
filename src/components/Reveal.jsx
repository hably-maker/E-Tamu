import { useEffect, useRef, useState } from 'react'

// Menampilkan elemen dengan transisi halus saat masuk viewport.
// variant: 'slide' (naik + fade) atau 'fade' (fade saja).
export default function Reveal({
  as: Tag = 'div',
  className = '',
  delay = 0,
  variant = 'slide',
  children,
  ...rest
}) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reduce || typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true)
            io.disconnect()
          }
        })
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const base = variant === 'fade' ? 'reveal-fade' : 'reveal-in'
  const style = delay ? { transitionDelay: `${delay}ms` } : undefined

  return (
    <Tag
      ref={ref}
      className={`${base} ${visible ? 'is-visible' : ''} ${className}`.trim()}
      style={style}
      {...rest}
    >
      {children}
    </Tag>
  )
}
