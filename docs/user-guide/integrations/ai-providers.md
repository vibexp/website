# Embedding & Model Providers

VibeXP uses two kinds of AI endpoint:

- **Embedding providers** power semantic search across prompts, artifacts,
  blueprints, and memories.
- **Model providers** register OpenAI-compatible LLM endpoints, for example for
  the AI summary.

Since v0.23.0 both are set once for the whole organization, in
**Organization → Settings**, and every team inherits them. A team can add model
providers of its own while its organization allows it. The embedding provider
is always the organization's. See
[Organization settings](../organization-settings.md).

Providers are managed entirely in the app and store API keys encrypted. Nothing
is configured through server environment variables.

:::caution[Owner or Admin, and a publicly routable URL]
Adding or editing an organization's provider needs the organization **Owner**
or **Admin** role (`org.settings.update`). A team's own model provider needs
the team **Owner** or **Admin** role (the `team.settings.update` permission;
see [Team roles and permissions](../team-roles-and-permissions.md)).
The base URL must be publicly routable: VibeXP rejects loopback, private, and
link-local addresses (including cloud metadata endpoints like `169.254.169.254`)
with `destination_not_allowed`, and the check applies to the stored provider,
not just the initial connectivity test. Local development against `localhost` is
exempt.

Self-hosting the endpoint on your own private network (Ollama, TEI, vLLM on a
Docker subnet)? An operator can declare that range in `OUTBOUND_ALLOWED_CIDRS`
so the guard allows it. See
[Self-Hosting](../self-hosting/README.md#search-and-embeddings).
:::

## Embedding providers

An embedding provider is any OpenAI-compatible `/v1/embeddings` endpoint:
OpenAI, Ollama, LocalAI, vLLM, HuggingFace TEI, and similar.

### Adding a provider

Teams can no longer add, edit or delete embedding providers. An organization
owner or admin sets the organization's one provider:

1. Open **Organization** → **Settings** → **Embedding Provider**
2. Fill in:

| Field | Default | Purpose |
| --- | --- | --- |
| Base URL, API key, provider type | _(required)_ | The endpoint to call. The key is stored encrypted. |
| Model | _(required)_ | The embedding model id. Tagged on every vector and used as the search filter. |
| Chunk size | 1000 | How much text goes into each embedding chunk. |
| Chunk overlap | 200 | Overlap between chunks (must be smaller than the chunk size). |
| Concurrency | 1 | Max concurrent embedding requests sent to this provider. |
| Batch size | 32 | Chunks per embedding request, 1 to 32. Lower it for slow or CPU-only providers. |
| Request timeout (seconds) | 30 | Time allowed per embedding request, 5 to 300. Raise it for slow or CPU-only providers. |
| Query / document prefix | _(empty)_ | Optional instruction prefixes for asymmetric models (mxbai, BGE, E5). |

3. Save. The provider is **validated on save**: VibeXP calls the endpoint and
   requires **1024-dimension** vectors. The vector width is fixed and not
   configurable, so pick a model that outputs (or can be asked for) 1024
   dimensions.

Teams without content, and teams created later, use the provider at once.
Teams that already have content are moved onto it with the
[embedding switch-over](../organization-settings.md#the-embedding-switch-over),
which embeds their content again while search keeps working.

A team that had its own embedding provider before v0.23.0 keeps using it,
read-only, until it is switched over.

### Coverage, reprocess, and clear

A team's **Embedding Providers** page shows **coverage cards**: how much of the team's
content is embedded, pending, or failed. Two actions are available:

- **Reprocess pending**: re-enqueue anything not yet embedded.
- **Clear all embeddings**: delete every stored vector for the team. Content
  is untouched; embeddings are rebuilt on the next processing pass.

:::caution[Changing the model puts teams back on keyword search]
Choosing another model for the organization's provider, or deleting it, puts
every team with content back on keyword search until the switch-over has
embedded it with the new model. Editing only chunk sizing, concurrency,
batch size, request timeout or prefixes keeps the existing embeddings. The new
values apply to content embedded from then on.
:::

### Without a provider

Everything still works: content saves normally and search falls back to
keyword (full-text) mode, which includes typo tolerance. Only semantic search
is unavailable.

## Model providers

Model providers register OpenAI-compatible LLM endpoints. The organization's
are under **Organization** → **Settings** → **Model Providers**; a team's own
are under the team's **Settings** → **Integration** → **Model Providers**.

1. Open the page
2. Add the endpoint URL, API key, and model details
3. Save. The provider's connectivity is **validated on save**.

API keys are stored encrypted and can be updated or removed anytime. A stored
key is used only for the endpoint it was entered for: changing the base URL or
the provider type requires the key again.

A team's list also shows the organization's providers, marked as inherited,
without their URL or key. A team uses its own default provider while the
organization allows it, otherwise the organization's default. The organization's
first provider becomes its default.

Copying a provider from another team was removed in v0.23.0, because teams
inherit the organization's providers instead.

## AI Summary

With a model provider in place, search can summarize its top results with it.
The settings are a card on the same **Model Providers** page, below the
providers. Until the team has at least one model provider the card only says
that AI Summary needs one.

| Field | What it does | Allowed |
| --- | --- | --- |
| **Enable AI Summary** | Summarize the top search results with this team's model. | on / off |
| **Provider** | Which model provider writes the summary: **Team default** or a specific one. | any of the team's model providers |
| **Style** | How detailed the summary is. | Concise, Balanced, Detailed |
| **Results to read** | How many top-ranked results the summary reads. | 1–10 |
| **Response length (tokens)** | Upper bound on how much the summary may write. | 1–32768 |

Changing them needs the **Owner** or **Admin** role, like the providers
themselves.

A team either has its own complete AI summary profile or none at all:

- **From organization** or **Using instance defaults**: the team has saved
  nothing, so it uses its [organization's](../organization-settings.md#search-ranking-and-ai-summary)
  profile, or the defaults its operator set when the organization has none,
  and follows along when they change. While the organization does not allow
  teams their own profile, the card is read-only.
- **Customized for this team**: the team's saved values apply, and later
  changes to the instance defaults no longer affect it.

**Use organization settings** (or **Reset to defaults**) drops the team's
profile so it inherits again, from whatever applies at that moment.

The limits of 10 results and 32768 tokens are fixed. Since v0.15.0 they are the
same for every team and no instance setting narrows them. An operator still
sets how much text of each result a summary reads and how long the server waits
for the model, and those apply to every team: see
[Search & AI Summary Settings](../self-hosting/search-and-ai-summary-settings.md).

## API access

Both provider types have team-scoped REST endpoints:

```bash
# Embedding providers (read-only since v0.24.0: the organization sets them)
GET        /api/v1/{team_id}/settings/embedding-providers
GET        /api/v1/{team_id}/settings/embedding-providers/{id}
GET        /api/v1/{team_id}/settings/embedding-providers/coverage
POST       /api/v1/{team_id}/settings/embedding-providers/{id}/reprocess
DELETE     /api/v1/{team_id}/settings/embedding-providers/embeddings

# Model providers
GET|POST   /api/v1/{team_id}/settings/model-providers
GET|PUT|DELETE /api/v1/{team_id}/settings/model-providers/{id}
POST       /api/v1/{team_id}/settings/model-providers/validate

# AI summary settings
GET|PUT|DELETE /api/v1/{team_id}/settings/ai-summary
```

The organization's providers have their own endpoints under
`/api/v1/organizations/{organization_id}/settings/`; see
[Organization settings](../organization-settings.md#api).

In the AI summary settings response, `max_top_n` and
`max_output_tokens_ceiling` are deprecated: since v0.15.0 they always report
the fixed limits, 10 and 32768.

See [API Keys](api-keys.md) for authentication.

## Related

- [Memory](../memory.md) and [Artifacts](../artifacts.md) explain
  how semantic search is used day to day.
- Self-hosters: see
  [Self-Hosting → Search and embeddings](../self-hosting/README.md#search-and-embeddings).
