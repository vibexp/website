# Docker & Compose

This page walks through the root
[`docker-compose.yml`](https://github.com/vibexp/vibexp/blob/main/docker-compose.yml),
which runs the published VibeXP image. It is for *running* VibeXP; local
development uses `make` instead (see
[Getting Started](../getting-started.md)).

:::note
For the step-by-step quick start and the production hardening checklist, see
[Self-Hosting](self-hosting.md). This page focuses on
the compose topology.
:::

## Topology

The stack is two services on a single bridge network (`vibexp`):

### `postgres`

```yaml
image: pgvector/pgvector:pg17
```

PostgreSQL 17 with the `pgvector` extension (needed for semantic search). It has
a `pg_isready` healthcheck, and the `app` service waits on
`condition: service_healthy` before starting. Data lives in the `pgdata` named
volume.

### `app`

```yaml
image: ghcr.io/vibexp/vibexp:latest
ports: ["8080:8080"]
```

The **combined image**: the Go backend embeds the built frontend SPA and serves
both from one binary — the SPA at `/`, the REST API at `/api/v1`, and the MCP
endpoint, all on a single port and a single origin. There is no separate
frontend container, no reverse proxy in between, and no CORS to configure.

Its `environment:` block carries the database connection (`DB_HOST: postgres`,
`DB_USER`, `DB_PASSWORD`, `DB_NAME`), the required `ENCRYPTION_KEY`, plus
`SESSION_ENCRYPTION_KEY` (needed for production session auth; empty disables cookie sessions) and the public origin (`FRONTEND_BASE_URL`). Other baked
operator knobs include `DB_SSLMODE` (`require` for managed Postgres TLS),
and `INSTANCE_ADMIN_EMAILS` (names the root instance admins). Sign-in providers
and the access allowlist are not environment variables: they are managed in the
admin area ([Authentication & MCP Auth](../../user-guide/self-hosting/authentication.md)). Its
healthcheck hits `http://localhost:8080/ping`. See
[Configuration Reference](configuration-reference.md)
for which of these you must change for production.

## How the env vars work

The image bakes a default configuration file
([`backend/config.docker.yaml`](https://github.com/vibexp/vibexp/blob/main/backend/config.docker.yaml))
at `/app/config.yaml` and points `VIBEXP_CONFIG_FILE` at it. Every operator knob
in that file is a `${VAR:-default}` reference, so the `environment:` block
configures the container with plain env vars — no config file to author. Only
secrets and non-default knobs need to be set; anything omitted falls back to the
baked default.

:::caution
There is no generic environment override: an env var only has an effect if the
loaded `config.yaml` references it as `${VAR}`. Settings the baked file does not
reference (`auth.oauth_as.*` token TTLs, …) require mounting your own file (see below).
:::

### Taking full control: mount your own `config.yaml`

To control every setting, mount your own file over the baked path and keep only
secrets in the environment. Copy
[`backend/config.example.yaml`](https://github.com/vibexp/vibexp/blob/main/backend/config.example.yaml)
(the complete, commented field list), edit it, and uncomment the `volumes:` on
the `app` service:

```yaml
volumes:
  - ./config.yaml:/app/config.yaml:ro
```

## Running without Compose (`docker run`)

The combined image is self-contained, so a single container works anywhere a
PostgreSQL with pgvector is reachable:

```bash
docker run -p 8080:8080 \
  -e DB_HOST=your-db-host -e DB_PASSWORD=secret \
  -e ENCRYPTION_KEY="$(openssl rand -base64 24 | cut -c1-32)" \
  -e FRONTEND_BASE_URL=https://vibexp.example.com \
  ghcr.io/vibexp/vibexp:0.19.0
```

The baked `FRONTEND_BASE_URL` defaults to **empty** (fail-closed: the dev-login
bypass stays off). To evaluate locally with the dev-login shortcut via a bare
`docker run`, add `-e FRONTEND_BASE_URL=http://localhost:8080` — or just use
`docker compose up`, which sets it for you.

## Image tags

Each GitHub Release with a `vX.Y.Z` tag publishes
`ghcr.io/vibexp/vibexp:X.Y.Z` (e.g. `ghcr.io/vibexp/vibexp:0.10.0`). Since v0.4.0
the image is **multi-arch**: one manifest covers `linux/amd64` and
`linux/arm64`.

`:latest`, which `docker-compose.yml` tracks, points at the **highest published
version**, not the most recent build. A prerelease never moves it, and neither
does a backport patch on an older line: publishing `0.9.1` after `0.10.0` is out
leaves `:latest` on `0.10.0` rather than downgrading everyone who tracks it.

:::note[Migrating from pre-v0.3.0]
Releases before v0.3.0 published separate backend and frontend images. Those are
gone: from v0.3.0 the single `ghcr.io/vibexp/vibexp` image replaces both, and the
frontend container (with its reverse proxy and `BACKEND_ORIGIN` variable) no
longer exists.
:::

## Volume

```yaml
volumes:
  pgdata:
```

The named `pgdata` volume holds the database. It **survives**
`docker compose down`. To wipe all data, use `docker compose down -v`.

## Network

Both services share a single user-defined bridge network named `vibexp`, so they
reach each other by service name (the app connects to `postgres:5432`).

## Optional: file attachments

Attachments need an object store. The compose file ships three commented-out
options on the `app` service:

| Option | Set |
| --- | --- |
| Local filesystem (simplest) | `STORAGE_BACKEND=filesystem`, `STORAGE_FS_ROOT_DIR`, plus the `attachmentdata` volume mount. |
| MinIO or another S3-compatible store | `STORAGE_BACKEND=s3`, `GCS_RESOURCE_ATTACHMENTS_BUCKET`, `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_PATH_STYLE=true` for MinIO. Enable the commented `minio` and `createbucket` services to run MinIO alongside. |
| Google Cloud Storage | `GCS_RESOURCE_ATTACHMENTS_BUCKET` (plus `STORAGE_EMULATOR_HOST` for an emulator), with `STORAGE_BACKEND` unset. |

Without a store, attachment uploads are disabled.

## Lifecycle

```bash
docker compose up -d        # start (pulls the published image on first run)
docker compose ps           # check status
docker compose logs -f      # follow logs
docker compose down         # stop and remove containers (keeps pgdata)
docker compose down -v      # stop and ALSO delete the pgdata volume (wipes data)
```

:::caution
`docker compose down -v` permanently deletes the database. Use plain
`docker compose down` to stop the stack while keeping your data.
:::

## Related

- [Self-Hosting](self-hosting.md)
- [Configuration Reference](configuration-reference.md)
- [Self-Hosting (user guide)](../../user-guide/self-hosting/README.md)
