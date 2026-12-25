import { notFound } from "next/navigation";

/** Gives unknown addresses the localized 404 inside the normal layout. */
export default function Unknown() {
  notFound();
}
