# Joe Neo

Joe Neo is an independent Halo theme project based on the pinned Joe Next source baseline.

## Project status

- Theme identity: Joe Neo
- Theme ID: `theme-joe-neo`
- Target platform: Halo 2.28.1
- Current development version: 1.7.0
- Source baseline: `acanyo/theme-joe-next@5bf5f47084e261b5de438d124fb7f7a82641dddd`

The project preserves the upstream Astro-based build and Halo Thymeleaf runtime fragments. The first integration stage focuses on independent theme identity and packaging; visual redesign and unrelated feature changes are out of scope.

## Build

Requirements: Node.js `>=22.23.4` and pnpm `>=10`.

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm test
pnpm build
```

The production build creates the Halo theme package. Generated build output is not automatically committed by CI.

## Upstream source and attribution

Joe Neo is derived from [Joe Next](https://github.com/acanyo/theme-joe-next), pinned at the commit listed above. The upstream author attribution and applicable license are retained in [LICENSE.JOE-NEXT](./LICENSE.JOE-NEXT) and [NOTICE](./NOTICE). Upstream documentation and tests are preserved under `docs/upstream-joe-next/` and `tests/upstream-joe-next/`.

Joe Neo is an independent project and is not an official release of the upstream Joe Next project.

## Development

Project decisions, validation records and implementation plans are documented in [docs/project](./docs/project/README.md).
