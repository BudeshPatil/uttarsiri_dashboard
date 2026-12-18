import React, { useState, useEffect, useMemo } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import './components/Layout/scrollbar.css';
import SignUp from './components/auth/SignUp';
import SignIn from './components/auth/SignIn';
import ProtectedRoute from './components/auth/ProtectedRoute';
import ProfileSettings from './components/ProfileSettings';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { BrandingProvider } from './contexts/BrandingContext';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import BrandLogo from './components/BrandLogo';
import { ALL_NAV_ITEMS, NAV_GROUPS, findNavItemByPath } from './constants/navigation';

import DashboardPage from './pages/Dashboard';
import AnalyticsPage from './pages/Analytics';
import OrdersPage from './pages/Orders';
import CustomersPage from './pages/Customers';
import CartsPage from './pages/Carts';
import WishlistsPage from './pages/Wishlists';
import CouponsPage from './pages/Coupons';
import CategoriesPage from './pages/Categories';
import SubcategoriesPage from './pages/Subcategories';
import ProductsPage from './pages/Products';
import ProductFormPage from './pages/ProductForm';
import BulkImportPage from './pages/BulkImport';
import InventoryPage from './pages/Inventory';
import TranslationsPage from './pages/Translations';
import UsersPage from './pages/Users';
import RolesPage from './pages/Roles';
import PermissionsPage from './pages/Permissions';
import SettingsPage from './pages/Settings';
import ConfigurationsPage from './pages/Configurations';
import SeoPage from './pages/SEO';
import CmsPage from './pages/CMS';
import BlogsPage from './pages/Blogs';
import ServicesPage from './pages/Services';
import ProjectsPage from './pages/Projects';
import ProjectCategoriesPage from './pages/ProjectCategories';
import FaqsPage from './pages/Faqs';
import TestimonialsPage from './pages/Testimonials';
import GalleryPage from './pages/Gallery';
import BannersPage from './pages/Banners';
import UploadsPage from './pages/Uploads';
import ContactsPage from './pages/Contacts';
import NewsletterPage from './pages/Newsletter';
import AuditLogsPage from './pages/AuditLogs';

import {
  Menu,
  User,
  ChevronLeft,
  ChevronRight,
  Home,
  X,
  Moon,
  Sun,
  LogOut,
} from 'lucide-react';

