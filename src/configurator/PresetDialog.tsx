import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useChair } from '../product/chair/store'
import { describeConfig } from './PartControls'
import { MAX_PRESETS } from '../product/chair/storage'
import styles from './PresetDialog.module.css'

export function PresetDialog() {
  const open = useChair((s) => s.presetDialogOpen)
  const saved = useChair((s) => s.saved)
  const storageStatus = useChair((s) => s.storageStatus)
  const { setPresetDialogOpen, savePreset, deletePreset, loadPreset } = useChair.getState()
  const dialog = useRef<HTMLDialogElement>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const blocked = storageStatus === 'blocked'
  const corrupt = storageStatus === 'corrupt'

  useEffect(() => {
    const element = dialog.current!
    if (open && !element.open) element.showModal()
    if (!open && element.open) element.close()
  }, [open])

  const onClose = () => {
    setPresetDialogOpen(false)
    setMessage('')
    setError('')
    setConfirmingId(null)
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    const failure = savePreset(name)
    setError(failure ?? '')
    setMessage(failure ? '' : `${name} 구성을 저장했습니다`)
    if (!failure) setName('')
  }

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="preset-title" onClose={onClose}>
      <h2 id="preset-title">저장 목록</h2>
      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <label htmlFor="preset-name">이름</label>
        <div className={styles.row}>
          <input
            id="preset-name"
            className={styles.input}
            value={name}
            disabled={corrupt || blocked}
            aria-describedby="preset-error"
            onChange={(event) => setName(event.target.value)}
          />
          <button type="submit" className={styles.primary} disabled={corrupt || blocked}>
            저장
          </button>
        </div>
        <p id="preset-error" className={styles.error} role="alert">
          {blocked ? '브라우저 저장소가 차단됐습니다. 링크 복사로 구성을 보관하세요.'
            : corrupt ? '저장된 데이터를 읽을 수 없어 저장을 껐습니다. 링크 복사로 구성을 보관하세요.' : error}
        </p>
        <p role="status">{message}</p>
      </form>
      {!blocked && !corrupt && saved.length === 0 && <p>저장한 구성이 없습니다. 이름을 입력해 현재 구성을 저장하세요.</p>}
      {saved.length === MAX_PRESETS && <p>10개를 모두 저장했습니다. 항목을 지우거나 링크를 복사하세요.</p>}

      {saved.length > 0 && (
        <ul className={styles.list}>
          {saved.map((preset) => (
            <li key={preset.id} className={styles.item}>
              <span className={styles.name}>{preset.name}<small>{describeConfig(preset.config)}</small></span>
              {confirmingId === preset.id ? (
                <span className={styles.actions}>
                  <span>이 항목을 삭제할까요?</span>
                  <button
                    type="button"
                    className={styles.button}
                    onClick={() => {
                      setMessage('')
                        setError(deletePreset(preset.id) ?? '')
                      setConfirmingId(null)
                    }}
                  >
                    삭제 확인
                  </button>
                  <button type="button" className={styles.button} onClick={() => setConfirmingId(null)}>
                    취소
                  </button>
                </span>
              ) : (
                <span className={styles.actions}>
                  <button type="button" className={styles.button} aria-label={`${preset.name} 불러오기`} onClick={() => loadPreset(preset)}>
                    불러오기
                  </button>
                  <button type="button" className={styles.button} aria-label={`${preset.name} 삭제`} disabled={corrupt || blocked} onClick={() => setConfirmingId(preset.id)}>
                    삭제
                  </button>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      <p className={styles.note}>이 브라우저에만 저장됩니다.</p>
      <button type="button" className={styles.button} onClick={() => setPresetDialogOpen(false)}>
        닫기
      </button>
    </dialog>
  )
}
