import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

function ChevronLeft({ className }) {
  return (
    <svg className={className} width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M14 6l-6 6 6 6" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ChevronRight({ className }) {
  return (
    <svg className={className} width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M10 6l6 6-6 6" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/**
 * @param {{ slides: { imageUrl: string, href: string, alt: string }[] }} props
 */
export default function HomeBannerCarousel({ slides }) {
  const navigate = useNavigate()
  const [index, setIndex] = useState(0)
  const n = slides.length
  const showChrome = n > 1
  const active = n > 0 ? slides[index] : null

  useEffect(() => {
    setIndex((i) => (n <= 0 ? 0 : Math.min(i, n - 1)))
  }, [n])

  const goPrev = useCallback(
    (e) => {
      e.stopPropagation()
      e.preventDefault()
      setIndex((i) => (i - 1 + n) % n)
    },
    [n]
  )

  const goNext = useCallback(
    (e) => {
      e.stopPropagation()
      e.preventDefault()
      setIndex((i) => (i + 1) % n)
    },
    [n]
  )

  const goTo = useCallback((e, i) => {
    e.stopPropagation()
    e.preventDefault()
    setIndex(i)
  }, [])

  const handleBannerClick = useCallback(() => {
    if (!active) return
    navigate(active.href)
  }, [active, navigate])

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        handleBannerClick()
        return
      }
      if (!showChrome) return
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setIndex((i) => (i - 1 + n) % n)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        setIndex((i) => (i + 1) % n)
      }
    },
    [showChrome, n, handleBannerClick]
  )

  if (!active) return null

  return (
    <section
      className="s2s-hero s2s-banner group relative w-full max-w-full min-w-0 cursor-pointer overflow-hidden bg-[var(--color-bg)] aspect-[2172/724]"
      data-section="banner"
      role="region"
      aria-roledescription="carousel"
      aria-label="Home promotions"
      tabIndex={0}
      onClick={handleBannerClick}
      onKeyDown={handleKeyDown}
    >
      {slides.map((slide, i) => (
        <img
          key={`${slide.imageUrl}-${i}`}
          src={slide.imageUrl}
          alt=""
          decoding="async"
          loading="eager"
          fetchpriority={i === 0 ? 'high' : 'auto'}
          className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500 ease-out select-none"
          style={{
            opacity: i === index ? 1 : 0,
            zIndex: i === index ? 1 : 0,
          }}
          draggable={false}
          aria-hidden={i !== index}
        />
      ))}

      <p className="sr-only" aria-live="polite">
        {active.alt}
      </p>

      {showChrome && (
        <>
          <div
            className="pointer-events-none absolute inset-y-0 left-0 z-20 flex w-14 items-center justify-start bg-gradient-to-r from-black/35 to-transparent opacity-0 transition-opacity duration-200 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 sm:w-16 lg:w-20"
            aria-hidden
          />
          <button
            type="button"
            className="absolute left-1 top-1/2 z-30 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/40 text-white opacity-0 shadow-md backdrop-blur-sm transition-opacity duration-200 hover:bg-black/55 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 sm:left-2 lg:left-3"
            aria-label="Previous banner"
            onClick={goPrev}
          >
            <ChevronLeft className="drop-shadow-sm" />
          </button>

          <div
            className="pointer-events-none absolute inset-y-0 right-0 z-20 flex w-14 items-center justify-end bg-gradient-to-l from-black/35 to-transparent opacity-0 transition-opacity duration-200 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 sm:w-16 lg:w-20"
            aria-hidden
          />
          <button
            type="button"
            className="absolute right-1 top-1/2 z-30 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/40 text-white opacity-0 shadow-md backdrop-blur-sm transition-opacity duration-200 hover:bg-black/55 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 sm:right-2 lg:right-3"
            aria-label="Next banner"
            onClick={goNext}
          >
            <ChevronRight className="drop-shadow-sm" />
          </button>

          <div
            className="absolute bottom-3 left-1/2 z-30 flex -translate-x-1/2 gap-2 rounded-full bg-black/35 px-3 py-2 backdrop-blur-sm"
            role="tablist"
            aria-label="Choose banner"
          >
            {slides.map((_, i) => (
              <button
                key={`dot-${i}`}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Banner ${i + 1} of ${n}`}
                className={`h-2 rounded-full transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${
                  i === index ? 'w-6 bg-white' : 'w-2 bg-white/45 hover:bg-white/70'
                }`}
                onClick={(e) => goTo(e, i)}
              />
            ))}
          </div>
        </>
      )}
    </section>
  )
}
