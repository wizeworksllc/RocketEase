import Link from "next/link";
import { buttonClasses } from "@wizeworks/silicaui-react/server";

/** Inside a workspace: a missing post and another workspace's post look the same (no existence leak). */
export default function WorkspaceNotFound() {
  return (
    <div className="mx-auto w-full max-w-360 px-6 py-12 lg:px-8">
      <h1 className="app-title">We can&rsquo;t find that</h1>
      <p className="mt-2 max-w-140 text-base text-secondary">It may have been deleted, or the link belongs to a workspace you are not part of.</p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/" className={buttonClasses({ color: "primary" })}>Go to Home</Link>
      </div>
    </div>
  );
}
