import { useState } from 'react'
import { Link } from 'react-router-dom'
import { buildAdvice, buildConsultText } from '../../domain/coach'
import Button from '../../ui/Button'
import SectionHeading from '../../ui/SectionHeading'
import AdviceList from './AdviceList'
import { useCoachInput } from './useCoachInput'

export default function CoachPage() {
  const input = useCoachInput()
  const [copyStatus, setCopyStatus] = useState<'success' | 'error' | null>(null)
  const advice = input ? buildAdvice(input) : []
  const text = input ? buildConsultText(input) : ''
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopyStatus('success')
    } catch {
      setCopyStatus('error')
    }
  }
  return <div className="space-y-4">
    <h1 className="text-xl font-bold">コーチ</h1>
    {input && <>
      <section aria-label="助言" className="space-y-2 rounded-xl bg-slate-800 p-4">
        <SectionHeading>助言</SectionHeading>
        {advice.length ? <AdviceList advice={advice} /> : <p>いまは特にありません。この調子で続けましょう</p>}
      </section>
      <section aria-label="AI に相談する" className="space-y-2 rounded-xl bg-slate-800 p-4">
        <SectionHeading>AI に相談する</SectionHeading>
        <p>記録と目標をまとめた文章をコピーします。お使いの AI チャットに貼り付けて相談してください。</p>
        <Button onClick={() => void copy()}>相談文をコピー</Button>
        {copyStatus === 'success' && <p role="status">コピーしました</p>}
        {copyStatus === 'error' && <p role="alert">コピーできませんでした。下の文章を長押ししてコピーしてください</p>}
        <textarea aria-label="相談文" readOnly rows={12} className="block w-full rounded bg-slate-700 p-2 text-sm"
          value={text} />
      </section>
      <Link to="/" className="inline-flex min-h-11 items-center text-emerald-400">ホームへ戻る</Link>
    </>}
  </div>
}
