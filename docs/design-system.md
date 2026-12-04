---
name: "ROOFRAY — Editorial Solar Design System"
description: "Warm, trustworthy editorial design system for ROOFRAY, an independent rooftop solar estimation platform."
---

## Overview

ROOFRAY is an independent rooftop solar estimation website designed for homeowners and small-business owners who may have little technical knowledge of solar energy. The visual language is calm, editorial, and transparent—never salesy, hyped, or bureaucratic. Generous warm-white whitespace, crisp hairline borders, refined serif headings paired with clean geometric sans-serif body copy, and restrained sustainable-energy accents build immediate trust.

## Colors

The palette pairs deep forest green and muted leaf green with soft sky-blue and warm sunlight amber highlights on warm white and off-white surfaces. Color is used purposefully for primary actions, subtle accents, and clarity—never as heavy decorative fills or overwhelming saturation.

- **Primary (Deep Forest Green):** Anchors primary actions, the ROOFRAY wordmark, and key structural accents.
- **Secondary (Muted Leaf Green & Sage):** Supports secondary labels, step indicators, and calm nature-inspired highlights.
- **Sky Blue:** Soft, balanced blue tones evoking clean air and daylight for contrast and visual depth.
- **Sunlight Amber:** Warm amber accents used for solar-flare highlights, active indicators, and editorial callouts.
- **Surfaces & Ink:** Warm white (`#FAF9F5`) and pure white (`#FFFFFF`) surfaces paired with deep charcoal (`#1B1C1A`) and slate-charcoal (`#414844`) for high-contrast readability.

```yaml
colors:
  sunlight-amber: "#D48C1C"
  sunlight-amber-soft: "#FFEEDE"
  sunlight-amber-ink: "#2A1700"
  sky-blue: "#2C6B9E"
  sky-blue-soft: "#EBF4FA"
  sky-blue-border: "#C7DEEE"
  sky-blue-ink: "#10324D"
  leaf-green-soft: "#EAF4EC"
  leaf-green-border: "#C2DEC8"
  leaf-green-ink: "#12331E"
  light:
    primary: "#012D1D"
    on-primary: "#FFFFFF"
    primary-container: "#1B4332"
    on-primary-container: "#86AF99"
    secondary: "#376847"
    on-secondary: "#FFFFFF"
    secondary-container: "#B6EDC2"
    on-secondary-container: "#3B6D4B"
    tertiary: "#392100"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#563500"
    on-tertiary-container: "#E19729"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FAF9F5"
    on-background: "#1B1C1A"
    surface: "#FAF9F5"
    surface-dim: "#DBDAD6"
    surface-bright: "#FAF9F5"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F4F4F0"
    surface-container: "#EFEEEA"
    surface-container-high: "#E9E8E4"
    surface-container-highest: "#E3E2DF"
    on-surface: "#1B1C1A"
    surface-variant: "#DDE4DE"
    on-surface-variant: "#414844"
    outline: "#717973"
    outline-variant: "#C1C8C2"
    inverse-surface: "#2F312E"
    inverse-on-surface: "#F2F1ED"
    inverse-primary: "#A5D0B9"
    shadow: "#000000"
    scrim: "#000000"
  dark:
    primary: "#A5D0B9"
    on-primary: "#0E3727"
    primary-container: "#1B4332"
    on-primary-container: "#86AF99"
    secondary: "#9DD3AA"
    on-secondary: "#01391C"
    secondary-container: "#205233"
    on-secondary-container: "#90C59D"
    tertiary: "#FFB95C"
    on-tertiary: "#462A00"
    tertiary-container: "#563500"
    on-tertiary-container: "#E19729"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#121412"
    on-background: "#E3E2DF"
    surface: "#121412"
    surface-dim: "#121412"
    surface-bright: "#383937"
    surface-container-lowest: "#0D0F0D"
    surface-container-low: "#1B1C1A"
    surface-container: "#1F201E"
    surface-container-high: "#292A28"
    surface-container-highest: "#343533"
    on-surface: "#E3E2DF"
    surface-variant: "#414844"
    on-surface-variant: "#C1C8C2"
    outline: "#8B938D"
    outline-variant: "#414844"
    inverse-surface: "#E3E2DF"
    inverse-on-surface: "#2F312E"
    inverse-primary: "#3F6653"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

ROOFRAY pairs **Playfair** for editorial headlines and the distinctive ROOFRAY wordmark with **Poppins** for approachable, highly legible body copy, navigation, and actions. **Red Hat Mono** is used sparingly for step numerals and tabular assumption ranges.

```yaml
typography:
  display-lg:
    fontFamily: "Playfair"
    fontSize: 56px
    fontWeight: 700
    lineHeight: 62px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Playfair"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Playfair"
    fontSize: 40px
    fontWeight: 600
    lineHeight: 48px
    letterSpacing: -0.4px
  headline-lg-mobile:
    fontFamily: "Playfair"
    fontSize: 30px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Playfair"
    fontSize: 30px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-sm:
    fontFamily: "Playfair"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Poppins"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: 0px
  title-md:
    fontFamily: "Poppins"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Poppins"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 29px
    letterSpacing: 0px
  body-md:
    fontFamily: "Poppins"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Poppins"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Poppins"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 22px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Poppins"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Poppins"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.4px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.5px
```

## Layout & Spacing

The desktop layout uses a centered max-width editorial container (`max-w-[1200px]`) with generous horizontal padding (`32px` on desktop, `20px` on mobile) and clear vertical breathing room between sections (`64px`–`88px` on desktop, `48px` on mobile). All spacing follows an 8px base rhythm (with 4px micro-steps).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section-sm: 48px
  section-md: 64px
  section-lg: 88px
  page-margin: 20px
```

## Elevation & Depth

ROOFRAY relies on **tonal layering** and **crisp 1px low-contrast borders** (`outline-variant`) rather than heavy drop shadows or glassmorphism. Cards sit on pure white (`surface-container-lowest`) against warm off-white (`surface` / `surface-container-low`), with at most a whisper-soft, restrained shadow on hover or primary interactive surfaces.

## Shapes

All interactive controls and containers use **modestly rounded rectangles or subtly squared corners**. Pill-shaped buttons (`rounded-full`) are strictly avoided.

```yaml
rounded:
  none: 0px
  sm: 2px
  DEFAULT: 4px
  md: 6px
  lg: 8px
```

## Motion & Micro-interaction

Motion is restrained, lightweight, and accessible. Interactive buttons and links provide crisp color and border transitions (`150ms`). The hero artwork uses a slow, low-contrast sunbeam sweep and a gentle vertical float of a few pixels, always wrapped in `@media (prefers-reduced-motion: reduce)` to provide a static experience when requested.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  hero-float:
    duration: 6000ms
    delay: 0ms
    timingFunction: ease-in-out
  sunbeam-sweep:
    duration: 9000ms
    delay: 0ms
    timingFunction: ease-in-out
```

## Voice & Content Strategy

- **Tone:** Clear, welcoming, plain-spoken, and transparent. Avoid technical jargon, solar hype, and marketing buzzwords.
- **Honesty & Assumptions:** Always present estimates as realistic ranges with visible assumptions. Never imply guaranteed savings, zero electricity bills, final installer quotes, or financial advice.
- **Formatting:** Sentence case for all headings, labels, and buttons. No emojis anywhere. Use simple line icons only when they clarify a concept.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
