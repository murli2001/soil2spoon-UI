import { memo, useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { getCategories } from '../api/products'
import { useAuthState } from '../context/AuthContext'

const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' })

const supportFooterLinks = [
  { to: '/faqs', label: 'FAQs' },
  { to: '/contact', label: 'Contact' },
  { to: '/shipping', label: 'Shipping' },
  { to: '/returns', label: 'Returns' },
]

const accountLinksLoggedOut = [
  { to: '/login', label: 'Sign In' },
  { to: '/signup', label: 'Create Account' },
  { to: '/dashboard', label: 'Dashboard' },
]

const accountLinksLoggedIn = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/addresses', label: 'Addresses' },
]

const socialLinks = [
  { href: '#', label: 'Facebook', network: 'facebook' },
  { href: '#', label: 'Instagram', network: 'instagram' },
  { href: '#', label: 'LinkedIn', network: 'linkedin' },
  { href: 'https://www.youtube.com/@Soil2SpoonCo', label: 'YouTube', network: 'youtube' },
  { href: '#', label: 'WhatsApp', network: 'whatsapp' },
]

const socialSvgs = {
  facebook: (
    <path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z" />
  ),
  instagram: (
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
  ),
  linkedin: (
    <path d="M4.98 3.5c0 1.381-1.11 2.5-2.48 2.5s-2.48-1.119-2.48-2.5c0-1.38 1.11-2.5 2.48-2.5s2.48 1.12 2.48 2.5zm.02 4.5h-5v16h5v-16zm7.982 0h-4.968v16h4.969v-8.399c0-4.67 6.029-5.052 6.029 0v8.399h4.988v-10.131c0-7.88-8.922-7.593-11.018-3.714v-2.155z" />
  ),
  youtube: (
    <path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z" />
  ),
  whatsapp: (
    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
  ),
}

const SocialIcon = memo(function SocialIcon({ href, label, network }) {
  const path = socialSvgs[network]
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-on-primary)]/15 text-[var(--color-on-primary)] transition-all duration-300 hover:bg-[var(--color-secondary)] hover:text-[var(--color-on-primary)]"
      aria-label={label}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="h-5 w-5"
        fill="currentColor"
        viewBox="0 0 24 24"
        aria-hidden
      >
        {path}
      </svg>
    </a>
  )
})

function Footer() {
  const { user } = useAuthState()
  const [categories, setCategories] = useState([])

  useEffect(() => {
    getCategories()
      .then((data) => setCategories(Array.isArray(data) ? data : []))
      .catch(() => setCategories([]))
  }, [])

  const shopLinks = [
    { to: '/products', label: 'All Products' },
    ...categories.map((c) => ({ to: `/products?category=${encodeURIComponent(c.id)}`, label: c.name || c.id })),
  ]
  const footerLinks = {
    Shop: shopLinks,
    Account: user ? accountLinksLoggedIn : accountLinksLoggedOut,
    Support: supportFooterLinks,
  }

  const handleNewsletterSubmit = useCallback((e) => {
    e.preventDefault()
    // Mock: no backend
  }, [])

  return (
    <footer className="s2s-footer border-t border-[var(--color-border-subtle)] bg-[var(--color-footer-bg)] text-[var(--color-on-primary)]" data-section="footer">
      <div className="s2s-footer-inner mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        {/* Newsletter + brand row */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="s2s-footer-newsletter mb-12 flex flex-col gap-8 border-b border-[var(--color-on-primary)]/20 pb-12 lg:flex-row lg:items-end lg:justify-between"
          data-section="footer-newsletter"
        >
          <div className="s2s-footer-brand">
            <Link to="/" className="s2s-footer-logo-link inline-block" aria-label="Soil2Spoon home" onClick={scrollToTop}>
              <img
                src="https://res.cloudinary.com/ddhzj2jfw/image/upload/v1771675428/soil2spoon_white_kbka6v.svg"
                alt="Soil2Spoon"
                className="s2s-footer-logo h-14 w-auto object-contain sm:h-20"
                width={260}
                height={72}
                onError={(e) => {
                  e.target.style.display = 'none'
                  e.target.nextElementSibling?.classList.remove('hidden')
                }}
              />
              <span className="s2s-footer-logo-fallback hidden text-lg font-semibold tracking-tight text-[var(--color-on-primary)]">
                Soil2Spoon
              </span>
            </Link>
            <p className="mt-3 text-sm text-[var(--color-on-primary)]/80">
              Authentic Indian spices, pastes & pickles. From our kitchen to yours.
            </p>
          </div>
          <div className="s2s-footer-newsletter-form min-w-0 max-w-md">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--color-on-primary)]">
              Stay in the loop
            </h3>
            <p className="mt-1 text-sm text-[var(--color-on-primary)]/80">
              Get recipes, offers and updates. No spam.
            </p>
            <form onSubmit={handleNewsletterSubmit} className="mt-4 flex gap-2">
              <input
                type="email"
                placeholder="Your email"
                className="min-w-0 flex-1 rounded-full border border-[var(--color-on-primary)]/30 bg-[var(--color-surface)] px-4 py-2.5 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-tertiary)] transition-colors duration-300 focus:border-[var(--color-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/20"
                required
              />
              <button
                type="submit"
                className="s2s-btn-secondary shrink-0 rounded-full px-5 py-2.5 text-sm"
              >
                Subscribe
              </button>
            </form>
          </div>
        </motion.div>

        <div className="s2s-footer-grid grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(footerLinks).map(([heading, links]) => (
            <motion.div
              key={heading}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className={`s2s-footer-col s2s-footer-col-${heading.toLowerCase()}`}
              data-section={`footer-${heading.toLowerCase()}`}
            >
              <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--color-on-primary)]">
                {heading}
              </h3>
              <ul className="mt-4 space-y-3">
                {links.map(({ to, label }) => (
                  <li key={to + label}>
                    <Link
                      to={to}
                      className="text-sm text-[var(--color-on-primary)]/80 transition-colors duration-300 hover:text-[var(--color-secondary)]"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>

        {/* Social + copyright */}
        <div className="mt-12 flex flex-col items-center gap-6 border-t border-[var(--color-on-primary)]/20 pt-8 sm:flex-row sm:justify-between">
          <div className="flex items-center gap-3" data-section="footer-social">
            {socialLinks.map((link) => (
              <SocialIcon key={link.network} href={link.href} label={link.label} network={link.network} />
            ))}
          </div>
          <p className="text-center text-sm text-[var(--color-on-primary)]/70" data-section="footer-copyright">
            © {new Date().getFullYear()} Soil2Spoon. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}

export default memo(Footer)
