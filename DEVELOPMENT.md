# Development

This guide covers setting up the OpenAQ Explorer for local development,
running tests, checking code style and deploying the application.

For how to propose and submit changes, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Tech stack

Explorer is built with the [SolidJS](https://www.solidjs.com/) fullstack
meta-framework [Solid Start](https://start.solidjs.com/), which runs on
[Vinxi](https://vinxi.vercel.app/) and [Vite](https://vite.dev/).

## Prerequisites

- [Node.js](https://nodejs.org/) 24.17.0 or later
- [pnpm](https://pnpm.io/) 11.9.0


## Local development

### Configure environment variables

Application configuration is managed with environment variables in a `.env`
file at the project root. See [Environment variables](#environment-variables)
for the full list.

Never commit your `.env` file. It contains API keys and secrets.

### Install dependencies

```sh
pnpm install
```

### Run the development server

```sh
pnpm dev
```

## Scripts

| Command             | Description                                                        |
| ------------------- | ------------------------------------------------------------------ |
| `pnpm dev`          | Start the development server                                       |
| `pnpm build`        | Build the application for deployment                               |
| `pnpm build-node`   | Build the application as a Node server, using `app.config.node.ts` |
| `pnpm start`        | Run the Node server build from `.output/`                          |
| `pnpm test`         | Run the test suite with Vitest                                     |
| `pnpm knip`         | Find unused files, dependencies and exports with Knip              |
| `pnpm sync-domains` | Run `scripts/sync-domain-list.js` to update the domain list        |

To run a production build locally, build for Node and start the server:

```sh
pnpm build-node
pnpm start
```

## Testing

Tests are written with [Vitest](https://vitest.dev/) and
[Solid Testing Library](https://github.com/solidjs/solid-testing-library).

```sh
pnpm test
```

By default Vitest runs in watch mode. To run the tests once, for example
before opening a pull request:

```sh
pnpm test --run
```

## Linting and formatting

[ESLint](https://eslint.org/) is used for code linting. See
[eslint.config.js](eslint.config.js) for specifics.

```sh
pnpm exec eslint .
```

[Prettier](https://prettier.io/) is used for code style and formatting. See
[.prettierrc](.prettierrc) for specifics.

```sh
# Check formatting
pnpm exec prettier --check .

# Fix formatting
pnpm exec prettier --write .
```

[Knip](https://knip.dev/) checks for unused files, dependencies and exports.

```sh
pnpm knip
```

Please make sure your changes pass tests, linting, formatting and Knip before
opening a pull request.

## Environment variables

Configuration is read from a `.env` file at the project root. To get started,
copy the example file and fill in the values:

```sh
cp .env.example .env
```

Variables prefixed with `VITE_` are read by the Vite build and exposed through
`import.meta.env`. See the
[Vite documentation](https://vite.dev/guide/env-and-mode#env-variables) for
details.

### Application variables

These are needed to run Explorer locally and in deployment.

| Variable                |  Description                                                    | Example                                     |
| ----------------------- |  -------------------------------------------------------------- | ------------------------------------------- |
| `VITE_API_BASE_URL`     | Base URL of the OpenAQ API.                                     | `https://api.openaq.org`                    |
| `VITE_EXPLORER_API_KEY` | OpenAQ API Key.                                                 | `<your-openaq-api-key>`                     |
| `VITE_MAP_STYLE`        | URL of the MapLibre style JSON for the base map.                | `https://tiles.example.com/style.json`      |
| `VITE_TILES_URL`        | URL of the vector tile endpoint.                                | `https://tiles.example.com/locations/tiles` |
| `VITE_TILES_API_KEY`    | API key for the tiles endpoint.                                 | `<your-tiles-api-key>`                      |
| `VITE_GEOCODE_URL`      | [Geocode Earth](https://geocode.earth/) autocomplete endpoint.  | `https://api.geocode.earth/v1/autocomplete` |
| `VITE_GEOCDE_API_KEY`   | Geocode Earth API key.                                          | `<your-geocode-earth-api-key>`              |
| `VITE_SESSION_SECRET`   | Secret used to sign user sessions. Use a long random string     | `<random-32-byte-string>`                   |
| `VITE_ENV`              | Environment the app is running in.                              | `prod`                                      |
| `REST_API_URL`          | Auth API url, not required for local dev.                       | `http://localhost:8080`                     |

### CDK deployment variables

These are only needed to deploy with AWS CDK. Leave them out for local
development.

| Variable           | Description                                                                                | Example                                                                     |
| ------------------ | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| `CDK_ACCOUNT`      | 12-digit AWS account ID to deploy to.                                                      | `123456789012`                                                              |
| `CDK_REGION`       | AWS region.                                                                                | `us-east-1`                                                                 |
| `ENV_NAME`         | Name of the deployment environment                                                         | `staging`                                                                   |
| `VPC_ID`           | ID of the existing VPC the Lambda function runs in.                                        | `vpc-0123456789abcdef0`                                                     |
| `HOSTED_ZONE_ID`   | ID of the Route 53 hosted zone for the domain.                                             | `Z0123456789ABCDEFGHIJ`                                                     |
| `HOSTED_ZONE_NAME` | Domain name of the Route 53 hosted zone.                                                   | `example.com`                                                               |
| `DOMAIN_NAME`      | Full domain Explorer is served from. Must be in the hosted zone above.                     | `explore.example.com`                                                       |
| `CERTIFICATE_ARN`  | ARN of the ACM certificate for `DOMAIN_NAME`. CloudFront requires it to be in `us-east-1`. | `arn:aws:acm:us-east-1:123456789012:certificate/<certificate-id>`           |

## Infrastructure and deployment

Explorer is deployed on Amazon Web Services (AWS). It uses AWS Lambda for
serverless compute, AWS S3 for static asset storage and AWS CloudFront as a
CDN. Infrastructure is defined and deployed with AWS CDK, and the code lives in
the [cdk](cdk) directory.

```
                                                                    AWS VPC
                                                      ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─
                                                                             │
                                                      │
                                      ┌───────────┐      ┌───────────────┐   │
                                      │           │   │  │ AWS Lambda λ  │
                                  ┌──▶│ AWS HTTP  │◀────▶│               │   │
                                  │   │API Gateway│   │  │  Application  │
  ┌───────────┐    ┌───────────┐  │   │           │      │    server     │   │
  │           │    │           │  │   └───────────┘   │  └───────────────┘
  │AWS Route53│◀──▶│    AWS    │◀─┘                                          │
  │    DNS    │    │CloudFront │◀───────────┐         │
  │           │    │           │            │            ┌───────────────┐   │
  └───────────┘    └───────────┘            │         │  │               │
                                            │            │    AWS S3     │   │
                                            └─────────┼─▶│ Static assets │
                                                         │               │   │
                                                      │  └───────────────┘
                                                                             │
                                                      │
                                                       ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘
```
