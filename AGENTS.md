<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- All app data goes through hooks in src/lib/store.ts so swapping browser storage for the cloud database touches one module.
- Shared shell/nav lives in src/components/AppShell.tsx, rendered from __root.
- AI calls run only in server functions (src/lib/*.functions.ts) via @lovable.dev/ai-gateway; keys never reach the browser.
- The 3D Cozy Room (src/components/Room3D.tsx) is lazy-loaded behind ClientOnly so three.js never runs during SSR.
- Chat threads are stored in the browser via store.ts; the Study Buddy server fn returns structured JSON (reply, sessions, tasks, notes) that the client applies.
- The whole app except /auth and /reset-password is gated in AppShell by the signed-in user; signed-out visitors are redirected to /auth.
