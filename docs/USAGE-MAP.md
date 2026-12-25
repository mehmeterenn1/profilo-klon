# Kullanım Haritası (otomatik üretilir)

> Bu dosya `npm run docs:usage` (scripts/usage-map.mjs) ile kaynak koddan üretilir — elle düzenlemeyin.
> "Doğrudan" = dosyanın kendisinde çağrılıyor; "Rotalar" = sayfa + layout + iç içe üst sayfa üzerinden (bileşen ve composable
> zinciri izlenerek) devreye girdiği sayfalar. `app.vue` içindeki global katmanlar (header dışı modal/çekmeceler) ayrıca belirtilir.

Özet: 46 sayfa dosyası · 5 layout · 25 atom · 53 molekül · 52 organizma · 7 store · 28 composable

Render (sayfa dosyası bazında, nuxt.config.ts → routeRules): 10 SSR · 18 SSG · 18 CSR

## 1. Pinia store'ları

| Store | Doğrudan kullanan | Global (app.vue) | Devrede olduğu rotalar |
|---|---|---|---|
| `useAuthStore` (stores/auth.ts) | sayfa `/account`, sayfa `/checkout/address`, sayfa `/member-benefits`, sayfa `/order-confirmation/:id`, AccountSidebar (organizma), AddressFormModal (organizma), ForgotPasswordForm (organizma), LoginForm (organizma), ProfileForm (organizma), PromoBlock (organizma), RegisterForm (organizma), ReviewSection (organizma), ServiceRequestForm (organizma), UserMenu (organizma), useAddresses(), useFavorites(), useLogout(), useOrders(), useReviews(), `middleware/auth.ts`, `middleware/guest.ts`, `plugins/firebase.client.ts`, `plugins/persistence.client.ts` | evet | `/*`, `/about`, `/account`, `/account/addresses`, `/account/favorites`, `/account`, `/account/orders/:id`, `/account/orders`, `/account/reviews`, `/after-sales-terms`, `/brand/:slug`, `/buying-guides/:slug`, `/buying-guides`, `/campaigns/:slug`, `/campaigns`, `/cart`, `/category/:slug`, `/checkout/address`, `/compare`, `/contact`, `/customer-satisfaction`, `/customer-service`, `/faq`, `/forgot-password`, `/`, `/login`, `/member-benefits`, `/order-confirmation/:id`, `/payment-options`, `/privacy`, `/product-security`, `/product/:id`, `/products`, `/register`, `/repair`, `/returns`, `/search`, `/services`, `/shipping`, `/stores` … (+2) |
| `useCartStore` (stores/cart.ts) | sayfa `/cart`, sayfa `/checkout`, sayfa `/checkout/payment`, sayfa `/checkout/shipping`, AppHeader (organizma), CheckoutSummary (organizma), useCart(), `middleware/cart-not-empty.ts`, `middleware/checkout-step.ts`, `plugins/persistence.client.ts` | evet | `/*`, `/about`, `/account`, `/account/addresses`, `/account/favorites`, `/account`, `/account/orders/:id`, `/account/orders`, `/account/reviews`, `/after-sales-terms`, `/brand/:slug`, `/buying-guides/:slug`, `/buying-guides`, `/campaigns/:slug`, `/campaigns`, `/cart`, `/category/:slug`, `/checkout`, `/checkout/address`, `/checkout`, `/checkout/payment`, `/checkout/shipping`, `/compare`, `/contact`, `/customer-satisfaction`, `/customer-service`, `/faq`, `/`, `/member-benefits`, `/payment-options`, `/privacy`, `/product-security`, `/product/:id`, `/products`, `/repair`, `/returns`, `/search`, `/services`, `/shipping`, `/stores` … (+2) |
| `useCatalogStore` (stores/catalog.ts) | `app.vue`, `error.vue`, sayfa `/brand/:slug`, sayfa `/category/:slug`, sayfa `/product/:id`, sayfa `/products`, AppHeader (organizma), NavDrawer (organizma), SearchOverlay (organizma), `plugins/persistence.client.ts` | evet | `/*`, `/about`, `/account`, `/account/addresses`, `/account/favorites`, `/account`, `/account/orders/:id`, `/account/orders`, `/account/reviews`, `/after-sales-terms`, `/brand/:slug`, `/buying-guides/:slug`, `/buying-guides`, `/campaigns/:slug`, `/campaigns`, `/cart`, `/category/:slug`, `/compare`, `/contact`, `/customer-satisfaction`, `/customer-service`, `/faq`, `/`, `/member-benefits`, `/payment-options`, `/privacy`, `/product-security`, `/product/:id`, `/products`, `/repair`, `/returns`, `/search`, `/services`, `/shipping`, `/stores`, `/terms`, `/warranty` |
| `useCheckoutStore` (stores/checkout.ts) | sayfa `/checkout`, sayfa `/checkout/address`, sayfa `/checkout/payment`, sayfa `/checkout/shipping`, sayfa `/order-confirmation/:id`, `middleware/checkout-step.ts`, `plugins/persistence.client.ts` | — | `/checkout`, `/checkout/address`, `/checkout`, `/checkout/payment`, `/checkout/shipping`, `/order-confirmation/:id` |
| `useCompareStore` (stores/compare.ts) | sayfa `/compare`, CompareBar (organizma), CompareTable (organizma), useCompare(), `plugins/persistence.client.ts` | evet | `/account/favorites`, `/brand/:slug`, `/buying-guides/:slug`, `/campaigns/:slug`, `/cart`, `/category/:slug`, `/compare`, `/product/:id`, `/products`, `/search` |
| `useFavoritesStore` (stores/favorites.ts) | sayfa `/account/favorites`, sayfa `/account`, AccountSidebar (organizma), useFavorites(), `plugins/persistence.client.ts` | — | `/account`, `/account/addresses`, `/account/favorites`, `/account`, `/account/orders/:id`, `/account/orders`, `/account/reviews`, `/brand/:slug`, `/buying-guides/:slug`, `/campaigns/:slug`, `/cart`, `/category/:slug`, `/product/:id`, `/products`, `/search` |
| `useUiStore` (stores/ui.ts) | sayfa `/account/addresses`, sayfa `/account/reviews`, sayfa `/checkout/address`, AddressFormModal (organizma), AppHeader (organizma), CartItemList (organizma), ConfirmDialog (organizma), FilterBar (organizma), FilterPanel (organizma), InstallmentsModal (organizma), LoginModal (organizma), MiniCartDrawer (organizma), NavDrawer (organizma), ProductBuyBox (organizma), ReviewSection (organizma), SearchOverlay (organizma), StickyProductBar (organizma), ToastContainer (organizma), useCart(), useToast(), `middleware/ui-reset.global.ts` | evet | `/*`, `/about`, `/account`, `/account/addresses`, `/account/favorites`, `/account`, `/account/orders/:id`, `/account/orders`, `/account/reviews`, `/after-sales-terms`, `/brand/:slug`, `/buying-guides/:slug`, `/buying-guides`, `/campaigns/:slug`, `/campaigns`, `/cart`, `/category/:slug`, `/checkout/address`, `/checkout/payment`, `/compare`, `/contact`, `/customer-satisfaction`, `/customer-service`, `/faq`, `/`, `/login`, `/member-benefits`, `/order-confirmation/:id`, `/payment-options`, `/privacy`, `/product-security`, `/product/:id`, `/products`, `/register`, `/repair`, `/returns`, `/search`, `/services`, `/shipping`, `/stores` … (+2) |

