# Joe Neo

Joe Neo is an independent Halo theme project based on the pinned Joe Next source baseline.

## Project status

- Theme identity: Joe Neo
- Theme ID: `theme-joe-neo`
- Target platform: Halo 2.28.1
- Current development version: 1.0.0
- Source baseline: `acanyo/theme-joe-next@5bf5f47084e261b5de438d124fb7f7a82641dddd`

The project uses the pinned Joe Next source as its engineering base and preserves Halo Thymeleaf runtime fragments. Joe6 is the authoritative visual design reference: Joe Neo v1.0.0 must retain Joe6's visual language while implementing features within the Joe Next codebase. The two source trees are not merged.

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

Joe Neo is derived from [Joe Next](https://github.com/acanyo/theme-joe-next), created by **Handsome&Jevon**, pinned at the commit listed above. This project modifies the upstream source, including its theme identity, package identifiers, asset base paths and selected UI-plugin identifiers.

The applicable **Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0)** license text is included in the root-level [LICENSE](./LICENSE), which is also included in the default Halo theme ZIP package. The license terms are available at https://creativecommons.org/licenses/by-nc-sa/4.0/. The source repository additionally retains the upstream-named `LICENSE.JOE-NEXT` and detailed [NOTICE](./NOTICE). Upstream documentation and tests are preserved under `docs/upstream-joe-next/` and `tests/upstream-joe-next/`.

Joe Neo is an independent project and is not an official release of the upstream Joe Next project.

## Development

Project decisions, validation records and implementation plans are documented in [docs/project](./docs/project/README.md).


## Distribution notices

This package includes and adapts source material from Joe Next:

- Upstream project: https://github.com/acanyo/theme-joe-next
- Pinned upstream commit: `5bf5f47084e261b5de438d124fb7f7a82641dddd`
- Upstream attribution: **Handsome&Jevon**
- Upstream license: Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0); the complete license text is included as `LICENSE`.
- Modifications: integration into the independent Joe Neo project, including theme metadata, package identifiers, asset base paths and selected UI-plugin identifiers.

Joe Neo is not an official Joe Next release. Third-party assets and dependencies may be subject to their own notices or licenses; applicable notices must be retained when redistributing those materials. The source repository keeps the detailed `NOTICE` and upstream-named `LICENSE.JOE-NEXT` files.
