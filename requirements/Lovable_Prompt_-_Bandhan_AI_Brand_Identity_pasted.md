# Lovable Prompt — Bandhan AI Brand Identity Update

Update the existing wedding orchestration website's branding from **WedFlow** to **Bandhan AI**.

This is a **branding and typography update only**. Preserve all existing functionality, workflows, page layouts, AI orchestration features, navigation, and application logic.

## 1. Brand Identity

**New brand name:** Bandhan AI

**Hindi brand name:** बंधन AI

**Brand meaning:** Bandhan means bond or connection. The product connects couples, families, wedding planners, vendors, and interdependent wedding tasks through intelligent AI orchestration.

The brand should combine:
- The emotional warmth of Indian weddings.
- The elegance of a premium wedding brand.
- The clarity and intelligence of a modern AI-powered SaaS application.

## 2. Logo Design

Create one reusable logo symbol for the entire application.

**Logo concept:**
- Two elegant, intertwined loops representing two people and their bond.
- The loops should resemble a continuous knot or infinity-inspired connection.
- Use deep maroon and warm gold.
- Keep the design minimal, refined, and recognizable.
- A subtle sparkle can represent AI intelligence, but avoid excessive decoration.

Use the **same exact logo symbol** throughout the website.

Create three logo variations:

1. **Hindi logo:** Knot icon + बंधन AI
2. **English logo:** Knot icon + Bandhan AI
3. **Icon-only logo:** Knot symbol for favicon, compact sidebar, and mobile navigation.

Do not create separate symbols for the Hindi and English versions.

If logo reference images are uploaded, use them as the visual source of truth.

## 3. Landing / Welcome Page

Use the Hindi-English brand identity prominently.

**Primary branding:**

बंधन AI

**Supporting tagline:**

Your AI Wedding Orchestrator

**Optional hero headline:**

Every bond. Every moment. Beautifully orchestrated.

Use the knot icon above or beside the Hindi wordmark.

Typography:
- बंधन: Tiro Devanagari Hindi Bold
- AI: Playfair Display SemiBold
- Supporting English text: Inter

The welcome page should feel premium, warm, culturally rooted, and modern.

Avoid making it look like a traditional wedding invitation website. This is an AI-powered wedding planning and orchestration product.

## 4. Application Dashboard and Internal Pages

Once the user enters the application, switch to the English branding.

**Display: Bandhan AI**

Apply this consistently to:
- Main dashboard
- Sidebar and top navigation
- Timeline and dependency graph
- Tasks and My Tasks
- Team and Approvals
- Vendors and Guests
- Budget
- AI recommendations and orchestration panels
- Settings and other internal screens

Use the same knot symbol as the welcome page.

The internal application should prioritize readability, clean navigation, and a modern SaaS experience.

Do not change existing page structures or workflows.

## 5. Typography System

Use the following fonts:

| Element | Font |
|---|---|
| English brand wordmark — Bandhan | Playfair Display SemiBold |
| Hindi brand wordmark — बंधन | Tiro Devanagari Hindi Bold |
| AI wordmark | Playfair Display SemiBold |
| Dashboard headings | Inter SemiBold |
| Body text | Inter Regular |
| Buttons and navigation | Inter Medium |
| Hindi UI text, if needed | Mukta |

Load the fonts using Google Fonts or an equivalent reliable font source.

Ensure Devanagari characters render correctly without clipping, broken matras, or fallback-font inconsistencies.

## 6. Brand Colors

Use these primary brand colors:

- Deep maroon: `#6A0D36`
- Warm gold: `#D4A24A`
- Warm cream: `#FFF6EC`
- Muted rose: `#B23A48`

Use maroon for primary branding and important accents, gold sparingly for premium highlights, and cream for warm landing-page backgrounds.

**Important:** Do not blindly replace all existing application colors. Preserve semantic colors for statuses, warnings, errors, success messages, and task priorities.

Ensure sufficient contrast and accessibility.

## 7. Branding Consistency

- Landing page: **बंधन AI**
- Dashboard and internal pages: **Bandhan AI**
- Logo icon: identical everywhere
- Favicon: knot icon only
- Browser tab title: Bandhan AI | AI Wedding Orchestrator
- Replace visible references to WedFlow with Bandhan AI where they refer to the product brand.
- Keep existing user-generated wedding names and other content unchanged.

## 8. Implementation Requirements

- Create a reusable `BrandLogo` component supporting `hindi`, `english`, and `icon` variants.
- Use an SVG logo for sharp rendering at all screen sizes.
- Ensure mobile and desktop responsiveness.
- Avoid unnecessary animations or decorative elements.
- Do not modify databases, APIs, AI prompts, task dependencies, or business logic unless strictly required for brand display.
- Do not reset existing user data or application state.

## 9. Acceptance Criteria

Before completing the changes, verify:

1. The welcome page displays **बंधन AI** correctly.
2. All internal application pages display **Bandhan AI**.
3. The knot symbol is visually identical across both versions.
4. Fonts load correctly on desktop and mobile.
5. The favicon uses the knot icon.
6. No unintended WedFlow branding remains.
7. Existing navigation, forms, tasks, timelines, graphs, and AI interactions continue working.
8. The website remains intuitive and visually consistent.

**Final objective:** Build a recognizable bilingual Indian wedding-tech brand that feels emotionally meaningful on the welcome page and professional, intelligent, and user-friendly inside the application.