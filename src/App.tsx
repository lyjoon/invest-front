import { Navigate, NavLink, Route, Routes } from 'react-router'
import ComingSoonPage from './pages/ComingSoonPage'
import ExtractPage from './pages/ExtractPage'
import MarketEventPage from './pages/MarketEventPage'
import OversoldPage from './pages/OversoldPage'
import PerformancePage from './pages/PerformancePage'

type Menu = { path: string; label: string }
type MenuGroup = { group: string; items: Menu[] }

/**
 * 메뉴 트리 (사이드바). 화면을 추가하면 여기와 Routes 에 함께 등록한다.
 * 그룹은 화면에 보이는 묶음일 뿐이고, URL 에는 넣지 않는다.
 */
const MENU_GROUPS: MenuGroup[] = [
  {
    group: '종목 발굴',
    items: [
      { path: '/extract', label: '오늘의 추출 종목' },
      { path: '/oversold', label: '과매도 누적 수급' },
    ],
  },
  {
    group: '성과 검증',
    items: [{ path: '/performance', label: '성과 집계' }],
  },
  {
    group: '시장 일정',
    items: [{ path: '/market-events', label: '증시일정' }],
  },
]

export default function App() {
  return (
    <div className="layout">
      <aside className="sidebar">
        <h1>수급 과매도 종목</h1>
        <nav>
          {MENU_GROUPS.map((menuGroup) => (
            <section key={menuGroup.group} className="menu-group">
              <h3>{menuGroup.group}</h3>
              {menuGroup.items.map((menu) => (
                <NavLink key={menu.path} to={menu.path}>
                  {menu.label}
                </NavLink>
              ))}
            </section>
          ))}
        </nav>
      </aside>

      <main>
        <Routes>
          <Route path="/" element={<Navigate to="/extract" replace />} />
          <Route path="/extract" element={<ExtractPage />} />
          <Route path="/oversold" element={<OversoldPage />} />
          <Route path="/performance" element={<PerformancePage />} />
          <Route path="/market-events" element={<MarketEventPage />} />
          <Route path="*" element={<ComingSoonPage title="없는 화면" />} />
        </Routes>
      </main>
    </div>
  )
}
