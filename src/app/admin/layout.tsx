import type { Metadata } from 'next';
import '../prose.css';
import './admin.css';

export const metadata: Metadata = { title: { default: 'Dashboard', template: '%s, dashboard' }, robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="admin">{children}</div>;
}
