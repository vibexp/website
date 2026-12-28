# Organization members & roles

An **organization** is the level above teams. People work in the organizations they are a member of, and each organization owns its teams, settings, audit log and credentials. Since v0.22.0 the web app has an **Organization** area, where owners and admins invite people, create and staff teams, and remove people who leave.

Every instance starts with one organization named "Default organization". Since v0.25.0, an [instance admin](self-hosting/organizations.md) can create more organizations on the same instance, and one account can belong to several of them.

Open **Organization** in the sidebar. Everyone sees **Members**, the directory with each person's name, email address, role and number of teams. Owners and admins also see **Teams**.

## The three organization roles

| Role | Who it's for |
| --- | --- |
| **Owner** | Whoever is accountable for the organization. There can be several, and there is always at least one. |
| **Admin** | People who manage members and teams day to day. They can do everything an owner can, except change or remove an owner, or make someone one. |
| **Member** | Everyone else. They see the directory and work in the teams they are in. |

### What each role can do

| | Owner | Admin | Member | Permission |
| --- | :---: | :---: | :---: | --- |
| See the member directory | Yes | Yes | Yes | none needed |
| Invite people, resend and revoke invitations | Yes | Yes | No | `org.member.invite` |
| Remove people, restore them, transfer their workspace | Yes | Yes, except owners | No | `org.member.remove` |
| Change someone's organization role | Yes | Yes, except owners | No | `org.member.role.update` |
| Create a team | Yes | Yes | No | `org.team.create` |
| Manage any shared team | Yes | Yes | No | `org.team.manage` |
| Transfer ownership of the organization | Yes | No | No | `org.transfer` |
| Change the organization's name and slug | Yes | Yes | No | `org.update` |
| Change organization settings | Yes | Yes | No | `org.settings.update` |
| Read the organization's audit log | Yes | Yes | No | `org.audit.read` |

