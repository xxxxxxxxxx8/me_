import { notFound } from 'next/navigation';

/** Sends every unknown address to the 404 page inside the normal site frame. */
export default function Missing() {
  notFound();
}
