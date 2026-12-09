# Hide the storefront menu on the admin page

## Current check
- The shared page and navigation already contain checks intended to hide the storefront menu.
- Opening `/admin` in the current preview shows the admin sign-in screen without the storefront menu. The reported issue is therefore not reproduced on that path; GitHub Pages hash navigation still needs a direct check.

## Plan
1. Make admin detection use the router's active matched page rather than searching the URL text. Keep this rule shared by the page layout and navigation so the storefront menu cannot appear on the admin route.
2. Leave the admin dashboard's own controls intact; hide only the customer-facing menu, cart, footer, and chat shortcut.
3. Verify direct `/admin` and GitHub Pages `/#/admin` entry, including navigation into the admin screen, and check that storefront elements are absent while the sign-in screen and dashboard remain usable.

## Technical details
- Use TanStack Router's matched route state for the `/admin` route instead of pathname/hash string checks.
- If the local preview passes but the published site still shows the menu, confirm the latest GitHub Pages deployment is serving the updated files before attributing the issue to the page code.
