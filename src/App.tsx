import { HashRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ScrollToTop } from './components/ScrollToTop';
import { HomePage } from './pages/HomePage';
import { MembersPage } from './pages/MembersPage';
import { MemberDetailPage } from './pages/MemberDetailPage';
import { ProductPage } from './pages/ProductPage';
import { ActivitiesPage } from './pages/ActivitiesPage';
import { ContractPage } from './pages/ContractPage';
import { NotFoundPage } from './pages/NotFoundPage';

export function App() {
  return (
    <ThemeProvider>
      <HashRouter>
        <ScrollToTop />
        <div className="min-h-svh flex flex-col bg-[var(--bg)] text-[var(--ink)]">
          <Navbar />
          <div className="flex-1 min-w-0">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/thanh-vien" element={<MembersPage />} />
              <Route path="/thanh-vien/:id" element={<MemberDetailPage />} />
              <Route path="/san-pham" element={<ProductPage />} />
              <Route path="/hoat-dong" element={<ActivitiesPage />} />
              <Route path="/hop-dong" element={<ContractPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </div>
          <Footer />
        </div>
      </HashRouter>
    </ThemeProvider>
  );
}

export default App;
