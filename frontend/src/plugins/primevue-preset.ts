import { definePreset } from '@primeuix/themes'
import Aura from '@primeuix/themes/aura'

/**
 * Escala Primary do Figma (Poc-ResolveContoso, variáveis `primary/color`, `highlight/*`, `tag/primary/*`).
 * Valores do Figma: 100 (#d7e6fe), 500 (#2564cf) e 700 (#1046a0). Os demais degraus foram interpolados
 * entre eles até o Figma publicar a escala completa.
 */
const primaria = {
  50: '#eef4ff',
  100: '#d7e6fe',
  200: '#b3cefc',
  300: '#82acf6',
  400: '#4f86e9',
  500: '#2564cf',
  600: '#1b55b6',
  700: '#1046a0',
  800: '#0f3b82',
  900: '#11336b',
  950: '#0b2047',
}

/** Superfície do Figma = escala gray do Tailwind (`text/color` #1f2937, `divider/border/color` #e5e7eb, ...). */
const superficie = {
  0: '#ffffff',
  50: '{gray.50}',
  100: '{gray.100}',
  200: '{gray.200}',
  300: '{gray.300}',
  400: '{gray.400}',
  500: '{gray.500}',
  600: '{gray.600}',
  700: '{gray.700}',
  800: '{gray.800}',
  900: '{gray.900}',
  950: '{gray.950}',
}

/** O Aura fixa `font-size: 1rem` em Button e ToggleButton; no Figma o tamanho padrão é 14px (`button/font/size`). */
const fonte14 = (classe: string) => `.${classe}:not(.${classe}-sm):not(.${classe}-lg) { font-size: 0.875rem; }`

/**
 * Preset do projeto sobre o Aura. Os tokens do Figma (variáveis de cor, espaçamento e tipografia)
 * entram aqui conforme forem mapeados em .github/instructions/frontend.instructions.md.
 */
export const AppPreset = definePreset(Aura, {
  semantic: {
    primary: primaria,
    colorScheme: {
      light: {
        surface: superficie,
        // Figma: text/color #1f2937 (gray.800); text/muted/color #6b7280 (gray.500, padrão do Aura).
        text: { color: '{surface.800}', hoverColor: '{surface.900}' },
        // Figma: highlight/background #d7e6fe, highlight/color #1046a0.
        highlight: { background: '{primary.100}', focusBackground: '{primary.200}', color: '{primary.700}', focusColor: '{primary.800}' },
      },
      dark: { surface: superficie },
    },
  },
  components: {
    button: {
      // Figma: button/padding/x 16, button/padding/y 8.5 (altura 40 com a borda).
      root: { paddingX: '1rem', paddingY: '0.53125rem' },
      colorScheme: {
        light: {
          // Figma: button/outlined/secondary (borda #9ca3af, texto #1f2937); button/text/secondary/color #1f2937.
          outlined: { secondary: { borderColor: '{surface.400}', color: '{surface.800}' } },
          text: { secondary: { color: '{surface.800}' } },
        },
      },
      css: fonte14('p-button'),
    },
    togglebutton: {
      // Figma: togglebutton/content/padding 4.5 × 10; sombra togglebutton/content/checked/shadow.
      content: { padding: '0.28125rem 0.625rem', checkedShadow: '0px 1px 2px 0px rgba(18, 18, 23, 0.12)' },
      colorScheme: {
        light: {
          // Figma: togglebutton/background #f9fafb, color #4b5563, checked/color #030712.
          root: {
            background: '{surface.50}',
            checkedBackground: '{surface.50}',
            hoverBackground: '{surface.50}',
            borderColor: '{surface.50}',
            checkedBorderColor: '{surface.50}',
            color: '{surface.600}',
            hoverColor: '{surface.800}',
            checkedColor: '{surface.950}',
          },
        },
        // Sem Figma para o escuro: o grupo se funde à barra de filtros (dark:bg-surface-900), como no claro.
        dark: {
          root: {
            background: '{surface.900}',
            checkedBackground: '{surface.900}',
            hoverBackground: '{surface.900}',
            borderColor: '{surface.900}',
            checkedBorderColor: '{surface.900}',
            color: '{surface.400}',
            hoverColor: '{surface.200}',
            checkedColor: '{surface.0}',
          },
          content: { checkedBackground: '{surface.700}' },
        },
      },
      css: fonte14('p-togglebutton'),
    },
    tag: {
      // Figma: tag/font/size 11, weight 500, padding 2 × 6, gap 4, rounded/border/radius 12, icon/size 12.
      root: { fontSize: '0.6875rem', fontWeight: '500', padding: '0.125rem 0.375rem', gap: '0.25rem', roundedBorderRadius: '0.75rem' },
      icon: { size: '0.75rem' },
      colorScheme: {
        // Figma: tag/info #cffafe / #0e7490 (cyan), o Aura usa sky.
        light: { info: { background: '{cyan.100}', color: '{cyan.700}' } },
        dark: { info: { background: 'color-mix(in srgb, {cyan.500}, transparent 84%)', color: '{cyan.300}' } },
      },
    },
    avatar: {
      // Figma: avatar/font/size 14; avatar/group/offset -10.
      // DESVIO (aguarda aprovação): offset -4px. Com -10px (+2px de borda) a sobreposição cobre parte das duas
      // iniciais de 14px em qualquer ordem de empilhamento; -4px deixa cada rótulo ≥ 2px livre da borda que cobre.
      root: { fontSize: '0.875rem' },
      group: { offset: '-0.25rem' },
    },
    divider: {
      // Figma: divider/horizontal/margin/y 14, padding 0.
      horizontal: { margin: '0.875rem 0', padding: '0' },
    },
  },
})

/** Classe aplicada no <html> para o tema escuro (PrimeVue + Tailwind). */
export const DARK_MODE_CLASS = 'app-dark'

/** Chave do tema no localStorage. O script inline de index.html lê a mesma chave antes do primeiro paint. */
export const THEME_STORAGE_KEY = 'app-theme'
