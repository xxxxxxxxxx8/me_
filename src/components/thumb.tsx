/** A small version of a picture for lists and cards. It repeats what the title says, so screen readers skip it. */
export function Thumb({ src, className }: { src: string; className: string }) {
  const at = (width: number) => (src.startsWith('/shots/') ? `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75` : src);
  return (
    <picture className={className}>
      <img src={at(640)} srcSet={`${at(640)} 1x, ${at(1080)} 2x`} alt="" loading="lazy" decoding="async" />
    </picture>
  );
}
