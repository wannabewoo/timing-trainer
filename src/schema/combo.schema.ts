/**
 * 콤보 타이밍 트레이너 — 데이터 스키마 v1.0 (확정)
 * 계획서 4장 기준. 이 파일이 스키마의 단일 진실 공급원(SSOT)입니다.
 *
 * 설계 원칙
 *  - 콤보는 스킬 기준 저장, 키 매핑은 keymap으로 분리 (키 세팅이 달라도 콤보 공유 가능)
 *  - hold_ms: 0 = 탭, 양수 = 홀드
 *  - 동시 입력 = 같은 start_ms
 *  - 방향키 조합은 방향 입력을 스킬처럼 등록해 처리
 *  - 3단계 녹화 프로그램은 keymap 역변환으로 동일 포맷 출력
 */

export const SCHEMA_VERSION = "1.0";

/* ========================= combo.json ========================= */

export interface ComboMeta {
  game: string;          // 예: "maplestory"
  job: string;           // 예: "blaster"
  name: string;          // 예: "매그팬 캔슬"
  author?: string;
  created_at?: string;   // ISO 날짜
  game_patch?: string;   // 예: "1.2.400" — 화면에 "X패치 기준" 표시용
  verified_at?: string;  // 마지막 검증일
}

export interface SkillDef {
  id: string;            // 콤보 내 유일. keymap.bindings의 키와 일치
  name: string;          // 표시 이름
}

export interface Note {
  skill: string;         // SkillDef.id 참조
  start_ms: number;      // 콤보 시작 기준 입력 시각. 0 이상
  hold_ms: number;       // 0 = 탭, 양수 = 홀드 길이
}

export interface Combo {
  schema_version: string;
  meta: ComboMeta;
  skills: SkillDef[];
  notes: Note[];         // start_ms 오름차순 (normalize가 보장)
  loop: boolean;
}

/* ========================= keymap.json (로컬 저장) ========================= */

export type MouseButton = "left" | "right" | "middle";

export type KeyBinding =
  | { type: "key"; code: string }        // KeyboardEvent.code (예: "ShiftLeft")
  | { type: "mouse"; button: MouseButton };

export interface Keymap {
  game: string;
  bindings: Record<string, KeyBinding>;  // 키 = SkillDef.id
}

/* ========================= 검증 & 정규화 ========================= */

export type ValidationResult =
  | { ok: true; combo: Combo; warnings: string[] }
  | { ok: false; errors: string[] };

const isStr = (v: unknown): v is string => typeof v === "string" && v.length > 0;
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/**
 * 외부 JSON(파일 입출력, 에디터, 3단계 녹화기 출력)을 안전하게 Combo로 변환.
 * 실패 사유는 사용자에게 그대로 보여줄 수 있는 한국어 메시지.
 */
export function validateCombo(data: unknown): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const d = data as Partial<Combo>;

  if (typeof data !== "object" || data === null) {
    return { ok: false, errors: ["JSON 최상위가 객체가 아닙니다."] };
  }

  // schema_version: 메이저 불일치 = 거부, 마이너 상위 = 경고 후 시도
  if (!isStr(d.schema_version)) {
    errors.push("schema_version 필드가 없습니다.");
  } else {
    const [major] = d.schema_version.split(".");
    const [curMajor, curMinor] = SCHEMA_VERSION.split(".");
    if (major !== curMajor) {
      errors.push(
        `지원하지 않는 스키마 버전입니다 (파일: ${d.schema_version}, 지원: ${curMajor}.x).`
      );
    } else if (d.schema_version !== SCHEMA_VERSION) {
      const minor = d.schema_version.split(".")[1] ?? "0";
      if (Number(minor) > Number(curMinor)) {
        warnings.push(
          `파일 스키마(${d.schema_version})가 앱 지원 버전(${SCHEMA_VERSION})보다 최신입니다. 일부 필드가 무시될 수 있습니다.`
        );
      }
    }
  }

  // meta
  if (typeof d.meta !== "object" || d.meta === null) {
    errors.push("meta 객체가 없습니다.");
  } else {
    for (const f of ["game", "job", "name"] as const) {
      if (!isStr(d.meta[f])) errors.push(`meta.${f} 가 비어 있습니다.`);
    }
    if (!isStr(d.meta.game_patch)) warnings.push("meta.game_patch가 없어 '패치 기준' 표시를 할 수 없습니다.");
  }

  // skills
  const skillIds = new Set<string>();
  if (!Array.isArray(d.skills) || d.skills.length === 0) {
    errors.push("skills 배열이 비어 있습니다.");
  } else {
    d.skills.forEach((s, i) => {
      if (!isStr(s?.id)) errors.push(`skills[${i}].id 가 비어 있습니다.`);
      else if (skillIds.has(s.id)) errors.push(`skills[${i}].id "${s.id}" 가 중복입니다.`);
      else skillIds.add(s.id);
      if (!isStr(s?.name)) errors.push(`skills[${i}].name 이 비어 있습니다.`);
    });
  }

  // notes
  if (!Array.isArray(d.notes) || d.notes.length === 0) {
    errors.push("notes 배열이 비어 있습니다.");
  } else {
    d.notes.forEach((n, i) => {
      if (!isStr(n?.skill)) errors.push(`notes[${i}].skill 이 비어 있습니다.`);
      else if (!skillIds.has(n.skill)) errors.push(`notes[${i}].skill "${n.skill}" 이 skills에 정의되어 있지 않습니다.`);
      if (!isNum(n?.start_ms) || n.start_ms < 0) errors.push(`notes[${i}].start_ms 는 0 이상의 숫자여야 합니다.`);
      if (!isNum(n?.hold_ms) || n.hold_ms < 0) errors.push(`notes[${i}].hold_ms 는 0 이상의 숫자여야 합니다.`);
    });
  }

  if (typeof d.loop !== "boolean") warnings.push("loop 필드가 없어 false로 처리합니다.");

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, combo: normalizeCombo(d as Combo), warnings };
}

/** notes를 start_ms 오름차순 정렬, loop 기본값 적용. 렌더러/판정기는 정렬을 전제한다. */
export function normalizeCombo(combo: Combo): Combo {
  return {
    ...combo,
    loop: combo.loop ?? false,
    notes: [...combo.notes].sort((a, b) => a.start_ms - b.start_ms || a.skill.localeCompare(b.skill)),
  };
}

/** 콤보가 요구하는 스킬 중 keymap에 바인딩이 없는 id 목록 (키 설정 화면 유도용) */
export function findUnboundSkills(combo: Combo, keymap: Keymap): string[] {
  return combo.skills.filter((s) => !(s.id in keymap.bindings)).map((s) => s.id);
}

/** 콤보 전체 길이(ms) = 마지막 노트의 start + hold */
export function comboDurationMs(combo: Combo): number {
  return combo.notes.reduce((max, n) => Math.max(max, n.start_ms + n.hold_ms), 0);
}
