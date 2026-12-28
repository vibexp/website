# Upgrading

Most VibeXP releases upgrade in place: pull the new image, restart, done. This
page lists the exceptions.

## Versioning and support

VibeXP publishes one image, `ghcr.io/vibexp/vibexp`, tagged `X.Y.Z` per release.

| Tag | Points at |
| --- | --- |
| `X.Y.Z` | that exact release, immutable |
| `latest` | the highest published version, not the most recent build: a backport patch on an older line never moves it |

The bundled `docker-compose.yml` tracks `latest`. Pin to `X.Y.Z` instead if you
want upgrades to be a deliberate step:

```yaml
image: ghcr.io/vibexp/vibexp:0.25.0
```

**Patch releases are supported on the newest minor line only.** Now that
`0.25.0` has shipped, fixes go to `0.25.x`, not `0.24.x`. To stay on a supported
version, follow the newest minor.

A patch release (`0.25.0` to `0.25.1`) contains bug fixes and security fixes
only. It never adds a database migration and never changes the API, so it is
always a straight image bump with no action on your side. Anything that needs a
schema or API change ships as a minor release and appears below if it requires
action.

**Everything below needs action when you upgrade**, either before the new image
will start or immediately after. Entries are newest first: if you are skipping
several releases, work upwards from the version you are on and apply every one
in between.

## Breaking changes

### Settings belong to the organization (v0.26.0)

Model providers, search ranking, AI summary, email provider, resource freshness, GitHub App, custom statuses and artifact types are now **organization settings only**. See [Organization settings](../organization-settings.md).

**Nothing stops working at the upgrade.** Every team resolves the exact same settings before and after the upgrade. Existing team-level values stay in use as read-only legacy settings until an organization owner or admin switches each group over. Back up the database first: migration `033` adds team and project targets to organization freshness rules.

**Team-level writes are refused in the API.** Creating or editing team-level model providers, search settings, AI summary settings, email providers, freshness settings/rules, GitHub Apps, custom statuses or artifact types now returns `403` (`TEAM_OVERRIDE_NOT_ALLOWED`), even before the organization switches. Removing or resetting legacy team values (`DELETE`) stays allowed so stored keys can always be cleaned up. The old **Team Overrides** page is removed, and `PUT /api/v1/organizations/{organization_id}/settings/overrides` is **one-way** (turning a switched-off group back on returns `409` `TEAM_OVERRIDE_SWITCH_IRREVERSIBLE`).

**Private workspaces lose GitHub access at the switch.** Private workspaces inherit the organization's model providers, search ranking, AI summary, email provider, freshness rules, statuses and artifact types, but they **never** use the organization's GitHub App. Once an organization switches GitHub over, any private workspace that had its own GitHub App stops having GitHub access.

**What to do and by when:** you have **two minor releases** of notice to complete the checklist below before the removal release. The removal release automatically switches any remaining setting groups over to the organization and removes unused legacy team settings and keys; unpromoted legacy team statuses and artifact types stay usable in their teams so no resource loses its status or type.

#### Checklist for organization owners

1. Open **Organization → Settings** and check the migration notice. If no notice appears, your organization has no legacy team settings left and you are done.
2. For each listed setting (**Model Providers**, **Search Settings**, **AI Summary**, **Email Provider**, **Resource Freshness**): open the organization page, use **Copy from a team** if you want to keep a team's configuration, and confirm **Use organization settings for all teams**.
3. For **Resource Freshness rules**: use **Copy rules from a team** (whole-team rules default to **This team only**, or widen to **All teams**; project-scoped rules keep their project target) before switching freshness over.
4. For **GitHub App**: use **Move from a team** (remove any existing organization App first), review which repositories every shared team will access and note that private workspaces will lose GitHub access, then switch GitHub over.
5. For **Statuses** and **Artifact Types**: open the legacy team list on each page and **Promote to organization** any custom definitions you want to keep (resolving any display-name differences across teams).
6. Return to **Organization → Settings** and confirm the migration notice is gone.

### Running several organizations on one instance (v0.25.0)

