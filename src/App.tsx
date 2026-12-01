import { Navigate, NavLink, Route, Routes } from 'react-router'
import ComingSoonPage from './pages/ComingSoonPage'
import ExtractPage from './pages/ExtractPage'
import MarketEventPage from './pages/MarketEventPage'
import OversoldPage from './pages/OversoldPage'
import PerformancePage from './pages/PerformancePage'

/** 메뉴 목록. 화면을 추가하면 여기와 Routes 에 함께 등록한다. */
const MENUS = [
  { path: '/extract', label: '오늘의 추출 종목' },
  { path: '/oversold', label: '과매도 누적 수급' },
  { path: '/performance', label: '성과 집계' },
  { path: '/market-events', label: '증시일정' },
]

export default function App() {
  return (
    <div className="layout">
      <header className="header">
        <h1>수급 과매도 종목</h1>
        <nav>
          {MENUS.map((menu) => (
            <NavLink key={menu.path} to={menu.path}>
              {menu.label}
            </NavLink>
          ))}
        </nav>
      </header>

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

      <footer className="footer">투자 권유가 아니라 조건 검색 결과입니다.</footer>
    </div>
  )
}
