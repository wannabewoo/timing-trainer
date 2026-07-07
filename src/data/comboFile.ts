import { validateCombo, type Combo, type ValidationResult } from '../schema/combo.schema'

export async function importComboFile(file: File): Promise<ValidationResult> {
  const text = await file.text()
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, errors: ['JSON 파싱에 실패했습니다.'] }
  }
  return validateCombo(data)
}

export function exportCombo(combo: Combo): void {
  const blob = new Blob([JSON.stringify(combo, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${combo.meta.name || 'combo'}.json`
  a.click()
  URL.revokeObjectURL(url)
}
