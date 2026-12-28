# Instance Admin Portal

The **instance admin portal** gives operators of a self-hosted VibeXP instance-wide counts, the instance's audit log and the instance's own settings. It is meant for whoever runs the deployment, not for day-to-day team collaboration.

## Instance admin vs team roles

An instance admin is an **instance-wide operator role**, separate from the [team roles](../team-roles-and-permissions.md) (owner, admin, member) that govern a single team and separate from the [organization roles](../organization-members-and-roles.md) (owner, admin, member) that govern an organization.

An instance admin runs the deployment: instance settings, the instance audit log, account-level actions and the [organization lifecycle](organizations.md). They do not browse member directories, team or project lists, or what teams wrote inside organizations.

The two roles meet at the start on a single-organization instance: the instance admins become the default organization's first owners, and someone made an instance admin later becomes an organization admin while there is only one organization. See [Who is an owner to begin with](../organization-members-and-roles.md#who-is-an-owner-to-begin-with). An instance that never had an instance admin has no organization owner, and nobody can create teams or send organization invitations.

The role is dormant by default: with no instance admins configured, no one has the role.

## Root admins and granted admins

There are two kinds of instance admin. Both open the same portal; they differ in where the role comes from and in who can change it. Since v0.19.0 there is a third source, an identity provider's role mapping: see [Admins from the identity provider](#admins-from-the-identity-provider).

