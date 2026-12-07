function csvEscape(value) {
  let str = String(value ?? '')
  // Prevent CSV formula injection in Excel / Google Sheets
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function exportReportsToCsv(reports) {
  const headers = [
    'Report ID',
    'Title',
    'Category',
    'Purok',
    'Landmark',
    'Severity',
    'Status',
    'Hazard Tags',
    'Reporter',
    'Latitude',
    'Longitude',
    'Admin Notes',
    'Created At',
    'Resolved At',
  ]

  const rows = reports.map((r) => {
    const tagList = (r.report_tags || [])
      .map((rt) => rt.tags?.name)
      .filter(Boolean)
      .join('; ')

    return [
      r.id,
      r.title,
      r.issue_categories?.name || '',
      r.puroks?.name || '',
      r.landmark,
      r.severity,
      r.status,
      tagList,
      r.profiles?.full_name || '',
      r.latitude ?? '',
      r.longitude ?? '',
      r.admin_notes || '',
      r.created_at ? new Date(r.created_at).toLocaleString('en-PH') : '',
      r.resolved_at ? new Date(r.resolved_at).toLocaleString('en-PH') : '',
    ]
  })

  const csvContent = [
    headers.map(csvEscape).join(','),
    ...rows.map((row) => row.map(csvEscape).join(',')),
  ].join('\r\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const stamp = new Date().toISOString().slice(0, 10)
  link.href = url
  link.download = `barangay-matiao-reports-${stamp}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
