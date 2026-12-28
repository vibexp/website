# Email Provider

An organization can bring its own email provider so notifications, daily
digests and organization invitations go out through the organization's account,
from its own address, instead of the instance-wide provider.

The **daily digest** always uses the
[organization's provider](../organization-settings.md#email-provider), or the
instance's when the organization has none.

Every team **inherits its
[organization's provider](../organization-settings.md#email-provider)**, or the
[instance provider](../self-hosting/instance-email.md) when the organization has
none; no setup is required on the team's side. Teams can no longer add or edit
email providers of their own. Any team email provider created before v0.26.0
is **legacy and read-only** (team admins can still remove it so stored
credentials are never stuck, and organization admins can copy it to the
organization before switching over). Support mail uses the instance provider,
and [organization invitations](../organization-members-and-roles.md#invite-people)
use the organization's or the instance's provider.

If neither the organization nor the instance has a provider, team mail is
discarded: it is not queued, and no error is shown. An organization admin sets
one under **Organization → Settings → Email Provider**, or an instance admin
sets a fallback under **Admin → Settings → Email**.

## Configure a provider

Open **Organization** → **Settings** → **Email Provider** (Organization Owners
and Admins only). Pick a provider type and fill in its settings:

| Provider | Settings | Credential |
| --- | --- | --- |
| **SMTP** | host, port, optional username | SMTP password |
| **Mailgun** | sending domain, optional region base URL | sending key |
| **Postmark** | optional message stream | server token |
| **SendGrid** | _(none)_ | API key with "Mail Send" permission |

Every provider also takes:

- **From address** (required): the address the team's mail is sent from.
- **From name** (optional): display name shown beside the from address.
- **Reply-To** (optional): replies go here instead of the from address.

Use **Send test email** to verify a configuration before saving it: a real
message is sent with the candidate settings to your own account email, and
the outcome is reported without storing anything.

## How credentials are handled

The credential is stored encrypted with the instance's encryption key and is
**never returned by the API**: reads expose only whether one is stored. When
updating a provider, leave the credential field empty to keep the stored
one. Note that rotating the instance's encryption key invalidates stored
organization (and legacy team) credentials, so each organization must re-enter
its credential afterward.

## Health and fallback

The page shows whether the last observed send succeeded, with the last
delivery error retained for diagnosis. Deleting the organization's provider
returns its teams to the instance provider.

:::caution[A broken provider does not fall back]
Automatic fallback to the instance provider happens only when an organization
has **no** provider of its own. Once an organization configures one, all of its
mail goes through it: if the credential breaks or the from address starts
hard-bouncing, mail fails rather than reverting to the instance. Watch the
health status, and verify the from domain (SPF/DKIM) with your provider so
messages are accepted.
:::

## API

Organization email provider endpoints live under
`/api/v1/organizations/{organization_id}/settings/email-provider` (requires
`org.settings.update`):

- `GET` returns the organization's effective email provider configuration.
- `PUT` creates or replaces the organization's provider (idempotent).
- `DELETE` removes it, returning the organization to the instance provider.
- `POST .../test` sends a test message to your own account address.
- `POST .../copy-from-team` copies a team's legacy email provider (including
  its encrypted secret) to the organization.

Team-scoped endpoints (`/api/v1/{team_id}/email-provider` and
`/api/v1/{team_id}/settings/email-provider`) are **read-only** since v0.26.0:
`GET` returns the effective configuration, `DELETE` removes a legacy team
provider, and `PUT` / `POST .../test` are refused with `403`.

An SMTP provider also takes `settings.smtp.tls_mode` (since v0.19.0):
`opportunistic` (the default), `starttls` (require STARTTLS, fail the send
otherwise) or `implicit` (SMTPS, usually port 465). The settings page has no
field for it, and a save from the page stores `opportunistic`. See
[SMTP TLS mode](../self-hosting/instance-email.md#smtp-tls-mode).
