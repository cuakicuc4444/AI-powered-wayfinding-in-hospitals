import { ArrowUp, CornerUpLeft, CornerUpRight, MapPin, Undo2 } from 'lucide-react'
import type { Guide } from '../lib/progress'

export function GuideIcon({ icon, floor }: { icon: Guide['icon']; floor?: number }) {
  const props = { size: '100%', strokeWidth: 2.75, 'aria-hidden': true } as const
  // Thang: con số phải bấm quan trọng hơn hình cái thang.
  if (icon === 'lift' || icon === 'stairs') return <span className="floor-button">{floor}</span>
  if (icon === 'arrive') return <MapPin {...props} />
  if (icon === 'left') return <CornerUpLeft {...props} />
  if (icon === 'right') return <CornerUpRight {...props} />
  if (icon === 'back') return <Undo2 {...props} />
  return <ArrowUp {...props} />
}
