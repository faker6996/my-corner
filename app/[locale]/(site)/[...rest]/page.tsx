import { notFound } from "next/navigation";

// Unknown paths inside a locale render the localized not-found page with the site chrome.
export default function CatchAll() {
  notFound();
}
