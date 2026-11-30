# Fivsera | Ecommerce Website Project

A fictional multi-category ecommerce demonstration website designed for realistic website measurement and tracking implementation practice.

## Included
- 25 sample products across 5 categories (5 each)
- Product catalog search, category filtering and sorting
- Product detail pages using `product.html?id=PRODUCT_ID`
- Cart with quantity changes, remove actions and localStorage persistence
- Working wishlist with a dedicated saved-items page
- Standard and express demo shipping options
- Simulated checkout and confirmation (no payment service)
- Six lead-generation experiences: university, hospital appointment, newsletter, SaaS demo, quote request and general contact
- Consent preference UI (demo-only state)
- Responsive layout and mobile navigation
- No GTM, GA4, Meta Pixel or tracking event pushes pre-installed

## Project scope and demo boundaries
- Fivsera is a fictional demonstration brand. All products, brands, prices and transactions are fictional.
- Do not enter real personal, medical, payment or banking information.
- Forms validate in the browser but do not transmit or retain submitted values.
- Checkout is simulated and does not process payments or create a real order.
- The consent UI only saves a demo preference. It does not control any tracking scripts because none are installed.
- Product visuals are CSS-generated placeholders, not licensed product photography.

## Files
- `index.html`, `shop.html`, `product.html`, `cart.html`, `checkout.html`, `confirmation.html`
- `forms.html`, `university.html`, `hospital.html`, `newsletter.html`, `demo.html`, `quote.html`, `contact.html`
- `about.html`, `faq.html`, `wishlist.html`
- `css/style.css`
- `js/products.js`, `js/main.js`

## Run locally
Open `index.html` in a browser. For best results, use a simple static server or GitHub Pages. No build step is required.

## Publish with GitHub Pages
1. Create a new GitHub repository. For a public GitHub Pages site on the free plan, the repository generally needs to be public.
2. Upload the contents of this project folder (not the outer ZIP file).
3. In the repository, open **Settings → Pages**.
4. Under Build and deployment, choose **Deploy from a branch**.
5. Select `main` and `/ (root)`, then save.
6. Wait for GitHub Pages to publish the site. Open the URL shown in Settings → Pages.

## Tracking practice suggestions
1. Inspect the markup and identify key interaction elements.
2. Install GTM yourself; add the container snippet in the correct locations.
3. Design your own dataLayer schema before adding event pushes.
4. Implement and validate view_item, add_to_cart, remove_from_cart, view_cart, begin_checkout and purchase simulation.
5. Implement form-start, validation-error and successful-submit tracking for each form.
6. Add consent-aware tag firing only after you have designed and tested your consent implementation.

## Known limitations
- This is a static front-end demonstration project, not a production ecommerce platform.
- Product details share one template URL with a query parameter; it is not a separate HTML file for every product.
- There is no inventory backend, user authentication, server-side order storage, real booking, CRM or payment gateway.
- Recently viewed products are stored locally but are not displayed on a dedicated page.
- The demo appointment date is a front-end field only; it does not check real availability.