## 2. Sayfalar

| Rota | Dosya | Layout | Render | Kullanılan organizmalar | Store'lar (dolaylı dahil) |
|---|---|---|---|---|---|
| `/*` | pages/[...slug].vue | default | SSR | AppFooter, AppHeader, BackToTop, NotFoundView, UserMenu | useAuthStore, useCartStore, useCatalogStore, useUiStore |
| `/about` | pages/about.vue | info | SSG | AppFooter, AppHeader, BackToTop, InfoCardsSection, InfoHero, UserMenu | useAuthStore, useCartStore, useCatalogStore, useUiStore |
| `/account` | pages/account.vue | account | CSR | AccountSidebar, AppFooter, AppHeader, BackToTop, UserMenu | useAuthStore, useCartStore, useCatalogStore, useFavoritesStore, useUiStore |
| `/account/addresses` | pages/account/addresses.vue | account | CSR | AccountSidebar, AppFooter, AppHeader, BackToTop, UserMenu | useAuthStore, useCartStore, useCatalogStore, useFavoritesStore, useUiStore |
| `/account/favorites` | pages/account/favorites.vue | account | CSR | AccountSidebar, AppFooter, AppHeader, AwardLightbox, BackToTop, ProductGrid, UserMenu | useAuthStore, useCartStore, useCatalogStore, useCompareStore, useFavoritesStore, useUiStore |
| `/account` | pages/account/index.vue | account | CSR | AccountSidebar, AppFooter, AppHeader, BackToTop, ProfileForm, UserMenu | useAuthStore, useCartStore, useCatalogStore, useFavoritesStore, useUiStore |
| `/account/orders/:id` | pages/account/orders/[id].vue | account | CSR | AccountSidebar, AppFooter, AppHeader, BackToTop, OrderDetail, UserMenu | useAuthStore, useCartStore, useCatalogStore, useFavoritesStore, useUiStore |
| `/account/orders` | pages/account/orders/index.vue | account | CSR | AccountSidebar, AppFooter, AppHeader, BackToTop, UserMenu | useAuthStore, useCartStore, useCatalogStore, useFavoritesStore, useUiStore |
| `/account/reviews` | pages/account/reviews.vue | account | CSR | AccountSidebar, AppFooter, AppHeader, BackToTop, ReviewForm, UserMenu | useAuthStore, useCartStore, useCatalogStore, useFavoritesStore, useUiStore |
| `/after-sales-terms` | pages/after-sales-terms.vue | info | SSG | AppFooter, AppHeader, BackToTop, InfoCardsSection, UserMenu | useAuthStore, useCartStore, useCatalogStore, useUiStore |
| `/brand/:slug` | pages/brand/[slug].vue | default | SSR | AppFooter, AppHeader, AwardLightbox, BackToTop, BrandHero, FilterBar, FilterPanel, InfoCardsSection, ProductGrid, UserMenu | useAuthStore, useCartStore, useCatalogStore, useCompareStore, useFavoritesStore, useUiStore |
| `/buying-guides/:slug` | pages/buying-guides/[slug].vue | info | SSG | AppFooter, AppHeader, AwardLightbox, BackToTop, FeatureSlider, InfoCardsSection, InfoHero, ProductCarousel, UserMenu | useAuthStore, useCartStore, useCatalogStore, useCompareStore, useFavoritesStore, useUiStore |
| `/buying-guides` | pages/buying-guides/index.vue | info | SSG | AppFooter, AppHeader, BackToTop, InfoCardsSection, InfoHero, UserMenu | useAuthStore, useCartStore, useCatalogStore, useUiStore |
| `/campaigns/:slug` | pages/campaigns/[slug].vue | default | SSR | AppFooter, AppHeader, AwardLightbox, BackToTop, FilterBar, FilterPanel, InfoCardsSection, ProductGrid, UserMenu | useAuthStore, useCartStore, useCatalogStore, useCompareStore, useFavoritesStore, useUiStore |
| `/campaigns` | pages/campaigns/index.vue | default | SSR | AppFooter, AppHeader, BackToTop, HeroBanner, InfoCardsSection, UserMenu | useAuthStore, useCartStore, useCatalogStore, useUiStore |
| `/cart` | pages/cart.vue | default | CSR | AppFooter, AppHeader, AwardLightbox, BackToTop, CartItemList, CheckoutSummary, InfoCardsSection, ProductCarousel, UserMenu | useAuthStore, useCartStore, useCatalogStore, useCompareStore, useFavoritesStore, useUiStore |
| `/category/:slug` | pages/category/[slug].vue | default | SSR | AppFooter, AppHeader, AwardLightbox, BackToTop, CategoryHeader, FilterBar, FilterPanel, InfoCardsSection, ProductGrid, UserMenu | useAuthStore, useCartStore, useCatalogStore, useCompareStore, useFavoritesStore, useUiStore |
| `/checkout` | pages/checkout.vue | checkout | CSR | CheckoutSummary | useCartStore, useCheckoutStore |
| `/checkout/address` | pages/checkout/address.vue | checkout | CSR | AddressForm, CheckoutSummary | useAuthStore, useCartStore, useCheckoutStore, useUiStore |
| `/checkout` | pages/checkout/index.vue | checkout | CSR | CheckoutSummary | useCartStore, useCheckoutStore |
| `/checkout/payment` | pages/checkout/payment.vue | checkout | CSR | CheckoutSummary, PaymentForm | useCartStore, useCheckoutStore, useUiStore |
| `/checkout/shipping` | pages/checkout/shipping.vue | checkout | CSR | CheckoutSummary | useCartStore, useCheckoutStore |
| `/compare` | pages/compare.vue | default | CSR | AppFooter, AppHeader, BackToTop, CompareTable, UserMenu | useAuthStore, useCartStore, useCatalogStore, useCompareStore, useUiStore |
| `/contact` | pages/contact.vue | info | SSG | AppFooter, AppHeader, BackToTop, ContactForm, InfoCardsSection, InfoHero, UserMenu | useAuthStore, useCartStore, useCatalogStore, useUiStore |
| `/customer-satisfaction` | pages/customer-satisfaction.vue | info | SSG | AppFooter, AppHeader, BackToTop, InfoCardsSection, UserMenu | useAuthStore, useCartStore, useCatalogStore, useUiStore |
| `/customer-service` | pages/customer-service.vue | default | SSG | AppFooter, AppHeader, BackToTop, UserMenu | useAuthStore, useCartStore, useCatalogStore, useUiStore |
| `/faq` | pages/faq.vue | info | SSG | AppFooter, AppHeader, BackToTop, FaqAccordion, InfoCardsSection, UserMenu | useAuthStore, useCartStore, useCatalogStore, useUiStore |
| `/forgot-password` | pages/forgot-password.vue | auth | CSR | ForgotPasswordForm | useAuthStore |
| `/` | pages/index.vue | default | SSR | AppFooter, AppHeader, BackToTop, CampaignSlider, CategoryShowcase, FeatureSlider, HeroBanner, InfoCardsSection, PromoBlock, UserMenu | useAuthStore, useCartStore, useCatalogStore, useUiStore |
| `/login` | pages/login.vue | auth | CSR | LoginForm | useAuthStore, useUiStore |
| `/member-benefits` | pages/member-benefits.vue | info | SSG | AppFooter, AppHeader, BackToTop, InfoCardsSection, InfoHero, UserMenu | useAuthStore, useCartStore, useCatalogStore, useUiStore |
| `/order-confirmation/:id` | pages/order-confirmation/[id].vue | checkout | CSR | OrderDetail | useAuthStore, useCheckoutStore, useUiStore |
| `/payment-options` | pages/payment-options.vue | info | SSG | AppFooter, AppHeader, BackToTop, InfoCardsSection, UserMenu | useAuthStore, useCartStore, useCatalogStore, useUiStore |
| `/privacy` | pages/privacy.vue | info | SSG | AppFooter, AppHeader, BackToTop, InfoCardsSection, UserMenu | useAuthStore, useCartStore, useCatalogStore, useUiStore |
| `/product-security` | pages/product-security.vue | info | SSG | AppFooter, AppHeader, BackToTop, InfoCardsSection, UserMenu | useAuthStore, useCartStore, useCatalogStore, useUiStore |
| `/product/:id` | pages/product/[id].vue | default | SSR | AppFooter, AppHeader, AwardLightbox, BackToTop, ProductBuyBox, ProductCarousel, ProductGallery, ProductHeading, ProductInfoSections, ReviewForm, ReviewSection, StickyProductBar, UserMenu | useAuthStore, useCartStore, useCatalogStore, useCompareStore, useFavoritesStore, useUiStore |
| `/products` | pages/products/index.vue | default | SSR | AppFooter, AppHeader, AwardLightbox, BackToTop, CategoryHeader, FilterBar, FilterPanel, InfoCardsSection, ProductGrid, UserMenu | useAuthStore, useCartStore, useCatalogStore, useCompareStore, useFavoritesStore, useUiStore |
| `/register` | pages/register.vue | auth | CSR | RegisterForm | useAuthStore, useUiStore |
| `/repair` | pages/repair.vue | default | SSG | AppFooter, AppHeader, BackToTop, RepairStatusLookup, UserMenu | useAuthStore, useCartStore, useCatalogStore, useUiStore |
| `/returns` | pages/returns.vue | info | SSG | AppFooter, AppHeader, BackToTop, InfoCardsSection, UserMenu | useAuthStore, useCartStore, useCatalogStore, useUiStore |
| `/search` | pages/search.vue | default | SSR | AppFooter, AppHeader, AwardLightbox, BackToTop, FilterBar, FilterPanel, InfoCardsSection, ProductGrid, UserMenu | useAuthStore, useCartStore, useCatalogStore, useCompareStore, useFavoritesStore, useUiStore |
| `/services` | pages/services.vue | info | SSG | AppFooter, AppHeader, BackToTop, InfoCardsSection, InfoHero, ServiceRequestForm, UserMenu | useAuthStore, useCartStore, useCatalogStore, useUiStore |
| `/shipping` | pages/shipping.vue | info | SSG | AppFooter, AppHeader, BackToTop, InfoCardsSection, UserMenu | useAuthStore, useCartStore, useCatalogStore, useUiStore |
| `/stores` | pages/stores.vue | default | SSR | AppFooter, AppHeader, BackToTop, InfoCardsSection, StoreLocator, UserMenu | useAuthStore, useCartStore, useCatalogStore, useUiStore |
| `/terms` | pages/terms.vue | info | SSG | AppFooter, AppHeader, BackToTop, InfoCardsSection, UserMenu | useAuthStore, useCartStore, useCatalogStore, useUiStore |
| `/warranty` | pages/warranty.vue | info | SSG | AppFooter, AppHeader, BackToTop, InfoCardsSection, UserMenu | useAuthStore, useCartStore, useCatalogStore, useUiStore |

