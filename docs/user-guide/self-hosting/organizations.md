# Running Several Organizations

A VibeXP instance starts with one organization, **Default organization**. Since v0.25.0, an [instance admin](instance-admin.md) can create more organizations on the same instance so separate departments, clients or groups share one deployment while staying isolated from one another.

Each organization has its own members, shared teams, private workspaces, settings, email and AI providers, audit log, API keys and connected tools. Everything below is managed in **Admin Portal → Organizations** and **Admin Portal → Accounts**.

## Create an organization and its first owner

Open **Admin Portal → Organizations** and choose **Create organization**:

1. Enter a **Name** and a **Slug** (derived from the name and editable before creation). **The slug cannot be changed later.**
2. Enter the **Owner email** of the organization's first owner.
3. Choose **Create organization**.

Creating the organization also creates an owner invitation for that address and emails it when an [instance email provider](instance-email.md) is configured. The dialog shows the one-time invitation link so you can hand it over yourself if email is not configured or delivery fails; the organization stays created either way.

- A slug already in use is refused (`409`).
- An address the instance's [access allowlist](authentication.md#restricting-who-can-sign-in-optional) does not admit is refused (`400`), and nothing is created.
- Accepting an owner invitation raises the person's role to **Owner** (never lowers an existing role) and creates their private workspace in the new organization.

In the API: `POST /api/v1/admin/organizations`.

## Rename and appoint owners

From the menu on an organization's row in **Admin Portal → Organizations**:

- **Rename** changes the organization's display name (`PATCH /api/v1/admin/organizations/{organization_id}`). Its slug never changes.
- **Appoint owner** (`POST /api/v1/admin/organizations/{organization_id}/owners`) takes an email address:
  - If the address belongs to an active member of the organization, they become an **Owner** at once. You can optionally tick **Demote current owners to admins** to move the existing owners to **Admin** in the same step.
  - Otherwise, the server sends an owner invitation (replacing any pending one for that address) and shows the one-time invitation link. **Demote current owners to admins** is only available when promoting an active member, so an organization always has an owner.

Pending and expired owner invitations appear on the organization's row in **Admin Portal → Organizations** (email and expiry, never the token). Inside the organization, only an owner can revoke an owner invitation, and nobody there can resend it.

## Suspend, reactivate and delete

The **Default organization** cannot be suspended or deleted. Every other organization follows a two-step lifecycle so nothing is lost by accident.

### Suspend and reactivate

Choose **Suspend** on an active organization (`POST /api/v1/admin/organizations/{organization_id}/suspend`). Everything about the organization closes at once, as if the caller were not a member:

| Surface | While suspended |
| --- | --- |
| Browser sessions on team and organization routes | Refused (`403` / `404`); `GET /api/v1/teams` leaves its teams out |
| API keys, OAuth and MCP tokens bound to it | Refused with `403` (not `401`, so MCP clients keep their grant and work again after reactivation) |
| OAuth consent page | Organization is not offered |
| Activities and notifications from it | Hidden; instant notifications and digests are suppressed |
| A person's own API keys | Still listed and revocable in account settings |
| Pending invitations (including at sign-up) | Treated as unknown; usable again after reactivation if not expired |
| Public prompt share links | Treated as unknown |
| GitHub App webhooks | Still accepted so installation status stays accurate after reactivation |

Members who still belong to another active organization land in that one automatically. Someone whose only organization is suspended sees a page explaining that the organization is suspended.

Choose **Reactivate** (`POST /api/v1/admin/organizations/{organization_id}/reactivate`) to reopen a suspended organization. If a deletion is scheduled, cancel the deletion first.

### Schedule deletion and the 30-day hold

Choose **Schedule deletion** on a **suspended** organization (`POST /api/v1/admin/organizations/{organization_id}/deletion`). The organization is marked for deletion **30 days** ahead, with the purge date shown under **Status**.

Until that date passes, you can choose **Cancel deletion** (`DELETE /api/v1/admin/organizations/{organization_id}/deletion`). Once the 30 days pass, a daily job purges the organization permanently:

- Stored attachment files are removed first, then each team and its content, then the organization's own audit log and the organization record itself.
- **User accounts stay.** People who belong to other organizations continue working there; someone who belonged only to the purged organization keeps their account with no organization.
- The instance-level audit event keeps the organization's name, slug and counts.

## Move a team to another organization

An instance admin can move a shared team — with all its projects, prompts, blueprints, memories, artifacts, feeds, comments and attachments — from one active organization to another. Private workspaces cannot be moved.

Open **Move team** in **Admin Portal → Organizations**:

1. Pick the active **Source organization** and **Destination organization**, and enter the **Team ID** (UUID). Optionally provide a new **Slug** (if the slug is taken in the destination) or a **New owner user ID** (when the current owner is not in the destination).
2. Run **Preview move (dry run)**. The server executes the move in a rolled-back transaction and returns the exact impact report: members staying and losing access, owner change, search and embedding impact, team override policy differences, custom statuses and artifact types, and how many members need new API keys or MCP connections.
3. Review the report and confirm the move.

What happens when the team moves:

