import { useRef, useState } from 'react'
import { Icon } from './configurator/Icon'
import { Intro } from './configurator/Intro'
import { PartControls } from './configurator/PartControls'
import { PresetDialog } from './configurator/PresetDialog'
import { ShareActions } from './configurator/ShareActions'
import { StageControls } from './configurator/StageControls'
import { useChair } from './product/chair/store'
import { ViewerBoundary } from './viewer/ViewerBoundary'
import styles from './App.module.css'

export function App() {
  const [expanded, setExpanded] = useState(false)
  const [recommend, setRecommend] = useState(false)
  const info = useRef<HTMLDialogElement>(null)
  const setPresetDialogOpen = useChair((s) => s.setPresetDialogOpen)
  const intro = useChair((s) => s.intro)

  return (
    <div className={styles.app} data-intro={intro === 'off' ? undefined : intro}>
      <header className={styles.header}>
        <h1>FormLab</h1>
        <button className={styles.info} onClick={() => info.current?.showModal()}>
          <Icon name="info" />제품 정보
        </button>
        <button onClick={() => setPresetDialogOpen(true)}>
          <Icon name="bookmark" />저장 목록
        </button>
      </header>
      <main className={styles.main} data-expanded={expanded}>
        <section className={styles.stage} aria-label="제품 무대">
          <div className={styles.canvas} data-stage-view>
            <ViewerBoundary />
          </div>
          <Intro />
          <StageControls />
          <button className={styles.expand} aria-controls="editor" aria-expanded={!expanded}
            onClick={() => {
              setExpanded(!expanded)
              setRecommend(false)
            }}>
            <Icon name={expanded ? 'edit' : 'expand'} />{expanded ? '소재 편집' : '크게 보기'}
          </button>
        </section>
        <aside id="editor" className={styles.panel} aria-label="구성 편집" inert={intro === 'on'}>
          <PartControls recommend={recommend} onToggle={() => setRecommend(!recommend)} onInfo={() => info.current?.showModal()} />
          <ShareActions />
        </aside>
      </main>
      <dialog ref={info} aria-labelledby="product-title">
        <h2 id="product-title">제품 정보</h2>
        <p>Lounge Chair</p>
        <p>3D 모델 SheenChair · Wayfair · CC0</p>
        <button onClick={() => info.current?.close()}>닫기</button>
      </dialog>
      <PresetDialog />
    </div>
  )
}
