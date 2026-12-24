import Link from 'next/link';
export default function PanelNotFound() {
  return <><div className="head"><h1>Not here any more</h1></div><p>It was deleted, or the address is wrong. <Link href="/admin/posts">See all write-ups</Link></p></>;
}
