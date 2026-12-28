# Organization settings

Since v0.23.0 an organization owns the settings its teams share: the AI providers, the email provider, the GitHub App, statuses, artifact types, search ranking, the AI summary and resource freshness. An organization admin sets them once in **Organization → Settings**, and every team uses them without configuring anything of its own. The admin also decides, per setting group, whether teams may replace a setting with their own.

## Who can change them

Organization **owners** and **admins** (the `org.settings.update` permission, see [Organization members & roles](organization-members-and-roles.md#what-each-role-can-do)). Everyone else sees no **Settings** tab in the Organization area, and its pages answer "Page not found".

An organization role gives no say over a team's own settings, and a team role gives none over the organization's. The team pages show what a team inherits; see [What a team sees](#what-a-team-sees).

Every change is recorded in the [organization's audit log](organization-members-and-roles.md#the-organizations-audit-log) (before v0.24.0: the instance's audit log) as **Organization settings changed**, without any key or password. A switch-over to the organization's embedding provider records **Embedding switch-over started**, **completed** and **failed**; private workspaces are counted there, not named.

## How a setting is resolved

For each team, VibeXP takes the first of these tiers that has a value:

1. **The team's own setting**, but only while the organization allows teams to override that group.
2. **The organization's setting.**
3. **The instance default**, set by an instance admin in the admin area, where one exists.
4. **The built-in default.**

Not every setting has every tier:

| Setting | Team | Organization | Instance default | Built-in | Teams may override |
| --- | :---: | :---: | :---: | :---: | --- |
| Model providers | Yes | Yes | No | No | If allowed |
| Embedding provider | Legacy, read-only | Yes | No | No | Never |
| Search ranking | Yes | Yes | Yes | Yes | If allowed |
| AI summary | Yes | Yes | Yes | Yes | If allowed |
| Email provider | Yes | Yes | Yes | No (mail is discarded) | If allowed |
| Resource freshness | Yes | Yes | No | Yes | If allowed |
| GitHub App | Yes | Yes | No | No | If allowed |
| Statuses and artifact types | Added on top | Added on top | No | Built-in set | Always, by adding |

A setting group is replaced as a whole, never merged field by field. A team with its own search profile uses all of it; a team with its own freshness rules uses only those, none of the organization's.

Statuses and artifact types add up instead: every team sees the built-in ones, then the organization's, then its own. See [Statuses and artifact types](#statuses-and-artifact-types).

:::note[Private workspaces]
Private workspaces inherit like any other team, with one exception: they never use the organization's GitHub App. Otherwise any member could read the organization's repositories from their own workspace.
:::

## Team overrides

**Organization → Settings → Team Overrides** has one switch per setting group: **Model providers**, **Search**, **AI summary**, **Email provider**, **Resource freshness** and **GitHub App**. On means teams may have settings of their own. Off means every team uses the organization's.

The embedding provider has no switch, because it is always the organization's.

**Turning a group off** asks you to confirm first. Then:

- Teams stop using their own values for that group, from the next request on. For freshness, from the next evaluation run.
- What applies instead is the organization's setting, or the next tier below it.
- Nothing is deleted. A team's own values come back into use when you turn the group on again.
- Team admins can still remove what they stored, for example a provider's API key. They cannot add or change anything in that group.

**Turning a group on** saves at once.

:::caution[Model providers have no instance default]
Turning **Model providers** off while the organization has no default model provider stops every AI feature that uses the default, such as the AI summary, in every team. Add the organization's provider first.
:::

The default organization, the one every instance has, starts with all groups on, so nothing changed for existing teams at the upgrade. An organization created later starts with all groups off.

## Model providers

**Organization → Settings → Model Providers** lists the organization's OpenAI-compatible model endpoints. Adding one works as on a team; see [Model providers](integrations/ai-providers.md#model-providers).

- **The organization's first provider becomes its default** unless you say otherwise. Teams inherit only the default.
- **A team uses** its own default provider while overrides are allowed and it has one. Otherwise it uses the organization's default.
- **Teams see the organization's providers** in their own list, marked as inherited. They can select them, for example for the AI summary, but they cannot see or edit their URL, configuration or key.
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
- Once saved, the organization's profile applies to every team that has none of its own, or to every team while overrides are off.
- **Reset to defaults** drops the organization's profile, so its teams fall back to the instance defaults.

A summary's provider can be the default or a named model provider. If a named provider is deleted, the profile stays and uses the default provider.

The reranking candidate cap, how much text of each result a summary reads and the model timeout stay instance-wide.

## Email provider

**Organization → Settings → Email Provider** takes the same providers as a team (see [Email Provider](integrations/email-provider.md)), with a **test send** that goes to your own address only.

- **A team's notifications** go through the team's own provider while overrides are allowed, else the organization's, else the instance's. With none of them, they are discarded.
- **The daily digest** goes through the organization's provider, else the instance's, never a team's (since v0.25.0). Each person gets one per organization.
- **Organization invitations** go through the organization's provider, else the instance's, never a team's.
- **Nothing falls back silently.** If the chosen provider cannot be read or its secret cannot be decrypted, the mail is not sent, rather than going out from somebody else's address.
- **A stored secret is used only for the destination it was saved for.** Changing the provider type, the SMTP host, port or username, or the Mailgun domain or base URL requires the secret again. This applies to team providers too.

## GitHub App

**Organization → Settings → GitHub App** registers one GitHub App for the organization and connects one installation of it. The steps are a team's; see [GitHub App](integrations/github-app.md). The App's **Callback URL** is `<your VibeXP address>/organization/settings/github`.

- **A team uses** its own App while overrides are allowed and it has one, otherwise the organization's. It lists repositories and imports projects and blueprints through it.
- **Every member of a team that uses the App can read every repository selected for the installation on GitHub**, private ones included. That selection is the only limit, so choose it on GitHub with this in mind. The page names the teams that use the App before you connect it.
- **Private workspaces never use it.**

## Statuses and artifact types

**Organization → Settings → Statuses** and **Artifact Types** define custom statuses and artifact types for every team. A team sees the built-in ones, then the organization's, then its own; see [Statuses](statuses.md).

- **A slug belongs to one level.** Creating a slug a team already uses is refused, and the message names the teams. A team cannot create a slug the organization already has. A private workspace never blocks the organization: it keeps its own definition of the slug.
- **Teams cannot rename or delete the organization's entries.** On their pages they are labelled **From organization**.
- **Deleting** an organization status or type moves the resources of every team that uses it to the default, as a team delete does. A locked resource in any team blocks the delete; the message gives only how many.

Over MCP, `vibexp_io_list_statuses` returns the organization's statuses too, and the API marks each status and type with a `source` of `system`, `organization` or `team`.

## Resource freshness

**Organization → Settings → Resource Freshness** holds the organization's evaluation settings and freshness rules. Organization rules have no project field.

- **Settings and rules are resolved separately.** A team can have its own interval and still use the organization's rules, or the other way round.
- **Rules replace, they do not add.** A team with at least one rule of its own, even a disabled one, uses only its own. Deleting its last rule brings the organization's back.
- **Changes take effect at the next evaluation run.** A team that has just run waits out its interval first.
- **A failed read never falls back to another tier.** The run is skipped instead of marking resources by the wrong rules.

## What a team sees

The team's own **Settings** pages show what applies to it and where it comes from:

- Inherited values carry a **From organization** badge.
- While the organization does not allow overrides for a group, its fields are read-only and the page says why. The settings overview lists such pages under **Set by your organization**.
- While overrides are allowed, a team admin can save values of their own, and **Use organization settings** goes back to inheriting.
- A team's own model provider or email provider that is not in use, because overrides are off, is marked **Not in use**. It can still be deleted, so a stored key is never stuck.
- The embedding page shows where the team's switch-over stands, and follows it while it runs.

## API

All organization settings are under `/api/v1/organizations/{organization_id}/settings/` and need `org.settings.update`:

```bash
GET|PUT          …/settings/overrides
GET|POST         …/settings/model-providers
PATCH|DELETE     …/settings/model-providers/{provider_id}
POST             …/settings/model-providers/validate
GET              …/settings/model-providers/models
GET|PUT|DELETE   …/settings/embedding-provider
POST             …/settings/embedding-provider/validate
GET|POST         …/settings/embedding-provider/switch-over
GET|PUT|DELETE   …/settings/search
GET|PUT|DELETE   …/settings/ai-summary
GET|PUT|DELETE   …/settings/email-provider
POST             …/settings/email-provider/test
GET|PUT|DELETE   …/settings/freshness
GET|POST         …/settings/freshness/rules
PUT|DELETE       …/settings/freshness/rules/{rule_id}
GET|POST         …/settings/statuses
PATCH|DELETE     …/settings/statuses/{id}
GET|POST         …/settings/types
DELETE           …/settings/types/{id}
…/settings/integrations/github/{app,status,install-url,callback,disconnect}
```

- `PUT …/overrides` replaces the whole policy, one boolean per group (`model_providers`, `search`, `ai_summary`, `email`, `github`, `freshness`). A missing or unknown field is a 400 and stores nothing.
- `GET …/switch-over` is the preview and the progress in one. `POST` takes `{"team_ids": [...]}` for named teams, or `{"team_ids": null}` for all teams and private workspaces; it is also the retry. `team_ids` is required.
- Any member of a team can read `GET /api/v1/{team_id}/settings/overrides`, which says per group whether that team may have its own settings.
- A team write refused by the policy answers 403 `TEAM_OVERRIDE_NOT_ALLOWED`, with `setting_group` and `organization_id` in the problem's metadata. A team embedding-provider write answers 403 `EMBEDDING_PROVIDER_ORGANIZATION_ONLY`.

## Related

- [Organization members & roles](organization-members-and-roles.md)
- [Embedding & Model Providers](integrations/ai-providers.md)
- [Search & AI Summary Settings](self-hosting/search-and-ai-summary-settings.md) (instance defaults)
- [Upgrading](self-hosting/upgrading.md)
