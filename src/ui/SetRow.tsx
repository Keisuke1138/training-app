import Button from './Button'

export default function SetRow({
  number, value, onEdit, onDelete
}: {
  number: number
  value: string
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2">
        <span className="text-sm text-slate-400">{number}</span>
        <span className="font-medium">{value}</span>
      </div>
      <div className="flex shrink-0 gap-2">
        <Button variant="secondary" className="px-3 text-sm" onClick={onEdit}>編集</Button>
        <Button
          variant="secondary"
          className="border-rose-500 bg-transparent px-3 text-sm text-rose-400"
          onClick={onDelete}
        >
          削除
        </Button>
      </div>
    </div>
  )
}
