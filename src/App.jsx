import { useCallback, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { Toaster, toast } from 'sonner'
import { AuthProvider, useAuth } from './context/AuthContext'
import { supabase } from './lib/supabase'
import Layout from './components/Layout'
import ReportModal from './components/ReportModal'
import ConfirmDialog from './components/ConfirmDialog'
import AuthPage from './pages/AuthPage'
import DashboardPage from './pages/DashboardPage'
import ReportsPage from './pages/ReportsPage'
import ProfilePage from './pages/ProfilePage'
import AdminPage from './pages/AdminPage'

function AppShell() {
  const { user, isAdmin, loading } = useAuth()

  const [puroks, setPuroks] = useState([])
  const [categories, setCategories] = useState([])
  const [tags, setTags] = useState([])
  const [refreshKey, setRefreshKey] = useState(0)

  const [modalOpen, setModalOpen] = useState(false)
  const [reportToEdit, setReportToEdit] = useState(null)
  const [reportToDelete, setReportToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const loadLookups = useCallback(async () => {
    if (!supabase || !user) return
    const [pRes, cRes, tRes] = await Promise.all([
      supabase.from('puroks').select('*').order('name'),
      supabase.from('issue_categories').select('*').order('name'),
      supabase.from('tags').select('*').order('name'),
    ])
    if (pRes.data) setPuroks(pRes.data)
    if (cRes.data) setCategories(cRes.data)
    if (tRes.data) setTags(tRes.data)
  }, [user])

  useEffect(() => {
    if (user) {
      loadLookups()
    }
  }, [user, loadLookups])

  function handleOpenCreate() {
    setReportToEdit(null)
    setModalOpen(true)
  }

  function handleEditReport(report) {
    setReportToEdit(report)
    setModalOpen(true)
  }

  function handleSaved() {
    setRefreshKey((k) => k + 1)
  }

  async function handleQuickStatusChange(report, nextStatus) {
    try {
      const { error } = await supabase
        .from('issue_reports')
        .update({ status: nextStatus })
        .eq('id', report.id)
      if (error) throw error
      setRefreshKey((k) => k + 1)
      const label = nextStatus === 'in_progress'
        ? 'Fixing'
        : nextStatus === 'resolved'
          ? 'Fixed'
          : nextStatus.charAt(0).toUpperCase() + nextStatus.slice(1)
      toast.success(`Report #${report.id} marked as ${label} — resident notified!`)
    } catch (err) {
      toast.error(err.message || 'Could not update status.')
    }
  }

  async function handleConfirmDeleteReport() {
    if (!reportToDelete) return
    setDeleting(true)
    try {
      const { error } = await supabase
        .from('issue_reports')
        .delete()
        .eq('id', reportToDelete.id)
      if (error) throw error
      setReportToDelete(null)
      setRefreshKey((k) => k + 1)
      toast.success('Issue report deleted.')
    } catch (err) {
      toast.error(err.message || 'Could not delete report.')
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-950 text-neutral-300">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-amber-300" />
        Loading FixPoint...
      </div>
    )
  }

  if (!user) {
    return <AuthPage />
  }

  return (
    <>
      <Routes>
        <Route element={<Layout onOpenCreate={handleOpenCreate} />}>
          <Route
            path="/"
            element={
              <DashboardPage
                refreshKey={refreshKey}
                onOpenCreate={handleOpenCreate}
                onEditReport={handleEditReport}
                onDeleteReport={setReportToDelete}
                onQuickStatusChange={handleQuickStatusChange}
              />
            }
          />
          <Route
            path="/reports"
            element={
              <ReportsPage
                refreshKey={refreshKey}
                puroks={puroks}
                categories={categories}
                onOpenCreate={handleOpenCreate}
                onEditReport={handleEditReport}
                onDeleteReport={setReportToDelete}
                onQuickStatusChange={handleQuickStatusChange}
              />
            }
          />
          <Route
            path="/profile"
            element={<ProfilePage puroks={puroks} />}
          />
          <Route
            path="/admin"
            element={
              isAdmin ? (
                <AdminPage
                  puroks={puroks}
                  categories={categories}
                  tags={tags}
                  onLookupsChanged={loadLookups}
                />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>

      <ReportModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
        reportToEdit={reportToEdit}
        puroks={puroks}
        categories={categories}
        tags={tags}
      />

      <ConfirmDialog
        isOpen={Boolean(reportToDelete)}
        title="Delete Issue Report?"
        message={`Are you sure you want to permanently delete "${reportToDelete?.title}"? This action cannot be undone.`}
        loading={deleting}
        onConfirm={handleConfirmDeleteReport}
        onCancel={() => setReportToDelete(null)}
      />
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster theme="dark" position="top-right" richColors />
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  )
}
