import { Badge } from "@wizeworks/silicaui-react";
import { statusOf } from "@/components/post-detail/status";
import type { PostGroup } from "@/lib/posts/groups";

const ICON: Record<PostGroup, React.ReactNode> = {
  drafts: <path d="M11 2.5 13.5 5 6 12.5H3.5V10z" />,
  review: <><circle cx="8" cy="8" r="5.5" /><path d="M8 5.5v3M8 10.5v.2" /></>,
  scheduled: <><circle cx="8" cy="8" r="5.5" /><path d="M8 5v3l2 1.5" /></>,
  published: <path d="m3.5 8.5 3 3 6-7" />,
  failed: <><path d="M8 2.5 14 13H2z" /><path d="M8 6.5v3M8 11.3v.2" /></>,
};

/** Status is an icon AND a label, never colour alone. */
export function PostStatusChip({ status, group, sentToDrafts, size }: { status: string; group: PostGroup; sentToDrafts?: boolean; size?: "sm" }) {
  const st = sentToDrafts ? { label: "Sent to drafts", color: "info" as const } : statusOf(status);
  return (
    <Badge size={size} variant="soft" color={st.color} className="gap-1.5 whitespace-nowrap">
      <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">{ICON[group]}</svg>
      {st.label}
    </Badge>
  );
}