## 3. Organizmalar

| Bileşen | Doğrudan kullanan | Global (app.vue) | Göründüğü rotalar |
|---|---|---|---|
| `AccountSidebar` | layout `account` | — | `/account`, `/account/addresses`, `/account/favorites`, `/account`, `/account/orders/:id`, `/account/orders`, `/account/reviews` |
| `AddressForm` | AddressFormModal (organizma), sayfa `/checkout/address` | evet | `/checkout/address` |
| `AddressFormModal` | `app.vue`, `error.vue` | evet | — |
| `AppFooter` | layout `account`, layout `default`, layout `info` | — | `/*`, `/about`, `/account`, `/account/addresses`, `/account/favorites`, `/account`, `/account/orders/:id`, `/account/orders`, `/account/reviews`, `/after-sales-terms`, `/brand/:slug`, `/buying-guides/:slug`, `/buying-guides`, `/campaigns/:slug`, `/campaigns`, `/cart`, `/category/:slug`, `/compare`, `/contact`, `/customer-satisfaction`, `/customer-service`, `/faq`, `/`, `/member-benefits`, `/payment-options`, `/privacy`, `/product-security`, `/product/:id`, `/products`, `/repair`, `/returns`, `/search`, `/services`, `/shipping`, `/stores`, `/terms`, `/warranty` |
| `AppHeader` | layout `account`, layout `default`, layout `info` | — | `/*`, `/about`, `/account`, `/account/addresses`, `/account/favorites`, `/account`, `/account/orders/:id`, `/account/orders`, `/account/reviews`, `/after-sales-terms`, `/brand/:slug`, `/buying-guides/:slug`, `/buying-guides`, `/campaigns/:slug`, `/campaigns`, `/cart`, `/category/:slug`, `/compare`, `/contact`, `/customer-satisfaction`, `/customer-service`, `/faq`, `/`, `/member-benefits`, `/payment-options`, `/privacy`, `/product-security`, `/product/:id`, `/products`, `/repair`, `/returns`, `/search`, `/services`, `/shipping`, `/stores`, `/terms`, `/warranty` |
| `AwardLightbox` | ProductCarousel (organizma), ProductGrid (organizma) | — | `/account/favorites`, `/brand/:slug`, `/buying-guides/:slug`, `/campaigns/:slug`, `/cart`, `/category/:slug`, `/product/:id`, `/products`, `/search` |
| `BackToTop` | AppFooter (organizma), `app.vue`, `error.vue` | evet | `/*`, `/about`, `/account`, `/account/addresses`, `/account/favorites`, `/account`, `/account/orders/:id`, `/account/orders`, `/account/reviews`, `/after-sales-terms`, `/brand/:slug`, `/buying-guides/:slug`, `/buying-guides`, `/campaigns/:slug`, `/campaigns`, `/cart`, `/category/:slug`, `/compare`, `/contact`, `/customer-satisfaction`, `/customer-service`, `/faq`, `/`, `/member-benefits`, `/payment-options`, `/privacy`, `/product-security`, `/product/:id`, `/products`, `/repair`, `/returns`, `/search`, `/services`, `/shipping`, `/stores`, `/terms`, `/warranty` |
| `BrandHero` | sayfa `/brand/:slug` | — | `/brand/:slug` |
| `CampaignSlider` | sayfa `/` | — | `/` |
| `CartItemList` | sayfa `/cart` | — | `/cart` |
| `CategoryHeader` | sayfa `/category/:slug`, sayfa `/products` | — | `/category/:slug`, `/products` |
| `CategoryShowcase` | sayfa `/` | — | `/` |
| `CheckoutSummary` | sayfa `/cart`, sayfa `/checkout` | — | `/cart`, `/checkout`, `/checkout/address`, `/checkout`, `/checkout/payment`, `/checkout/shipping` |
| `CompareBar` | `app.vue`, `error.vue` | evet | — |
| `CompareTable` | sayfa `/compare` | — | `/compare` |
| `ConfirmDialog` | `app.vue`, `error.vue` | evet | — |
| `ContactForm` | sayfa `/contact` | — | `/contact` |
| `CookieBanner` | `app.vue`, `error.vue` | evet | — |
| `FaqAccordion` | sayfa `/faq` | — | `/faq` |
| `FeatureSlider` | sayfa `/`, sayfa `/buying-guides/:slug` | — | `/buying-guides/:slug`, `/` |
| `FilterBar` | sayfa `/brand/:slug`, sayfa `/campaigns/:slug`, sayfa `/category/:slug`, sayfa `/products`, sayfa `/search` | — | `/brand/:slug`, `/campaigns/:slug`, `/category/:slug`, `/products`, `/search` |
| `FilterPanel` | sayfa `/brand/:slug`, sayfa `/campaigns/:slug`, sayfa `/category/:slug`, sayfa `/products`, sayfa `/search` | — | `/brand/:slug`, `/campaigns/:slug`, `/category/:slug`, `/products`, `/search` |
| `ForgotPasswordForm` | sayfa `/forgot-password` | — | `/forgot-password` |
| `HeroBanner` | sayfa `/`, sayfa `/campaigns` | — | `/campaigns`, `/` |
| `InfoCardsSection` | layout `info`, sayfa `/`, sayfa `/brand/:slug`, sayfa `/buying-guides/:slug`, sayfa `/campaigns/:slug`, sayfa `/campaigns`, sayfa `/cart`, sayfa `/category/:slug`, sayfa `/products`, sayfa `/search`, sayfa `/stores` | — | `/about`, `/after-sales-terms`, `/brand/:slug`, `/buying-guides/:slug`, `/buying-guides`, `/campaigns/:slug`, `/campaigns`, `/cart`, `/category/:slug`, `/contact`, `/customer-satisfaction`, `/faq`, `/`, `/member-benefits`, `/payment-options`, `/privacy`, `/product-security`, `/products`, `/returns`, `/search`, `/services`, `/shipping`, `/stores`, `/terms`, `/warranty` |
| `InfoHero` | sayfa `/about`, sayfa `/buying-guides/:slug`, sayfa `/buying-guides`, sayfa `/contact`, sayfa `/member-benefits`, sayfa `/services` | — | `/about`, `/buying-guides/:slug`, `/buying-guides`, `/contact`, `/member-benefits`, `/services` |
| `InstallmentsModal` | `app.vue`, `error.vue` | evet | — |
| `LoginForm` | LoginModal (organizma), sayfa `/login` | evet | `/login` |
| `LoginModal` | `app.vue`, `error.vue` | evet | — |
| `MiniCartDrawer` | `app.vue`, `error.vue` | evet | — |
| `NavDrawer` | `app.vue`, `error.vue` | evet | — |
| `NotFoundView` | `error.vue`, sayfa `/*` | — | `/*` |
| `OrderDetail` | sayfa `/account/orders/:id`, sayfa `/order-confirmation/:id` | — | `/account/orders/:id`, `/order-confirmation/:id` |
| `PaymentForm` | sayfa `/checkout/payment` | — | `/checkout/payment` |
| `ProductBuyBox` | sayfa `/product/:id` | — | `/product/:id` |
| `ProductCarousel` | sayfa `/buying-guides/:slug`, sayfa `/cart`, sayfa `/product/:id` | — | `/buying-guides/:slug`, `/cart`, `/product/:id` |
| `ProductGallery` | sayfa `/product/:id` | — | `/product/:id` |
| `ProductGrid` | sayfa `/account/favorites`, sayfa `/brand/:slug`, sayfa `/campaigns/:slug`, sayfa `/category/:slug`, sayfa `/products`, sayfa `/search` | — | `/account/favorites`, `/brand/:slug`, `/campaigns/:slug`, `/category/:slug`, `/products`, `/search` |
| `ProductHeading` | sayfa `/product/:id` | — | `/product/:id` |
| `ProductInfoSections` | sayfa `/product/:id` | — | `/product/:id` |
| `ProfileForm` | sayfa `/account` | — | `/account` |
| `PromoBlock` | sayfa `/` | — | `/` |
| `RegisterForm` | sayfa `/register` | — | `/register` |
| `RepairStatusLookup` | sayfa `/repair` | — | `/repair` |
| `ReviewForm` | ReviewSection (organizma), sayfa `/account/reviews` | — | `/account/reviews`, `/product/:id` |
| `ReviewSection` | sayfa `/product/:id` | — | `/product/:id` |
| `SearchOverlay` | `app.vue`, `error.vue` | evet | — |
| `ServiceRequestForm` | sayfa `/services` | — | `/services` |
| `StickyProductBar` | sayfa `/product/:id` | — | `/product/:id` |
| `StoreLocator` | sayfa `/stores` | — | `/stores` |
| `ToastContainer` | `app.vue`, `error.vue` | evet | — |
| `UserMenu` | AppHeader (organizma) | — | `/*`, `/about`, `/account`, `/account/addresses`, `/account/favorites`, `/account`, `/account/orders/:id`, `/account/orders`, `/account/reviews`, `/after-sales-terms`, `/brand/:slug`, `/buying-guides/:slug`, `/buying-guides`, `/campaigns/:slug`, `/campaigns`, `/cart`, `/category/:slug`, `/compare`, `/contact`, `/customer-satisfaction`, `/customer-service`, `/faq`, `/`, `/member-benefits`, `/payment-options`, `/privacy`, `/product-security`, `/product/:id`, `/products`, `/repair`, `/returns`, `/search`, `/services`, `/shipping`, `/stores`, `/terms`, `/warranty` |

