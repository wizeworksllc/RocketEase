import Link from "next/link";
import { buttonClasses } from "@wizeworks/silicaui-react/server";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-140 flex-col justify-center px-6 py-12">
      <h1 className="app-title">We can&rsquo;t find that page</h1>
      <p className="mt-2 text-base text-secondary">The address may be mistyped, or the page has moved.</p>
      <Link href="/" className={`${buttonClasses({ color: "primary" })} mt-6 self-start`}>Go to RocketEase</Link>
    </main>
  );
}
