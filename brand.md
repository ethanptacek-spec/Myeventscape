# MyEventScape Brand

## Typography
- Display: Space Grotesk (used for headings)
- Body/UI: Manrope (used for all body copy, navigation, and UI elements)
- Fallbacks: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif

## Color Palette
- Background: #f6f2ed
- Surface: #ffffff
- Surface Strong: #f0ebe6
- Text: #14181f
- Muted Text: #5b6675
- Primary Accent: #ff5a3c
- Secondary Accent: #2f8f8c
- Border: rgba(20, 24, 31, 0.12)
- Shadow: 0 24px 60px rgba(20, 24, 31, 0.12)

## Usage Notes
- Use the primary/secondary accents together for gradients (buttons, highlights, and hero accents).
- Default surfaces should use the Surface and Surface Strong colors to keep contrast consistent.
- Text should always sit on Background or Surface values to maintain readability.

## CSS Tokens
```css
:root {
  --brand-bg: #f6f2ed;
  --brand-panel: #ffffff;
  --brand-panel-strong: #f0ebe6;
  --brand-text: #14181f;
  --brand-muted: #5b6675;
  --brand-accent: #ff5a3c;
  --brand-accent-2: #2f8f8c;
  --brand-border: rgba(20, 24, 31, 0.12);
  --brand-shadow: 0 24px 60px rgba(20, 24, 31, 0.12);
  --font-sans: 'Manrope', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --font-display: 'Space Grotesk', 'Manrope', sans-serif;
}
```
