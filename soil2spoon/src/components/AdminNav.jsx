import { NavLink } from 'react-router-dom'

const itemClass = ({ isActive }) =>
  `${
    isActive
      ? 'font-semibold text-[var(--color-primary)]'
      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]'
  } underline-offset-4 hover:underline`

/**
 * Horizontal links between admin tools (products, categories, users, orders).
 */
export default function AdminNav() {
  return (
    <nav
      className="mb-6 flex flex-wrap gap-4 border-b border-[var(--color-border-subtle)] pb-4 text-sm"
      aria-label="Admin sections"
    >
      <NavLink to="/admin" end className={itemClass}>
        Products
      </NavLink>
      <NavLink to="/admin/categories" className={itemClass}>
        Categories
      </NavLink>
      <NavLink to="/admin/users" className={itemClass}>
        Users
      </NavLink>
      <NavLink to="/admin/orders" className={itemClass}>
        Orders
      </NavLink>
    </nav>
  )
}