| Area | Result |
| --- | --- |
| **Members** | Active members of the destination organization stay with their team role. Others lose access to the team and their prompt share links stop working. Content and comments they wrote stay in the team. |
| **Owner** | If the team's owner is active in the destination, they remain owner. Otherwise the named `owner_user_id`, or the longest-standing team admin who stays, becomes owner. The owner must be a member of the team who stays, so an instance admin cannot make themselves owner to read content. |
| **Custom statuses & artifact types** | Copied to the team if the team uses them and the destination lacks the slug; if the destination has the slug, its name applies. |
| **Team settings** | Kept. The dry-run report lists any group the destination does not allow teams to override. |
| **AI summaries & search** | A model provider belonging to the old organization is dropped. If the destination uses the same embedding model, search has no gap; if it uses another model, the team uses keyword search while re-embedding runs; if the destination has no embedding provider, keyword search applies. A team with its own embedding provider keeps it. |
| **Pending invitations** | Pending invitations to the old organization no longer assign the moved team. |
| **API keys & MCP connections** | Stay bound to the old organization and stop reaching the moved team; members create new keys or reconnect in the destination. |
| **GitHub App** | Resolved through the destination organization, so the destination's GitHub App must have access to the team's repositories. |
| **Audit & activities** | Older activities and audit events remain in the old organization. Both organizations' audit logs record the move without naming the other organization; the instance audit log names both. |

A move is refused (`409`) for a private workspace, the same organization, a suspended organization on either side, a taken slug in the destination, a team with no active member in the destination, or an owner who cannot take ownership.

In the API: `POST /api/v1/admin/organizations/{organization_id}/teams/{team_id}/move` (with `"dry_run": true` first).

## Sign-up behaviour with more than one organization

With **one** organization, the instance's [registration mode](password-sign-in.md#registration-mode) (**Open** or **Invitation only**) decides who gets a new account, and every new account joins the default organization.

As soon as the instance has **two or more organizations**:

- **Every new account needs a pending invitation** to a verified email address, regardless of whether the registration mode is set to **Open** or **Invitation only**. Nobody is placed in an organization automatically.
- **Root admins stay exempt** from needing an invitation. Their new account joins no organization either, but they can open the admin portal without one. Since v0.25.0 a root admin who signs in becomes an owner of the default organization only while it is the only one.
- **Accepting an invitation link** creates the account and its private workspace in the inviting organization. If joining fails, the account is not kept.
- **First sign-in through a provider** (when the verified address has a pending invitation) creates the account in no organization and opens the pending-invitations page so the person accepts into the inviting organization.
- **Accounts created by an instance admin** (`POST /api/v1/admin/users`) start in no organization, and naming teams in that request is refused.

## What the instance admin can and cannot see

To keep organizations isolated from one another and from the operator, the instance admin portal is limited to **organization lifecycle**, **instance-wide settings**, **the instance audit log** and **account-level actions**:

| Visible to an instance admin | Not visible to an instance admin |
| --- | --- |
| Organization names, slugs, status, owners, pending/expired owner invitations (without tokens) and aggregate counts (members, shared teams, projects, resources, storage bytes) | Member directories, team names, project names, or any prompt, blueprint, memory, artifact, feed or comment |
| Exact account lookup by email (**Admin Portal → Accounts**, `POST /api/v1/admin/users/lookup`), returning the account, its status and sign-in methods, and the names of the organizations it is an active member of | Browsing or exporting instance-wide lists of users, teams or projects |
| Instance-wide audit events (sign-ins, account changes, organization lifecycle, team moves, instance settings) | Organization and team audit logs (visible only to each organization's owners and admins) |
| Per-organization affected member counts in the [access allowlist](authentication.md#restricting-who-can-sign-in-optional) preview when 2+ organizations exist | Individual member email addresses in the allowlist preview when 2+ organizations exist |

:::note[Moving a team shows its members]
A [team move](#move-a-team-to-another-organization), the dry run included, is the one exception: its report names the team, and lists the names and email addresses of its members. The instance admin needs the team's ID for it, which the organization provides. The report never shows the team's content.
:::

An instance admin who is also a member of an organization sees there what their role in that organization allows.

Two safeguards apply to account-level actions an instance admin takes:

- **Sign-in links (setup and reset links):** every link issued by an instance admin writes an audit event into **every active organization** the account belongs to, as well as the instance audit log. If the organization lookup fails, no link is issued.
- **Deleting an account:** shared teams owned by the account are handed over to the longest-standing active owner (or admin) of each team's organization. The delete is refused only if nobody can take them, or if the person is the only owner of an organization. Then nothing changes. Otherwise each of the user's private workspaces is **frozen for 30 days** so the organization's owners or admins can transfer it to a shared team before the daily purge deletes it.

## Related

- [Instance Admin Portal](instance-admin.md): root admins, granted admins and instance settings
- [Organization members & roles](../organization-members-and-roles.md): day-to-day organization management and belonging to several organizations
- [Upgrading to v0.25.0](upgrading.md#running-several-organizations-on-one-instance-v0250): behaviour and API changes for this release
