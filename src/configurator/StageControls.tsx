import { useRef, useState } from 'react'
import { Icon } from './Icon'
import { useChair, type CameraCommand, type CameraPresetId } from '../product/chair/store'
import styles from './StageControls.module.css'

const VIEW_BUTTONS: { id: CameraPresetId; label: string }[] = [
  { id: 'default', label: '기본 시점' },
  { id: 'front', label: '정면' },
  { id: 'side', label: '측면' },
  { id: 'top', label: '상단' },
]

const DEGREE = Math.PI / 180

const STEP_BUTTONS: { label: string; text: string; command: CameraCommand }[] = [
  { label: '왼쪽으로 회전', text: '←', command: { type: 'rotate', delta: -15 * DEGREE } },
  { label: '오른쪽으로 회전', text: '→', command: { type: 'rotate', delta: 15 * DEGREE } },
  { label: '위로 기울이기', text: '↑', command: { type: 'tilt', delta: -10 * DEGREE } },
  { label: '아래로 기울이기', text: '↓', command: { type: 'tilt', delta: 10 * DEGREE } },
  { label: '확대', text: '+', command: { type: 'zoom', factor: 0.9 } },
  { label: '축소', text: '−', command: { type: 'zoom', factor: 1.1 } },
]

export function StageControls() {
  const viewerReady = useChair((s) => s.viewerReady)
  const intro = useChair((s) => s.intro)
  const sendCamera = useChair((s) => s.sendCamera)
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  if (!viewerReady || intro !== 'off') return null

  const views = VIEW_BUTTONS.map(({ id, label }) => (
    <button key={id} aria-label={label} onClick={() => sendCamera({ type: 'preset', id })}>
      {id === 'default' ? '기본' : label}
    </button>
  ))
  const steps = STEP_BUTTONS.map(({ label, text, command }) => (
    <button key={label} aria-label={label} title={label} onClick={() => sendCamera(command)}>
      {command.type === 'zoom' ? <Icon name={command.factor > 1 ? 'minus' : 'plus'} /> : text}
    </button>
  ))

  return (
    <div className={styles.bar} role="group" aria-label="시점">
      <div className={styles.views}>{views}</div>
      <div className={styles.zoom}>{steps.slice(4)}</div>
      <div className={styles.menu}
        onMouseDown={e => { if (e.target instanceof HTMLButtonElement) e.target.focus() }}
        onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}
        onKeyDown={e => {
          if (e.key === 'Escape') {
            setOpen(false)
            trigger.current?.focus()
          }
        }}>
        <button ref={trigger} aria-expanded={open} aria-controls="angles" onClick={() => setOpen(!open)}>
          <Icon name="view" />시점 조절
        </button>
        <div className={styles.angles} hidden={!open} id="angles">
          <div className={styles.mobile}>{views.slice(1)}</div>
          <div className={styles.mobile}>{steps.slice(4)}</div>
          <div>{steps.slice(0, 4)}</div>
        </div>
      </div>
      <button className={styles.reset} aria-label="기본 시점"
        onClick={() => sendCamera({ type: 'preset', id: 'default' })}>
        <Icon name="reset" />
      </button>
    </div>
  )
}