const PAGE_MAP = {
  dashboard: DashboardPage,
  analytics: AnalyticsPage,
  orders: OrdersPage,
  customers: CustomersPage,
  carts: CartsPage,
  wishlists: WishlistsPage,
  coupons: CouponsPage,
  categories: CategoriesPage,
  subcategories: SubcategoriesPage,
  inventory: InventoryPage,
  translations: TranslationsPage,
  users: UsersPage,
  roles: RolesPage,
  permissions: PermissionsPage,
  settings: SettingsPage,
  configurations: ConfigurationsPage,
  seo: SeoPage,
  cms: CmsPage,
  banners: BannersPage,
  services: ServicesPage,
  projects: ProjectsPage,
  'project-categories': ProjectCategoriesPage,
  blogs: BlogsPage,
  testimonials: TestimonialsPage,
  faqs: FaqsPage,
  gallery: GalleryPage,
  uploads: UploadsPage,
  contacts: ContactsPage,
  newsletter: NewsletterPage,
  'audit-logs': AuditLogsPage,
};

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, signOut } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? 'hidden' : 'unset';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [mobileMenuOpen]);

  const isProductForm = location.pathname === '/products/new'
    || /^\/products\/[^/]+\/edit$/.test(location.pathname);
  const isProductImport = location.pathname === '/products/import';

  useEffect(() => {
    const path = location.pathname;

    if (path === '/') {
      setActiveTab('dashboard');
      navigate('/dashboard', { replace: true });
      return;
    }

    const matched = findNavItemByPath(path);
    if (matched) setActiveTab(matched.id);
  }, [location.pathname, navigate]);

  const currentItem = useMemo(() => {
    if (isProductImport) return { breadcrumb: ['Catalogue', 'Products', 'Bulk Import'] };
    if (isProductForm) {
      return {
        breadcrumb: ['Catalogue', 'Products', location.pathname.endsWith('/edit') ? 'Edit' : 'Add'],
      };
    }
    return ALL_NAV_ITEMS.find((item) => item.id === activeTab);
  }, [activeTab, isProductForm, isProductImport, location.pathname]);

  const isExpanded = !sidebarCollapsed || mobileMenuOpen;

  const handleTabChange = (tabId) => {
    const item = ALL_NAV_ITEMS.find((nav) => nav.id === tabId);
    setActiveTab(tabId);
    setShowProfile(false);
    setMobileMenuOpen(false);
    if (item?.path) navigate(item.path);
  };

  const handleSignOut = () => {
    signOut();
    navigate('/signin');
  };

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) setMobileMenuOpen(false);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const ActivePage = PAGE_MAP[activeTab];

  return (
    <div className="min-h-screen bg-surface text-foreground transition-colors duration-300">
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 left-0 h-full z-50 flex flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-xl transition-all duration-300 ease-in-out ${
          isExpanded ? 'w-64' : 'w-[72px]'
        } ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className={`relative flex items-center border-b border-sidebar-border p-3 ${isExpanded ? 'justify-between gap-2' : 'justify-center flex-col gap-2'}`}>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0e782c] via-[#f5f10a] to-[#0e782c]" />
          {isExpanded ? (
            <div className="flex items-center gap-3 min-w-0 pt-1">
              <div className="w-10 h-10 flex-shrink-0 rounded-xl ring-2 ring-[#0e782c]/15 overflow-hidden bg-white">
                <BrandLogo variant="favicon" alt="Uttar Siri Logo" className="w-full h-full" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-sm font-semibold truncate text-[#0e782c] dark:text-[#7dcb8f]">
                  Uttar Siri
                </h2>
                <p className="text-[11px] text-sidebar-muted">Ecommerce Admin</p>
              </div>
            </div>
          ) : (
            <div className="w-10 h-10 rounded-xl ring-2 ring-[#0e782c]/15 overflow-hidden bg-white">
              <BrandLogo variant="favicon" alt="Uttar Siri Logo" className="w-full h-full" />
            </div>
          )}

          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            className="hidden lg:flex p-1.5 rounded-lg text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-foreground transition-colors"
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>

          {isExpanded && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-sidebar-muted hover:bg-sidebar-hover"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <nav className="p-2 space-y-4 flex-1 overflow-y-auto">
          {NAV_GROUPS.map((group) => (
            <div key={group.id} className="space-y-0.5">
              {isExpanded && (
                <p className="px-3 pt-1 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-muted">
                  {group.label}
                </p>
              )}
              {!isExpanded && <div className="mx-auto my-1 h-px w-6 bg-sidebar-border" />}
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;

                return (
                  <div key={item.id} className="relative group">
                    <button
                      type="button"
                      onClick={() => handleTabChange(item.id)}
                      className={`w-full flex items-center rounded-xl font-medium transition-all duration-200 text-left ${
                        isExpanded ? 'px-3 py-2.5 gap-3' : 'px-0 py-2.5 justify-center'
                      } ${
                        isActive
                          ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-md shadow-[#0e782c]/15'
                          : 'text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-foreground'
                      }`}
                      title={!isExpanded ? item.name : undefined}
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          isActive ? 'bg-white/20' : 'bg-transparent'
                        }`}
                      >
                        <Icon className="w-[18px] h-[18px]" />
                      </div>
                      {isExpanded && <span className="text-sm truncate">{item.name}</span>}
                      {isExpanded && isActive && (
                        <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#f5f10a]" />
                      )}
                    </button>

                    {!isExpanded && (
                      <div className="pointer-events-none absolute left-full top-1/2 z-50 ml-2 -translate-y-1/2 whitespace-nowrap rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                        {item.name}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="mt-auto p-3 border-t border-sidebar-border space-y-2">
          {isExpanded ? (
            <div className="rounded-xl border border-sidebar-border bg-gradient-to-br from-[#0e782c]/8 via-transparent to-[#f5f10a]/15 p-3">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0e782c] to-[#0c6a27] flex items-center justify-center shadow-sm">
                  <User className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{user?.name || 'User'}</p>
                  <p className="text-[11px] text-sidebar-muted truncate">{user?.email || 'user@example.com'}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full flex items-center justify-center gap-2 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 py-2 px-3 text-sm font-medium hover:bg-red-100 dark:hover:bg-red-950/70 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0e782c] to-[#0c6a27] flex items-center justify-center">
                <User className="w-4 h-4 text-white" />
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="w-8 h-8 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/40 text-red-600 flex items-center justify-center"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      <div
        className={`flex flex-col min-h-screen transition-all duration-300 ease-out ${
          sidebarCollapsed ? 'lg:ml-[72px]' : 'lg:ml-64'
        }`}
      >
        <header className="sticky top-0 z-30 border-b border-border bg-header/90 backdrop-blur-xl">
          <div className="px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="lg:hidden p-2 rounded-lg text-muted-foreground hover:bg-muted transition-colors"
                >
                  <Menu className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => setSidebarCollapsed((prev) => !prev)}
                  className="hidden lg:flex p-2 rounded-lg text-muted-foreground hover:bg-muted transition-colors"
                  title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                >
                  {sidebarCollapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
                </button>

                <nav className="hidden sm:flex items-center gap-2 text-sm">
                  <Home className="w-4 h-4 text-muted-foreground" />
                  {currentItem?.breadcrumb?.map((crumb, index) => (
                    <React.Fragment key={`${crumb}-${index}`}>
                      <span className="text-muted-foreground/60">/</span>
                      <span
                        className={
                          index === currentItem.breadcrumb.length - 1
                            ? 'text-foreground font-semibold'
                            : 'text-muted-foreground'
                        }
                      >
                        {crumb}
                      </span>
                    </React.Fragment>
                  ))}
                </nav>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="p-2 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                  title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                >
                  {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setShowProfile(true)}
                  className="w-9 h-9 rounded-full bg-gradient-to-br from-[#0e782c] to-[#0c6a27] flex items-center justify-center hover:opacity-90 transition-opacity shadow-sm"
                >
                  <User className="w-4 h-4 text-white" />
                </button>
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1">
          {showProfile ? (
            <ProfileSettings onBack={() => setShowProfile(false)} />
          ) : activeTab === 'products' ? (
            <>
              {!isProductForm && !isProductImport && <ProductsPage />}
              {isProductForm && <ProductFormPage />}
              {isProductImport && <BulkImportPage />}
            </>
          ) : ActivePage ? (
            <ActivePage />
          ) : (
            <DashboardPage />
          )}
        </div>
      </div>
    </div>
  );
}

const ROUTER_BASENAME = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrandingProvider>
          <Router basename={ROUTER_BASENAME}>
            <Routes>
              <Route path="/signup" element={<SignUp />} />
              <Route path="/signin" element={<SignIn />} />
              <Route
                path="/*"
                element={
                  <ProtectedRoute>
                    <AppContent />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </Router>
        </BrandingProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