## 4. Moleküller

| Bileşen | Doğrudan kullanan | Global (app.vue) | Göründüğü rotalar |
|---|---|---|---|
| `AccordionItem` | AppFooter (organizma), FaqAccordion (organizma), ProductInfoSections (organizma), sayfa `/repair` | — | `/*`, `/about`, `/account`, `/account/addresses`, `/account/favorites`, `/account`, `/account/orders/:id`, `/account/orders`, `/account/reviews`, `/after-sales-terms`, `/brand/:slug`, `/buying-guides/:slug`, `/buying-guides`, `/campaigns/:slug`, `/campaigns`, `/cart`, `/category/:slug`, `/compare`, `/contact`, `/customer-satisfaction`, `/customer-service`, `/faq`, `/`, `/member-benefits`, `/payment-options`, `/privacy`, `/product-security`, `/product/:id`, `/products`, `/repair`, `/returns`, `/search`, `/services`, `/shipping`, `/stores`, `/terms`, `/warranty` |
| `AddressCard` | OrderDetail (organizma), sayfa `/account/addresses`, sayfa `/checkout/address`, sayfa `/checkout/payment`, sayfa `/checkout/shipping` | — | `/account/addresses`, `/account/orders/:id`, `/checkout/address`, `/checkout/payment`, `/checkout/shipping`, `/order-confirmation/:id` |
| `AlertBox` | AddressFormModal (organizma), ConfirmDialog (organizma), ContactForm (organizma), ForgotPasswordForm (organizma), InstallmentsModal (organizma), LoginForm (organizma), LoginModal (organizma), PaymentForm (organizma), ProfileForm (organizma), RegisterForm (organizma), RepairStatusLookup (organizma), ReviewSection (organizma), SearchOverlay (organizma), ServiceRequestForm (organizma), sayfa `/campaigns/:slug`, sayfa `/cart`, sayfa `/checkout/address`, sayfa `/checkout/payment`, sayfa `/checkout/shipping`, sayfa `/compare`, sayfa `/login` | evet | `/account`, `/campaigns/:slug`, `/cart`, `/checkout/address`, `/checkout/payment`, `/checkout/shipping`, `/compare`, `/contact`, `/forgot-password`, `/login`, `/product/:id`, `/register`, `/repair`, `/services` |
| `Breadcrumb` | AppFooter (organizma), ProductHeading (organizma), sayfa `/compare` | — | `/*`, `/about`, `/account`, `/account/addresses`, `/account/favorites`, `/account`, `/account/orders/:id`, `/account/orders`, `/account/reviews`, `/after-sales-terms`, `/brand/:slug`, `/buying-guides/:slug`, `/buying-guides`, `/campaigns/:slug`, `/campaigns`, `/cart`, `/category/:slug`, `/compare`, `/contact`, `/customer-satisfaction`, `/customer-service`, `/faq`, `/`, `/member-benefits`, `/payment-options`, `/privacy`, `/product-security`, `/product/:id`, `/products`, `/repair`, `/returns`, `/search`, `/services`, `/shipping`, `/stores`, `/terms`, `/warranty` |
| `CampaignCard` | CampaignSlider (organizma), sayfa `/campaigns` | — | `/campaigns`, `/` |
| `CarouselControls` | CampaignSlider (organizma), CategoryHeader (organizma), FeatureSlider (organizma), ProductCarousel (organizma), sayfa `/services` | — | `/buying-guides/:slug`, `/cart`, `/category/:slug`, `/`, `/product/:id`, `/products`, `/services` |
| `CartLineItem` | CartItemList (organizma), MiniCartDrawer (organizma) | evet | `/cart` |
| `CategoryTile` | CategoryHeader (organizma), CategoryShowcase (organizma), sayfa `/brand/:slug` | — | `/brand/:slug`, `/category/:slug`, `/`, `/products` |
| `CouponForm` | CheckoutSummary (organizma) | — | `/cart`, `/checkout`, `/checkout/address`, `/checkout`, `/checkout/payment`, `/checkout/shipping` |
| `DocumentCard` | ProductInfoSections (organizma) | — | `/product/:id` |
| `DrawerShell` | FilterPanel (organizma), MiniCartDrawer (organizma), NavDrawer (organizma) | evet | `/brand/:slug`, `/campaigns/:slug`, `/category/:slug`, `/products`, `/search` |
| `EmptyState` | FaqAccordion (organizma), MiniCartDrawer (organizma), ProductGrid (organizma), StoreLocator (organizma), sayfa `/account/addresses`, sayfa `/account/favorites`, sayfa `/account/orders/:id`, sayfa `/account/orders`, sayfa `/account/reviews`, sayfa `/brand/:slug`, sayfa `/buying-guides/:slug`, sayfa `/buying-guides`, sayfa `/campaigns/:slug`, sayfa `/campaigns`, sayfa `/category/:slug`, sayfa `/checkout/shipping`, sayfa `/compare`, sayfa `/faq`, sayfa `/order-confirmation/:id`, sayfa `/products`, sayfa `/search`, sayfa `/shipping`, sayfa `/stores` | evet | `/account/addresses`, `/account/favorites`, `/account/orders/:id`, `/account/orders`, `/account/reviews`, `/brand/:slug`, `/buying-guides/:slug`, `/buying-guides`, `/campaigns/:slug`, `/campaigns`, `/category/:slug`, `/checkout/shipping`, `/compare`, `/faq`, `/order-confirmation/:id`, `/products`, `/search`, `/shipping`, `/stores` |
| `ErrorState` | AddressFormModal (organizma), InstallmentsModal (organizma), RepairStatusLookup (organizma), ReviewSection (organizma), sayfa `/`, sayfa `/account/addresses`, sayfa `/account/favorites`, sayfa `/account/orders/:id`, sayfa `/account/orders`, sayfa `/account/reviews`, sayfa `/brand/:slug`, sayfa `/buying-guides/:slug`, sayfa `/buying-guides`, sayfa `/campaigns/:slug`, sayfa `/campaigns`, sayfa `/category/:slug`, sayfa `/checkout/address`, sayfa `/checkout/shipping`, sayfa `/compare`, sayfa `/faq`, sayfa `/order-confirmation/:id`, sayfa `/product/:id`, sayfa `/products`, sayfa `/search`, sayfa `/shipping` … (+1) | evet | `/account/addresses`, `/account/favorites`, `/account/orders/:id`, `/account/orders`, `/account/reviews`, `/brand/:slug`, `/buying-guides/:slug`, `/buying-guides`, `/campaigns/:slug`, `/campaigns`, `/category/:slug`, `/checkout/address`, `/checkout/shipping`, `/compare`, `/faq`, `/`, `/order-confirmation/:id`, `/product/:id`, `/products`, `/repair`, `/search`, `/shipping`, `/stores` |
| `FeatureCard` | FeatureSlider (organizma), ProductGrid (organizma) | — | `/account/favorites`, `/brand/:slug`, `/buying-guides/:slug`, `/campaigns/:slug`, `/category/:slug`, `/`, `/products`, `/search` |
| `FilterChips` | FilterBar (organizma) | — | `/brand/:slug`, `/campaigns/:slug`, `/category/:slug`, `/products`, `/search` |
| `FilterDropdown` | FilterBar (organizma) | — | `/brand/:slug`, `/campaigns/:slug`, `/category/:slug`, `/products`, `/search` |
| `FilterGroup` | FilterPanel (organizma) | — | `/brand/:slug`, `/campaigns/:slug`, `/category/:slug`, `/products`, `/search` |
| `FormField` | AddressForm (organizma), ContactForm (organizma), ForgotPasswordForm (organizma), LoginForm (organizma), PaymentForm (organizma), ProfileForm (organizma), RegisterForm (organizma), RepairStatusLookup (organizma), ReviewForm (organizma), ServiceRequestForm (organizma) | evet | `/account`, `/account/reviews`, `/checkout/address`, `/checkout/payment`, `/contact`, `/forgot-password`, `/login`, `/product/:id`, `/register`, `/repair`, `/services` |
| `GuideCard` | sayfa `/buying-guides` | — | `/buying-guides` |
| `GuideToc` | sayfa `/buying-guides/:slug` | — | `/buying-guides/:slug` |
| `HighlightCard` | ProductInfoSections (organizma) | — | `/product/:id` |
| `InfoCard` | InfoCardsSection (organizma) | — | `/about`, `/after-sales-terms`, `/brand/:slug`, `/buying-guides/:slug`, `/buying-guides`, `/campaigns/:slug`, `/campaigns`, `/cart`, `/category/:slug`, `/contact`, `/customer-satisfaction`, `/faq`, `/`, `/member-benefits`, `/payment-options`, `/privacy`, `/product-security`, `/products`, `/returns`, `/search`, `/services`, `/shipping`, `/stores`, `/terms`, `/warranty` |
| `InstallmentTable` | InstallmentsModal (organizma), PaymentForm (organizma) | evet | `/checkout/payment` |
| `ListingLoadMore` | sayfa `/brand/:slug`, sayfa `/campaigns/:slug`, sayfa `/category/:slug`, sayfa `/products`, sayfa `/search` | — | `/brand/:slug`, `/campaigns/:slug`, `/category/:slug`, `/products`, `/search` |
| `MediaTextRow` | sayfa `/brand/:slug`, sayfa `/category/:slug` | — | `/brand/:slug`, `/category/:slug` |
| `ModalShell` | AddressFormModal (organizma), AwardLightbox (organizma), ConfirmDialog (organizma), CookieBanner (organizma), InstallmentsModal (organizma), LoginModal (organizma), PaymentForm (organizma), ProductGallery (organizma), ProductInfoSections (organizma), ReviewSection (organizma) | evet | `/account/favorites`, `/brand/:slug`, `/buying-guides/:slug`, `/campaigns/:slug`, `/cart`, `/category/:slug`, `/checkout/payment`, `/product/:id`, `/products`, `/search` |
| `OrderCard` | sayfa `/account/orders` | — | `/account/orders` |
| `OrderStatusBadge` | OrderDetail (organizma), sayfa `/account` | — | `/account`, `/account/orders/:id`, `/order-confirmation/:id` |
| `Pagination` | sayfa `/stores` | — | `/stores` |
| `PasswordStrength` | RegisterForm (organizma) | — | `/register` |
| `PaymentCardPreview` | PaymentForm (organizma) | — | `/checkout/payment` |
| `PriceRangeFilter` | FilterPanel (organizma) | — | `/brand/:slug`, `/campaigns/:slug`, `/category/:slug`, `/products`, `/search` |
| `PriceSummary` | CheckoutSummary (organizma), OrderDetail (organizma) | — | `/account/orders/:id`, `/cart`, `/checkout`, `/checkout/address`, `/checkout`, `/checkout/payment`, `/checkout/shipping`, `/order-confirmation/:id` |
| `ProductCard` | ProductCarousel (organizma), ProductGrid (organizma) | — | `/account/favorites`, `/brand/:slug`, `/buying-guides/:slug`, `/campaigns/:slug`, `/cart`, `/category/:slug`, `/product/:id`, `/products`, `/search` |
| `ProductCardSkeleton` | ProductCarousel (organizma), ProductGrid (organizma) | — | `/account/favorites`, `/brand/:slug`, `/buying-guides/:slug`, `/campaigns/:slug`, `/cart`, `/category/:slug`, `/product/:id`, `/products`, `/search` |
| `ProductMiniCard` | CheckoutSummary (organizma) | — | `/cart`, `/checkout`, `/checkout/address`, `/checkout`, `/checkout/payment`, `/checkout/shipping` |
| `ProductPrice` | CompareTable (organizma), ProductBuyBox (organizma), StickyProductBar (organizma) | — | `/compare`, `/product/:id` |
| `QuantitySelector` | ProductBuyBox (organizma) | — | `/product/:id` |
| `RatingSummary` | ReviewSection (organizma) | — | `/product/:id` |
| `ReviewItem` | ReviewSection (organizma), sayfa `/account/reviews` | — | `/account/reviews`, `/product/:id` |
| `SearchBar` | SearchOverlay (organizma), sayfa `/search` | evet | `/search` |
| `SectionHeader` | CampaignSlider (organizma), CategoryShowcase (organizma), FeatureSlider (organizma), InfoCardsSection (organizma), ProductCarousel (organizma) | — | `/about`, `/after-sales-terms`, `/brand/:slug`, `/buying-guides/:slug`, `/buying-guides`, `/campaigns/:slug`, `/campaigns`, `/cart`, `/category/:slug`, `/contact`, `/customer-satisfaction`, `/faq`, `/`, `/member-benefits`, `/payment-options`, `/privacy`, `/product-security`, `/product/:id`, `/products`, `/returns`, `/search`, `/services`, `/shipping`, `/stores`, `/terms`, `/warranty` |
| `ShippingOptionCard` | sayfa `/checkout/shipping` | — | `/checkout/shipping` |
| `SliderTrack` | CampaignSlider (organizma), CategoryHeader (organizma), FeatureSlider (organizma), ProductCarousel (organizma), sayfa `/brand/:slug`, sayfa `/services` | — | `/brand/:slug`, `/buying-guides/:slug`, `/cart`, `/category/:slug`, `/`, `/product/:id`, `/products`, `/services` |
| `SocialLinks` | AppFooter (organizma) | — | `/*`, `/about`, `/account`, `/account/addresses`, `/account/favorites`, `/account`, `/account/orders/:id`, `/account/orders`, `/account/reviews`, `/after-sales-terms`, `/brand/:slug`, `/buying-guides/:slug`, `/buying-guides`, `/campaigns/:slug`, `/campaigns`, `/cart`, `/category/:slug`, `/compare`, `/contact`, `/customer-satisfaction`, `/customer-service`, `/faq`, `/`, `/member-benefits`, `/payment-options`, `/privacy`, `/product-security`, `/product/:id`, `/products`, `/repair`, `/returns`, `/search`, `/services`, `/shipping`, `/stores`, `/terms`, `/warranty` |
| `SortDropdown` | FilterBar (organizma) | — | `/brand/:slug`, `/campaigns/:slug`, `/category/:slug`, `/products`, `/search` |
| `SpecGrid` | ProductInfoSections (organizma) | — | `/product/:id` |
| `StatusTimeline` | RepairStatusLookup (organizma) | — | `/repair` |
| `StepIndicator` | sayfa `/checkout` | — | `/checkout`, `/checkout/address`, `/checkout`, `/checkout/payment`, `/checkout/shipping` |
| `StoreCard` | StoreLocator (organizma) | — | `/stores` |
| `TabNav` | StickyProductBar (organizma), sayfa `/account/orders`, sayfa `/buying-guides/:slug` | — | `/account/orders`, `/buying-guides/:slug`, `/product/:id` |
| `ToastItem` | ToastContainer (organizma) | evet | — |
| `VariantSelector` | ProductBuyBox (organizma) | — | `/product/:id` |

