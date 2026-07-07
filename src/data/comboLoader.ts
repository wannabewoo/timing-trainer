import { validateCombo, type Combo } from '../schema/combo.schema'

export async function loadComboFromUrl(url: string): Promise<Combo> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`콤보 파일을 불러오지 못했습니다: ${url} (HTTP ${res.status})`)
  const data: unknown = await res.json()
  const result = validateCombo(data)
  if (!result.ok) throw new Error(result.errors.join('\n'))
  return result.combo
}
