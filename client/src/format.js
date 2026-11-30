const dateFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
})

const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

const moneyFormatter = new Intl.NumberFormat(undefined, {
  style: 'currency',
  currency: 'KES',
  maximumFractionDigits: 2,
})

export function formatDate(value) {
  if (!value) return '—'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'

  return dateFormatter.format(date)
}

export function formatDateTime(value) {
  if (!value) return '—'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'

  return dateTimeFormatter.format(date)
}

export function formatMoney(value) {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return moneyFormatter.format(0)

  return moneyFormatter.format(amount)
}

export function statusLabel(status) {
  if (!status) return 'Unknown'

  return status
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}
