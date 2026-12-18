import {
  LayoutDashboard,
  BarChart3,
  ShoppingBag,
  Users,
  ShoppingCart,
  Heart,
  Tags,
  FolderTree,
  Package,
  Warehouse,
  Languages,
  TicketPercent,
  Image,
  Briefcase,
  Star,
  HelpCircle,
  GalleryThumbnails,
  BookOpen,
  Mail,
  Shield,
  KeyRound,
  Settings,
  SlidersHorizontal,
  Search,
  FileText,
  Upload,
  Newspaper,
} from 'lucide-react';

/**
 * Ecommerce-first sidebar groups for the Uttar Siri admin.
 * Keep CMS modules, but tuck them under Content / System.
 */
export const NAV_GROUPS = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard, breadcrumb: ['Overview', 'Dashboard'], path: '/dashboard' },
      { id: 'analytics', name: 'Analytics', icon: BarChart3, breadcrumb: ['Overview', 'Analytics'], path: '/analytics' },
    ],
  },
  {
    id: 'commerce',
    label: 'Commerce',
    items: [
      { id: 'orders', name: 'Orders', icon: ShoppingBag, breadcrumb: ['Commerce', 'Orders'], path: '/orders' },
      { id: 'customers', name: 'Customers', icon: Users, breadcrumb: ['Commerce', 'Customers'], path: '/customers' },
      { id: 'carts', name: 'Carts', icon: ShoppingCart, breadcrumb: ['Commerce', 'Carts'], path: '/carts' },
      { id: 'wishlists', name: 'Wishlists', icon: Heart, breadcrumb: ['Commerce', 'Wishlists'], path: '/wishlists' },
      { id: 'coupons', name: 'Coupons', icon: TicketPercent, breadcrumb: ['Commerce', 'Coupons'], path: '/coupons' },
    ],
  },
  {
    id: 'catalogue',
    label: 'Catalogue',
    items: [
      { id: 'categories', name: 'Categories', icon: Tags, breadcrumb: ['Catalogue', 'Categories'], path: '/categories' },
      { id: 'subcategories', name: 'Subcategories', icon: FolderTree, breadcrumb: ['Catalogue', 'Subcategories'], path: '/subcategories' },
      { id: 'products', name: 'Products', icon: Package, breadcrumb: ['Catalogue', 'Products'], path: '/products' },
      { id: 'inventory', name: 'Inventory', icon: Warehouse, breadcrumb: ['Catalogue', 'Inventory'], path: '/inventory' },
      { id: 'translations', name: 'Translations', icon: Languages, breadcrumb: ['Catalogue', 'Translations'], path: '/translations' },
    ],
  },
  {
    id: 'content',
    label: 'Content',
    items: [
      { id: 'banners', name: 'Home Banners', icon: Image, breadcrumb: ['Content', 'Home Banners'], path: '/banners' },
      { id: 'services', name: 'Services', icon: Briefcase, breadcrumb: ['Content', 'Services'], path: '/services' },
      { id: 'testimonials', name: 'Testimonials', icon: Star, breadcrumb: ['Content', 'Testimonials'], path: '/testimonials' },
      { id: 'faqs', name: 'FAQs', icon: HelpCircle, breadcrumb: ['Content', 'FAQs'], path: '/faqs' },
      { id: 'gallery', name: 'Gallery', icon: GalleryThumbnails, breadcrumb: ['Content', 'Gallery'], path: '/gallery' },
      { id: 'blogs', name: 'Blogs', icon: BookOpen, breadcrumb: ['Content', 'Blogs'], path: '/blogs' },
      { id: 'contacts', name: 'Contacts', icon: Mail, breadcrumb: ['Content', 'Contacts'], path: '/contacts' },
    ],
  },
  {
    id: 'system',
    label: 'System',
    items: [
      { id: 'users', name: 'Users', icon: Users, breadcrumb: ['System', 'Users'], path: '/users' },
      { id: 'roles', name: 'Roles', icon: Shield, breadcrumb: ['System', 'Roles'], path: '/roles' },
      { id: 'permissions', name: 'Permissions', icon: KeyRound, breadcrumb: ['System', 'Permissions'], path: '/permissions' },
      { id: 'settings', name: 'Settings', icon: Settings, breadcrumb: ['System', 'Settings'], path: '/settings' },
      { id: 'configurations', name: 'Configurations', icon: SlidersHorizontal, breadcrumb: ['System', 'Configurations'], path: '/configurations' },
      { id: 'seo', name: 'SEO', icon: Search, breadcrumb: ['System', 'SEO'], path: '/seo' },
      { id: 'cms', name: 'CMS Pages', icon: FileText, breadcrumb: ['System', 'CMS'], path: '/cms' },
      { id: 'uploads', name: 'Uploads', icon: Upload, breadcrumb: ['System', 'Uploads'], path: '/uploads' },
      { id: 'newsletter', name: 'Newsletter', icon: Newspaper, breadcrumb: ['System', 'Newsletter'], path: '/newsletter' },
    ],
  },
];

export const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.items);

export function findNavItemByPath(pathname) {
  if (pathname.startsWith('/products')) {
    return ALL_NAV_ITEMS.find((item) => item.id === 'products') || null;
  }
  return ALL_NAV_ITEMS.find((item) => item.path === pathname) || null;
}
