# Lyrn PWA-first architecture

## Decision
Build student-facing experiences as lightweight Progressive Web Apps first. Use HTML, CSS and JavaScript as the default delivery stack. Keep Android packaging possible without making a native application a prerequisite.

## Delivery sequence
1. **PWA foundation:** independently usable, mobile-first learning experiences; HTTPS delivery; web app manifest; service worker; local progress persistence; optional installation.
2. **Reusable components:** extract proven interface and learning patterns into shared components and modules. Avoid premature abstraction; extract after a working implementation demonstrates the pattern.
3. **SaaS orchestration:** introduce central identity, learning-path orchestration, AI routing, content services, synchronisation, teacher/school views and billing when product usage justifies them.

## Student experience rules
- Design for a 360 × 800 CSS-pixel viewport and adapt to smaller and larger phones.
- Prefer one focused learning task per screen.
- Avoid page scrolling in the normal learning flow; use screen transitions and compact panels.
- Respect safe areas, browser chrome, keyboard visibility and touch target sizes.
- Save progress locally in the PWA stage; synchronisation can be added with a backend later.
- A student must be able to open a shared HTTPS URL without installing the app or creating an account.
- Keep the first screen and core interaction lightweight.
- Provide clear feedback, hints and a way to resume.

## Technical boundaries
- Semantic HTML, modular CSS and native JavaScript/ES modules by default.
- No framework or build system unless a measured need justifies it.
- Manifest and service worker are part of the PWA baseline.
- Cache the application shell and selected learning assets; version caches and handle updates.
- Keep content definitions separate from rendering and learning-state logic as implementation grows.
- Keep backend APIs independent of the browser UI.
- Never put secrets or privileged API keys in client-side code.
- Treat student data as sensitive; local-only prototypes should avoid collecting names or unnecessary personal information.
- Android options: Trusted Web Activity for a hosted PWA; Capacitor if deeper native APIs or native packaging become necessary.

## First implementation
The site/number-sense directory is the first PWA pilot. It demonstrates a compact five-step Number Sense introduction, local progress, a web manifest, app icon and offline app-shell cache.

## Next engineering steps
1. Test on small Android viewports and with browser chrome visible.
2. Improve answer handling and add diagnostic branching and prerequisite repair.
3. Extract shared screen, progress, answer-choice and feedback components once their interfaces stabilise.
4. Add automated browser tests and accessibility checks.
5. Expand Number Systems content in a curriculum-sequenced manner.
