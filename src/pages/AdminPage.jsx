import { useState } from 'react'
import { Plus, Trash2, Pencil, Check, X, AlertCircle, Loader2, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '../lib/supabase'
import ConfirmDialog from '../components/ConfirmDialog'

export default function AdminPage({ puroks, categories, tags, onLookupsChanged }) {
  const [tab, setTab] = useState('puroks') // 'puroks' | 'categories' | 'tags'
  const [name, setName] = useState('')
  const [extra, setExtra] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Inline edit state
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
  const [editExtra, setEditExtra] = useState('')
  const [updating, setUpdating] = useState(false)

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const tableMap = {
    puroks: {
      table: 'puroks',
      label: 'Purok / Zone',
      extraLabel: 'Assigned Kagawad / Zone Leader (optional)',
      extraKey: 'zone_leader',
      items: puroks,
    },
    categories: {
      table: 'issue_categories',
      label: 'Issue Category',
      extraLabel: 'Description (optional)',
      extraKey: 'description',
      items: categories,
    },
    tags: {
      table: 'tags',
      label: 'Hazard Tag',
      extraLabel: null,
      extraKey: null,
      items: tags,
    },
  }

  const current = tableMap[tab]

  function switchTab(nextTab) {
    setTab(nextTab)
    setError('')
    setName('')
    setExtra('')
    setEditingId(null)
  }

  async function handleAdd(e) {
    e.preventDefault()
    setError('')
    if (name.trim().length < 2) {
      setError(`${current.label} name must be at least 2 characters.`)
      return
    }
    setSaving(true)
    try {
      const row = { name: name.trim() }
      if (current.extraKey && extra.trim()) {
        row[current.extraKey] = extra.trim()
      }
      const { error: insertErr } = await supabase.from(current.table).insert(row)
      if (insertErr) throw insertErr
      setName('')
      setExtra('')
      await onLookupsChanged()
      toast.success(`${current.label} added!`)
    } catch (err) {
      setError(err.message || `Could not add ${current.label}.`)
    } finally {
      setSaving(false)
    }
  }

  function startEdit(item) {
    setError('')
    setEditingId(item.id)
    setEditName(item.name || '')
    setEditExtra(current.extraKey ? item[current.extraKey] || '' : '')
  }

  async function handleSaveEdit(id) {
    setError('')
    if (editName.trim().length < 2) {
      setError(`${current.label} name must be at least 2 characters.`)
      return
    }
    setUpdating(true)
    try {
      const payload = { name: editName.trim() }
      if (current.extraKey) {
        payload[current.extraKey] = editExtra.trim() || null
      }
      const { error: updErr } = await supabase
        .from(current.table)
        .update(payload)
        .eq('id', id)
      if (updErr) throw updErr
      setEditingId(null)
      await onLookupsChanged()
      toast.success(`${current.label} updated!`)
    } catch (err) {
      setError(err.message || `Could not update ${current.label}.`)
    } finally {
      setUpdating(false)
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    setError('')
    try {
      const { error: delErr } = await supabase
        .from(current.table)
        .delete()
        .eq('id', deleteTarget.id)
      if (delErr) throw delErr
      setDeleteTarget(null)
      await onLookupsChanged()
      toast.success(`${current.label} deleted.`)
    } catch (err) {
      setDeleteTarget(null)
      setError(
        err.code === '23503'
          ? `Cannot delete "${deleteTarget.name}" because existing issue reports still reference it (ON DELETE RESTRICT).`
          : err.message || 'Delete failed.'
      )
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lime-300 text-neutral-950">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-white">
            Barangay Matiao Lookup Management
          </h1>
          <p className="text-xs text-neutral-400">
            Admin-only CRUD for Puroks, Issue Categories, and Hazard Tags (protected by RLS &amp; ON DELETE RESTRICT).
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-full border border-neutral-800 bg-neutral-900 p-1">
        {['puroks', 'categories', 'tags'].map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => switchTab(key)}
            className={`rounded-full px-4 py-2 text-xs font-bold capitalize transition cursor-pointer ${
              tab === key
                ? 'bg-amber-300 text-neutral-950'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            {key}
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-rose-400/40 bg-rose-400/10 p-4 text-xs font-medium text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Add Form */}
      <form
        onSubmit={handleAdd}
        className="flex flex-col gap-3 rounded-3xl border border-neutral-800 bg-neutral-900 p-5 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <label className="mb-1 block text-xs font-bold text-neutral-300">
            New {current.label} Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={`Enter ${current.label.toLowerCase()} name...`}
            className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 px-4 py-2.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-amber-300"
          />
        </div>

        {current.extraLabel && (
          <div className="flex-1">
            <label className="mb-1 block text-xs font-bold text-neutral-300">
              {current.extraLabel}
            </label>
            <input
              type="text"
              value={extra}
              onChange={(e) => setExtra(e.target.value)}
              placeholder={current.extraLabel}
              className="w-full rounded-2xl border border-neutral-800 bg-neutral-950 px-4 py-2.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-amber-300"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-amber-300 px-5 py-2.5 text-xs font-extrabold text-neutral-950 hover:bg-amber-200 disabled:opacity-60 cursor-pointer"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Add
        </button>
      </form>

      {/* Items List */}
      <div className="divide-y divide-neutral-800 overflow-hidden rounded-3xl border border-neutral-800 bg-neutral-900">
        {current.items.length === 0 ? (
          <p className="p-6 text-center text-sm text-neutral-400">
            No {tab} added yet.
          </p>
        ) : (
          current.items.map((item) => {
            const isRowEditing = editingId === item.id
            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                {isRowEditing ? (
                  <>
                    <div className="flex flex-1 flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="flex-1 rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-300"
                      />
                      {current.extraKey && (
                        <input
                          type="text"
                          value={editExtra}
                          onChange={(e) => setEditExtra(e.target.value)}
                          placeholder={current.extraLabel}
                          className="flex-1 rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white placeholder-neutral-500 outline-none focus:border-amber-300"
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 self-end sm:self-auto">
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => handleSaveEdit(item.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-lime-300 text-neutral-950 hover:bg-lime-200 cursor-pointer"
                        title="Save"
                      >
                        {updating ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-4 w-4" strokeWidth={2.5} />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-800 text-neutral-300 hover:bg-neutral-700 cursor-pointer"
                        title="Cancel"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <p className="text-sm font-bold text-white">{item.name}</p>
                      {current.extraKey && item[current.extraKey] && (
                        <p className="text-xs text-neutral-400">{item[current.extraKey]}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 self-end sm:self-auto">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-800 bg-neutral-950 text-neutral-300 transition hover:border-amber-300/60 hover:text-amber-300 cursor-pointer"
                        title={`Edit ${item.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-800 bg-neutral-950 text-rose-400 transition hover:border-rose-400/50 hover:bg-rose-400/10 cursor-pointer"
                        title={`Delete ${item.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            )
          })
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title={`Delete ${current.label}?`}
        message={`Are you sure you want to delete "${deleteTarget?.name}"? If existing reports reference it, PostgreSQL will block deletion via ON DELETE RESTRICT.`}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
