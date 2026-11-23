# UI Contract: `Avatar` (`@hotelmind/ui`)

Public exports from `packages/ui/src/index.ts`:

```ts
export { Avatar, AvatarFallback, AvatarImage, avatarVariants } from './components/avatar/avatar'
export type { AvatarProps, AvatarTone } from './components/avatar/avatar'
```

## `Avatar`

```ts
type AvatarTone = 'default' | 'on_primary'

interface AvatarProps
  extends React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root> {
  tone?: AvatarTone // default 'default'
}
```

Rendered root (observable contract for tests):

| Attribute | Value |
|---|---|
| `data-slot` | `"avatar"` |
| `data-tone` | `"default"` or `"on_primary"` |

Visual contract:

| Part | Rule |
|---|---|
| Root | `rounded-2xl` (16 px), 3 px border (`border-[3px]`) in the tone color, 4 px transparent padding (`p-1`, gap), no background, `shrink-0`, default size 40 px (`size-10`); `className` sizes are total sizes. |
| Tone `default` | border color `primary` token |
| Tone `on_primary` | border color `brand-mark-on-primary` token |
| `AvatarImage` | fills content box, `rounded-[9px]` (concentric: 16 - 3 - 4), `object-cover`, `alt` required by consumers that pass an image |
| `AvatarFallback` | fills content box, `rounded-[9px]`, `bg-muted` default (consumers may override background/text), centered initials |

Ring and gap are fixed in px at every size (content side = total size - 14 px). Ring and gap are pure CSS (no extra DOM text, nothing announced to assistive tech).

## Consumer obligations

- Choose `tone="on_primary"` on primary/brand blue surfaces; `default` otherwise.
- Do not add `rounded-full` to `Avatar`/`AvatarFallback` (would break the squircle).
