import { useChair } from '../product/chair/store'
import styles from './Intro.module.css'

export function Intro() {
  const intro = useChair((s) => s.intro)
  const enterConfigurator = useChair((s) => s.enterConfigurator)
  if (intro === 'off') return null

  const enter = () => {
    enterConfigurator()
    requestAnimationFrame(() => document.getElementById('editor-title')?.focus({ preventScroll: true }))
  }

  return (
    <div className={styles.intro} data-leaving={intro === 'leaving' || undefined} aria-hidden={intro === 'leaving' || undefined}>
      <h2 className={styles.title}>
        Lounge
        <br />
        Chair
      </h2>
      <p className={styles.lede}>버튼 터프팅 벨벳과 가는 원목 다리. 원단, 프레임, 금속 마감을 직접 골라 보세요.</p>
      <button type="button" className={styles.enter} onClick={enter} disabled={intro === 'leaving'}>
        구성해 보기
        <span aria-hidden="true">→</span>
      </button>
    </div>
  )
}
