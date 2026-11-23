# Data Model: Avatar com anel e formato squircle

No persisted data, API payload or `packages/.contracts` type changes.

## View-level concepts

| Concept | Values | Rules |
|---|---|---|
| `AvatarTone` | `'default'` \| `'on_primary'` | Default `'default'`. `default` ring = `--primary`; `on_primary` ring = `--brand-mark-on-primary`. Exposed as `data-tone` on the root. |
| Avatar geometry | ring 3 px (`border-[3px]`), gap 4 px (`p-1`), content radius 9 px (`rounded-[9px]`), outer radius 16 px (`rounded-2xl`) | Same at every size (fixed px, not proportional); consumer size = total size; inner content side = size - 14 px. |

## Consumer mapping

| Consumer | Surface | Size | Tone |
|---|---|---|---|
| `packages/ui/src/patterns/sidebar_user_card/sidebar_user_card.tsx` | `bg-sidebar-resource` | `size-9` (36 px; inner 22 px, initials `text-xs`) | `on_primary` |
| `packages/web/src/components/layout/sidebar.tsx` | `bg-primary-deeper` header | `size-[4.25rem] shrink-0` (68 px square = info block height: name, role, hotel, "Sair"; inner 54 px) | `on_primary` |
| `packages/admin/src/components/layout/sidebar.tsx` | `bg-card` | `size-[3.25rem] shrink-0` (52 px square = info block height: name, role, "Sair"; inner 38 px) | `default` |

No state transitions.