## 5. Atomlar (kaç bileşende doğrudan kullanılıyor)

| Atom | Kullanan bileşen/sayfa sayısı | Örnekler |
|---|---|---|
| `BaseBadge` | 9 | AddressCard (molekül), CampaignCard (molekül), CookieBanner (organizma), CouponForm (molekül), OrderCard (molekül), OrderStatusBadge (molekül) … (+3) |
| `BaseButton` | 62 | AddressCard (molekül), AddressForm (organizma), CampaignCard (molekül), CartItemList (organizma), CompareBar (organizma), CompareTable (organizma) … (+56) |
| `BaseCheckbox` | 14 | AddressForm (organizma), ContactForm (organizma), FilterDropdown (molekül), FilterGroup (molekül), FilterPanel (organizma), LoginForm (organizma) … (+8) |
| `BaseCounterBadge` | 1 | AppHeader (organizma) |
| `BaseDivider` | 1 | ProductCard (molekül) |
| `BaseEnergyLabel` | 3 | CompareTable (organizma), ProductBuyBox (organizma), ProductCard (molekül) |
| `BaseHeading` | 9 | CategoryHeader (organizma), CookieBanner (organizma), DrawerShell (molekül), EmptyState (molekül), ErrorState (molekül), MediaTextRow (molekül) … (+3) |
| `BaseIcon` | 83 | AccordionItem (molekül), AccountSidebar (organizma), AddressCard (molekül), AlertBox (molekül), AppHeader (organizma), BrandHero (organizma) … (+77) |
| `BaseIconButton` | 23 | AlertBox (molekül), AppHeader (organizma), BackToTop (organizma), CarouselControls (molekül), CartLineItem (molekül), CompareBar (organizma) … (+17) |
| `BaseImage` | 29 | AwardLightbox (organizma), BrandHero (organizma), CampaignCard (molekül), CartLineItem (molekül), CategoryTile (molekül), CompareBar (organizma) … (+23) |
| `BaseInput` | 16 | AddressForm (organizma), ContactForm (organizma), CouponForm (molekül), FaqAccordion (organizma), ForgotPasswordForm (organizma), LoginForm (organizma) … (+10) |
| `BaseLabel` | 2 | CouponForm (molekül), FormField (molekül) |
| `BaseLink` | 4 | CookieBanner (organizma), RegisterForm (organizma), SectionHeader (molekül), SocialLinks (molekül) |
| `BaseLogo` | 4 | AppHeader (organizma), SearchOverlay (organizma), layout `auth`, layout `checkout` |
| `BasePrice` | 6 | CartLineItem (molekül), OrderCard (molekül), OrderDetail (organizma), ProductCard (molekül), ProductMiniCard (molekül), ProductPrice (molekül) |
| `BaseProgressBar` | 6 | CarouselControls (molekül), ListingLoadMore (molekül), MiniCartDrawer (organizma), RatingSummary (molekül), SliderTrack (molekül), sayfa `/cart` |
| `BaseRadio` | 4 | AddressForm (organizma), InstallmentTable (molekül), ServiceRequestForm (organizma), ShippingOptionCard (molekül) |
| `BaseRating` | 5 | CompareTable (organizma), ProductHeading (organizma), RatingSummary (molekül), ReviewForm (organizma), ReviewItem (molekül) |
| `BaseSelect` | 5 | AddressForm (organizma), ContactForm (organizma), ReviewSection (organizma), ServiceRequestForm (organizma), StoreLocator (organizma) |
| `BaseSkeleton` | 21 | CompareBar (organizma), InstallmentsModal (organizma), PaymentForm (organizma), ProductCardSkeleton (molekül), RepairStatusLookup (organizma), ReviewSection (organizma) … (+15) |
| `BaseSpinner` | 8 | AddressFormModal (organizma), MiniCartDrawer (organizma), ReviewSection (organizma), SearchBar (molekül), SearchOverlay (organizma), UserMenu (organizma) … (+2) |
| `BaseStockStatus` | 3 | CompareTable (organizma), ProductBuyBox (organizma), ProductCard (molekül) |
| `BaseSwitch` | 2 | CompareTable (organizma), CookieBanner (organizma) |
| `BaseTag` | 2 | ReviewSection (organizma), StoreCard (molekül) |
| `BaseTextarea` | 4 | AddressForm (organizma), ContactForm (organizma), ReviewForm (organizma), ServiceRequestForm (organizma) |

