# Statuses

Every prompt, artifact, blueprint and memory carries a **status**: one value
that says where the resource is in its life, such as `draft` or `active`. Each
resource type comes with a few built-in statuses, and an organization owner or
admin can add **custom statuses**, such as `in-review` or `approved`, that
every team in the organization inherits.

:::note[Organization-managed since v0.26.0]
Teams can no longer create or rename custom statuses of their own. Any custom
statuses a team created before v0.26.0 remain visible as **legacy, read-only**
entries (team admins can still delete them, and organization admins can promote
them to the organization). See
[Organization settings](organization-settings.md#statuses-and-artifact-types).
:::

## Built-in statuses

The built-in (system) statuses are the same for every team. They cannot be
renamed or deleted.

| Resource type | Built-in statuses | Default | Not live |
| --- | --- | --- | --- |
| Prompt | `draft`, `published` | `draft` | `draft` |
| Artifact | `active`, `draft`, `archived` | `active` | `draft`, `archived` |
| Blueprint | `active`, `expired` | `active` | `expired` |
| Memory | `active`, `draft`, `archived` | `active` | `draft`, `archived` |

The **Default** column is the status a resource gets when none is supplied. The
**Not live** column is explained under [What "live" means](#what-live-means).

## Managing custom statuses

Open **Organization → Settings → Statuses** (URL
`/organization/settings/statuses`). The page has one tab per resource type
(**Prompts**, **Blueprints**, **Memories**, **Artifacts**), and each tab lists
that type's statuses with four columns:

- **Name**: the display name.
- **Slug**: the value stored on resources and used in the API and over MCP.
- **Origin**: **System** for a built-in status, **Organization** (or **From
  organization** on team pages) for a custom status defined by the organization,
  or **Legacy (team)** for a legacy team status from before v0.26.0.
- **In use**: how many resources of that type across the organization carry the
  status.

Creating, renaming, promoting and deleting organization statuses needs the
`org.settings.update` permission, which organization owners and admins hold:
see [Organization members & roles](organization-members-and-roles.md). On a
team's **Settings → Statuses** page (`/teams/<team>/settings/statuses`), team
members see the effective statuses read-only (and team admins can only delete
legacy team statuses).

### Create a status

Choose the tab of the resource type, click **Create status**, and fill in:

- **Name**: 1 to 50 characters. Surrounding whitespace is trimmed.
- **Slug**: lowercase letters and numbers in hyphen-separated groups, such as
  `in-review`, at most 50 characters. The form fills it in from the name until
  you edit it yourself.

The rules:

- A custom status belongs to **one resource type**. A status you add on the
  **Prompts** tab is not available on artifacts; add it on each tab where you
  want it.
- A slug must be unique within the organization for that resource type.
- The five built-in slugs (`active`, `draft`, `archived`, `published`,
  `expired`) are reserved on **every** resource type. You cannot, for example,
  add `published` as an artifact status.
- An organization can have at most **20 custom statuses per resource type**.

### Rename a status

Renaming changes the display name only. The **slug cannot be changed** after
the status is created, because the slug is the value stored on every resource
that carries it.

### Delete a status

Deleting a custom status moves every resource that carries it to the default
status of its type, in the same operation: **`draft` for prompts, `active` for
artifacts, blueprints and memories**. The confirmation dialog says how many
resources will move and where to. Being moved this way does not change a
resource's `updated_at`, so the delete does not reorder your lists.

A status carried by a **locked** prompt, blueprint or artifact cannot be
deleted: nothing is changed, and you have to unlock the resource first.
Memories cannot be locked, so this never blocks a memory status.

:::caution[Deleting a prompt status takes its prompts out of MCP]
Prompts in a deleted custom status become drafts, and a draft prompt is never
exposed over MCP. Move them to **Published** or another status first if they
should stay available to connected clients.
:::

## What "live" means

A status is either **live** or not. Live means current, usable content; a
status that is not live marks work in progress or retired content, and takes
the resource out of the places live content is read.

**A custom status is always live.** Only built-in statuses are not live, and
which ones depends on the resource type (the **Not live** column above):

| Resource type | Not-live statuses | What a not-live resource is left out of |
| --- | --- | --- |
| Prompt | `draft` | Search, and MCP (never a native MCP prompt, not renderable with `vibexp_io_render_prompt`) |
| Artifact | `draft`, `archived` | Search, and the artifact list when a keyword search is applied |
| Blueprint | `expired` | Search |
| Memory | `draft`, `archived` | Search, and the memory list when a keyword search is applied |

So to hide something, use the type's built-in not-live status, not a custom
one. A custom status called `hidden` or `deprecated` hides nothing: its
resources stay in search, and its prompts stay exposed over MCP when
**Available in MCP** is on.

Not live does not mean invisible everywhere. Without a keyword search, the
artifact and memory lists hide `archived` resources but still show drafts, and
filtering a list by a status returns exactly the resources in that status,
whatever it is.

## Using statuses in the app

The status picker on the create and edit forms, the status filter on the list
pages and the status badge on prompts, artifacts, blueprints and memories all
follow the team's statuses for that resource type, and show the display name.
A custom status appears there as soon as it is created.

## API

Organization status endpoints require `org.settings.update`:

| Method | Path | What it does |
| --- | --- | --- |
| `GET` | `/api/v1/organizations/{organization_id}/settings/statuses?resource_type=<type>` | List the organization's statuses of one resource type |
| `POST` | `/api/v1/organizations/{organization_id}/settings/statuses` | Create an organization custom status (`resource_type`, `slug`, `name`) |
| `PATCH` | `/api/v1/organizations/{organization_id}/settings/statuses/{id}` | Rename an organization custom status (`name` only) |
| `DELETE` | `/api/v1/organizations/{organization_id}/settings/statuses/{id}` | Delete an organization custom status and reassign its resources |
| `GET` | `/api/v1/organizations/{organization_id}/settings/statuses/promote-preview` | Preview promoting a legacy team status slug across teams |
| `POST` | `/api/v1/organizations/{organization_id}/settings/statuses/promote` | Promote a legacy team status slug to the organization |

Team-scoped status endpoints are read-only for writes since v0.26.0:

| Method | Path | What it does |
| --- | --- | --- |
| `GET` | `/api/v1/{team_id}/statuses?resource_type=<type>` | List the effective statuses for the team: built-in, organization, and any legacy team statuses |
| `DELETE` | `/api/v1/{team_id}/statuses/{id}` | Delete a legacy team custom status and reassign its resources |

`POST` and `PATCH` on `/api/v1/{team_id}/statuses` are refused with `403`
(`TEAM_OVERRIDE_NOT_ALLOWED`).

`resource_type` is one of `prompt`, `artifact`, `blueprint` or `memory`, and is
required on the list request. Any team member can list via the team endpoint.

```bash
curl -X POST "https://<your-vibexp-host>/api/v1/organizations/{organization_id}/settings/statuses" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"resource_type": "artifact", "slug": "in-review", "name": "In review"}'
```

Each status in a response has `resource_type`, `slug`, `name`, `is_system`,
`is_live` and `usage_count`. A custom status also has `id`, `created_at` and
`updated_at`; a built-in one has none of the three.

What the write endpoints answer when a request is refused:

- `400`: an invalid slug or name, an unknown `resource_type`, or the
  organization already has 20 custom statuses for that resource type.
- `409`: the slug is a built-in status, or the organization (or a shared team)
  already has that slug for that resource type.
- `423` on delete, with code `HAS_LOCKED_RESOURCES`: a locked prompt, blueprint
  or artifact carries the status.

A successful delete returns `reassigned_count` and `reassigned_to`.

### Setting a status on a resource

The `status` field of a prompt, artifact, blueprint or memory takes the slug,
on create, on update and as a list filter. It accepts the built-in statuses of
that resource type and the team's custom statuses for it. Anything else is
rejected with `400`, and the message lists the allowed values:

```
invalid status: must be one of: active, draft, archived, in-review
```

## Over MCP

An agent cannot guess which statuses a team has, so the MCP server has a tool
for it: `vibexp_io_list_statuses` returns the built-in and custom statuses of
one resource type, or of all four, each with its `slug`, `name`, `is_system`
and `is_live`. Call it before setting or filtering by `status`. Parameters and
return fields are in
[MCP Server Integration](mcp-server.md#search-and-resource-reads).

The `status` parameter of the create and update tools, and of
`vibexp_io_list_resources`, takes the slug. A status the team does not have
comes back as a tool error that lists the allowed values.
