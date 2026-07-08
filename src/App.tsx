import { useEffect, useMemo, useRef, useState } from 'react'
import type { Combo, Keymap } from './schema/combo.schema'
import { comboDurationMs } from './schema/combo.schema'
import { loadComboFromUrl } from './data/comboLoader'
import { getOrCreateKeymap } from './data/keymapStore'
import { importComboFile, exportCombo } from './data/comboFile'
import { ensureInputOffsetPersisted } from './audio/inputOffset'
import { usePlaybackEngine } from './audio/usePlaybackEngine'
import { KeyboardCanvas } from './render/KeyboardCanvas'
import { NoteFallCanvas } from './render/NoteFallCanvas'
import './App.css'

// import.meta.env.BASE_URL (not a hardcoded leading "/") so this resolves correctly when the
// app is deployed under a subpath, e.g. GitHub Pages project sites at /<repo>/.
const SAMPLE_COMBO_URL = `${import.meta.env.BASE_URL}combos/maplestory/blaster/sample-combo.json`
const SPEED_OPTIONS = [0.25, 0.5, 0.75, 1]

export default function App() {
  const [combo, setCombo] = useState<Combo | null>(null)
  const [keymap, setKeymap] = useState<Keymap | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [pressedKeys, setPressedKeys] = useState<ReadonlySet<string>>(new Set())
  const [pendingLoopStart, setPendingLoopStart] = useState<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    ensureInputOffsetPersisted()
  }, [])

  useEffect(() => {
    loadComboFromUrl(SAMPLE_COMBO_URL)
      .then((loaded) => {
        setCombo(loaded)
        setKeymap(getOrCreateKeymap(loaded.meta.game))
      })
      .catch((err: unknown) => setLoadError(err instanceof Error ? err.message : String(err)))
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (['Tab', 'Space', 'AltLeft', 'AltRight', 'ContextMenu'].includes(e.code) || e.code.startsWith('Arrow')) {
        e.preventDefault()
      }
      setPressedKeys((prev) => new Set(prev).add(e.code))
    }
    const onKeyUp = (e: KeyboardEvent) => {
      setPressedKeys((prev) => {
        const next = new Set(prev)
        next.delete(e.code)
        return next
      })
    }
    const onBlur = () => setPressedKeys(new Set())
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [])

  const cueTimes = useMemo(() => (combo ? [...new Set(combo.notes.map((n) => n.start_ms))] : []), [combo])
  const durationMs = useMemo(() => (combo ? comboDurationMs(combo) : 0), [combo])
  const engine = usePlaybackEngine(cueTimes, durationMs, combo?.loop ?? false)

  const boundKeys = useMemo(() => {
    if (!keymap) return new Set<string>()
    return new Set(
      Object.values(keymap.bindings)
        .filter((b) => b.type === 'key')
        .map((b) => b.code),
    )
  }, [keymap])

  const handleImport = async (file: File) => {
    const result = await importComboFile(file)
    if (result.ok) {
      setCombo(result.combo)
      setKeymap(getOrCreateKeymap(result.combo.meta.game))
      setLoadError(null)
      engine.pause()
      engine.seek(0)
      setPendingLoopStart(null)
      engine.setLoop(null)
    } else {
      setLoadError(result.errors.join('\n'))
    }
  }

  const handleLoopClick = () => {
    if (engine.loop) {
      engine.setLoop(null)
      setPendingLoopStart(null)
      return
    }
    if (pendingLoopStart === null) {
      setPendingLoopStart(engine.nowMs)
      return
    }
    const startMs = Math.min(pendingLoopStart, engine.nowMs)
    const endMs = Math.max(pendingLoopStart, engine.nowMs)
    if (endMs - startMs > 10) engine.setLoop({ startMs, endMs })
    setPendingLoopStart(null)
  }

  if (loadError) {
    return (
      <div className="app-error">
        <p>콤보를 불러오지 못했습니다.</p>
        <pre>{loadError}</pre>
      </div>
    )
  }

  if (!combo || !keymap) {
    return <div className="app-loading">불러오는 중…</div>
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>{combo.meta.name}</h1>
        <span className="app-header-sub">
          {combo.meta.job} · {combo.meta.game_patch ?? '패치 정보 없음'}
        </span>
      </header>

      <div className="controls">
        <button className="primary" onClick={() => (engine.playing ? engine.pause() : engine.play())}>
          {engine.playing ? '일시정지' : '재생'}
        </button>
        <label className="field">
          속도
          <select value={engine.speed} onChange={(e) => engine.setSpeed(Number(e.target.value))}>
            {SPEED_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}x
              </option>
            ))}
          </select>
        </label>
        <button className={engine.loop || pendingLoopStart !== null ? 'on' : ''} onClick={handleLoopClick}>
          {engine.loop ? '루프 해제' : pendingLoopStart !== null ? '구간 B 지점 찍기' : '구간 A 지점 찍기'}
        </button>
        <button onClick={() => engine.seek(0)}>처음으로</button>
        <div className="spacer" />
        <button onClick={() => exportCombo(combo)}>콤보 내보내기</button>
        <button onClick={() => fileInputRef.current?.click()}>콤보 불러오기</button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void handleImport(file)
            e.target.value = ''
          }}
        />
      </div>

      <div className="stage">
        <div className="stage-notes">
          <NoteFallCanvas combo={combo} keymap={keymap} nowMs={engine.nowMs} />
        </div>
        <div className="stage-keyboard">
          <KeyboardCanvas boundKeys={boundKeys} pressedKeys={pressedKeys} />
        </div>
      </div>
    </div>
  )
}
