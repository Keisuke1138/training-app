import { useEffect, useRef, useState } from 'react'
import type { MuscleKey } from '../../domain/muscles'
import type { PoseKey } from '../../domain/types'

type Highlight = { primary: MuscleKey[]; secondary: MuscleKey[] }
type Trainer = {
  draw(key: PoseKey, t: number, highlight?: Highlight, view?: 'front' | 'back'): void
  resize(): void
  dispose(): void
}

export default function TrainerStage({ poseKey, poseT, highlight, view }: {
  poseKey: PoseKey
  poseT: number
  highlight?: Highlight
  view?: 'front' | 'back'
}) {
  const container = useRef<HTMLDivElement>(null)
  const trainer = useRef<Trainer | null>(null)
  const latest = useRef({ poseKey, poseT, highlight, view })
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  useEffect(() => {
    latest.current = { poseKey, poseT, highlight, view }
  }, [poseKey, poseT, highlight, view])

  useEffect(() => {
    let cancelled = false
    let frame = 0
    const element = container.current!
    const resize = () => trainer.current?.resize()
    window.addEventListener('resize', resize)
    void import('../../trainer/rig').then(({ createTrainer }) =>
      createTrainer({ container: element, modelUrl: import.meta.env.BASE_URL + 'models/trainer.glb' }),
    ).then((instance) => {
      if (cancelled) {
        instance.dispose()
        return
      }
      trainer.current = instance
      const tick = () => {
        if (!document.hidden) {
          const current = latest.current
          instance.draw(current.poseKey, current.poseT, current.highlight, current.view)
        }
        frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
      setStatus('ready')
    }).catch(() => {
      if (!cancelled) setStatus('error')
    })
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      trainer.current?.dispose()
      trainer.current = null
    }
  }, [])

  return (
    <div
      ref={container}
      className="relative aspect-[10/9] overflow-hidden rounded-xl"
      style={{ background: 'radial-gradient(120% 90% at 50% 100%, #334155 0%, #1e293b 60%)' }}
    >
      {status !== 'ready' && (
        <p className="absolute inset-0 flex items-center justify-center text-white">
          {status === 'loading' ? 'トレーナーを準備中…' : 'お手本を表示できません'}
        </p>
      )}
    </div>
  )
}
