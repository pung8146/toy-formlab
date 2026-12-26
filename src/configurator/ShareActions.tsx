import { useRef, useState } from 'react'
import { DEFAULT_CONFIG } from '../product/chair/catalog'
import { shareLink, useChair } from '../product/chair/store'
import { describeConfig } from './PartControls'
import { Icon } from './Icon'
import styles from './ShareActions.module.css'

export function ShareActions() {
  const { setPresetDialogOpen, setNotice, applyConfig } = useChair.getState()
  const config = useChair(s => s.config)
  const notice = useChair(s => s.notice)
  const reset = useRef<HTMLDialogElement>(null)
  const [manualLink, setManualLink] = useState('')

  const copyLink = async () => {
    const link = shareLink(config)
    try {
      await navigator.clipboard.writeText(link)
      setManualLink('')
      if (config === useChair.getState().config) setNotice('링크를 복사했습니다')
    } catch {
      if (config !== useChair.getState().config) return
      setManualLink(link)
      setNotice('아래 주소를 직접 복사하세요')
    }
  }

  return (
    <footer className={styles.actions}>
      <div className={styles.row}>
        <p aria-live="polite" data-testid="summary">{describeConfig(config)}</p>
        <button className={styles.quiet} onClick={() => reset.current?.showModal()}>
          <Icon name="reset" />구성 초기화
        </button>
      </div>
      <p className={styles.notice} role="status">{notice}</p>
      {notice && manualLink === shareLink(config) && (
        <input aria-label="공유 링크" readOnly value={manualLink} onFocus={e => e.target.select()} />
      )}
      <div className={styles.buttons}>
        <button className={styles.primary} onClick={() => setPresetDialogOpen(true)}>
          <Icon name="bookmark" />구성 저장
        </button>
        <button onClick={copyLink}><Icon name="link" />링크 복사</button>
      </div>
      <dialog ref={reset} aria-labelledby="reset-title">
        <h2 id="reset-title">기본 구성으로 되돌릴까요?</h2>
        <p>저장 목록은 유지됩니다.</p>
        <div className={styles.buttons}>
          <button onClick={() => reset.current?.close()}>취소</button>
          <button className={styles.primary} onClick={() => {
            applyConfig(DEFAULT_CONFIG, '기본 구성으로 되돌렸습니다')
            reset.current?.close()
          }}>초기화 확인</button>
        </div>
      </dialog>
    </footer>
  )
}
