# Organization settings

An organization owns the settings its teams share: the AI providers, the email provider, the GitHub App, statuses, artifact types, search ranking, the AI summary and resource freshness. An organization owner or admin sets them once in **Organization → Settings**, and every team uses them without configuring anything of its own.

Teams can no longer create or edit these settings. Any team-level values created before v0.26.0 stay in place as **legacy, read-only** settings until an organization owner or admin copies what to keep onto the organization and switches each setting over.

## Who can change them

Organization **owners** and **admins** (the `org.settings.update` permission, see [Organization members & roles](organization-members-and-roles.md#what-each-role-can-do)). Everyone else sees no **Settings** tab in the Organization area, and its pages answer "Page not found".

A team role (including team Owner or Admin) gives no access to organization settings, copying from a team, promoting definitions or switching settings over. Team pages show what a team inherits and any legacy team values that remain; see [What a team sees](#what-a-team-sees).

Every change is recorded in the [organization's audit log](organization-members-and-roles.md#the-organizations-audit-log) (before v0.24.0: the instance's audit log) as **Organization settings changed**, without any key or password. A switch-over to the organization's embedding provider records **Embedding switch-over started**, **completed** and **failed**; private workspaces are counted there, not named.

## How a setting is resolved

For each team, VibeXP takes the first of these tiers that has a value:

1. **The team's legacy setting**, only if the team already had one from before v0.26.0 **and** the organization has not yet switched that setting group over.
2. **The organization's setting.**
3. **The instance default**, set by an instance admin in the admin area, where one exists.
4. **The built-in default.**

Not every setting has every tier:

| Setting | Legacy team value | Organization | Instance default | Built-in |
| --- | :---: | :---: | :---: | :---: |
| Model providers | Read-only until switched | Yes | No | No |
| Embedding provider | Legacy, read-only | Yes | No | No |
| Search ranking | Read-only until switched | Yes | Yes | Yes |
| AI summary | Read-only until switched | Yes | Yes | Yes |
| Email provider | Read-only until switched | Yes | Yes | No (mail is discarded) |
| Resource freshness | Read-only until switched | Yes | No | Yes |
| GitHub App | Read-only until switched | Yes | No | No |
| Statuses and artifact types | Legacy, read-only (promotable) | Yes | No | Built-in set |

A setting group is replaced as a whole, never merged field by field. A team with a legacy search profile uses all of it until switched; a team with legacy freshness rules uses only those until switched.

Statuses and artifact types add up instead: every team sees the built-in ones, then the organization's, then any legacy team entries that have not been promoted or deleted yet. See [Statuses and artifact types](#statuses-and-artifact-types).

:::note[Private workspaces]
Private workspaces inherit like any other team, with one exception: they never use the organization's GitHub App. Otherwise any member could read the organization's repositories from their own workspace. Once the organization switches GitHub over, private workspaces stop having GitHub access.
:::

## Moving legacy team settings to the organization

The old **Team Overrides** toggle page has been removed. Instead, while any team or private workspace still has legacy settings:

- **Organization → Settings** shows a notice listing every setting group that still has legacy team values and which shared teams (plus how many private workspaces) use them. Once every group is switched and no legacy statuses or artifact types remain, the notice disappears.
- Each affected **Organization → Settings** page shows a banner with two actions: **Copy from a team** (or **Move from a team** for a GitHub App) and **Use organization settings for all teams**.

### Copying from a team (or moving a GitHub App)

Before switching a group over, you can copy an existing team's configuration onto the organization without re-entering secrets:

1. Open the setting's page under **Organization → Settings** and choose **Copy from a team** (or **Move from a team** on **GitHub App**).
2. Pick the source team and review the preview (for example, which model providers match or conflict, or which repositories a moved GitHub App can access).
3. Confirm. Stored credentials (model provider keys, email provider secrets, GitHub App private keys and webhook secrets) are copied or moved server-side without ever being exposed in the browser.

Moving a GitHub App transfers the App and its installation to the organization; if the organization already has a GitHub App, remove it first.

### Switching to organization settings (one-way)

Choosing **Use organization settings for all teams** switches that setting group over permanently:

- **The switch is one-way and cannot be undone.** Turning a switched group back on is refused (`409`).
- Teams stop using their legacy values for that group from the next request on (for freshness, from the next evaluation run) and use the organization's setting (or the next tier below it).
- Legacy team values are not deleted automatically: team admins can still remove stored credentials or legacy entries from the team's read-only page.
- For **GitHub App**, the confirmation previews which repositories every shared team will gain access to, any projects linked through another team's App, and warns that private workspaces will lose GitHub access.

:::caution[Model providers have no instance default]
Switching **Model providers** over while the organization has no default model provider stops every AI feature that uses the default, such as the AI summary, in every team. Copy or add an organization provider first.
:::

Existing organizations upgraded from v0.25.0 keep legacy team values active until you switch each group. Organizations created on v0.26.0 or later start with all groups already switched to the organization.

## Model providers

**Organization → Settings → Model Providers** lists the organization's OpenAI-compatible model endpoints. Adding one works as on a team; see [Model providers](integrations/ai-providers.md#model-providers).

- **The organization's first provider becomes its default** unless you say otherwise. Teams inherit only the default.
- **A team uses** a legacy default provider only until the organization switches Model providers over; after that, every team uses the organization's default.
- **Teams see the organization's providers** in their own read-only list, marked as inherited, without their URL, configuration or key.
- **A stored key is used only for the endpoint it was entered for.** Changing the base URL or the provider type requires the API key again.

## Embedding provider

Semantic search for every team runs on one embedding provider, the organization's, so all of an organization's content ends up in one vector space. Teams cannot add, edit or delete embedding providers any more.

Set it in **Organization → Settings → Embedding Provider**. The fields are the same as a team's used to be (see [Embedding providers](integrations/ai-providers.md#embedding-providers)), with a **connection test** before you save. Like a model provider's, the stored key is used only for the endpoint it was entered for.

Saving the provider re-embeds nothing by itself:

- **Teams without content, and every team created later,** use it at once.
- **Teams with content** keep searching the way they did, with their own legacy provider or with keyword search, until you switch them over. Switching them at once would hide everything they have from semantic search, because none of it has been embedded with the new model yet.

:::caution[Changing the model, or deleting the provider]
Choosing another model, or deleting the organization's provider, puts every team with content back on keyword search until you run the switch-over again. Their old embeddings were deleted when they switched. Changing only the chunk sizing, concurrency or prefixes does not.
:::

The provider's **Concurrency** limit applies to the provider as a whole. Teams sharing it cannot together send more requests than that.

### The embedding switch-over

The **Teams on this provider** card, below the provider, moves teams onto it. It embeds each team's content with the organization's model, then points the team's search at it.

1. **Check the preview.** The card lists every team with its **State**, its **Documents embedded** and, for a team that is not switched yet, what it searches with until then: its own model, or keyword search. Above the list it says how many documents of how many teams **Switch all** would embed. Private workspaces appear as a total, never by name.
2. **Start it.** Choose **Switch all**, or **Switch** in one team's row. The confirmation repeats how many documents will be sent to the provider. **Your provider may charge for them**: check the volume against its pricing before you choose **Start**.
3. **Follow it.** The page follows the switch while it runs. Teams are embedded **one at a time** per organization, so the others show **Waiting** while one shows **Embedding**.
4. **Done.** A team that finishes shows **Switched**. From then on it searches with the organization's provider, and its own embedding provider and its embeddings of other models are deleted.

**Search keeps working the whole time.** A team searches with its previous setup and its old embeddings until it has finished, then changes over in one step. A resource edited during the switch is embedded with both providers, so neither falls behind.

The switch also survives a restart: after the server comes back, it resumes with what was still missing.

#### When a team fails

The team shows **Failed** with the reason, and keeps searching the way it did before. A team fails when the provider refuses the key or the model, or when five attempts in a row, 30 seconds apart, get no usable answer. Fix the cause, usually the key or the model on the provider, then choose **Retry** in the team's row.

#### Skipped documents

A document the provider refuses for its content, or one with nothing to embed, is skipped and counted, and the rest of the team carries on. Such a team can be **Switched** and still show skipped documents. **Embed missing** in its row tries them again; **Switch all** leaves them alone.

### Teams that still have their own provider

A team that had its own embedding provider before the upgrade keeps using it until it is switched. Its embedding page is read-only and says so, and coverage, **Reprocess pending** and **Clear all embeddings** keep working. Once the team has been switched, its own provider is gone.

## Search ranking and AI summary

**Organization → Settings → Search Settings** and **AI Summary** hold the organization's default ranking profile and AI summary profile. The forms are the team's; see [Search Settings](search.md) and [AI Summary](integrations/ai-providers.md#ai-summary).

- With nothing saved, the page shows **Using instance defaults** and the organization's teams use the [instance defaults](self-hosting/search-and-ai-summary-settings.md).
- Once saved, the organization's profile applies to every team without a legacy profile, and to every team once the organization switches that group over.
- **Reset to defaults** drops the organization's profile, so its teams fall back to the instance defaults.

A summary's provider can be the default or a named model provider. If a named provider is deleted, the profile stays and uses the default provider.

The reranking candidate cap, how much text of each result a summary reads and the model timeout stay instance-wide.

## Email provider

**Organization → Settings → Email Provider** takes the same providers as a team (see [Email Provider](integrations/email-provider.md)), with a **test send** that goes to your own address only.

- **A team's notifications** go through a legacy team provider only before the organization switches Email provider over, else the organization's, else the instance's. With none of them, they are discarded.
- **The daily digest** goes through the organization's provider, else the instance's, never a team's (since v0.25.0). Each person gets one per organization.
- **Organization invitations** go through the organization's provider, else the instance's, never a team's.
- **Nothing falls back silently.** If the chosen provider cannot be read or its secret cannot be decrypted, the mail is not sent, rather than going out from somebody else's address.
- **A stored secret is used only for the destination it was saved for.** Changing the provider type, the SMTP host, port or username, or the Mailgun domain or base URL requires the secret again. This applies to team providers too.

## GitHub App

**Organization → Settings → GitHub App** registers one GitHub App for the organization and connects one installation of it. The steps are a team's; see [GitHub App](integrations/github-app.md). The App's **Callback URL** is `<your VibeXP address>/organization/settings/github`.

- **A shared team uses** a legacy team App only before the organization switches GitHub over; otherwise it uses the organization's App to list repositories and import projects and blueprints.
- **Every member of a team that uses the App can read every repository selected for the installation on GitHub**, private ones included. That selection is the only limit, so choose it on GitHub with this in mind. The page names the teams that use the App before you connect it.
- **Private workspaces never use it.**

## Statuses and artifact types

**Organization → Settings → Statuses** and **Artifact Types** define custom statuses and artifact types for every team. A team sees the built-in ones, then the organization's, then any legacy team entries; see [Statuses](statuses.md).

- **Promote legacy team definitions:** While any shared team still has custom statuses or artifact types of its own, the page lists them with the affected teams and resource counts. Choose **Promote to organization** to promote a slug into an organization-level definition. If two teams use different display names for the same slug, the preview flags the difference so you choose the organization display name before confirming. Existing resources keep their slug and keep working without changes. Once no legacy entries remain, the card disappears.
- **A slug belongs to one level.** Creating a slug a team already uses is refused, and the message names the teams. Teams can no longer create custom statuses or artifact types of their own.
- **Teams cannot rename or delete the organization's entries.** On their pages they are labelled **From organization**.
- **Deleting** an organization status or type moves the resources of every team that uses it to the default, as a team delete does. A locked resource in any team blocks the delete; the message gives only how many.

Over MCP, `vibexp_io_list_statuses` returns the organization's statuses too, and the API marks each status and type with a `source` of `system`, `organization` or `team`.

## Resource freshness

**Organization → Settings → Resource Freshness** holds the organization's evaluation settings and freshness rules.

- **Rule targets:** Each organization freshness rule can target **All teams**, **One team** (a specific shared team), or **One project** (a specific project in a shared team). The rules table shows each rule's target.
- **Copy rules from a team:** While any shared team still has legacy freshness rules, choose **Copy rules from a team** to copy them onto the organization. Whole-team rules default to **This team only** (keeping them scoped to the source team so they never unexpectedly widen across other teams), with an explicit option to widen them to **All teams**. Project-scoped rules always keep their project target.
- **Settings and rules are resolved separately.** While legacy overrides remain on for freshness, a team can have a legacy interval and still use the organization's rules, or the other way round.
- **Rules replace, they do not add.** Before switching, a team with at least one legacy rule of its own (even a disabled one) uses only its own. After switching, every team uses the organization's rules that target it.
- **Changes take effect at the next evaluation run.** A team that has just run waits out its interval first.
- **A failed read never falls back to another tier.** The run is skipped instead of marking resources by the wrong rules.

## What a team sees

A team's **Settings** pages are read-only for all organization-owned settings:

- Inherited values carry a **From organization** badge, and the page states that the setting is managed at the organization level (with a link to the organization settings page for organization owners and admins).
- Legacy team values that are still active (before the organization switches that group over) carry a **Legacy team setting (read-only)** warning. They keep working until switched, but cannot be edited or added to.
- Legacy team values that are no longer in use (after the organization switches) are marked **Not in use**. Team admins can still **delete** or **reset** legacy team values so stored credentials are never stuck.
- The embedding page shows where the team's switch-over stands, and follows it while it runs.

## API

All organization settings are under `/api/v1/organizations/{organization_id}/settings/` and need `org.settings.update`:

```bash
GET              …/settings/team-usage
GET|PUT          …/settings/overrides
GET|POST         …/settings/model-providers
POST             …/settings/model-providers/copy-from-team
PATCH|DELETE     …/settings/model-providers/{provider_id}
POST             …/settings/model-providers/validate
GET              …/settings/model-providers/models
GET|PUT|DELETE   …/settings/embedding-provider
POST             …/settings/embedding-provider/validate
GET|POST         …/settings/embedding-provider/switch-over
GET|PUT|DELETE   …/settings/search
POST             …/settings/search/copy-from-team
GET|PUT|DELETE   …/settings/ai-summary
POST             …/settings/ai-summary/copy-from-team
GET|PUT|DELETE   …/settings/email-provider
POST             …/settings/email-provider/copy-from-team
POST             …/settings/email-provider/test
GET|PUT|DELETE   …/settings/freshness
POST             …/settings/freshness/copy-from-team
GET|POST         …/settings/freshness/rules
POST             …/settings/freshness/rules/copy-from-team
PUT|DELETE       …/settings/freshness/rules/{rule_id}
GET|POST         …/settings/statuses
GET              …/settings/statuses/promote-preview
POST             …/settings/statuses/promote
PATCH|DELETE     …/settings/statuses/{id}
GET|POST         …/settings/types
GET              …/settings/types/promote-preview
POST             …/settings/types/promote
DELETE           …/settings/types/{id}
…/settings/integrations/github/{app,status,install-url,callback,disconnect}
GET              …/settings/integrations/github/migration-preview
POST             …/settings/integrations/github/app/move-from-team
```

- `GET …/team-usage` reports which shared teams (and how many private workspaces) still have legacy values per setting group, and sets `nothing_left_to_move: true` once every group is switched and no legacy statuses or artifact types remain.
- `PUT …/overrides` is **one-way**: setting a group to `false` switches all teams onto the organization's setting; attempting to set a switched-off group back to `true` answers `409` (`TEAM_OVERRIDE_SWITCH_IRREVERSIBLE`).
- `GET …/switch-over` is the preview and the progress in one. `POST` takes `{"team_ids": [...]}` for named teams, or `{"team_ids": null}` for all teams and private workspaces; it is also the retry. `team_ids` is required.
- Any member of a team can read `GET /api/v1/{team_id}/settings/overrides`, which says per group whether legacy team settings are still active for that team.
- Team-level writes for model providers, search, AI summary, email provider, freshness settings/rules, GitHub App, custom statuses and artifact types are refused with `403` (`TEAM_OVERRIDE_NOT_ALLOWED`), even before the organization switches. Team-level `DELETE` remains allowed so legacy credentials can be cleaned up. A team embedding-provider write answers `403` `EMBEDDING_PROVIDER_ORGANIZATION_ONLY`.

## Related

- [Organization members & roles](organization-members-and-roles.md)
- [Embedding & Model Providers](integrations/ai-providers.md)
- [Search & AI Summary Settings](self-hosting/search-and-ai-summary-settings.md) (instance defaults)
- [Upgrading](self-hosting/upgrading.md)
