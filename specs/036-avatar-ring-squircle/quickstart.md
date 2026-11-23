# Quickstart: Avatar com anel e formato squircle

## Automated checks (run only these)

```bash
# ui: axe over every story (incl. new avatar stories) + pattern spec
pnpm --filter @hotelmind/ui exec vitest run src/tests/a11y.spec.tsx src/patterns/sidebar_user_card/sidebar_user_card.spec.tsx

# web / admin: sidebar specs
pnpm --filter web exec vitest run src/components/layout/sidebar.spec.tsx
pnpm --filter admin exec vitest run src/components/layout/sidebar.spec.tsx

# E2E
pnpm --filter web exec playwright test src/tests/navegacao/sidebar_avatar.e2e.ts
pnpm --filter admin exec playwright test src/tests/layout/sidebar_avatar.e2e.ts

# lint/format
pnpm exec biome check --write packages/ui packages/web packages/admin
```

## Manual validation

1. `pnpm --filter @hotelmind/ui storybook` → Components/Avatar: compare `WithImage`, `Fallback`, `Sizes`, `OnPrimary` with the reference image in light and dark themes (squircle content, transparent 4 px gap visibly wider than the 3 px ring, concentric corners 16 px outer / 9 px inner, brand blue instead of green).
2. Patterns/SidebarUserCard: avatar 36 px with light-blue ring on dark card; inner area 22 px, two-letter `text-xs` initials fit without clipping and stay legible (visual check, research R7).
3. web: log in, open the menu, header avatar 1x1 square (68 px) with side equal to the info block height (name, role, hotel, "Sair"), with light-blue ring on dark blue header (both themes).
4. admin: log in, open the menu, avatar 1x1 square (52 px) with side equal to the info block height (name, role, "Sair"; no hotel line), with primary-blue ring on card background (both themes).

See [contracts/avatar_ui.md](./contracts/avatar_ui.md) for the expected attributes.
