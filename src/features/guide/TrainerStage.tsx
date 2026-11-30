import { useEffect, useRef, useState } from 'react'
import type { PoseKey } from '../../domain/types'

type Trainer = { draw(key: PoseKey, t: number): void; resize(): void; dispose(): void }

export default function TrainerStage({ poseKey, poseT }: { poseKey: PoseKey; poseT: number }) {
  const container = useRef<HTMLDivElement>(null)
  const trainer = useRef<Trainer | null>(null)
  const latest = useRef({ poseKey, poseT })
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  useEffect(() => {
    latest.current = { poseKey, poseT }
    trainer.current?.draw(poseKey, poseT)
  }, [poseKey, poseT])

  useEffect(() => {
    let cancelled = false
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
      instance.draw(latest.current.poseKey, latest.current.poseT)
      setStatus('ready')
    }).catch(() => {
      if (!cancelled) setStatus('error')
    })
    return () => {
      cancelled = true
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