`org.settings.update` opens [Organization settings](organization-settings.md) (since v0.23.0), and `org.audit.read` opens the [audit log](#the-organizations-audit-log) (since v0.24.0). `org.update` is defined, but no page or endpoint uses it yet.

### Who is an owner to begin with

For the **default organization**, while it is the only organization on the instance, owners come from the [instance admins](self-hosting/instance-admin.md):

- When the server starts and the default organization has no owner, every current instance admin becomes one.
- A root admin (named in the server configuration) becomes an owner the first time they sign in with a verified email address.
- Someone made an instance admin later becomes an organization **Admin**.

Once a second organization exists, signing in as a root admin or being granted instance admin no longer adds anyone to the default organization. Every additional organization gets its first owner from the owner invitation sent when an instance admin creates it: see [Create an organization and its first owner](self-hosting/organizations.md#create-an-organization-and-its-first-owner).

After that the two roles are separate. Losing the instance admin role does not change the organization role, and an organization owner gets no access to the admin portal.

### Change someone's role

On **Organization → Members**, owners and admins pick a role from the dropdown in the person's row. Only an owner can make someone an owner or change another owner's role, and the last owner cannot be demoted.

To hand the organization over, make the other person an **Owner**, then change your own role if you want to step back. The API can do both in one step: `POST /api/v1/organizations/{organization_id}/transfer-ownership` makes the named member an owner and you an admin.

## Organization roles and team roles

The two are separate. An organization role gives no rights to what a team wrote, and a [team role](team-roles-and-permissions.md) gives none in the organization. The Owner of a team can be a plain Member of the organization.

### Managing a team you are not in

Organization owners and admins can manage every shared team without joining it. They can:

- change its name, description and settings;
- add and remove members and change their team roles;
- delete it, even while it has members.

The team's page then shows a **Managing** badge, with the **Overview** and **Settings** tabs only. Its projects, prompts, artifacts, memories, blueprints, agents, feeds and analytics stay closed, and AI tools connected over MCP cannot reach the team. Only the team's own Owner can transfer its ownership.

Private workspaces are never included. Nobody but their owner can open or manage them.

:::caution[Inside a team, your team role counts]
If you are in a team, you have the rights of your **team** role there, whatever your organization role is. An organization admin who is a plain Member of a team cannot rename it, change its settings or manage its members, and since v0.25.0 **Organization → Teams** offers **Rename** and **Delete** only where you may use them. Ask the team's Owner or an Admin to change your team role.
:::

An organization owner or admin can add themselves to a team they manage. From then on they see its content, like any other member. The audit log records the addition.

## Invite people

You need an invitation for people who are not in the organization yet. To put an existing member into a team, [add them directly](#add-people-to-a-team).

1. On **Organization → Members**, choose **Invite people**.
2. Enter up to 50 **Email addresses**, separated by commas, semicolons or new lines.
3. Pick the **Role in the organization**: **Member** or **Admin**. Nobody is invited as an owner.
4. Optionally choose **Add a team** and pick a team and a role in it. Repeat for more teams. Without a team, people start in their private workspace.
5. Choose **Send invitations**.

Everyone in one batch gets the same role and teams. The whole batch is refused, and nothing is sent, if an address already belongs to a member or is not admitted by the instance's [access allowlist](self-hosting/authentication.md#restricting-who-can-sign-in-optional). An address that already has a pending invitation is left alone, and the dialog names it.

### Pending invitations

Invitations that were not answered yet are listed under the member directory. An invitation is valid for **7 days**. After that it stays in the list, marked **Expired**, until you resend or revoke it.

| Action | What it does |
| --- | --- |
| **Copy link** | Copies the invitation link, to hand it over yourself. Use this when the instance sends no email. |
| **Resend** | Sends the email again and gives the invitation another 7 days. The link stays the same. |
| **Revoke** | The link stops working. |

### Accept an invitation

The link in the email opens a page that shows the organization, your role, the teams you will join, who invited you and the invited address.

- **You have an account:** sign in with the invited address, then choose **Accept invitation** or **Reject**.
- **You have no account:** create one on that page, with a password or through a sign-in provider, depending on what the instance offers. See [Signing In and Your Account](account-and-sign-in.md#getting-a-password).

Accepting puts you in the organization and in all listed teams at once. If you were already a member, you keep a higher organization role and the roles you have in teams. A team that was deleted in the meantime is left out.

Signed in, you also find your pending invitations on the home page and on **Teams**, but only if your email address is verified. If it is not, use the link in the email. See [Why an invitation may not show up in the app](account-and-sign-in.md#why-an-invitation-may-not-show-up-in-the-app).

## Create and staff teams

### Create a team

Only organization owners and admins can create teams. Choose **Create team** on **Organization → Teams** or on the **Teams** page, then enter a name, an optional description and the **Owner**.

You are the owner unless you pick someone else from the organization. If you do, you are not in the team yourself, but you can still [manage it](#managing-a-team-you-are-not-in).

**Organization → Teams** lists every shared team with its owner and member count, including teams you are not in. The menu in each row has **Open** and **View configuration**, and **Rename** and **Delete** where you may use them.

### Add people to a team

The team's Owner and Admins can do this, and so can organization owners and admins.

1. Open the team and choose **Add members**.
2. Search the organization by name or email address, and select up to 50 people.
3. Pick their role in the team, **Member** or **Admin**, and confirm.

They are in the team right away, with no invitation to accept, and each gets a notification in the app. Someone who is not in the organization does not show up in the search: [invite them](#invite-people) and assign the team in the invitation.

## Look at members, teams and projects

Since v0.24.0 the Organization area has a page for each member, team and project. They replace the lists that were in the instance admin portal.

| Page | Shows | Needs |
| --- | --- | --- |
| A member | Counts and charts of their work in the organization's teams, their teams, and a button to email them a setup or password reset link | `org.member.role.update` |
| A team (**View configuration** on **Teams**) | Its members and its configuration, read-only | `org.team.manage` |
| **Projects**, and a project | Every project of the shared teams, with search and a team filter; charts and configuration of one project | `org.team.manage` |

The pages show numbers and settings, never what a team wrote. Private workspaces are left out everywhere. A project appears with its name and slug only, without its description or repository.

**Setup and reset links** go to the member's mailbox only. They are never shown to the admin, because an account can belong to several organizations. The instance needs an [email provider](self-hosting/instance-email.md). A link cannot be sent to yourself, to an instance admin or to a suspended account, and only an owner can send one to an owner.

Instance admins see an extra **Account** tab on a member's page, to edit, suspend or delete the account. Those actions apply to the whole instance, not only to this organization.

## The organization's audit log

**Organization → Audit log** (since v0.24.0) lists what happened in the organization and its shared teams: who did what, when and from where. Owners and admins can filter it and export it as CSV. Everyone else gets no tab and "Page not found".

- **Private workspaces never appear.** If a removed person's workspace was transferred to the organization, only events since the transfer show.
- **Instance events are elsewhere.** Sign-ins, account changes and instance settings stay in the instance admin portal, which no longer shows events of teams and organizations.
- **Retention** is set once for the whole instance, by an instance admin. By default events are deleted after 2 weeks.

In the API: `GET /api/v1/organizations/{organization_id}/audit-events` and `.../audit-events/export`.

## Remove someone from the organization

Choose the remove button in the person's row on **Organization → Members**. The dialog lists the teams they own and lets you pick the new owner, which is you by default. Only an owner can remove another owner, the last owner cannot be removed, and nobody can remove themselves.

What happens at once:

- They lose access to every team. If they are still signed in and belong to no other organization, they see a page saying that they are not a member of any.
- The teams they own pass to the new owner.
- What they wrote in teams stays, with them as the author.
- Their API keys and connected tools stop working. The keys are deleted, so restoring the person does not bring them back.
- Their pending invitations are revoked, and share links they made to prompts of teams stop working.
- Their private workspace is frozen. Nobody can open it.

### The 30-day hold

A removed person is listed on the **Removed** tab for 30 days, with the date in **Purged on**. Until then, owners and admins can:

| Action | Result |
| --- | --- |
| **Restore** | They are a member again with the role they had, and get their private workspace back. They are **not** put back into their former teams, and teams that changed owner keep the new one. Only an owner can restore a former owner. |
| **Transfer workspace** | Their private workspace becomes a shared team with everything in it. You choose its name and its owner. The removed person has no access to it. If they are restored later, they start with a new, empty workspace. |

Inviting them again works too. When they accept, they get their private workspace back, with the role and teams of the new invitation. If you transferred the workspace, they start with a new, empty one.

If an instance admin [deleted the person's account](self-hosting/instance-admin.md#accounts-and-deleting-an-account), its private workspace is on hold in the same way (since v0.25.0). You can transfer it, but not restore the person.

:::caution[After 30 days the data is gone for good]
A daily job deletes the private workspaces whose 30 days have passed, with all their resources and attachments. If the person belongs to no other organization, their account is then retired as well, which can take until the next daily run: their name becomes "Deleted user", and their email address, sign-in methods and preferences are deleted. What they wrote in teams stays, shown as written by "Deleted user". Neither can be undone.

Transfer the workspace before the date if anyone still needs it. Instance admins' accounts are never retired.
:::

During the hold, signing in does not let a removed person back into the organization. Once their account is retired, their email address is free again: if the instance still lets that address in, they can create a new account. While the instance has only one organization, that account joins it as a Member with an empty workspace. With several, it needs an [invitation](self-hosting/organizations.md#sign-up-behaviour-with-more-than-one-organization). To keep someone out for good, remove their access at your identity provider, or limit who gets an account with the [access allowlist](self-hosting/authentication.md#restricting-who-can-sign-in-optional) or [invitation-only registration](self-hosting/password-sign-in.md#registration-mode).

### If you were removed

You can still sign in. The page **You are not a member of any organization** lists your pending invitations, with **Accept** and **Decline**, if your email address is verified; otherwise use the link in the invitation email. Accept an invitation, or ask an organization admin to restore or invite you. If nothing happens for 30 days, your account is retired as described above.

## Belonging to several organizations

When your account belongs to more than one organization on the same instance, the web app works in **one organization at a time** so teams, projects, search results and settings never mix.

### Switching organizations

- An **organization switcher** appears in the sidebar above the team switcher. If you belong to only one organization, the switcher stays hidden.
- Switching organizations clears the selected team and project, opens the new organization's default team (or first team), and saves your choice on the server (`PUT /api/v1/account/last-organization`) so your next visit opens where you left off.
- Opening a direct link to a team in another organization you belong to names that organization and offers a button to switch straight to it.
- Accepting an invitation to another organization switches you into it automatically.
- Opening a notification link from another organization switches to that organization before opening the page.

### Private workspaces and default teams per organization

Each organization membership has its **own private workspace** and its **own default team**:

- Joining a second organization creates a separate private workspace there; nothing in your first organization's private workspace is visible in the second.
- If you are removed from one organization, only that organization's private workspace is frozen for 30 days. Your other organizations and their private workspaces are unaffected.
- If an organization you belong to is suspended by an instance admin, the app opens another active organization you belong to. If it was your only organization, you see a page explaining that it is suspended.

### Notifications, API keys and connected tools

- **Digests** come once per organization, through that organization's email provider. An email about a single notification uses the [organization's email provider](integrations/email-provider.md) (or a legacy team provider before the organization switches Email provider over). You receive no notifications from an organization you left or one that is suspended.
- **API keys, MCP connections and CLI contexts** each belong to **one organization**. To work across two organizations from the terminal or an AI assistant, create a key or connect once per organization (in the CLI, logging in to a second organization creates a second context automatically). See [API Keys](integrations/api-keys.md#one-key-one-organization) and [MCP Server Integration](mcp-server.md#one-connection-one-organization).

## In the API

Each organization in `GET /api/v1/organizations` carries your `role` and a `permissions` array with the strings from [the table above](#what-each-role-can-do). It is empty for a plain Member. **Read this array rather than deriving permissions from `role`.**

| To | Use |
| --- | --- |
| List, change and remove members | `/api/v1/organizations/{organization_id}/members` |
| Restore a member, transfer their workspace | `.../members/{user_id}/restore` and `.../members/{user_id}/transfer-workspace` |
| Invite, list, resend and revoke | `/api/v1/organizations/{organization_id}/invitations` |
| List your teams in one organization | `GET /api/v1/teams?organization_id=...` |
| List every shared team | `/api/v1/organizations/{organization_id}/teams` |
| Add members to a team | `POST /api/v1/teams/{id}/members` |

These operations are not available as MCP tools.

## Related

- [Team roles & permissions](team-roles-and-permissions.md): what people can do inside a team
- [Signing In and Your Account](account-and-sign-in.md): creating an account from an invitation
- [Upgrading to v0.22.0](self-hosting/upgrading.md#organization-members-roles-and-invitations-v0220): what changes for an existing instance
