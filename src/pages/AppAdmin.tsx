import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type AppItem, type CreateAppPayload } from '@/lib/api'
import { Trash2, Edit2, Plus } from 'lucide-react'
import { CyberCity } from '@/components/CyberCity'
import './blog.css'
import './admin.css'

const EMPTY_FORM = {
  name: '',
  summary: '',
  url: '',
  icon: '',
  // Comma-separated while editing; split on save
  tags: '',
  download: '',
  releases: '',
  snap_store: '',
  // Blank puts a new app at the end of the list
  position: '',
}

type TextField = Exclude<keyof typeof EMPTY_FORM, 'summary'>

export function AppAdmin() {
  const queryClient = useQueryClient()
  // ?new=1 (from the "Add App" links) opens the form right away
  const [searchParams] = useSearchParams()
  const [isFormOpen, setIsFormOpen] = useState(searchParams.get('new') === '1')
  const [editingId, setEditingId] = useState<number | string | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)

  const { data, isLoading: loading, isError, error } = useQuery({
    queryKey: ['apps'],
    queryFn: () => api.getApps(),
  })

  const apps = data?.apps || []

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['apps'] })
  }

  const saveMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number | string | null; payload: CreateAppPayload }) =>
      id ? api.updateApp(id, payload) : api.createApp(payload),
    onSuccess: () => {
      invalidate()
      resetForm()
      setIsFormOpen(false)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number | string) => api.deleteApp(id),
    onSuccess: invalidate,
  })

  const handleEdit = (app: AppItem) => {
    setForm({
      name: app.name,
      summary: app.summary,
      url: app.url,
      icon: app.icon || '',
      tags: app.tags.join(', '),
      download: app.download || '',
      releases: app.releases || '',
      snap_store: app.snap_store || '',
      position: String(app.position),
    })
    setEditingId(app.id)
    setIsFormOpen(true)
  }

  const handleDelete = (app: AppItem) => {
    if (!window.confirm(`Delete ${app.name}? It will disappear from the Apps page.`)) return
    deleteMutation.mutate(app.id)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const tags = form.tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
    const last = apps.length ? Math.max(...apps.map((a) => a.position)) : -1
    const typed = parseInt(form.position, 10)
    const position = Number.isNaN(typed) ? last + 1 : typed
    saveMutation.mutate({ id: editingId, payload: { ...form, tags, position } })
  }

  const resetForm = () => {
    setForm(EMPTY_FORM)
    setEditingId(null)
    saveMutation.reset()
  }

  const field = (key: TextField) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value }),
  })

  return (
    <>
      <CyberCity calm />
      <main className="blog-shell admin-shell">
        <header className="admin-header">
          <div>
            <p className="section-kicker">Admin</p>
            <h1 className="admin-title">App Admin</h1>
            <p className="admin-subtitle">Manage the apps on the Apps page</p>
          </div>
          <button
            onClick={() => {
              resetForm()
              setIsFormOpen(!isFormOpen)
            }}
            className="blog-btn blog-btn-primary"
          >
            <Plus size={18} />
            Add App
          </button>
        </header>

        {isFormOpen && (
          <div className="blog-glass admin-panel">
            <h2 className="admin-panel-title">{editingId ? 'Edit App' : 'Add New App'}</h2>
            <form onSubmit={handleSubmit} className="admin-form">
              {saveMutation.error && (
                <div className="blog-error">
                  {saveMutation.error instanceof Error ? saveMutation.error.message : 'Failed to save app'}
                </div>
              )}
              <div className="admin-form-row">
                <div>
                  <label htmlFor="app-name" className="admin-label">
                    Name
                  </label>
                  <input id="app-name" type="text" required className="admin-input" {...field('name')} />
                </div>
                <div>
                  <label htmlFor="app-url" className="admin-label">
                    Source URL
                  </label>
                  <input
                    id="app-url"
                    type="url"
                    required
                    className="admin-input"
                    placeholder="https://github.com/..."
                    {...field('url')}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="app-summary" className="admin-label">
                  Summary
                </label>
                <textarea
                  id="app-summary"
                  required
                  className="admin-input"
                  rows={3}
                  placeholder="What the app actually does"
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                />
              </div>

              <div className="admin-form-row">
                <div>
                  <label htmlFor="app-tags" className="admin-label">
                    Tags
                  </label>
                  <input
                    id="app-tags"
                    type="text"
                    className="admin-input"
                    placeholder="Python, Linux"
                    {...field('tags')}
                  />
                  <p className="admin-hint">Separate with commas</p>
                </div>
                <div>
                  <label htmlFor="app-icon" className="admin-label">
                    Icon
                  </label>
                  <input
                    id="app-icon"
                    type="text"
                    className="admin-input"
                    placeholder="/apps/my-app.png"
                    {...field('icon')}
                  />
                  <p className="admin-hint">Image path on the site (in public/)</p>
                </div>
              </div>

              <div className="admin-form-row">
                <div>
                  <label htmlFor="app-releases" className="admin-label">
                    GitHub releases repo
                  </label>
                  <input
                    id="app-releases"
                    type="text"
                    className="admin-input"
                    placeholder="owner/name"
                    {...field('releases')}
                  />
                  <p className="admin-hint">Adds install buttons from the latest release</p>
                </div>
                <div>
                  <label htmlFor="app-snap" className="admin-label">
                    Snap Store name
                  </label>
                  <input id="app-snap" type="text" className="admin-input" {...field('snap_store')} />
                </div>
              </div>

              <div className="admin-form-row">
                <div>
                  <label htmlFor="app-download" className="admin-label">
                    Downloads page
                  </label>
                  <input
                    id="app-download"
                    type="url"
                    className="admin-input"
                    placeholder="https://github.com/.../releases/latest"
                    {...field('download')}
                  />
                </div>
                <div>
                  <label htmlFor="app-position" className="admin-label">
                    Position
                  </label>
                  <input
                    id="app-position"
                    type="number"
                    step={1}
                    className="admin-input"
                    placeholder="End of the list"
                    {...field('position')}
                  />
                  <p className="admin-hint">Lowest shows first; the first app gets the Latest badge</p>
                </div>
              </div>

              <div className="admin-form-actions is-end">
                <button
                  type="button"
                  className="blog-btn"
                  onClick={() => {
                    resetForm()
                    setIsFormOpen(false)
                  }}
                >
                  Cancel
                </button>
                <button type="submit" disabled={saveMutation.isPending} className="blog-btn blog-btn-primary">
                  {editingId ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        )}

        {isError && <div className="blog-error">{error instanceof Error ? error.message : 'Failed to load apps'}</div>}

        {loading ? (
          <div className="blog-loading">
            Loading apps<span className="m0tz-dots" aria-hidden="true" />
          </div>
        ) : apps.length === 0 ? (
          !isError && (
            <div className="blog-glass blog-empty">
              <p>No apps yet.</p>
              <button
                onClick={() => {
                  resetForm()
                  setIsFormOpen(true)
                }}
                className="blog-btn blog-btn-primary"
              >
                Add your first app
              </button>
            </div>
          )
        ) : (
          <div className="blog-glass admin-panel admin-table-panel">
            <div className="admin-table-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th className="is-center">#</th>
                    <th>Name</th>
                    <th>Tags</th>
                    <th>Install from</th>
                    <th className="is-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {apps.map((app) => (
                    <tr key={app.id}>
                      <td className="is-center admin-num">{app.position}</td>
                      <td className="is-name">
                        <a href={app.url} target="_blank" rel="noreferrer" className="admin-name-link">
                          {app.name}
                        </a>
                      </td>
                      <td className="is-small">{app.tags.join(', ')}</td>
                      <td className="is-small">
                        {[app.releases && 'GitHub releases', app.snap_store && 'Snap Store', app.download && 'Downloads page']
                          .filter(Boolean)
                          .join(', ') || '–'}
                      </td>
                      <td className="is-center">
                        <div className="admin-actions">
                          <button
                            onClick={() => handleEdit(app)}
                            className="blog-btn blog-btn-accent admin-icon-btn"
                            aria-label={`Edit ${app.name}`}
                            title="Edit"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => handleDelete(app)}
                            disabled={deleteMutation.isPending}
                            className="blog-btn blog-btn-danger admin-icon-btn"
                            aria-label={`Delete ${app.name}`}
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </>
  )
}

export default AppAdmin
