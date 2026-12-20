# ÖZ-CUP · Your cup, your moment

Warm, direct, photographic. The proposed slogan has three beats. The last line switches to italic. Cream ceramic, side light on walnut and a restrained cream header lead into warm paper, pale stone, a brewing photograph and a dark visit block. No invented café interior.

## Foundation

- Dominant dark JPEG sample from logo.jpg is #411e0d. Use it for actions and heading ink. Keep the original cup and wordmark together on warm paper #fcf9f3. On the dark #2b130b footer and photographic ground use light text. Secondary coffee #715645, caramel #edb985, stone #f4ede2, warm neutral #e8ddcc, photographic charcoal #180d06. Fine rules use #49271033.
- Local Source Serif 4, optical size 52, normal 410 and italic 405. Inter variable for utility text, prices and paragraphs. FontTools checks are in qa/fonts.json. Use 16px body, 13–15px secondary text, 10–11px tracked captions. Section headings scale from 36 to 52px, smaller on phones. Desktop hero scales from 68 to 110px with 1.04 leading. Phone hero scales from 49 to 68px. Russian has a separate measure.
- 12 columns, 1322px maximum inner width. Margins 6.6vw, 5vw at 1120px, 5.5vw at 720px. Column gaps 16–32px. Desktop menu indexes four columns and shows seven columns of products. Mobile uses wrapping category buttons and stacked rows. Base spaces 4, 8, 12, 16, 24, 32, 48, 64px with fluid section padding.
- Header is 80, 74 or 66px tall. Center desktop navigation independently of the two outer groups. Use the original transparent logo at its native proportion. At 900px switch to a disclosure. Mobile uses a square bag action with count when populated.

## Components and motion

Use 44–50px primary actions, thin rules, round directional and add buttons, 8–10px photographic corners and no card shadows. Invert on hover, underline active navigation, mark selected categories and sizes. Interactions have a copper outline and light separating ring for keyboard focus. Lucide arrows lead to destinations or change selections. Inputs use 16px text, 11px padding, visible labels and a dark neutral border.

Use the native modal layer, 490px maximum width, 92dvh maximum height and a sticky close action above all photography. The basket sits along the right edge at full height. Keep the heading visible and allow the sheet to scroll. Dismiss with Escape, close or backdrop. Return focus to the trigger.

The 2.5D stage keeps product, contact shadow and surface together. The cup and text switch sides on every slide change, including the return to the first slide. On phones the text alternates between left and right alignment above a separate photo crop. Animated steam rises from the cappuccino and espresso. The iced latte stays clear. Use 6.4s dwell, 840ms photo crossfade, 1.04s text movement, 480ms GSAP caption easing, 220ms sheet entrance and short hover transitions. Freeze progress while hovered, focused by keyboard, offscreen, hidden, paused or in a dialog. Reduced motion removes autoplay and transforms. The product list, size selector, finder and drawer share the catalog.
