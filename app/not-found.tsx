import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <h1 className="display text-3xl">That page is not here</h1>
      <Link href="/" className="mt-6 inline-block text-teal underline">
        Back home
      </Link>
    </div>
  );
}
