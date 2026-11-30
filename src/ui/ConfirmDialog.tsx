import Button from './Button'

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel
}: {
  open: boolean
  title: string
  message: string
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}) {
  if (!open) return null
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
    <div role="dialog" aria-modal="true" aria-label={title}
      className="w-full max-w-sm space-y-4 rounded-xl bg-slate-800 p-5">
      <h2>
        {title}
      </h2>
      <p>
        {message}
      </p>
      <div className="flex gap-2">
        <Button variant="danger" onClick={onConfirm}>
          {confirmLabel}
        </Button>
        <Button variant="secondary" onClick={onCancel}>キャンセル</Button>
      </div>
    </div>
  </div>
}
