# Team roles & permissions

Every member of a team has exactly one **role**: **Owner**, **Admin**, or **Member**. The role decides what they may do in that team — who can invite people, manage projects, delete other people's work, or delete the team itself.

Roles are **per team**. You can be the Owner of one team and a Member of another; VibeXP works out your permissions separately for each.

:::note[Team roles and organization roles]
This page is about roles inside a team. Who may invite people to the instance, create teams and remove someone altogether is decided by a separate [organization role](organization-members-and-roles.md). Organization owners and admins can also manage teams they are not in, without seeing their content.
:::

## The three roles

| Role | Who it's for |
| --- | --- |
| **Owner** | The person accountable for the team: whoever created it, or the owner chosen when it was created. Exactly one per team. Can do everything, including deleting the team and handing ownership to someone else. |
| **Admin** | Trusted people who run the team day to day: add and remove members, manage projects, moderate feeds. They cannot delete the team or transfer ownership. |
| **Member** | Contributors. They create and edit resources, but don't manage the team or its projects. |

### Which role should I give someone?

- **Owner** — leave it with whoever is accountable for the team. There is only ever one, and you change it by [transferring ownership](#transfer-ownership).
- **Admin** — for people you trust to manage others: onboarding new members, tidying projects, moderating feed posts.
- **Member** — the right default for everyone else. Members are not read-only: they can create prompts, memories, artifacts, blueprints and agents, and edit existing ones.

## What each role can do

| | Owner | Admin | Member |
| --- | :---: | :---: | :---: |
| **Team** | | | |
| Change team name, slug, description | ✅ | ✅ | — |
| Change team settings (search ranking, email provider, GitHub App, custom statuses) | ✅ | ✅ | — |
| Delete the team | ✅ | — | — |
| Transfer ownership | ✅ | — | — |
| **Members** | | | |
| [Add members](organization-members-and-roles.md#add-people-to-a-team) from the organization | ✅ | ✅ | — |
| Remove members | ✅ | ✅ | — |
| Change a member's role | ✅ | ✅ | — |
| **Projects** | | | |
| Create a project | ✅ | ✅ | — |
| Update any project | ✅ | ✅ | — |
| Delete any project | ✅ | ✅ | — |
| **Resources** (prompts, memories, artifacts, blueprints, agents) | | | |
| Create | ✅ | ✅ | ✅ |
| Update *anyone's* | ✅ | ✅ | ✅ |
| Delete their own | ✅ | ✅ | ✅ |
| Delete *someone else's* | ✅ | ✅ | — |
| Unlock a resource *someone else* locked | ✅ | ✅ | — |
| **Feeds** | | | |
| Post and reply | ✅ | ✅ | ✅ |
| Delete their own post | ✅ | ✅ | ✅ |
| Delete *someone else's* post (moderation) | ✅ | ✅ | — |

Creating a team is not in this table, because it is not a team permission: only [organization owners and admins](organization-members-and-roles.md#create-a-team) can do it. Neither is inviting someone who is not in the organization yet: that is an [organization invitation](organization-members-and-roles.md#invite-people), which can assign teams.

Everyone in a team can **view** the team, its members, its projects and all of its resources. Roles only govern what you can *change*.

Two entries surprise people, so they're worth stating plainly:

- **Members can update anyone's resources**, not just their own. VibeXP treats a team's prompts and memories as shared work. If that isn't what you want for a particular group of people, don't put them in the same team.
- **Members hold no project permissions at all.** Projects are containers that Admins and Owners curate; Members work inside them.

Locking needs no permission of its own: any member can [lock](resource-locking.md) a prompt, blueprint or artifact, and can release a lock they placed themselves. Only releasing somebody else's lock is reserved for Owners and Admins.

## Personal workspaces

Your **personal workspace** is a team like any other, with you as its Owner. Because it isn't shared, the actions that need somebody else (adding members and transferring ownership) aren't offered, and it cannot be deleted. Organization owners and admins cannot open or manage it. If you are removed from the organization, it is kept for [30 days](organization-members-and-roles.md#the-30-day-hold).

## Managing roles

Both actions live on **Teams → (your team)**, reachable from **Teams** in the sidebar.

### Change someone's role

Admins and Owners can switch any member between **Member** and **Admin** using the role dropdown in the members list.

The **Owner's row cannot be changed here** — ownership is not a role you assign, it's one you transfer. People with a pending invitation can't be changed either: they have no membership until they accept.

:::note[Share a pending invitation link]
People with a pending organization invitation that assigns this team are in the members list too. Admins and Owners can choose **Copy invite link** there, to hand the link over directly if the invitation email never arrives.
:::

:::caution
You can demote **yourself** from Admin to Member. Nothing stops you, and you cannot undo it — you'd no longer hold the permission to change roles. Ask an Owner or another Admin to promote you back.
:::

### Transfer ownership

The Owner can hand the team to any member who has accepted their invitation, via **Transfer ownership**. It happens in one step:

- the person you choose becomes the **Owner**;
- you become an **Admin**.

You cannot undo this yourself — only the new Owner can transfer it back. There is always exactly one Owner.

## API keys and MCP agents

**An API key acts as the person who created it, with exactly their role.** A request authenticated with your API key can do precisely what you can do — no more, no less. The same applies to AI agents connected over the [MCP server](mcp-server.md): they act as the user who authorised them.

So:

- Give a key to an automation that only needs to create resources? Its owner being a **Member** is enough.
- If your key's owner is an **Admin**, anything holding that key can add and remove members and delete projects. Scope keys to the right person.
- **Demoting someone changes what their keys and agents can do, immediately.** There's no separate permission list to update.

## Permission names in the API

Team payloads from the API carry a `permissions` array listing exactly what *you* may do in that team, computed by the server from your role:

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "Engineering",
  "role": "admin",
  "permissions": [
    "team.update",
    "team.settings.update",
    "member.add",
    "member.invite",
    "member.remove",
    "member.role.update",
    "project.create",
    "project.update",
    "project.delete",
    "resource.create",
    "resource.update.any",
    "resource.delete.own",
    "resource.delete.any",
    "resource.unlock.any",
    "feed.delete.any"
  ]
}
```

If you're building against the API, **read this array rather than deriving permissions from `role`** — the server owns the matrix, and reading it keeps you correct if it ever changes.

For a team you manage as an organization owner or admin without being in it, `role` is `manager`. That role cannot be assigned, and its permissions cover the team itself, never its content: `team.update`, `team.delete`, `team.settings.update` and the four `member.*` permissions.

The complete set of permission strings:

| Permission | Meaning |
| --- | --- |
| `team.update` | Change team name, slug or description |
| `team.delete` | Delete the team |
| `team.transfer` | Transfer ownership to another member |
| `team.settings.update` | Change team-level settings such as search ranking, and create, rename or delete [custom statuses](statuses.md) |
| `member.add` | Add members of the organization to the team |
| `member.invite` | Invite people by email through the deprecated team invitation endpoints. Use an [organization invitation](organization-members-and-roles.md#invite-people) instead |
| `member.remove` | Remove members from the team |
| `member.role.update` | Change a member's role |
| `project.create` | Create a project in the team |
| `project.update` | Update any project in the team |
| `project.delete` | Delete any project in the team |
| `resource.create` | Create a prompt, memory, artifact, blueprint or agent |
| `resource.update.any` | Update any resource, including other members' |
| `resource.delete.own` | Delete a resource you created |
| `resource.delete.any` | Delete a resource created by someone else |
| `resource.unlock.any` | Unlock a resource locked by someone else |
| `feed.delete.any` | Delete another member's feed post (moderation) |

These strings are stable API surface, defined by the `Team.permissions` schema in VibeXP's OpenAPI specification — that spec is the source of truth, and this table is kept identical to it.

## What happens if you try something you can't do

The interface hides actions your role doesn't allow, so mostly you won't meet a wall. If you do — say your role changed while you had the page open — the request is refused by the server and VibeXP tells you that you don't have permission. **The server enforces every one of these rules**; hiding buttons is a convenience, not the boundary.
