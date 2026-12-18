import Icon from '../Icon.jsx'

function initials(name = '') {
  return name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export default function AdminTopbar({
  profile,
  onToggleSidebar,
  onOpenProfile
}) {
  return (
    <header className="fixed top-0 right-0 left-0 lg:left-64 h-16 z-50">
      <div className="h-full bg-surface border-b border-outline-variant shadow-sm flex justify-between items-center px-4 md:px-6 lg:px-margin-desktop">
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleSidebar}
            className="lg:hidden w-9 h-9 flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-high"
            aria-label="Buka/tutup menu"
          >
            <Icon name="menu" className="text-[22px]" />
          </button>
        </div>
        <div className="flex items-center gap-3 border-l border-outline-variant pl-4 ml-auto">
          <div className="text-right hidden sm:block">
            <p className="font-label-md text-label-md text-on-surface font-bold leading-tight">
              {profile?.full_name || 'Admin'}
            </p>
            <p className="font-label-sm text-label-sm text-on-surface-variant opacity-70">
              {profile?.is_super_admin
                ? 'Super Admin'
                : profile?.role === 'admin'
                  ? 'Admin'
                  : 'Staff'}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenProfile}
            className="w-10 h-10 rounded-full bg-surface-container-highest flex items-center justify-center overflow-hidden border border-outline-variant hover:ring-2 hover:ring-secondary/40 transition-all"
            aria-label="Buka profil saya"
          >
            {profile?.avatar_url ? (
              <img className="w-full h-full object-cover" src={profile.avatar_url} alt="avatar" />
            ) : (
              <span className="font-bold text-secondary">
                {initials(profile?.full_name || 'A')}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  )
}
