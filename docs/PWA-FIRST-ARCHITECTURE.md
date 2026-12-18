# Lyrn single-file PWA architecture

## Decision
Every student-facing learning tool is delivered as one self-contained HTML file. HTML, CSS, JavaScript, lesson content, interaction logic, adaptive branching and local progress persistence live in that file. No external assets, libraries, build step, manifest or service worker are required.

## Delivery sequence
1. **Single-file student tools:** open directly as an HTTPS URL; no installation or account required; local progress stored in the browser.
2. **Reusable patterns:** maintain shared design and logic conventions, then embed proven components into each deliverable. Do not introduce runtime dependencies merely to share code.
3. **Platform services:** introduce backend identity, AI orchestration, content services, synchronisation, teacher/school views and billing when justified. A hosted PWA wrapper or Android package may later embed the same HTML without changing the student-facing source format.

## Student experience rules
- Design for a 360 × 800 CSS-pixel viewport and adapt to smaller and larger phones.
- Prefer one focused learning task per screen.
- Avoid page scrolling in the normal learning flow; use screen transitions and compact panels.
- Respect safe areas, browser chrome, keyboard visibility and touch target sizes.
- Save progress locally; synchronisation can be added later.
- A student must be able to open a shared HTTPS URL without installing the app or creating an account.
- Provide clear feedback, hints and a way to resume.

## Technical boundaries
- Each deliverable is one HTML file with inline CSS and JavaScript.
- No remote libraries, external fonts, image dependencies or build tools by default.
- Keep lesson data and learning-state logic organised within the file (for example, clearly separated data and functions).
- Never put secrets or privileged API keys in client-side code.
- Treat student data as sensitive; local-only prototypes should avoid collecting names or unnecessary personal information.
- Test the HTML as a standalone file and through its published HTTPS URL.

## First implementation
`site/number-sense/index.html` is the first single-file pilot. It demonstrates a compact five-step Number Sense introduction, local progress persistence and a responsive mobile interface.

## Next engineering steps
1. Test on small Android viewports and with browser chrome visible.
2. Improve answer handling and add diagnostic branching and prerequisite repair.
3. Refine reusable design/logic conventions while keeping each delivered tool self-contained.
4. Add automated browser tests and accessibility checks.
5. Expand Number Systems content in a curriculum-sequenced manner.
