# Audit Log

The **instance audit log** records what happens to a self-hosted VibeXP
instance as a whole: sign-ins and other security events, account changes,
instance settings, the life of its organizations, and the recovery command.
Each event says who did it, when, through which channel (the web app, the CLI,
an AI tool over MCP, the API), and how it ended.

It was added in v0.17.0 and is **on by default**: events are kept for 2 weeks,
and each one stores the client's IP address and user agent.

## Two logs since v0.24.0

| Log | Holds | Who reads it |
| --- | --- | --- |
| **Instance**, in the admin area (this page) | Events that belong to no organization | [Instance admins](instance-admin.md), root or granted |
| **Organization**, under **Organization → Audit log** | What happened in the organization and its shared teams, such as resource writes, member and settings changes, API keys, granted MCP access and refused actions | The organization's owners and admins: see [The organization's audit log](../organization-members-and-roles.md#the-organizations-audit-log) |

Instance admins do not see organization events here. Events of private
workspaces are in neither log. The [settings](#audit-log-settings) below apply
to both.

## Who can open it

Only an instance admin. In the admin area:

- **Audit** (`/admin/audit`) is the log itself.
- **Settings** → **Audit log** (`/admin/settings/audit-log`) sets the retention
  and the IP address and user agent capture.

The API behind both pages answers 404 to everyone else.

## What the instance log records

| Area | Events |
| --- | --- |
| **Sign-in and sessions** | Sign-in, failed sign-in, sign-out, a setup session started, sessions revoked. A session ended by the identity provider at a [re-check](single-sign-on.md#access-re-check). A sign-in the identity provider refused records the provider's error. |
| **Accounts and passwords** | A password set, changed or removed, a reset requested, a reset link issued by an instance admin. A sign-in identity connected or disconnected. All API access of a user revoked. Accounts created, updated, suspended, reactivated and deleted in the admin area, and accounts retired automatically. |
| **Instance admins** | An instance admin added or removed by a provider's [role mapping](single-sign-on.md#role-mapping). Grants by a root admin are recorded as a settings change. |
| **MCP clients** | An MCP client registered, MCP access denied by the user. Granted access is in the organization's log. |
| **Organizations** | Organizations created, renamed, suspended, reactivated, scheduled for deletion and deleted for good, owners appointed, and teams moved between organizations: see [Running Several Organizations](organizations.md). |
| **Settings** | Email, search, AI summary, site info, sign-in providers, allowlist, sign-in policy and setup, and the audit settings themselves. |
| **Exports** | The instance's audit log exported to CSV. |

**Reads are not recorded**, and neither is a secret. A settings change shows
the values before and after.

The [recovery command](lockout-recovery.md) records its changes too. They
show the actor `recovery-cli` and the channel CLI, with the operating-system
user and host name that ran it in the details.

### What an event holds

- **Who**: the actor's name, email and user id, and whether it was a user, the
  system or an anonymous caller.
- **How**: the channel (**Web**, **CLI**, **MCP**, **API** or **System**), the
  MCP client's name for an AI tool, the API key's name, the client IP address
  and user agent, and the request id.
- **What**: the operation and the resource with its type, name and id.
- **Outcome**: **Success**, **Denied** or **Failed**.

Names are copied into the event when it is written, so an event stays readable
after the account or organization it names is deleted.

## Browse the log

**Audit** lists events newest first, 50 per page, with **Previous** and
**Next**. Click a row to open the event's details in a drawer, grouped into
**Who**, **How** and **What**, with any changes and the event's details. An IP
address or user agent that was not stored shows **Not captured**.

Without a date range in the address, the page shows the last 7 days.

### Filters

| Filter | Matches |
| --- | --- |
| Search box | Part of a resource name, an actor's email or an IP address, ignoring case |
| Operation | One or more operations |
| Date range | Events in a time window |
| **Advanced filters** → resource type | One resource type |
| **Advanced filters** → channel | One or more of **Web**, **CLI**, **MCP**, **API**, **System** |
| **Advanced filters** → outcome | One or more of **Success**, **Denied**, **Failed** |

There is no user, team or project filter. To find one person's events, search
for their email address. The operation filter also offers operations that only
occur in an organization's log; those match nothing here.

Filters combine: an event must match all of them. **Clear** removes them all.
The filters are kept in the page's address, so a filtered view can be
bookmarked or shared with another admin.

**Presets** saves the current filters under a name (**Save current filters…**)
and applies a saved set again. Presets are personal, up to 20 per admin.

### Export to CSV

**Export CSV** downloads every event that matches the current filters, not just
the current page, as `admin-audit-YYYYMMDD.csv`. An export holds at most
**50,000** events: when more match, the file stops there and ends with a
`# TRUNCATED` line. Narrow the filters to get the rest.

The columns are `created_at`, `operation`, `outcome`, `source`, `actor_type`,
`actor_email`, `actor_name`, `actor_user_id`, `team_name`, `team_id`,
`project_name`, `project_id`, `resource_type`, `resource_name`, `resource_id`,
`assistant_name`, `api_key_name`, `ip`, `user_agent`, `request_id`,
`metadata` (as JSON) and `organization_id`. The team, project and organization
columns are empty in the instance's export. A cell that starts with `=`, `+`,
`-`, `@`, a tab or a carriage return gets a leading `'`, so a spreadsheet does
not run it as a formula.

Every completed export is itself recorded in the audit log.

## Audit log settings

Open the admin area, then **Settings** → **Audit log**. The settings apply to
the whole instance, every organization's log included. Organizations and teams
cannot change them.

| Setting | Default | Rule |
| --- | --- | --- |
| **Retention** | 2 weeks | 1 to 52 weeks |
| **Capture IP address and user agent** | On | |

- **Retention**: once a day, the server deletes every event older than the
  retention. Lowering it shows a warning before you save: the next daily
  purge deletes the older events, and that cannot be undone. A change applies
  at the next purge, with no restart.
- **Capture IP address and user agent**: switching it off affects new events
  only. Events already stored keep their IP address and user agent until they
  are purged.

Resetting the settings restores 2 weeks and capture on. Every change is listed
in the change history on the same page, and also recorded in the audit log.

:::caution[IP addresses and user agents are personal data]
With capture on, every event stores the client's IP address and user agent.
Make sure your privacy policy covers them, or switch capture off. Retention
also bounds how long the rest of each event (names, email addresses) is kept.
:::

### The daily purge

The purge runs in the server, once at startup and then every 24 hours. With
several replicas, only one purges at a time. It reads the retention on every
run, and if it cannot read the settings it deletes nothing. There is nothing
to configure: the audit log has no `config.yaml` keys or environment
variables.

## Limits

- **Not tamper-evident.** The events are ordinary database rows with no hash
  chain or signature. Anyone with write access to the database can change them.
- **Best-effort recording.** Most events are written in the background after
  the action, and recording them never blocks or fails the action itself. Such
  an event can be lost if the database write fails, or if the server stops
  before it is written. The server logs failed writes and counts them in the
  `vx_audit_events_dropped_total` metric.

## API

The pages are clients of the instance admin API:

| Method and path | Does |
| --- | --- |
| `GET /api/v1/admin/audit-events` | List events, newest first. Filters: `q`, `actor_user_id`, `operation`, `resource_type`, `source`, `outcome`, `from` (inclusive) and `to` (exclusive). `operation`, `source` and `outcome` can be repeated. Paged with `limit` (up to 200, default 50) and `cursor` |
| `GET /api/v1/admin/audit-events/export` | The same filters, as CSV. The `X-Export-Total-Count` and `X-Export-Truncated` headers report the full count and whether the file was capped |
| `GET /api/v1/admin/settings/audit-log` | Read the settings, their limits and the stored version |
| `PUT /api/v1/admin/settings/audit-log` | Save the settings. Pass `expected_version` to get a 409 instead of overwriting someone else's change |
| `DELETE /api/v1/admin/settings/audit-log` | Reset to the defaults |
| `GET /api/v1/admin/settings/audit-log/audit` | Page through the settings' change history |

## Related

- [Instance Admin Portal](instance-admin.md): who is an instance admin.
- [Lockout Recovery](lockout-recovery.md): the recovery command, whose changes
  are recorded here.
- [Upgrading](upgrading.md#audit-log-v0170): what changed with v0.17.0.
