import { SearchDialog } from '@/components/search-dialog';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader, type NavItem } from '@/components/site-header';
import { getSettings, listProjects, listPublished } from '@/lib/data';
import { REPO_KEYS, REPOS } from '@/lib/repos';
import '../prose.css';
import './site.css';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, posts, projects] = await Promise.all([getSettings(), listPublished(), listProjects()]);
  // A section shows up in the menu once it has something in it.
  const nav: NavItem[] = [
    { href: '/writeups', label: 'Write-ups' },
    // Training lives inside the CTF page.
    ...REPO_KEYS.filter((r) => r !== 'training' && posts.some((p) => p.repo === r)).map((r) => ({ href: `/${r}`, label: REPOS[r].nav })),
    ...(projects.length ? [{ href: '/projects', label: 'Projects' }] : []),
    { href: '/about', label: 'About' },
    { href: '/contact', label: 'Contact' },
  ];
  return (
    <>
      <a className="skip" href="#main">Skip to the content</a>
      <SiteHeader handle={settings.handle} nav={nav} />
      <main id="main" tabIndex={-1}>{children}</main>
      <SiteFooter settings={settings} nav={nav} />
      <SearchDialog />
    </>
  );
}
