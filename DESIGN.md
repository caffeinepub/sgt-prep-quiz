# Design Brief

## Direction

Exam Focused Blue — Professional law enforcement study interface. Deep NYPD blue accent on dark background, optimized for long-duration studying with high contrast clarity and zero distraction.

## Tone

Brutalist focus — high-contrast, professional, no-nonsense. Every pixel serves clarity and readability. Official authority without decoration or visual excess.

## Differentiation

Deep NYPD blue primary (0.5 L, 0.22 C, 265 H) paired with near-black background and off-white text. Official-feeling study tool aesthetic, not generic SaaS.

## Color Palette

| Token           | OKLCH          | Role                                |
| --------------- | -------------- | ----------------------------------- |
| background      | 0.12 0.0 0     | Near-black, reduces eye strain      |
| foreground      | 0.92 0.01 260  | Off-white text, high contrast       |
| card            | 0.17 0.01 260  | Slightly elevated question cards    |
| primary         | 0.5 0.22 265   | Official NYPD blue accent           |
| accent          | 0.65 0.18 70   | Gold/warm amber for highlights      |
| destructive     | 0.55 0.2 25    | Red for incorrect answers           |
| border          | 0.26 0.01 265  | Dark blue borders for depth         |

## Typography

- Display: Space Grotesk — geometric, authoritative, modern technical feel for headings
- Body: DM Sans — highly readable, neutral, professional for content and labels
- Mono: JetBrains Mono — technical precision for references
- Scale: hero `text-4xl md:text-5xl font-bold tracking-tight`, section `text-2xl md:text-3xl font-bold`, label `text-xs font-semibold tracking-widest uppercase`, body `text-base leading-relaxed`

## Elevation & Depth

Subtle shadow hierarchy — cards cast `shadow-md` on background, interactive elements lift with `shadow-elevated` on hover. No gradients. Border-based depth with 1px borders in primary hue.

## Structural Zones

| Zone    | Background              | Border              | Notes                               |
| ------- | ----------------------- | ------------------- | ----------------------------------- |
| Header  | bg-card, border-b       | 1px primary         | Category badge, difficulty level    |
| Content | bg-background           | —                   | Question card centered, spacious    |
| Footer  | bg-card, border-t       | 1px primary         | Score display, navigation buttons   |

## Spacing & Rhythm

Spacious around question card (breathing room for focus), tight within question content. 1rem gaps between major sections, 0.75rem within component groups. Compact density emphasizes clarity.

## Component Patterns

- Buttons: 6px radius, primary blue bg, white text, `hover:opacity-90`, `active:scale-95`
- Cards: 8px radius, elevated shadow, 1px border, slight hover lift
- Badges: full (pill-shaped), uppercase label, small font for category/difficulty
- Answer options: Grid layout, interactive selection feedback, gold accent on correct

## Motion

- Entrance: fade-in 200ms ease-out
- Hover: opacity shift 150ms, shadow lift 150ms, scale 95% on active press
- Decorative: minimal, focus on interactive feedback only

## Constraints

- No decorative gradients or effects
- High contrast >= 0.7 L difference foreground/background
- Accent used sparingly for highlights, success states, correct answers only
- All text must meet WCAG AA+ contrast (already met by palette)

## Signature Detail

Deep NYPD blue borders on question cards establish official authority; warm amber accents signal correct/success states, creating visual reinforcement for learning without decoration.
