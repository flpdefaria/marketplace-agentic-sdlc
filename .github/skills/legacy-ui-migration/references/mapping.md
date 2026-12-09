# Legacy → stack mapping

A starting point, not a rule: **the Figma frame decides the result.** Use these rows to pick which stack piece
produces what Figma shows, then take sizes, spacing and colors from `figma-discovery` and the token table in
`frontend.instructions.md`. Confirm every PrimeVue prop and `pt` section in the PrimeVue MCP and every Lucide name on
lucide.dev (some icons were renamed between versions).

## Bootstrap components and JS → PrimeVue

| Bootstrap | Stack | Notes |
|---|---|---|
| `.btn`, `.btn-primary`, `.btn-outline-*`, `.btn-link`, `.btn-sm/lg` | PrimeVue `Button` (`severity`, `variant="outlined" / "text" / "link"`, `size`) or the project's shared button class | Icon through `#icon` with Lucide |
| `.modal` + `data-bs-toggle="modal"` / `new bootstrap.Modal()` | `Dialog` with `v-model:visible` and the project's dialog `pt` helper | Open/close state lives in Vue |
| `.dropdown`, `.dropdown-menu` | `Menu` (popup) / `TieredMenu` / `Select` (if it chooses a value) | |
| `.collapse`, `.accordion` | `Accordion` / `Panel toggleable` / `v-show` + state | |
| `.nav-tabs`, `.nav-pills`, `.tab-pane` | `Tabs` (`TabList`, `Tab`, `TabPanels`, `TabPanel`) | |
| `data-bs-toggle="tooltip"` / `"popover"` | `v-tooltip` directive / `Popover` | Register the directive per the project setup |
| `.toast` | `Toast` + `useToast()` | Only if the app registers `ToastService` |
| `.alert`, `.alert-danger`... | `Message` (`severity`) | API errors: `Message severity="error"` |
| `.badge` | `Tag` or `Badge` (check Figma: pill vs counter) | |
| `.spinner-border` | `ProgressSpinner`, or Lucide `LoaderCircle` + `animate-spin` | |
| `.progress` | `ProgressBar` | |
| `.table`, `.table-striped/hover` | `DataTable` (server-side paging, the project's table wrapper) | Never client-side paging |
| `.pagination` | `Paginator` / the `DataTable` paginator | |
| `.breadcrumb` | `Breadcrumb` | |
| `.card`, `.card-header/body/footer` | `Card` with `pt`, or a token-styled `div` (`bg-surface-0 rounded-… border-surface-200`) | Follow what the project already uses |
| `.list-group` | `Listbox` (if selectable) or a plain list with tokens | |
| `.form-control` | `InputText` / `Textarea` / `InputNumber` / `InputMask` | Wrap with `IconField` + `InputIcon` for icons |
| `.form-select` | `Select` / `MultiSelect` | |
| `.form-check` (checkbox/radio), `.form-switch` | `Checkbox` / `RadioButton` / `ToggleSwitch` | |
| `.input-group` | `InputGroup` + `InputGroupAddon`, or `IconField` | |
| `.form-label`, `.form-text` | `<label :for>` + `text-muted-color` small text | |
| `.is-invalid`, `.invalid-feedback`, `.was-validated` | `invalid` prop + `Message size="small" severity="error"` / the project's form pattern | |
| datepicker plugins | `DatePicker` | |
| `.navbar`, `.offcanvas` | The project's shell/menu components, or `Drawer` | Shared: usually not in a screen scope |

## Bootstrap layout and utilities → Tailwind v4

| Bootstrap | Tailwind | |
|---|---|---|
| `.container`, `.container-fluid` | `mx-auto max-w-…` / `w-full` | Tailwind `container` behaves differently |
| `.row` + `.col-*`, `.col-md-6` | `grid grid-cols-12 gap-…` + `col-span-*`, `md:col-span-6`; or `flex` | Gutters `g-*` → `gap-*` |
| `.d-flex`, `.d-none`, `.d-md-block` | `flex`, `hidden`, `md:block` | |
| `.justify-content-between`, `.align-items-center` | `justify-between`, `items-center` | |
| `.flex-column` | `flex-col` | |
| `.m*-N`, `.p*-N` (`mb-3`, `px-4`) | Figma spacing on Tailwind's scale | **Same names, different values**: Bootstrap `mb-3` = 1rem, Tailwind `mb-3` = 0.75rem. Re-derive from Figma |
| `.ms-*`, `.me-*` | `ms-*`, `me-*` (logical, same as Tailwind) | Values differ as above |
| `.fw-bold`, `.fw-semibold` | `font-bold`, `font-semibold` | |
| `.fs-1…6`, `.h1…h6`, `.display-*`, `.lead`, `.small` | Text styles from Figma (`text-…` + `font-…` + `leading-…`) | |
| `.text-muted` | `text-muted-color` | |
| `.text-truncate` | `truncate` | |
| `.text-primary`, `.bg-light`, `.bg-white`, `.border` | Tokens: `text-primary`, `bg-surface-50`, `bg-surface-0`, `border border-surface-200` | Choose by the Figma variable, not by name |
| `.rounded`, `.shadow-sm` | `rounded-…`, `shadow-…` from Figma | |
| `.w-100`, `.h-100` | `w-full`, `h-full` | |
| `.visually-hidden` | `sr-only` | |
| `.text-start/.text-end/.text-center` | `text-start/text-end/text-center` | |

## Webpixels → tokens and Tailwind

Webpixels is a Bootstrap 5 theme: everything in the Bootstrap tables applies. Its own additions:

| Webpixels | Stack |
|---|---|
| `bg-surface-primary/secondary/tertiary` | Surface tokens from the Figma variable (`bg-surface-0`, `bg-surface-50`, `bg-surface-100`...). Dark comes from the token, never from a second class |
| `text-heading` | `text-color` (+ the heading text style from Figma) |
| `icon-shape` (+ `bg-*-subtle`, `rounded-circle`) | A token-styled wrapper (`inline-flex items-center justify-center size-… rounded-full bg-…`) around a Lucide icon; extract a shared class string if it repeats |
| `avatar`, `avatar-sm/lg` | PrimeVue `Avatar` (`size`, `shape="circle"`) |
| `shadow-soft-*`, `shadow-1…6` | `shadow-…` from Figma |
| `h-rem-*`, `w-rem-*` | `h-…`, `w-…` (arbitrary value if off-scale) |
| Webpixels components (cards, stats, tables) | The same rows as Bootstrap; the look comes from Figma |

## PrimeIcons → Lucide (`@lucide/vue`)

| PrimeIcons | Lucide | PrimeIcons | Lucide |
|---|---|---|---|
| `pi-plus` | `Plus` | `pi-search` | `Search` |
| `pi-pencil` | `Pencil` | `pi-trash` | `Trash2` |
| `pi-times` | `X` | `pi-check` | `Check` |
| `pi-chevron-down/up/left/right` | `ChevronDown/Up/Left/Right` | `pi-angle-*` | `ChevronDown/Up/Left/Right` |
| `pi-arrow-left/right` | `ArrowLeft/Right` | `pi-sort-alt` | `ArrowUpDown` |
| `pi-filter` | `Funnel` (older: `Filter`) | `pi-filter-slash` | `FunnelX` |
| `pi-user` | `User` | `pi-users` | `Users` |
| `pi-cog` | `Settings` | `pi-home` | `House` |
| `pi-bars` | `Menu` | `pi-ellipsis-v` / `pi-ellipsis-h` | `EllipsisVertical` / `Ellipsis` |
| `pi-info-circle` | `Info` | `pi-exclamation-triangle` | `TriangleAlert` |
| `pi-check-circle` | `CircleCheck` | `pi-times-circle` | `CircleX` |
| `pi-download` / `pi-upload` | `Download` / `Upload` | `pi-refresh` | `RefreshCw` |
| `pi-eye` / `pi-eye-slash` | `Eye` / `EyeOff` | `pi-lock` / `pi-unlock` | `Lock` / `LockOpen` |
| `pi-calendar` | `Calendar` | `pi-clock` | `Clock` |
| `pi-envelope` | `Mail` | `pi-bell` | `Bell` |
| `pi-sign-out` | `LogOut` | `pi-external-link` | `ExternalLink` |
| `pi-copy` | `Copy` | `pi-save` | `Save` |
| `pi-print` | `Printer` | `pi-file` / `pi-file-pdf` | `File` / `FileText` |
| `pi-spinner` + `pi-spin` | `LoaderCircle` + `animate-spin` (or `ProgressSpinner`) | `pi-question-circle` | `CircleHelp` |

When Figma uses a different icon from the legacy one, Figma wins. When the icon is the only content of a button,
keep an accessible name (`aria-label` or PrimeVue `ariaLabel`).
