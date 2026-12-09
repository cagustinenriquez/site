import { useQuery } from '@tanstack/react-query'
import { Code, Download, Laptop, Monitor, Package } from 'lucide-react'
import { CyberCity } from '@/components/CyberCity'
import { projects, type Project } from '@/content/profile'
import { api, type AppItem } from '@/lib/api'
import { getInstallers, snapStoreInstaller, type Platform } from '@/lib/releases'
import { useReveal, stagger } from '@/lib/useReveal'
import './blog.css'

const platformIcon: Record<Platform, typeof Laptop> = { mac: Laptop, snap: Package, windows: Monitor }

// Download buttons: Snap Store, one per installer in the latest GitHub release, then the full list.
// While loading, or if GitHub can't be reached, only the full list shows.
function AppDownloads({ app }: { app: Project }) {
  const { data: fromRelease = [] } = useQuery({
    queryKey: ['installers', app.releases],
    queryFn: () => getInstallers(app.releases!),
    enabled: !!app.releases,
    staleTime: 1000 * 60 * 30,
  })

  // The Snap Store page beats a raw .snap file: it shows the install command and updates itself.
  // It doesn't need GitHub, so it shows right away, even for apps without releases.
  const installers = app.snapStore
    ? [snapStoreInstaller(app.snapStore), ...fromRelease.filter((i) => i.platform !== 'snap')]
    : fromRelease

  return (
    <>
      {installers.map((inst) => {
        const Icon = platformIcon[inst.platform]
        return (
          <a key={inst.href} className="blog-btn blog-btn-accent" href={inst.href} target="_blank" rel="noreferrer">
            <Icon size={16} /> {inst.label}
          </a>
        )
      })}
      {app.download && (
        <a className="blog-btn" href={app.download} target="_blank" rel="noreferrer">
          <Download size={16} /> {installers.length ? 'All downloads' : 'Download'}
        </a>
      )}
    </>
  )
}

function toProject(app: AppItem): Project {
  return {
    name: app.name,
    summary: app.summary,
    url: app.url,
    icon: app.icon || undefined,
    tags: app.tags,
    download: app.download || undefined,
    releases: app.releases || undefined,
    snapStore: app.snap_store || undefined,
  }
}

// Apps Agustin has built, managed from /admin/apps. If the API can't be reached, the
// list bundled with the site (src/content/profile.ts) shows instead. m0tz's chat does the same.
export function Apps() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['apps'],
    queryFn: () => api.getApps(),
    retry: 1,
  })
  const apps = isError ? projects : (data?.apps.map(toProject) ?? [])

  // Re-run once the list arrives, so the new cards get revealed
  useReveal([data, isError])

  return (
    <>
      <CyberCity calm />
      <main className="blog-shell">
        <header className="blog-header">
          <p className="section-kicker">Things I've summoned</p>
          <h1 className="blog-title">Apps</h1>
        </header>

        {isLoading && (
          <div className="blog-loading">
            Loading apps<span className="m0tz-dots" aria-hidden="true" />
          </div>
        )}

        <div className="blog-grid">
          {apps.map((app, i) => (
            <article key={app.name} className="blog-card blog-glass app-card reveal" style={stagger(Math.min(i, 4))}>
              <div className="app-card-head">
                {app.icon && <img className="app-icon" src={app.icon} alt="" width={48} height={48} />}
                <h2 className="blog-card-title">{app.name}</h2>
                {i === 0 && <span className="app-badge">Latest</span>}
              </div>

              <p className="blog-card-excerpt">{app.summary}</p>

              {app.tags && app.tags.length > 0 && (
                <div className="blog-tags">
                  {app.tags.map((tag) => (
                    <span key={tag} className="blog-tag">
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="app-links">
                <AppDownloads app={app} />
                <a className="blog-btn" href={app.url} target="_blank" rel="noreferrer">
                  <Code size={16} /> Source
                </a>
              </div>
            </article>
          ))}
        </div>
      </main>
    </>
  )
}

export default Apps
