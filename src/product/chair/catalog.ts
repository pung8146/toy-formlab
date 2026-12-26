import type { ChairConfig } from './config'

export const PRODUCT_ID = 'chair-01'

export const PART_IDS = ['fabric', 'frame', 'hardware'] as const
export type PartId = (typeof PART_IDS)[number]

export const PART_LABELS: Record<PartId, string> = { fabric: '원단', frame: '프레임', hardware: '금속' }

// `color` and `sheen` are sRGB values applied as glTF factors over the model's neutral textures.
export const OPTIONS = {
  fabric: {
    peacock: { label: '피콕', color: '#00565a', sheen: '#1d9295' },
    mango: { label: '망고', color: '#f23400', sheen: '#ff9b59' },
    sage: { label: '세이지', color: '#4f6b4b', sheen: '#7fa07a' },
    ink: { label: '잉크', color: '#121c38', sheen: '#34466f' },
    oat: { label: '오트밀', color: '#a89878', sheen: '#d2c4a8' },
    plum: { label: '플럼', color: '#45172e', sheen: '#7a3b5c' },
  },
  frame: {
    ebony: { label: '에보니', color: '#514e4c' },
    walnut: { label: '월넛', color: '#81582f' },
    oak: { label: '오크', color: '#c09a63' },
  },
  hardware: {
    nickel: { label: '니켈', color: '#918c84', metalness: 1, roughness: 0.3 },
    brass: { label: '브라스', color: '#c9a25e', metalness: 1, roughness: 0.32 },
    black: { label: '블랙', color: '#2a2a2a', metalness: 0.6, roughness: 0.45 },
  },
} as const

export type OptionId<P extends PartId> = keyof (typeof OPTIONS)[P] & string

export const DEFAULT_CONFIG: ChairConfig = { product: PRODUCT_ID, fabric: 'peacock', frame: 'ebony', hardware: 'nickel' }

export const PRESETS: { id: string; config: ChairConfig }[] = [
  { id: 'peacock', config: DEFAULT_CONFIG },
  { id: 'mango', config: { product: PRODUCT_ID, fabric: 'mango', frame: 'walnut', hardware: 'nickel' } },
  { id: 'oat', config: { product: PRODUCT_ID, fabric: 'oat', frame: 'oak', hardware: 'brass' } },
]