## 6. Composable'lar

| Composable | Doğrudan kullanan |
|---|---|
| `useAddresses` (composables/useAddresses.ts) | AddressFormModal (organizma), sayfa `/account/addresses`, sayfa `/account`, sayfa `/checkout/address` |
| `useApi` (composables/useApi.ts) | CompareBar (organizma), ContactForm (organizma), InstallmentsModal (organizma), PaymentForm (organizma), RepairStatusLookup (organizma), SearchOverlay (organizma), ServiceRequestForm (organizma), sayfa `/`, sayfa `/account/favorites`, sayfa `/brand/:slug`, sayfa `/buying-guides/:slug`, sayfa `/buying-guides`, sayfa `/campaigns/:slug`, sayfa `/campaigns`, sayfa `/cart`, sayfa `/category/:slug`, sayfa `/checkout/shipping`, sayfa `/compare`, sayfa `/faq`, sayfa `/product/:id`, sayfa `/search`, sayfa `/shipping`, sayfa `/stores`, useProduct(), useProducts() … (+1) |
| `useBreakpoint` (composables/useBreakpoint.ts) | NavDrawer (organizma), Pagination (molekül), UserMenu (organizma), sayfa `/stores` |
| `useCart` (composables/useCart.ts) | CartItemList (organizma), CompareTable (organizma), MiniCartDrawer (organizma), ProductBuyBox (organizma), ProductCarousel (organizma), ProductGrid (organizma), StickyProductBar (organizma) |
| `useClickOutside` (composables/useClickOutside.ts) | FilterDropdown (molekül), SortDropdown (molekül), UserMenu (organizma) |
| `useCompare` (composables/useCompare.ts) | ProductBuyBox (organizma), ProductCarousel (organizma), ProductGrid (organizma) |
| `useDebouncedRef` (composables/useDebouncedRef.ts) | FaqAccordion (organizma), StoreLocator (organizma), useSearchSuggestions() |
| `useFavorites` (composables/useFavorites.ts) | ProductBuyBox (organizma), ProductCarousel (organizma), ProductGrid (organizma) |
| `useFocusTrap` (composables/useFocusTrap.ts) | DrawerShell (molekül), ModalShell (molekül), SearchOverlay (organizma), UserMenu (organizma) |
| `useFooterBreadcrumb` (composables/useFooterBreadcrumb.ts) | AppFooter (organizma), sayfa `/brand/:slug`, sayfa `/campaigns/:slug`, sayfa `/category/:slug`, sayfa `/products` |
| `useFooterBreadcrumbItems` (composables/useFooterBreadcrumb.ts) | AppFooter (organizma) |
| `useFormValidation` (composables/useFormValidation.ts) | AddressForm (organizma), ContactForm (organizma), ForgotPasswordForm (organizma), LoginForm (organizma), PaymentForm (organizma), ProfileForm (organizma), RegisterForm (organizma), RepairStatusLookup (organizma), ReviewForm (organizma), ServiceRequestForm (organizma) |
| `useHydrated` (composables/useHydrated.ts) | AppHeader (organizma), CompareBar (organizma), ProductCarousel (organizma), PromoBlock (organizma), sayfa `/member-benefits`, sayfa `/privacy`, useBreakpoint() |
| `useListingLoadMore` (composables/useListingLoadMore.ts) | sayfa `/brand/:slug`, sayfa `/campaigns/:slug`, sayfa `/category/:slug`, sayfa `/products`, sayfa `/search` |
| `useLocalStorage` (composables/useLocalStorage.ts) | CookieBanner (organizma), sayfa `/privacy` |
| `useLogout` (composables/useLogout.ts) | AccountSidebar (organizma), UserMenu (organizma) |
| `useOrders` (composables/useOrders.ts) | sayfa `/account/orders/:id`, sayfa `/account/orders`, sayfa `/account`, sayfa `/order-confirmation/:id` |
| `useProduct` (composables/useProduct.ts) | sayfa `/product/:id` |
| `useProductFilters` (composables/useProductFilters.ts) | FilterBar (organizma), FilterPanel (organizma), sayfa `/brand/:slug`, sayfa `/campaigns/:slug`, sayfa `/category/:slug`, sayfa `/products`, sayfa `/search` |
| `useProducts` (composables/useProducts.ts) | sayfa `/brand/:slug`, sayfa `/campaigns/:slug`, sayfa `/category/:slug`, sayfa `/products` |
| `useRecentSearches` (composables/useRecentSearches.ts) | SearchOverlay (organizma) |
| `useReviews` (composables/useReviews.ts) | ReviewSection (organizma), sayfa `/account/reviews` |
| `useScrollLock` (composables/useScrollLock.ts) | DrawerShell (molekül), ModalShell (molekül), SearchOverlay (organizma), UserMenu (organizma) |
| `useScrollSpyLock` (composables/useScrollSpyLock.ts) | StickyProductBar (organizma), sayfa `/buying-guides/:slug` |
| `useSearchSuggestions` (composables/useSearchSuggestions.ts) | SearchOverlay (organizma) |
| `useSeo` (composables/useSeo.ts) | `error.vue`, sayfa `/*`, sayfa `/`, sayfa `/about`, sayfa `/account/addresses`, sayfa `/account/favorites`, sayfa `/account/orders/:id`, sayfa `/account/orders`, sayfa `/account/reviews`, sayfa `/account`, sayfa `/account`, sayfa `/after-sales-terms`, sayfa `/brand/:slug`, sayfa `/buying-guides/:slug`, sayfa `/buying-guides`, sayfa `/campaigns/:slug`, sayfa `/campaigns`, sayfa `/cart`, sayfa `/category/:slug`, sayfa `/checkout/address`, sayfa `/checkout/payment`, sayfa `/checkout/shipping`, sayfa `/checkout`, sayfa `/compare`, sayfa `/contact` … (+21) |
| `useStickyHeader` (composables/useStickyHeader.ts) | AppHeader (organizma) |
| `useToast` (composables/useToast.ts) | AddressFormModal (organizma), CartItemList (organizma), CompareBar (organizma), CompareTable (organizma), LoginForm (organizma), OrderDetail (organizma), ProductBuyBox (organizma), ProductInfoSections (organizma), ProfileForm (organizma), RegisterForm (organizma), ReviewSection (organizma), `middleware/cart-not-empty.ts`, sayfa `/account/addresses`, sayfa `/account/reviews`, sayfa `/account`, sayfa `/checkout/address`, sayfa `/checkout/payment`, sayfa `/compare`, useCart(), useCompare(), useFavorites(), useLogout() |
