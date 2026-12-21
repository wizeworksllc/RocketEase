"use client";

import { Button } from "@wizeworks/silicaui-react";
import { useActionFeedback } from "@/lib/use-action-feedback";

/** Settings → API keys: the hosted MCP address, and the one command most agents need. */
export function ConnectAgent({ mcpUrl }: { mcpUrl: string }) {
  const { toast } = useActionFeedback();
  const command = `claude mcp add --transport http rocketease ${mcpUrl} --header "Authorization: Bearer rke_…"`;
  const copy = async (value: string, what: string) => {
    await navigator.clipboard.writeText(value);
    toast.add({ title: `${what} copied.`, type: "success" });
  };

  return (
    <section aria-labelledby="mcp-h">
      <h3 id="mcp-h" className="text-base font-semibold">Connect an agent</h3>
      <p className="mt-1 text-sm leading-relaxed text-secondary">
        Point any MCP client at this address and send a key from above as a Bearer token. One key is one workspace.
      </p>
      <div className="mt-3 flex items-center gap-2">
        <span className="truncate font-mono text-xs">{mcpUrl}</span>
        <Button size="sm" variant="outline" color="neutral" onClick={() => copy(mcpUrl, "Address")}>Copy</Button>
      </div>
      <p className="mt-3 text-sm">Claude Code:</p>
      <div className="mt-1 flex items-start gap-2">
        <code className="block min-w-0 flex-1 break-all rounded-field bg-base-200 p-2 font-mono text-xs">{command}</code>
        <Button size="sm" variant="outline" color="neutral" onClick={() => copy(command, "Command")}>Copy</Button>
      </div>
    </section>
  );
}
