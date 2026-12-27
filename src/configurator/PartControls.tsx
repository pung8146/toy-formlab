import { useRef } from 'react'
import { OPTIONS, PART_IDS, PART_LABELS, PRESETS, type PartId } from '../product/chair/catalog'
import type { ChairConfig } from '../product/chair/config'
import { useChair } from '../product/chair/store'
import { Icon } from './Icon'
import styles from './PartControls.module.css'

const optionsOf = (part: PartId) => Object.entries(OPTIONS[part]) as [string, { label: string }][]
const images = import.meta.env.BASE_URL + 'assets/chair/'

export function describeConfig({ fabric, frame, hardware }: ChairConfig) {
  return [OPTIONS.fabric[fabric].label, OPTIONS.frame[frame].label, OPTIONS.hardware[hardware].label].join(' · ')
}

type Props = { onInfo: () => void; recommend: boolean; onToggle: () => void }

export function PartControls({ onInfo, recommend, onToggle }: Props) {
  const config = useChair((s) => s.config)
  const part = useChair((s) => s.selectedPart)
  const { selectPart, setOption, applyConfig } = useChair.getState()
  const materials = useRef<HTMLDivElement>(null)

  return (
    <div className={styles.editor} data-recommend={recommend}>
      <div className={styles.title}>
        <h2 id="editor-title" tabIndex={-1}>Lounge Chair</h2>
        <button aria-label="제품 정보" onClick={onInfo}><Icon name="info" /></button>
        <button onClick={onToggle}>
          <Icon name={recommend ? 'edit' : 'grid'} />{recommend ? '소재 편집' : '추천 조합'}
        </button>
      </div>
      <section className={styles.presets} aria-label="추천 조합">
        <h3>추천 조합</h3>
        <div className={styles.grid}>
          {PRESETS.map(({ id, config: preset }) => (
            <button key={id} className={styles.tile} aria-label={describeConfig(preset)}
              aria-pressed={PART_IDS.every((key) => preset[key] === config[key])}
              onClick={() => applyConfig(preset)}>
              <span className={styles.image}>
                <img src={images + 'chair-' + id + '.webp'} loading="lazy" alt="" />
              </span>
              {OPTIONS.fabric[preset.fabric].label} · {OPTIONS.frame[preset.frame].label}
            </button>
          ))}
        </div>
      </section>
      <div className={styles.materials} ref={materials}>
        <fieldset aria-label="부품" className={styles.parts}>
          {PART_IDS.map((id) => (
            <label key={id}>
              <input type="radio" name="part" checked={part === id} onChange={() => {
                selectPart(id)
                requestAnimationFrame(() => materials.current?.scrollIntoView({ block: 'nearest' }))
              }} />
              <span>{PART_LABELS[id]}</span>
            </label>
          ))}
        </fieldset>
        <fieldset aria-label={PART_LABELS[part] + ' 마감'} className={styles.grid}>
          {optionsOf(part).map(([id, option]) => (
            <label key={id} className={styles.tile}>
              <input type="radio" name="option" checked={config[part] === id} onChange={() => setOption(part, id)} />
              <span className={styles.image}>
                <img src={images + id + '.webp'} alt="" />
                {config[part] === id && <Icon name="check" />}
              </span>
              {option.label}
            </label>
          ))}
        </fieldset>
      </div>
    </div>
  )
}
