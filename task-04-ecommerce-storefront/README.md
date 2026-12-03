# NovaCart — Smart Shopping. Premium Experience.

**Live Deployment:** [https://novacart-smart-store-chi.vercel.app/](https://novacart-smart-store-chi.vercel.app/)

A luxury dark-theme glassmorphic e-commerce web application built with **HTML5, CSS3, and Vanilla ES6+ JavaScript** for **Task 04** of the **Datheon Full Stack Web Development Internship**.

## Features
- **Dynamic Product Catalog:** Fetches live products from **FakeStoreAPI** (`async/await` + `Fetch API`) with built-in offline fallback, skeleton shimmer loaders, and error recovery.
- **Real-Time Search, Filter & Sort:** Instant search by title/category, category tabs (*All Products, Electronics, Jewelry, Men's Fashion, Women's Fashion*), wishlist filter, and sorting (*Price Low to High, Price High to Low, Highest Rated, Newest*).
- **Location-Based Standard Shipping Calculator:** Dynamically computes shipping charges and delivery ETAs based on city/zone presets, 6-digit Indian PIN code prefixes (`₹49` Bengaluru/Karnataka, `₹79` Metro Cities, `₹99` Rest of India, `₹149` North-East/J&K/Islands), or browser GPS geolocation.
- **Slide-In Shopping Cart & GST Billing:** Persistent `localStorage` cart and wishlist, quantity controls, real-time **Subtotal**, **18% GST**, **Location-Based Shipping**, and **Grand Total** in INR (`₹`).
- **Checkout Confirmation Flow:** Interactive checkout modal with animated order confirmation and estimated delivery window.

## Tech Stack
- **Frontend:** HTML5, CSS3 (Grid, Flexbox, Glassmorphism, Keyframe Animations), JavaScript (ES6+)
- **API & Storage:** FakeStoreAPI (`fetch`), Browser Geolocation API, `localStorage`
- **Typography:** Poppins & Inter (Google Fonts)

## Author
- **Manogna Shree K J**
- [GitHub](https://github.com/Manogna090406/Datheon_Full_Stack_Web_Development_Internship) | [LinkedIn](https://www.linkedin.com/in/manognashreekj090406/)
