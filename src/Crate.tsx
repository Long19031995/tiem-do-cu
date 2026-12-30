import type { ReactNode } from 'react'

/** Ngăn tủ sơn men xanh, tay nắm đồng. Món đang cần ló ra từ miệng ngăn, nên không phải đóng thêm khung nào quanh hình. */
export const CratePaints = () => <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}><defs>
  <linearGradient id="men" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#43a89c" /><stop offset=".55" stopColor="#2c8a81" /><stop offset="1" stopColor="#1d6a65" /></linearGradient>
  <linearGradient id="mep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8adccb" /><stop offset=".35" stopColor="#52b8aa" /><stop offset="1" stopColor="#2f8f85" /></linearGradient>
  <linearGradient id="long" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a5552" /><stop offset="1" stopColor="#0c2f30" /></linearGradient>
  <linearGradient id="dong" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe9a6" /><stop offset=".5" stopColor="#f6c655" /><stop offset="1" stopColor="#d99a2b" /></linearGradient>
</defs></svg>

export const Crate = ({ icon, children, tab }: { icon?: ReactNode; children: ReactNode; tab?: ReactNode }) => <>
  <svg className="back" viewBox="0 0 120 14" preserveAspectRatio="none" aria-hidden="true"><path d="M13 1.500H107L118 13H2Z" fill="url(#long)" stroke="#0f3f3f" strokeWidth="2" strokeLinejoin="round" /></svg>
  {icon && <div className="peek">{icon}</div>}
  <div className="front">
    <svg viewBox="0 0 120 62" preserveAspectRatio="none" aria-hidden="true">
      <path d="M8 11H112L106.500 53Q105.500 60 98 60H22Q14.500 60 13.500 53Z" fill="url(#men)" stroke="#0f3f3f" strokeWidth="2.200" strokeLinejoin="round" />
      <path d="M10.500 14H109.500L108.800 20H11.300Z" fill="#0c3a3a" opacity=".3" />
      <path d="M14 24L17 52Q17.600 56 22 56.500" fill="none" stroke="#a5ecdc" strokeWidth="1.800" strokeLinecap="round" opacity=".55" />
      <rect x="1.300" y="1.300" width="117.400" height="13" rx="5.500" fill="url(#mep)" stroke="#0f3f3f" strokeWidth="2.200" /><path d="M7 4.600H113" stroke="#d6fff3" strokeWidth="1.700" strokeLinecap="round" opacity=".75" />
    </svg>
    <div className="face">{children}</div>
    {tab}
  </div>
</>
