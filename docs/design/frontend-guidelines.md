# Jupiter Market Frontend Guidelines

**Status:** Draft for design review

## Brand and tone

Jupiter Market is a welcoming, modern independent grocer. The interface should feel considered and practical, not precious or overly rustic. Use clear, human copy; explain AI recommendations plainly and avoid claims that are not backed by catalog data.

## Visual direction

- Make product photography and product information the primary visual content.
- Use a bright, calm canvas with confident ink text, leaf-green as the primary action color, and tomato-red and citrus-yellow as restrained accents.
- Use generous whitespace around the catalog, with compact controls suited to repeated shopping tasks.
- Keep surfaces flat and readable. Repeated product tiles may use a subtle border and a small radius; avoid nested cards and decorative floating panels.
- Use light, purposeful motion only when it clarifies a state. Respect reduced-motion preferences.

## Typography

- Use Fraunces for expressive display headings and DM Sans for interface and body text, with appropriate local serif and sans-serif fallbacks.
- Use display type sparingly; product names, prices, filters, and actions must remain easy to scan.
- Use stable text sizes rather than viewport-scaled font sizes. Keep letter spacing at zero.

## Color tokens

| Token | Value | Use |
| --- | --- | --- |
| `--color-ink` | `#20312A` | Primary text and strong headings |
| `--color-leaf` | `#34744E` | Primary actions, selected states, and links |
| `--color-leaf-dark` | `#24553A` | Hover/focus contrast for primary actions |
| `--color-tomato` | `#C84F3A` | Alerts and small emphasis; never the only status cue |
| `--color-citrus` | `#E9BD4F` | Small highlights and decorative details |
| `--color-mint` | `#E8F1E8` | Quiet selected and supporting surfaces |
| `--color-paper` | `#FAFBF8` | App canvas |
| `--color-surface` | `#FFFFFF` | Product and content surfaces |
| `--color-line` | `#DDE5DE` | Dividers and control borders |
| `--color-muted` | `#59665E` | Secondary text with readable contrast |

Use color with text, icons, or shape to communicate state; do not rely on color alone. Verify foreground/background contrast during implementation.

## Layout and navigation

- Desktop: provide a consistent store header with brand, prominent search, primary navigation, and cart access. Keep category and filter controls close to the product grid.
- Desktop catalog: use a restrained filter column and a flexible product grid. Preserve a clear entry point to the assistant without obscuring catalog content.
- Mobile: prioritize search, category discovery, and cart access in the first viewport. Collapse filters into a clear control and present the assistant as a drawer or full-height panel.
- Keep the assistant available from the shopping experience, but do not make chat the only way to find products.
- Use consistent page titles and a predictable path from product details to cart review and order confirmation.

## Product and cart components

- Product cards show an image, title, package size, per-item price, availability, and a clear add action.
- Product details include the full description, category, tags, package size, price, and availability.
- Clearly disable or explain add actions for unavailable products. Do not imply that demo checkout reserves stock.
- Cart lines show product, package size, unit price, quantity, and line total. Identify AI-originated additions with the exact label "Suggested by AI Assistant".
- Keep the cart focused on line items and editing; show item counts and line totals there, but no order-summary panel or subtotal.
- Show the subtotal and full price breakdown only in Order Review. The demo has no tax, shipping, discounts, or payment collection unless these are later agreed.

## AI assistant

- Accept free-form grocery-shopping requests and show optional example prompts for finding, comparing, and recommending catalog products.
- Present responses in a concise conversational explanation with structured catalog product cards, each with a checkbox.
- Keep product facts on cards sourced from the catalog. Display a short recommendation rationale without unsupported claims.
- Provide Select all and Unselect all controls scoped to the current assistant response, plus an Add selected to cart action that applies the selection in one batch.
- If a selected product is already in the cart, increment its existing quantity instead of creating a duplicate line. Reflect the exact "Suggested by AI Assistant" label in the cart.
- Provide clear loading, empty, no-match, and provider-unavailable states. Never silently switch from OpenAI to the Fake Provider.

## Accessibility baseline

Target WCAG 2.2 AA for the interface:

- Use semantic headings, landmarks, labels, and native controls.
- Ensure all actions work with a keyboard and have a visible focus indicator.
- Give icon-only buttons accessible names and tooltips; prefer familiar icons from the chosen icon library during implementation.
- Provide meaningful alt text for product imagery; use empty alt text for decorative imagery.
- Maintain sufficient text and control contrast, comfortable target sizes, and understandable error messages.
- Announce cart updates and assistant status changes to assistive technology without stealing focus.
- Respect reduced motion and do not encode availability or errors through color alone.

## Static mockup convention

The HTML in `mockups/` is a static design gallery, not an application prototype. Controls are visual examples and do not perform shopping actions. Review at both desktop and mobile widths; no build tooling or dev server is required to open the mockups.