| | Root admin | Granted admin |
| --- | --- | --- |
| Defined in | The server configuration: `auth.instance_admins`, or `INSTANCE_ADMIN_EMAILS` in Docker | The database, from the admin area |
| Added or removed by | Editing the configuration and restarting | A root admin, with no restart |
| Can grant or remove other admins | Yes | No |
| Exempt from the [access allowlist](authentication.md#restricting-who-can-sign-in-optional) | Yes | No |
| Can be suspended, deleted or have the role removed in the admin area | No (once its email is verified) | Yes |

Root admins are the trust root of the instance. Because they come from the configuration and not from stored data, whoever operates the server can always restore admin access by editing it, and, for an account whose email is not verified, by running the [recovery command](lockout-recovery.md#set-a-root-admins-password).

### Root admins need a verified email

Since v0.16.0, an address listed in the configuration holds root admin power only once its account's email is **verified**. An address is verified by a sign-in through a provider that reports that same address as verified, by completing an emailed setup or reset link, by the setup page's **Use email and password**, or by the recovery command `./main admin auth password set --email <email>`. Accounts from before v0.16.0 have no verified address until then.

Until it is verified, a root admin account has no admin portal, cannot grant or remove admins, and is not protected from suspension or deletion. At every start, the server logs one warning per such account:

```text
Root instance admin account has no verified email and holds no root admin power; sign in once with a provider that verifies email, or run `vibexp admin auth password set --email <email>`
```

Granted admins are not affected.

### Name the root admins

Root admins are matched by email, **case-insensitive**. Configure them one of two ways:

- **Config file**: set `auth.instance_admins` to a YAML list of emails in `config.yaml`.
- **Docker env var**: set `INSTANCE_ADMIN_EMAILS` to a comma-separated list of emails. The shipped `config.docker.yaml` wires this in as `instance_admins: "${INSTANCE_ADMIN_EMAILS:-}"`.

```yaml
# config.yaml
auth:
  instance_admins:
    - alice@example.com
    - bob@example.com
```

```bash
# Docker
INSTANCE_ADMIN_EMAILS=alice@example.com,bob@example.com
```

Name at least one before you set up sign-in: [first-run setup](authentication.md#first-run-setup) finishes when a root admin signs in.

### Grant the role to someone else

Open **Settings** → **Authentication** in the portal. The **Instance admins** card lists the root admins, each with a **Server configuration** badge, followed by the granted admins with a **Granted** badge and the date each was granted, and the admins from an identity provider with an **Identity provider** badge.

A root admin sees a **Grant instance admin to** field on that card: enter the email address of an existing, active user and press **Grant**. **Remove** next to a granted admin takes the role away again: they keep their account and their teams, and lose the portal on their next request. A granted admin who is suspended does not hold the role while suspended.

A granted admin sees the same list without those controls. A root admin cannot be granted or removed here, since their role comes from the configuration. The list shows the configured addresses whether or not the account holds root admin power yet.

### Admins from the identity provider

Since v0.19.0 an OpenID Connect sign-in provider can carry a role mapping: a claim, such as `groups`, and the values that make a user an instance admin. Such an admin is listed with the **Identity provider** badge, the provider's name and the value that matched. They have the powers of a granted admin, not of a root admin, and their role follows the identity provider: it is evaluated at every sign-in and every session re-check, so it can only be changed there or in the role mapping, not with **Remove**. A root admin cannot grant the role to someone who already holds it through a role mapping. Clearing the mapping, disabling the provider or deleting it ends the role at once; changing the claim or the admin values takes effect at each user's next sign-in or re-check. See [Single Sign-On](single-sign-on.md#admin-sources).

Root admins are never added or removed by a role mapping, which is what makes them the break-glass path when the identity provider or the mapping is wrong.

See [Authentication & MCP Auth](authentication.md) for how sign-in is configured, and the [Configuration reference](../../developer-guide/deployment/configuration-reference.md) for all config options.

## What it unlocks

Instance admins get an **`/admin` portal** in the web app, reachable from the **Admin Portal** entry in the user menu:

- **Dashboard**: instance-wide counts, such as users, teams, projects, prompts and API keys, and the running backend version.
- **Organizations**: create, rename, appoint owners, suspend, reactivate, schedule 30-day deletion and move shared teams between organizations, with aggregate counts only. See [Running Several Organizations](organizations.md).
- **Accounts**: look up an account by exact email address (showing account identity and the names of its active organizations only) to edit, suspend, reactivate, issue sign-in links, remove passwords or delete the account.
- **Audit**: the [instance audit log](audit-log.md), with sign-ins, account changes, organization lifecycle, team moves and instance settings. Events of teams and organizations are in each [organization's audit log](../organization-members-and-roles.md#the-organizations-audit-log). The retention of both is set here, under **Settings** → **Audit log**: 2 weeks by default, up to 52.

### Accounts and deleting an account

Day-to-day member, team and project management lives in each organization's **Organization** area: see [Look at members, teams and projects](../organization-members-and-roles.md#look-at-members-teams-and-projects).

Account-level actions stay with instance admins, in **Admin Portal → Accounts** (exact email lookup) and on the **Account** tab of a member's page inside an organization you belong to. To create an account, use **New user** on **Organization → Members**: see [Create users and hand over setup links](password-sign-in.md#create-users-and-hand-over-setup-links). Every setup or password-reset link an instance admin issues writes an audit event into every active organization that account belongs to.

Removing someone who left one organization is done on **Organization → Members**: it keeps their private workspace for 30 days so it can be [restored or transferred](../organization-members-and-roles.md#the-30-day-hold) without affecting their other organizations.

Deleting an account retires it across the whole instance:

- Shared teams they own pass automatically to the longest-standing active owner (or admin) of each team's organization. A delete is still refused if the person is the only owner of an organization, or owns a team in an organization with nobody to take it.
- Each of their private workspaces is **frozen for 30 days** (so the organization's owners and admins can transfer it to a shared team) and purged afterwards by the daily job. A deleted account cannot be restored.
- What they wrote in shared teams stays, written by "Deleted user". A deleted or retired account cannot be suspended, reactivated or given a sign-in link.

### Settings

Since v0.15.0 the portal is also where the instance's settings are edited, under **Settings**:

- **Authentication**: password sign-in and the registration mode, the sign-in providers, the access allowlist, the instance admins, and a change history with a tab for each (**Providers**, **Allowlist**, **Admins**, **Setup**, and since v0.16.0 **Sign-in policy**). See [Authentication & MCP Auth](authentication.md). If a change there locks you out, see [Lockout Recovery](lockout-recovery.md).
- **Site info**: the company name, logo and links shown across the instance and in its emails. See [Site Info (Branding)](site-info.md).
- **Email**: the instance's outbound mail. See [Instance Email](instance-email.md).
- **Search** and **AI Summary**: the search ranking and AI summary defaults. See [Search & AI Summary Settings](search-and-ai-summary-settings.md).
- **Audit log** (since v0.17.0): how long audit events are kept, and whether new ones capture the client IP address and user agent. See [Audit log settings](audit-log.md#audit-log-settings).

## Not advertised to non-admins

The portal is invisible unless you hold the role:

- The `/api/v1/admin` API returns **404 (Not Found)**, not 403, to non-admins and unauthenticated callers, so the surface is never advertised.
- The **Admin Portal** menu entry appears only for instance admins.
- The `is_instance_admin` flag is exposed on `GET /auth/me`, and the web app uses it to show the entry and guard the routes.
