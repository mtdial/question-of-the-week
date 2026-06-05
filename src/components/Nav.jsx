import { Link, useLocation } from 'react-router-dom'

export default function Nav() {
  const location = useLocation()

  if (location.pathname.startsWith('/admin')) return null

  return (
    <nav className="bg-garnet text-white px-6 py-4">
      <div className="max-w-2xl mx-auto flex items-center justify-between">
        <Link to="/" className="font-bold text-lg tracking-tight">
          This Week's Question
        </Link>
        <div className="flex gap-6 text-sm">
          <Link
            to="/archive"
            className={`transition-opacity ${location.pathname === '/archive' ? 'opacity-100 underline' : 'opacity-80 hover:opacity-100'}`}
          >
            Archive
          </Link>
          <Link
            to="/suggest"
            className={`transition-opacity ${location.pathname === '/suggest' ? 'opacity-100 underline' : 'opacity-80 hover:opacity-100'}`}
          >
            Suggest
          </Link>
        </div>
      </div>
    </nav>
  )
}