One instance can now host several isolated organizations: see [Running Several Organizations](organizations.md) and [Belonging to several organizations](../organization-members-and-roles.md#belonging-to-several-organizations). With a single organization little changes for everyday users, and nothing needs configuring. The changes to the admin API, to deleting accounts and to digests below apply to every instance.

**Back up the database first.** Migration `032` runs when the new version starts, and v0.24.0 does not start on the migrated database. Going back means restoring the backup. Do not run the old and the new version side by side.

**If the upgrade stops with "migration 032 could not lock its tables within 5 minutes"**, something else kept using the database. Nothing was changed, but the database is marked as half migrated. Stop the other process, clear the mark, and start again:

```sql
UPDATE schema_migrations SET version = 31, dirty = false WHERE version = 32;
```

**Import your GitHub repositories once after upgrading.** Blueprints imported from GitHub now remember which repository they came from, even if it is renamed or another repository takes its name. Blueprints imported before this version get this with their next import.

:::caution[Check projects whose repository name was reused]
If another repository took the name before that import, VibeXP cannot tell the two apart. Check the blueprints of such a project before you import. See [Blueprints from another repository](../blueprints.md#blueprints-from-another-repository).
:::

**The instance admin no longer browses users, teams and projects.** The instance-wide lists, details, metrics and CSV exports are gone. An account is found by its exact email address, in **Admin Portal → Accounts**. Organization owners and admins keep the pages for their members, teams and projects in the [Organization area](../organization-members-and-roles.md#look-at-members-teams-and-projects). If you used the CSV exports in a script, there is no replacement for them; read the organization's lists instead.

**27 operations under `/api/v1/admin` are removed.** 23 of them were deprecated in v0.24.0. The three CSV exports and the read of a user's notification preferences were not. In the table, `{org}` is `/api/v1/organizations/{organization_id}`, and its operations need a role in that organization.

| Removed (`GET`, under `/api/v1/admin`) | Use instead |
| --- | --- |
| `/users` | `POST /api/v1/admin/users/lookup` for one account, or `GET {org}/members` |
| `/users/export` | None |
| `/users/{id}/insights` | `GET {org}/members/{user_id}/insights` |
| `/users/{id}/resource-access-metrics` | `GET {org}/members/{user_id}/resource-access-metrics` |
| `/users/{id}/resource-creation-metrics` | `GET {org}/members/{user_id}/resource-creation-metrics` |
| `/users/{id}/timeline` | None |
| `/users/{id}/top-accessed-resources` | None |
| `/users/{id}/notification-preferences` | None |
| `/teams` | `GET {org}/teams` |
| `/teams/export` | None |
| `/teams/{id}` | `GET {org}/teams` |
| `/teams/{id}/config/ai-summary` | `GET {org}/teams/{team_id}/config/ai-summary` |
| `/teams/{id}/config/artifact-types` | `GET {org}/teams/{team_id}/config/artifact-types` |
| `/teams/{id}/config/email-provider` | `GET {org}/teams/{team_id}/config/email-provider` |
| `/teams/{id}/config/embedding-providers` | `GET {org}/teams/{team_id}/config/embedding-providers` |
| `/teams/{id}/config/freshness` | `GET {org}/teams/{team_id}/config/freshness` |
| `/teams/{id}/config/github` | `GET {org}/teams/{team_id}/config/github` |
| `/teams/{id}/config/model-providers` | `GET {org}/teams/{team_id}/config/model-providers` |
| `/teams/{id}/config/search` | `GET {org}/teams/{team_id}/config/search` |
| `/teams/{id}/config/settings-audit` | `GET {org}/teams/{team_id}/config/settings-audit` |
| `/projects` | `GET {org}/projects` |
| `/projects/export` | None |
| `/projects/{id}` | `GET {org}/projects/{project_id}` |
| `/projects/{id}/config` | `GET {org}/projects/{project_id}/config` |
| `/projects/{id}/resource-access-metrics` | `GET {org}/projects/{project_id}/resource-access-metrics` |
| `/projects/{id}/resource-creation-metrics` | `GET {org}/projects/{project_id}/resource-creation-metrics` |
| `/projects/{id}/top-accessed-resources` | None |

`GET`, `PATCH` and `DELETE` on `/api/v1/admin/users/{id}`, `POST /api/v1/admin/users`, and the suspend, reactivate, sign-in link and password operations stay.

**Deleting an account hands over its teams and keeps its private workspaces for 30 days:**

- Shared teams the person owns no longer stop the delete. Each passes to the longest-standing active owner of its organization, or to the longest-standing active admin if there is no other owner.
- The delete is still refused with `409` if the person is the only owner of an organization, or owns a team in an organization with nobody to take it. The answer names no team.
- Each private workspace is kept for 30 days. Until then, owners and admins of its organization can [transfer it to a shared team](../organization-members-and-roles.md#the-30-day-hold). Afterwards it is deleted for good. A deleted account cannot be restored.

**Digests are per organization.** A person gets one digest email per organization, sent through that organization's email provider, or the instance's if it has none. A team's own email provider is no longer used for the digest, only for the emails sent right away. Nothing is sent for an organization the person left or that is suspended.

**Sign-up needs an invitation once a second organization exists**, whatever the [registration mode](password-sign-in.md#registration-mode). Root admins are exempt. See [Sign-up behaviour with more than one organization](organizations.md#sign-up-behaviour-with-more-than-one-organization).

**Smaller API changes:**

- `default_team_id` of a user is **deprecated** and will be removed in a later version. Read `organizations[].default_team_id` from `GET /api/v1/auth/me`. That answer also has `last_organization_id`.
- An account in the admin API (`AdminUserDetail`) no longer has `memberships`. It has `organizations`, with the `id` and `name` of each organization the account is an active member of.
- The `token` of an organization invitation is optional. It is left out for owner invitations.
- `date_from` and `date_to` of an agent's executions accept a date (`2026-01-31`) or an RFC 3339 time with a time zone (`2026-01-31T10:00:00Z`). Anything else answers `400`.
- `POST /api/v1/admin/auth/allowlist/preview` returns counts in `by_organization` and an empty `sample` once there are several organizations.
- Saved filters of the admin area exist only for the audit log (`AdminSavedFilterListName` is only `audit`).
- Requests that change instance settings, or a team's search and AI summary settings, are now also checked for unknown and missing fields when the path ends with a slash.

### Keys, connections and the audit log belong to an organization (v0.24.0)

**API keys and connected tools reach one organization.** Existing keys and connections move to the default organization and keep working. If your instance has only that one, nothing changes for your users. Tokens of an external issuer (`auth.api_oauth.issuer`) count as the default organization, and the user must be a member of it. See [API keys](../integrations/api-keys.md#one-key-one-organization) and [MCP](../mcp-server.md#one-connection-one-organization).

**Scripts that use an API key** can no longer approve app connections or open, accept and decline invitations. Both need a browser session and answer 403. With a key, `GET /api/v1/invitations/pending` lists only invitations to the key's organization.

**The audit log is split.** Events of teams and organizations are now in [Organization → Audit log](../organization-members-and-roles.md#the-organizations-audit-log), for the organization's owners and admins. The instance's log keeps sign-ins, accounts and instance settings, and `GET /api/v1/admin/audit-events` no longer takes `organization_id`. Events of private workspaces cannot be read any more. If you export the log with a script, add the organization's export.

**Back up the database first.** v0.23.x does not start on a database that v0.24.0 has migrated. Going back means restoring a backup.

**Do not run old and new versions side by side** for longer than the upgrade takes: an old instance cannot issue or refresh tokens after the migration.

**Removed endpoints:**

| Removed | Use instead | Now answers |
| --- | --- | --- |
| `POST /api/v1/teams/{id}/invitations` | `POST /api/v1/organizations/{organization_id}/invitations` with `team_assignments`, or `POST /api/v1/teams/{id}/members` for people already in the organization | 404 |
| `GET /api/v1/teams/{id}/invitations` | `GET /api/v1/organizations/{organization_id}/invitations` | 404 |
| `DELETE /api/v1/teams/{id}/invitations/{invitation_id}` | Revoke the organization's invitation | 404 |
| Create, update, delete and validate on `/api/v1/{team_id}/embedding-providers` and `/api/v1/{team_id}/settings/embedding-providers` | The organization's embedding provider | 405 |
| `POST /api/v1/{team_id}/settings/embedding-providers/copy` | None: one provider per organization | 405 |
| `POST /api/v1/{team_id}/settings/model-providers/copy` | The organization's model providers | 405 |

Invitation links that were already emailed keep working. A link that cannot be used any more answers 404, whatever the reason; before, it could be 409 or 410. The permission `member.invite` is gone from a team's `permissions`: check `member.add` for a team and `org.member.invite` for invitations.

**Deprecated, still working:** the instance-wide lists and details of users, teams and projects under `/api/v1/admin`, except `GET /api/v1/admin/users/{id}` and the CSV exports. Use the endpoints under `/api/v1/organizations/{organization_id}`.

**Users, teams and projects moved in the web app** from the instance admin portal to the Organization area. Old addresses redirect. These parts are no longer in the web app:

- the CSV export buttons on the three lists (the endpoints stay) and their saved filters
- the list of accounts that are in no organization
- a user's activity timeline, most accessed resources and breakdown by project
- a project's most accessed resources, description, git URL and homepage
- the count, date, owner, status and provider filters, and the column chooser
- resource counts and configuration flags in the list of teams
- private workspaces, which the organization's pages never show

**Deleting a user keeps their work in shared teams.** Before v0.24.0 the delete also removed everything the user had created, and every project they had created with all records in it. Now the content stays, written by "Deleted user". The account, its sign-ins, API keys and memberships, and the private workspace are removed. Good to know:

- An owner of a shared team cannot be deleted until the team has a new owner, also when they are its only member.
- `GET /api/v1/admin/users/{id}` answers with status `deleted` afterwards, not 404. Deleting such an account again answers 409.
- Share links to the user's prompts end, and credentials stored in their agents are cleared. From v0.24.0 this also happens when an account is retired automatically. Accounts retired before the upgrade are not touched.
- Notifications that others already received keep showing the name until they expire. An email address on the sign-in allowlist stays there; remove it if the person must not sign up again.
- The user totals of the instance admin dashboard no longer count deleted accounts.

**Records in another team's project move to their own team.** Older versions could store a record in a project or feed of another team (see [v0.23.2](#security-fix-for-records-of-another-team-v0232)). The upgrade moves such a record to the oldest project or feed of its own team. Nothing is deleted, and content, version, lock and edit date stay. If a blueprint's path is taken there, the moved one gets a suffix, such as `CLAUDE-2.md`. The table `misplaced_record_moves` lists every move. To see beforehand how many records will move, run the query in the [advisory](https://github.com/vibexp/vibexp/security/advisories/GHSA-w277-vrgj-4hjf).

**If the upgrade stops with "could not lock its tables within 5 minutes"**, something else kept writing to the database. Nothing was changed. Stop the other writer, reset the migration version as the server log says, and start again.

**Smaller API changes:**

- Activities and notifications read with an API key or an MCP token cover that organization only.
- `GET /api/v1/{team_id}/prompts/labels` returns the labels of all prompts in the team, not only your own.
- `POST /api/v1/{team_id}/projects` answers 400 if the body names another `team_id` than the path.
- Changing a team you have no access to answers 404 instead of 403.
- Artifact types can only be copied between teams of the same organization.

### Security fix for records of another team (v0.23.2)

**Update to v0.23.2 now** if your teams have members who should not be able to delete each other's work. In v0.3.0 to v0.23.1, a team member could move a colleague's artifact or blueprint into a project of another team, and delete it together with that project. The [security advisory](https://github.com/vibexp/vibexp/security/advisories/GHSA-w277-vrgj-4hjf) has the details and a query to find affected records.

Updating is a straight image bump. Two things to know:

- **Look for past cases soon.** The audit log keeps events for 2 weeks by default. Raise the retention first, then follow the steps in the advisory.
- **A delete can now be refused** when a project, team or user still holds a record of another team. The server log names the record. A member of that record's team can move it to one of their own projects.

### Security fix for app connections (v0.23.1)

**Update to v0.23.1 now** if AI tools or the CLI sign in to your VibeXP through the browser. In v0.3.0 to v0.23.0, someone could get a signed-in user to open a link and then connect their own app as that user. The [security advisory](https://github.com/vibexp/vibexp/security/advisories/GHSA-qcxw-gg3w-246f) has the details.

Updating is a straight image bump, but it does not end access that someone already has. If you think a user opened such a link:

1. The user changes their password with **Also revoke API keys and connected tools** selected. This disconnects every tool and deletes their API keys.
2. They connect the tools they use again and create new API keys.

An instance admin can suspend the account to stop its access until then.

### Organization settings (v0.23.0)

This release moves the shared settings of teams up to the organization: model and embedding providers, email provider, GitHub App, statuses, artifact types, search ranking, AI summary and resource freshness. See [Organization settings](../organization-settings.md). **Which settings apply does not change at the upgrade**, except for who may edit embedding providers.

**Teams may keep their own settings.** The default organization starts with team overrides allowed for every group, so every team keeps using what it configured. An organization owner or admin can turn that off per group in **Organization → Settings → Team Overrides**.

**Embedding providers become organization-only.** A team's own embedding provider keeps working as before, but it is read-only: the team's page cannot add, edit or delete one any more. To change providers, an organization owner or admin sets the organization's provider and then [switches the teams over](../organization-settings.md#the-embedding-switch-over), which embeds each team's content again and **sends it to the provider, which may charge for it**. Search keeps working during the switch. Teams that had no provider stay on keyword search until the organization has one.

**Copying providers from another team is gone** from the team pages, because teams inherit the organization's providers instead. Copying artifact types between teams stays.

**Teams without any embedding provider:** editing an item now deletes its outdated embeddings. Before, they stayed, and a provider added later could have matched the old text. Keyword search still finds the item.

**Importing a GitHub repository as a new project needs the `project.create` permission.** Members who may not create projects get a 403, as when they create one directly. A repository that already has a project still opens for every member.

**API changes:**

- The team embedding-provider writes (create, update, delete, validate, and copy from another team) answer 403 `EMBEDDING_PROVIDER_ORGANIZATION_ONLY` and are deprecated. They will be removed in a later release. Reading, coverage, reprocess and clear are unchanged.
- Copying a model provider from another team still works, but is deprecated.
- A team's model provider list now also contains the organization's providers, marked `inherited: true` and without URL, configuration or key. They cannot be edited through the team.
- Statuses and artifact types carry a `source` of `system`, `organization` or `team`, and the `vibexp_io_list_statuses` MCP tool returns the organization's statuses too.
- A team write that the organization's policy refuses answers 403 `TEAM_OVERRIDE_NOT_ALLOWED`. While overrides are allowed, which is the default, nothing is refused.
- Saving a team email provider without its secret is now a 400 when the provider type, the SMTP host, port or username, or the Mailgun domain or base URL changes. Send the secret again with such a change.
- The freshness settings and rule `PUT` endpoints reject a missing field or `null` for `enabled`, `reversibility_enabled`, `interval_seconds`, `resource_types` or `threshold_days` with a 400, instead of filling in zero.

**The embedding concurrency limit is per provider**, not per team. Teams that share one provider share its limit.

**The audit log has four new operations:** organization settings changed, and embedding switch-over started, completed and failed.

**There is no downgrade.** The release changes the database. Take a backup, for example with `pg_dumpall`, before you upgrade; going back means restoring it.

### Organization members, roles and invitations (v0.22.0)

The organization that v0.21.0 added now has members, roles and pages: see [Organization members & roles](../organization-members-and-roles.md). There are no configuration changes. **The main change on the day of the upgrade: only organization owners and admins can create teams.**

**Back up the database first.** The first start runs migration `029_consolidated`, and v0.21.0 does not start on the migrated database. Going back means restoring a backup, taken for example with `pg_dumpall`.

**Make sure the organization has an owner.** Instance admins became its owners with v0.21.0. If your instance never had an [instance admin](instance-admin.md), the organization has no owner, and after this upgrade nobody can create teams or send organization invitations. Name one in `INSTANCE_ADMIN_EMAILS` (`auth.instance_admins`) and restart: while there is no owner, every start makes the current instance admins owners. An account whose email address is not verified yet becomes an owner once it signs in with a verified one.

**Members can no longer create teams.** They get a `403` from `POST /api/v1/teams` and do not see the **Create team** button. Teams they already own stay theirs. To let someone create teams, an owner or admin makes them an **Admin** on **Organization → Members**.

**Teams are staffed from the organization, not by email.** A team's Owner and Admins now choose **Add members** and pick people who are already in the organization; they join at once. Someone new gets an [organization invitation](../organization-members-and-roles.md#invite-people) from an organization owner or admin, which can assign teams. Team Owners who are plain organization Members can no longer bring new people onto the instance from the web app.

**Pending team invitations become organization invitations.** They keep their link, expiry date, team and team role, and give the organization role Member. Links that were already sent keep working.

**The team invitation endpoints are deprecated** and will be removed in a later release. They still work in v0.22.0, with the same `member.invite` permission:

| Deprecated | Use instead |
| --- | --- |
| `GET /api/v1/teams/{id}/invitations` | `GET /api/v1/organizations/{organization_id}/invitations` |
| `POST /api/v1/teams/{id}/invitations` | `POST /api/v1/organizations/{organization_id}/invitations`, with the team in `team_assignments` |
| `DELETE /api/v1/teams/{id}/invitations/{invitationId}` | `DELETE /api/v1/organizations/{organization_id}/invitations/{invitation_id}` |

The replacements need the organization role Owner or Admin. To add someone who is already in the organization, use `POST /api/v1/teams/{id}/members`. The deprecated `DELETE` answers `409` for an invitation that also assigns other teams.

**Organization owners and admins can manage every shared team**, but not see its content: its name, settings and members, and they can delete it. Private workspaces are excluded. If someone had two private workspaces, v0.21.0 turned the second into an ordinary team, so organization admins can now manage that one and add themselves to it. See [Managing a team you are not in](../organization-members-and-roles.md#managing-a-team-you-are-not-in).

**Everyone sees who is on the instance.** The member directory shows the name and email address of every member to every other member.

**Two daily jobs delete data for good.** They only affect people removed from the organization, 30 days after the removal: their private workspace is deleted with its attachments, and if they belong to no other organization, their account is retired as "Deleted user". Nobody is affected by the upgrade itself. See [The 30-day hold](../organization-members-and-roles.md#the-30-day-hold).

**Accounts with an unverified email address.** They no longer see pending team invitations in the app and use the link in the invitation email instead. The first emailed setup or reset link that verifies an address now also deletes the account's API keys and disconnects its connected tools, so create new keys and connect the tools again afterwards. See [Signing In and Your Account](../account-and-sign-in.md#why-an-invitation-may-not-show-up-in-the-app).

**API clients:** the `role` of a team can now be `manager`, and the `status` of a user in the admin API can be `deleted`. Decide what to show from `permissions`, not from `role`.

### Organizations and unique team slugs (v0.21.0)

This release puts an **organization** above teams, as the base for later features. It changes nothing in how people work: there is one organization per instance, it is created for you, and no page shows it yet. Two things need your attention at the upgrade: team slugs may be renamed, and there is no way back to the old version.

**Every team and user moves into a default organization.** The first start creates an organization named "Default organization" and puts every team and every account in it. Accounts and teams created later join it too. Team membership and roles stay as they are.

**Instance admins become its owners.** This covers the root admins in `auth.instance_admins` and the admins granted in the admin area or by a provider's role mapping. A root admin with no account yet, or without a verified email address, becomes an owner when they sign in. Someone made an instance admin later becomes an admin of the organization. These roles grant nothing extra in this release.

**Team slugs that two owners shared are renamed.** Slugs used to be unique per owner, so two people could each have a team with the slug `engineering`, and a slug sent to the [MCP server](../mcp-server.md#the-team_id-parameter) did not say which one was meant. Slugs are now unique across the instance. The oldest team keeps its slug, and each later one gets a number: `engineering-1`, `engineering-2`. `private-workspace` is reserved for personal workspaces, so a shared team with that slug is renamed as well, and `private-workspace` always means your own.

:::caution[Update anything that names a renamed team by its slug]
Prompts, scripts and AI tool instructions that pass the old slug as `team_id` stop finding the renamed team. For someone who also belongs to the team that kept the slug, they now reach **that** team. Use the new slug, or the team's UUID, which never changes.
:::

To see what was renamed, open the audit log in the admin area and filter by the **Team updated** operation: each rename is an entry by the system, dated at the upgrade, with the old and the new slug. Or ask the database:

```sql
SELECT team_name, metadata->'slug'->>'old' AS old_slug, metadata->'slug'->>'new' AS new_slug
FROM audit_events
WHERE metadata->>'reason' = 'slug_unique_per_organization';
```

An account that had more than one personal workspace, which the app never creates, keeps the one that is its default team. The others become ordinary teams, with their content untouched.

**The audit log export has one more column.** `organization_id` is the last column of the CSV, so scripts that check for an exact header need it added.

**Stop the old version before you start this one.** If an old container still accepts sign-ups while the new one migrates, an account created in that moment belongs to no organization and cannot create a team. The bundled `docker-compose.yml` replaces the container, so it needs nothing special; this matters for rolling updates with several replicas.

**There is no downgrade.** As with every release that changes the database, the old image does not run on the migrated database. Take a database backup, for example with `pg_dumpall`, before you upgrade; going back means restoring it.

### Server-side sessions and single sign-on (v0.19.0)

This release adds [single sign-on](single-sign-on.md) features: instance admins from an OpenID Connect provider's role mapping, and a periodic re-check of signed-in sessions against the provider. **Its defaults need no action**: no provider has a role mapping until an admin sets one. Four things change at the upgrade itself.

**Sessions are stored server-side, and nobody is signed out.** The first start runs migration `024_consolidated`, which among other things adds a `sessions` table. The `vx_session` cookie now carries only a random session id, and the identity provider's access and refresh tokens move into that table, encrypted with `ENCRYPTION_KEY`. A cookie from before the upgrade is converted on its first request, so people stay signed in. Signing out now deletes the stored session, so a copy of the cookie stops working too.

**Rotating `ENCRYPTION_KEY` now ends sessions.** The stored tokens no longer decrypt after a key change, so every session that holds identity-provider tokens answers 401 and its user signs in again. Plan a key rotation as a sign-out of those users.

**Sessions with a refresh token are re-checked.** VibeXP now requests `offline_access` from an OpenID Connect provider that lists it in its discovery document, and refreshes every session that holds a refresh token (OpenID Connect or Google) at least every `auth.session_recheck_interval` (default `15m`, `AUTH_SESSION_RECHECK_INTERVAL` in the published image). A provider that refuses the refresh ends the session. A session that signed in before the upgrade without a refresh token is re-checked only after its next sign-in. See [Access re-check](single-sign-on.md#access-re-check).

**A sign-in in progress during the upgrade fails once.** Every sign-in now sends PKCE and a `nonce`, and a sign-in started on the old version cannot complete on the new one. Starting it again works. Generic OpenID Connect providers no longer receive `access_type=offline`; only Google does.

### Audit log (v0.17.0)

This release adds the [instance audit log](audit-log.md). No configuration is
required, but two things change at the upgrade.

**Audit logging is on from the first start.** Every write, sign-in, team and
admin change is recorded, and each event stores the client's **IP address and
user agent**. Events are kept for **2 weeks**, then deleted by a daily purge.
Both the IP address and the user agent are personal data: if your privacy
policy does not cover them, switch off **Capture IP address and user agent**
or change the retention under **Settings** → **Audit log** in the admin area
before you open the instance to users. See
[Audit log settings](audit-log.md#audit-log-settings).

**One new database migration, `023_consolidated`, runs on the first start.**
It adds the `audit_events` and `instance_audit_settings` tables with their
indexes, and an index on `resource_write_events`.
It needs no action. The [recovery command](lockout-recovery.md) never runs
migrations, so start the server once after the upgrade before you use it.

**v0.17.0 is licensed under AGPL-3.0-or-later.** v0.15.0 and v0.16.0
before it, and v0.18.0 after it, are MIT, and a published release keeps the license it
shipped with. Upgrading straight to v0.18.0 or later needs nothing for the
license. See [Open Source](../open-source/README.md#license).

### Email and password sign-in (v0.16.0)

This release adds [email and password sign-in](password-sign-in.md). **Its
defaults change nothing**: password sign-in is off, and the registration mode
is **Open**, which is how every instance worked until now. Existing sessions
stay valid. Four things happen at the upgrade itself.

**A root instance admin now needs a verified email.** An address listed in
`INSTANCE_ADMIN_EMAILS` (`auth.instance_admins`) holds root admin power only
once its account's email is verified, and no account from before this release
is. Until a root admin signs in again through a provider that reports that same
address as verified (GitHub with a verified primary email, Google, or an OIDC
provider that sends `email_verified`), the account has no admin area, cannot
grant or remove admins, and is not protected from suspension or deletion. Sign
out and back in to restore it. If your provider does not verify email, run
`./main admin auth password set --email <email>` in the container instead
([Lockout recovery](lockout-recovery.md#set-a-root-admins-password)): it marks
the address verified. At every start the server logs one warning per affected
account:

```text
Root instance admin account has no verified email and holds no root admin power; sign in once with a provider that verifies email, or run `vibexp admin auth password set --email <email>`
```

Instance admins granted in the admin area are not affected.

**Email addresses become case-insensitive, and the upgrade stops on a clash.**
The first start runs a database migration that stores every account's email
address in lower case and makes addresses unique regardless of case. If two
accounts differ only by the case of their address (`Ana@example.com` and
`ana@example.com`), nothing can choose between them, so the migration changes
nothing and the server does not start. The log names the accounts:

```text
migration 022 stopped: these accounts have email addresses that differ only by letter case: Ana@example.com (user id …), ana@example.com (user id …). Email addresses become case-insensitive in this release. Nothing was changed. To continue: change the email of, or delete, all but one account in each group; run UPDATE schema_migrations SET version = 21, dirty = false; then start VibeXP again.
```

To continue:

1. For each group it names, change the email of, or delete, every account but
   one.
2. Mark the failed migration as not applied:
   `UPDATE schema_migrations SET version = 21, dirty = false;`
3. Start VibeXP again.

Team invitation addresses are stored in lower case too; that cannot clash.

**One account can hold several sign-in methods.** Sign-in identities move to
their own table, so an account can have a password and several providers. A
sign-in through another provider that reports a **verified** address matching
an existing account connects to that account, but only once the account's own
address is verified. No account from before this release is: until it has
signed in once through its own provider with a verified address, a sign-in
through a different provider is refused with "Sign in the way you did before".
People can see and disconnect their methods under **Settings** → **Account
settings** ([Signing In and Your Account](../account-and-sign-in.md#sign-in-methods)).

**Existing provider accounts get no reset email until their address is
verified.** Accounts created before this release have no record of whether
their address was verified. Such an account gets no forgot-password email
until its next sign-in through a provider that reports the address verified,
and an administrator cannot email it a reset
link either. Someone who can no longer use their provider needs an
administrator to show them a reset link and hand it over
([Reset or remove a password](password-sign-in.md#reset-or-remove-a-password));
for a root admin, use the recovery command or the setup page instead. A
provider sign-in verifies the address only when the provider reports that same
address as verified.

Nothing else needs action. To use passwords, switch them on under
**Settings** → **Authentication** → **Sign-in and registration**, and
[configure an email provider](instance-email.md) so that people can reset
their own passwords.

### Company branding moved to Site info (v0.15.0)

The company branding of an instance (its name, logo, support and legal links)
is no longer configured with `frontend.*` keys or `VITE_*` variables. It is
**site info** now: stored in the database and edited by an instance admin in
the admin area under **Settings** → **Site info**. See
[Site Info (Branding)](site-info.md).

These seven config keys are removed:

`frontend.site_name`, `frontend.site_legal_name`, `frontend.site_url`,
`frontend.terms_url`, `frontend.privacy_url`, `frontend.support_email`,
`frontend.brand_logo_url`.

So are the seven `VITE_*` variables that carried the same values:

`VITE_SITE_NAME`, `VITE_SITE_LEGAL_NAME`, `VITE_SITE_URL`, `VITE_TERMS_URL`,
`VITE_PRIVACY_URL`, `VITE_SUPPORT_EMAIL`, `VITE_BRAND_LOGO_URL`.

In the published image, `VITE_SITE_NAME`, `VITE_SITE_URL`, `VITE_SUPPORT_EMAIL`
and `VITE_BRAND_LOGO_URL` were the ones the image's own configuration read from
the container environment. The other three took effect only through their
`frontend.*` key in a mounted `config.yaml`, or in a frontend you built
yourself.

:::danger[Nothing is imported, and you may get no warning]
Unlike the other settings that moved to the admin area in v0.15.0, these values
are **not** imported. After the upgrade the instance shows VibeXP's own name and
logo, and no support, terms or privacy links, until you enter the values again.

Whether the server tells you depends on how you set them:

- **In a mounted `config.yaml`**: the file still loads. For each of the keys
  above that has a non-empty value, the server logs one warning,
  `config key "frontend.site_name" is deprecated: ...`, and it logs it again on
  **every** start until you delete the key.
- **Only as environment variables**, which is the usual Docker and Docker
  Compose setup: there is **no warning at all**. The configuration baked into
  the image no longer reads those variables, so the server never sees them.
:::

What to do after upgrading:

1. Sign in as an instance admin and open the admin area, then **Settings** →
   **Site info**. If you have no instance admin, set `INSTANCE_ADMIN_EMAILS`
   first (see [Instance Admin Portal](instance-admin.md)).
2. Enter the values again. The old settings map to the fields like this:

   | Old key / variable | Site info field |
   | --- | --- |
   | `frontend.site_name` / `VITE_SITE_NAME` | **Company name** |
   | `frontend.site_url` / `VITE_SITE_URL` | **Website** |
   | `frontend.support_email` / `VITE_SUPPORT_EMAIL` | **Company email** (the Support link falls back to it) |
   | `frontend.terms_url` / `VITE_TERMS_URL` | **Terms of service URL** |
   | `frontend.privacy_url` / `VITE_PRIVACY_URL` | **Privacy policy URL** |
   | `frontend.brand_logo_url` / `VITE_BRAND_LOGO_URL` | **Logo URL** |
   | `frontend.site_legal_name` / `VITE_SITE_LEGAL_NAME` | None. The copyright line uses the company name |

   Two defaults are gone with the keys. The terms and privacy links used to
   fall back to `/terms-and-conditions` and `/privacy-policy` under the site
   URL; now a link shows only when you enter its URL. The brand logo used to be
   only the link-preview image of a shared prompt; **Logo URL** is shown across
   the app and in emails.
3. Delete the keys from `config.yaml` and the variables from your deployment.

**The privacy policy URL has one home now.** It used to be an email setting as
well, printed in the email footer. In v0.15.0:

- The `email.privacy_policy_url` config key is removed. Like the keys above, a
  `config.yaml` that still sets it loads with a warning on every start, and the
  value is ignored, not imported.
- A privacy policy URL already **stored in the database** with the instance
  email settings is moved into site info automatically, by migration `021`. It
  is skipped, and the stored value dropped, when the value is empty, is the old
  placeholder `https://example.com/privacy-policy`, is longer than 2048
  characters, or site info already has a privacy policy URL.
- The admin email settings API (`/api/v1/admin/settings/email`) no longer
  returns `privacy_policy_url`, and a request that still sends it gets `400`.

After upgrading, check **Privacy policy URL** on the Site info page: it is what
the email footer, the sign-in page and the user menu link to.

### Sign-in providers and the access allowlist moved to the database (v0.15.0)

The sign-in providers (Google, GitHub, OIDC) and the access allowlist are no
longer read from `config.yaml`. They are stored in the database, with each
client secret encrypted, and an instance admin edits them in the admin area
under **Settings** → **Authentication**: see
[Authentication & MCP Auth](authentication.md). A change there applies with no
restart. The `auth.providers`, `auth.provider`, `auth.google`, `auth.github`,
`auth.oidc` and `auth.access_allowlist` keys are **deprecated**.

**If you run the published image with environment variables**, which is the
usual Docker and Docker Compose setup, these are the variables that feed those
keys, and all of them are deprecated:

`AUTH_PROVIDER`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
`GOOGLE_REDIRECT_URI`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`,
`GITHUB_REDIRECT_URI`, `OIDC_ISSUER_URL`, `OIDC_CLIENT_ID`,
`OIDC_CLIENT_SECRET`, `OIDC_REDIRECT_URI`, `AUTH_ALLOWED_DOMAINS`,
`AUTH_ALLOWED_EMAILS`.

These stay exactly as they are: `INSTANCE_ADMIN_EMAILS`,
`SESSION_ENCRYPTION_KEY`, `ENCRYPTION_KEY`, `OAUTH_AS_ISSUER_URL`,
`MCP_RESOURCE_URI` and `FRONTEND_BASE_URL`. A multi-provider list set as
`auth.providers` in a mounted `config.yaml` is handled the same way as
`AUTH_PROVIDER`.

**What v0.15.0 does at startup.** Providers and the allowlist are handled
separately, and you do not have to do anything for sign-in to keep working:

- **Providers.** If the database holds no provider, the server imports every
  provider that was enabled (named in `AUTH_PROVIDER` or `auth.providers`) and
  complete (a client ID and a client secret, plus the issuer URL for OIDC).
  Each keeps its name as its slug (`google`, `github`, `oidc`) and the label it
  had on the sign-in page, so the sign-in page does not change. The set is
  stored all at once or not at all. A provider that is not imported is logged
  at `WARN` as `A config.yaml auth provider was not imported`, with the reason:
  for example credentials set for a provider that was not enabled, or a
  missing secret.
- **Allowlist.** If the database holds no allowlist, the server imports
  `AUTH_ALLOWED_DOMAINS` and `AUTH_ALLOWED_EMAILS`. An entry that is not a
  valid domain or email address is dropped and logged, and the rest is kept.
  If no entry is valid, nothing is imported, the server logs an error, and
  sign-in is open to everyone the providers accept.

For an upgrading instance this happens on the first start of v0.15.0. Nothing
in the import can stop the server: a failure is logged and the instance starts
with what is stored.

**While something is stored, the database wins.** The variables are ignored:
changing `GOOGLE_CLIENT_SECRET` or `AUTH_ALLOWED_DOMAINS` and restarting no
longer changes anything. While any of them is still set, the server logs a
deprecation warning on every start, one per key, beginning
`config key "auth.provider" is deprecated`.

**With nothing stored, the variables are imported again.** The check is made
at every start, and it looks only at whether a provider (or an allowlist) is
stored. So if an admin deletes every provider, or uses **Reset to open
access** on the allowlist, while the variables are still set, the next restart
brings the old values back. The same goes for an allowlist removed with the
`allowlist clear` recovery command.

**The redirect URI is no longer configurable.** Every provider now redirects
to `<FRONTEND_BASE_URL>/api/v1/auth/callback`, and `GOOGLE_REDIRECT_URI`,
`GITHUB_REDIRECT_URI` and `OIDC_REDIRECT_URI` are ignored. Earlier releases sent
whatever those variables held. If the value you had set is anything other than
`<FRONTEND_BASE_URL>/api/v1/auth/callback`, the provider's console is
registered with an address VibeXP no longer uses, and it will refuse every
sign-in after the upgrade. The server logs a `WARN` naming the provider and
both addresses when it sees this, but by then sign-in is already failing.

**The allowlist is now enforced on every request, not only at sign-in.** A
signed-in user whose address no longer matches is signed out on their next
request. Root admins (`INSTANCE_ADMIN_EMAILS`) are always allowed; see
[Restricting who can sign in](authentication.md#restricting-who-can-sign-in-optional).

**A new instance needs none of these variables.** With no provider stored and
none to import, the server logs a one-time `SETUP URL` at startup instead: see
[First-run setup](authentication.md#first-run-setup).

:::caution[Check the redirect URI before you upgrade]
A sign-in provider that rejects the redirect URI locks out everyone who uses
it. Compare what is registered in the provider's console with
`<FRONTEND_BASE_URL>/api/v1/auth/callback` before you pull the new image, and
add that address there if it is missing. Most providers accept several
redirect URIs, so you can add it next to the old one.
:::

Who is affected: every instance that signs users in through Google, GitHub or
an OIDC provider, or that sets an access allowlist. An instance used only on
localhost with dev login is not.

What to do:

1. **Before upgrading**, make sure `<FRONTEND_BASE_URL>/api/v1/auth/callback`
   is registered as a redirect URI in each provider's console.
2. **Before upgrading**, make sure `INSTANCE_ADMIN_EMAILS` names at least one
   address you can sign in with. Only an instance admin can open the new
   settings page (see [Instance Admin Portal](instance-admin.md)).
3. Pull the new image and restart. In the logs, look for
   `Imported the config.yaml auth providers into the database` and, if you had
   an allowlist, `Imported the config.yaml auth.access_allowlist into the
   database`. Read any `was not imported` warning next to them.
4. Sign in, open the admin area and then **Settings** → **Authentication**.
   Check that each provider you expect is listed and enabled, and that the
   **Access allowlist** card shows **Restricted** with your domains and
   addresses if you had an allowlist.
5. Remove the thirteen environment variables above from your deployment, or
   the six keys from a mounted `config.yaml`. From now on, change these
   settings in the admin area.

Do step 5 soon, not eventually. While the variables remain they can bring back
a provider or an allowlist you removed, and they are scheduled to become a
startup failure: no earlier than the second minor release after v0.15.0, the
server will refuse to start while any of them is still set.

If sign-in does not work after the upgrade, see
[Lockout Recovery](lockout-recovery.md).

### Status fields are open strings in the API clients (v0.15.0)

v0.15.0 lets a team add [custom statuses](../statuses.md) to its prompts,
artifacts, blueprints and memories, so the `status` of a resource is no longer
one of a fixed list.

**What changed.** In v0.14.0 the OpenAPI schemas `PromptStatus`,
`ArtifactStatus`, `BlueprintStatus` and `MemoryStatus` were closed enums. In
v0.15.0 each is a plain string of at most 50 characters. The two API clients,
`@vibexp/api-client` and `github.com/vibexp/api-client-go`, are generated from
that spec, so their releases built from the v0.15.0 spec type these four as
plain strings too. In the Go client each is now an alias of `string`, with no
status constants.

**Who is affected.**

- Code built on either API client that uses the generated status enum type or
  its constants, or that switches exhaustively over it. It has to change when
  you update the client: Go code that names a generated status constant no
  longer compiles, and a switch that used to cover every value no longer does.
- Any API consumer that assumes a response `status` is one of the old values,
  whatever client it uses. Nothing differs until a team creates a custom
  status; from then on a resource can come back with a value such as
  `in-review`.

**What to do.** Treat `status` as a string. Compare it against the values you
care about and give every switch a default branch for the ones you do not know.
To learn which statuses a team has, and which of them are live, call
`GET /api/v1/{team_id}/statuses?resource_type=<type>`.

Requests are not loosened by this: a `status` the team does not have is still
rejected with `400`, on writes and on list filters.

### Prompts in any status except draft can be exposed over MCP (v0.15.0)

**What changed.** v0.14.0 exposed a prompt over MCP only when its status was
`published` and **Available in MCP** (`mcp_expose`) was on. v0.15.0 exposes
every prompt that is **not a `draft`** and has `mcp_expose` on, both as a
native MCP prompt and through `vibexp_io_render_prompt`.

**Who is affected.** Nobody on the day of the upgrade: until a team adds a
custom prompt status, every prompt is `draft` or `published`, and those two
behave as before. It starts to matter the first time a team gives a prompt a
[custom status](../statuses.md). A prompt in a status such as `in-review` or
`deprecated` is served to connected MCP clients like a published one, because a
custom status is always live.

**What to do.** If your team used "not published" to mean "not visible to AI
tools", keep such prompts in `draft`, or turn **Available in MCP** off on them.
A custom status does not hide a prompt.

### Search ranking and AI summary defaults moved to Admin → Settings (v0.15.0)

The instance-wide search ranking defaults and AI summary defaults are no longer
read from `config.yaml`. They are stored in the database, and an instance admin
edits them in the admin area under **Settings** → **Search** and **Settings** →
**AI Summary**: see
[Search & AI Summary Settings](search-and-ai-summary-settings.md). The `search:`
and `ai_summary:` sections are **deprecated**, and so are the four environment
variables that feed `ai_summary:` in the published image:

`AI_SUMMARY_ENABLED`, `AI_SUMMARY_TOP_N`, `AI_SUMMARY_REQUEST_TIMEOUT`,
`AI_SUMMARY_STYLE`.

The published image has no `search:` section and no environment variables for
it, so search values can only come from a `config.yaml` you mounted yourself.

**What v0.15.0 does at startup.** Each section is handled on its own. The
server compares the section's effective values with the built-in defaults and
checks whether settings are already stored in the database:

| Section's values | Nothing stored yet | Settings already stored |
| --- | --- | --- |
| Same as the built-in defaults | Nothing happens | Nothing happens |
| Different from the built-in defaults | The section is imported, with an **Imported** entry in the page's change history | The section is ignored, with a warning in the log at every start |

For an upgrading instance with tuned values, the import happens on the first
start of v0.15.0, and the log line names the section. The check is made at
every start, though, and it looks only at whether settings are stored. The
import never stops the server from starting.

Two details:

- An invalid `ai_summary:` section logs an error, imports nothing, and leaves
  the built-in defaults in effect. An invalid `search:` section still stops the
  server at startup, as it did before.
- `ai_summary.max_top_n` and `ai_summary.max_output_tokens_ceiling` are ignored
  and never imported. A non-default value only logs a warning.

**Teams are no longer capped by the instance.** Before v0.15.0, `max_top_n`
(default 10) and `max_output_tokens_ceiling` (default 4096) bounded what a team
could choose for its own AI summary settings. They no longer bound anything:
every team may choose up to **10** results and **32768** response tokens. On an
instance that never touched these keys, the limit on a team's response length
therefore rises from 4096 to 32768 tokens. If you lowered either key to cap
your teams, that cap is gone too. There is no replacement setting.

**Who is affected:** instances with a `search:` or `ai_summary:` section that
differs from the built-in defaults, including an instance that sets any of the
four `AI_SUMMARY_*` variables to a non-default value. If you never changed
these values, nothing is imported; the only change is the higher limit on a
team's response length described above.

**What to do:**

1. Upgrade and start v0.15.0.
2. As an instance admin, open **Settings** → **Search** and **Settings** →
   **AI Summary** in the admin area and check the values. An imported page
   shows the badge **Customized**.
3. Remove the `search:` and `ai_summary:` sections from a mounted
   `config.yaml`, and unset the four `AI_SUMMARY_*` variables. From now on,
   change these values in the admin area.

Do step 3 before the next minor release: both sections and the `AI_SUMMARY_*`
variables are scheduled for removal there, and a leftover section is planned to
stop the server from starting. Removing them now also avoids a surprise: while
a non-default section remains, **Reset to defaults** on the matching admin page
is undone at the next restart, because the section is imported again.

### Instance email moved to Admin → Settings → Email (v0.15.0)

The provider your instance sends its own mail through (invitations,
notifications and digests for every team without a provider of its own, and all
support requests) is no longer read from `config.yaml`. It is stored in the database,
with its credential encrypted, and an instance admin edits it in the admin area
under **Settings** → **Email**: see [Instance Email](instance-email.md). The
`email:` section and the environment variables that feed it in the published
image are **deprecated**:

`EMAIL_PROVIDER`, `EMAIL_FROM_ADDRESS`, `SMTP_HOST`, `SMTP_PORT`,
`SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_TLS_MODE` (added in v0.19.0), `MAILGUN_BASE_URL`, `MAILGUN_DOMAIN`,
`MAILGUN_SENDING_KEY`, `POSTMARK_SERVER_TOKEN`, `SENDGRID_API_KEY`.

`email.contact_recipient_address` and `email.postmark.message_stream` have no
environment variable and exist only in a mounted `config.yaml`; they are
deprecated with the rest.

**What v0.15.0 does at startup.** If the database holds no instance provider
and the section is populated, the server imports it: provider, settings, sender
address, contact recipient and the selected provider's credential. For an
upgrading instance that happens on the first start of v0.15.0. The check is
made at every start, though, and it looks only at whether a provider is
stored. "Populated" means the section could actually have sent
mail:

| `EMAIL_PROVIDER` | Imported when |
| --- | --- |
| `smtp` (the default) | host and port are set, and either a password is set or the host and port are not the built-in `smtp.gmail.com:587` |
| `mailgun` | the sending domain and the sending key are set |
| `postmark` | the server token is set |
| `sendgrid` | the API key is set |

Two cases import **nothing**, and leave the instance with no mail:

- **Mail was never configured.** The published image defaults to
  `smtp.gmail.com:587` with no password, which is not a working configuration,
  so it is not imported.
- **No usable from address.** The import needs `EMAIL_FROM_ADDRESS`, or an
  `SMTP_USERNAME` that is itself an email address. With neither, the server
  logs an error and imports nothing.

Only the credential of the selected provider is taken; a key set for another
provider is left behind. None of this can stop the server: whatever goes wrong
with the import is logged, and the instance starts with mail unconfigured.

**While a provider is stored, the database wins.** Whether it was stored by the
import or by an admin, the section is ignored: changing `SMTP_HOST` and
restarting no longer changes anything. While the section is still populated the
server logs a deprecation warning on every start.

**With nothing stored, the section is imported again.** That has two
consequences. If the import was skipped for a missing from address, set
`EMAIL_FROM_ADDRESS` and restart instead of retyping the form. And if an admin
uses **Remove configuration** while the variables are still set, the next
restart brings the old provider and its credential back.

:::caution[Check that mail still works after the upgrade]
An instance with no stored provider discards its mail without an error, so a
failed or skipped import shows up as invitations that never arrive. Verify it
rather than assuming it.
:::

What to do after upgrading:

1. Sign in as an instance admin and open the admin area, then **Settings** →
   **Email**. Configuring mail needs an instance admin: if you have none, set
   `INSTANCE_ADMIN_EMAILS` first (see [Instance Admin Portal](instance-admin.md)).
2. Check that the status card names your provider and that **Change history**
   lists an **Imported from config.yaml** entry.
3. Press **Send test email**. The message goes to your own account address.
4. If nothing was imported, fill in the form on that page and save it.
5. Remove the eleven environment variables above from your deployment, or the
   `email:` section from a mounted `config.yaml`. Until you do, a restart after
   **Remove configuration** imports them again.

The privacy policy URL from the `email:` section is not carried over: it is
part of site info now. See
[Company branding moved to Site info](#company-branding-moved-to-site-info-v0150).

The `email:` section will be removed in the next minor release, where a
`config.yaml` that still contains it will stop the server from starting. Do
step 5 before that upgrade.

### Prompt label filter now matches any label (v0.13.0)

v0.13.0 changes what `?labels=` means on the prompt list endpoint,
`GET /api/v1/{team_id}/prompts`, so that it behaves the same as on artifacts,
blueprints and memories. Nothing in the database changes; only the answers to
requests that already worked do.

- **Any, not all.** `?labels=a,b` used to return only prompts carrying **both**
  `a` and `b`. It now returns prompts carrying **at least one** of them, so
  adding a label to the filter widens the result instead of narrowing it.
- **New `400` responses.** A filter naming more than **25** labels, or a label
  longer than **50** characters, used to be passed to the database as it was.
  It is now rejected with `400`.
- **Empty entries are ignored.** `?labels=a,,b` and `?labels=a,` used to match
  no prompt at all, because no prompt carries an empty label. They now filter on
  `a` and `b`, and on `a`. Each entry is also trimmed, so `?labels=a, b` now
  filters on `b` rather than on ` b`.

If a script relied on the old all-of behaviour, filter on one label and check
the rest on the client (every prompt in the response carries its `labels`), or
send the request once per label and intersect the results. See
[Labels](../labels.md#filtering-by-label) for how the filter works on every
resource type.

### Memory `metadata.tags` moved into `labels` (v0.13.0)

v0.13.0 gives every resource type one taxonomy. Its database migration, `016`,
adds a `labels text[] NOT NULL DEFAULT '{}'` column with a GIN index to
`artifacts`, `blueprints` and `memories` (prompts already had one), and then
**moves each memory's `metadata.tags` into `labels` and removes the `tags` key
from `metadata`**. That is a rewrite of existing rows, not only a new column, so
it is worth knowing what it does before you upgrade.

:::caution[A long tag list is narrowed, not preserved]
The backfill normalises tags the way the server still normalises `metadata.tags`
sent by an old client (explicit `labels` over the limits are rejected instead).
Each tag is trimmed, empty ones are dropped, duplicates collapse to the first
occurrence, each tag is truncated to **50 characters**, and a memory keeps at
most its first **10** tags. A memory that had 15 distinct tags ends up with 10
labels, and the other 5 are gone from it. If that matters to you, take a backup,
or export every memory's `metadata.tags` first:

```sql
SELECT id, metadata->'tags' FROM memories
 WHERE jsonb_typeof(metadata->'tags') = 'array';
```
:::

The rest of the migration:

- **Only an array is moved.** A `tags` value that is not a JSON array (a string,
  a number, an object) is ordinary metadata that happens to share the name: the
  migration leaves it in `metadata` untouched.
- **Nothing looks freshly edited.** The trigger that bumps `updated_at` is
  suspended for the backfill, so migrated memories keep their timestamps, and
  search recency ranking and freshness still reflect real edits.
- **Whitespace.** The backfill trims ASCII whitespace. A tag carrying a
  non-ASCII space (a non-breaking space, say) keeps it until the memory's labels
  are next saved: any edit from the web app does that, but an API or MCP update
  that omits `labels` does not.
- **Old clients keep working, with one catch.** A client that still sends
  `metadata: {"tags": [...]}` on a memory has those tags folded into `labels` by
  the server (normalised and capped the same way, never rejected), so nothing
  puts the key back. But on an **update**, `metadata.tags` sent without
  `labels` **replaces** the memory's labels with those tags, dropping any label
  added since. Move such scripts over to `labels`.
- **Rolling back** (running 016's down migration) writes each memory's `labels`
  back to `metadata.tags`, except where `metadata` already holds a non-array
  `tags` value: that value is kept, and that memory's labels are lost with the
  dropped column. The same down migration also drops the `labels` column on
  artifacts and blueprints, whose labels are not saved anywhere, and the memory
  `title` column that v0.13.0 added alongside it, so every memory title goes
  too.

After the upgrade, the memory create and edit forms still show a **Tags** card
next to the new **Labels** input, and the memory list a **Tags** column. Both
read `metadata.tags`, so they are empty for every migrated memory: your tags are
in **Labels**. Anything typed into the Tags card is folded into `labels` on save,
after the labels already set, so existing labels are never lost; tags beyond the
10-label cap are dropped without an error.

The same release changes the prompt list filter: see
[Prompt label filter now matches any label](#prompt-label-filter-now-matches-any-label-v0130).

### Bundled Postgres upgraded from 16 to 17 (v0.10.0)

The Postgres image shipped in the combined-image `docker-compose.yml` moved from
`pgvector/pgvector:pg16` to `pgvector/pgvector:pg17`. Postgres data files are
**not compatible across major versions**, so a Postgres 17 image started on a
data directory created by Postgres 16 refuses to start. If you run the bundled
Postgres with a populated data volume, you must dump-and-restore (or
`pg_upgrade`) the volume once before pulling the new image. Managed / external
Postgres is unaffected: the pin only governs the bundled container.

→ [Upgrading Postgres to 17](postgres-pg17-migration.md)

### Cookie consent removed, GTM now loads on the container ID alone (v0.10.0)

`VITE_GTM_ENABLED` no longer exists. Google Tag Manager loads whenever
`VITE_GTM_ID` is set, with no separate on/off flag. **If you had a GTM ID set
but the flag off, GTM will now load.** Unset `VITE_GTM_ID` before you upgrade if
you do not want that.

Remove `VITE_GTM_ENABLED` from your environment. The backend ignores it, so
leaving it in place is harmless but misleading.

The cookie-consent banner is gone too, along with the Consent Mode v2 bootstrap
and the login-time auto-grant. A self-hosted deployment should not inherit the
maintainer's compliance model, so consent is now yours to configure inside your
own tag container. Consent decisions stored in browsers are evicted on next
load, not migrated.

### GitHub App configuration moved to per-team settings (v0.9.0)

GitHub App credentials used to be instance-wide: one App in `config.yaml`,
shared by every team. They are now registered **per team** and stored encrypted
in the database. You must delete the top-level `github:` section from your
`config.yaml` or the backend refuses to start, drop the `GITHUB_APP_*` /
`GITHUB_WEBHOOK_*` environment variables, and re-register the App on each team
that uses the integration.

This does **not** affect `auth.github`, the GitHub web-login OAuth client.

→ [Migrating to per-team GitHub Apps](github-app-migration.md)
