Dr. Unslopovich's diagnosis
Verdict: The Assignments page tells the truth about 260 real assignments; the dashboard greets you with a GPA, a timetable and three deadlines that belong to someone else.
Stack: Next.js 16 (App Router, Turbopack), React, Tailwind, Supabase. Web app, desktop and phone browsers.
Reviewed: Dashboard (/) and Assignments (/assignments), signed in, running dev build. Tasks: "what's due next", "sync from Canvas". Widths 375, 768, 1280, 1920; light and dark; keyboard Tab pass at 1280.
Score: 11/24 Admitted  Task path 2 · Truth 0 · Native fit 3 · States 2 · Access 2 · Specificity 2
Performance: Not profiled. Static leads: none in scope; Assignments list is virtualized (@tanstack/react-virtual).

Critical
- src/app/page.tsx:14-15 Dashboard stats, "Due Soon" and "Today's Schedule" render mockDashboardStats / mockUpcomingItems for a signed-in user: 3 upcoming, GPA 3.5, COMP3506/MATH2400 items that are not the user's units. Assignments shows 0 due in 14 days. -> Feed the tiles and lists from the same /api/assignments data (useAssignments) and drop tiles with no data source (GPA, exams) until one exists; never show mock data outside the mock storage driver.
- src/app/page.tsx:39-40 "Synced: 0 units, 0 assignments, 0 exams" while 260 assignments exist. Cause seen in the network log: Supabase returns 404 for rest/v1/exams (and rest/v1/profiles), so Promise.all rejects and the catch reports zeros. A failed load shown as an empty count. -> Load each count separately (Promise.allSettled) and show "Couldn't load exams" for the one that failed; separately, the exams and profiles tables are missing from the restored database.

Noticeable
- src/app/page.tsx:137,175,210-221 and src/app/assignments/assignments-actions.tsx:150 "View All", "View Calendar", the three Quick Actions and "Add Assignment" are buttons with no handler or link; they look primary and do nothing. -> Make View All/View Calendar links to /assignments and /calendar; hide Add Assignment / Quick Actions until the feature exists.
- src/components/AssignmentRow.tsx (md: breakpoints) At 768 wide there is no sidebar but the full column set switches on, so titles shrink to "10.2.9 …". -> Switch the extra columns on at lg (1024), where the sidebar also appears.
- src/app/assignments/assignments-actions.tsx:61-69 Search field has only a placeholder; :83-110 the Status/Type/Unit selects are labelled by a <span>, so screen readers announce three unnamed comboboxes. -> aria-label on the input; turn the spans into <label htmlFor>.
- src/app/assignments/assignments-actions.tsx:47-57 Filter popover closes on outside click only; Escape does nothing. -> Close on Escape and return focus to the Filter button.
- Floating theme toggle (bottom right) sits on top of the last visible row's View button at 768 and 1280. -> Give the list bottom padding equal to the button, or move the toggle into the sidebar/header.
- src/app/page.tsx:72 "Welcome back! 👋" takes the largest type on the screen, above four stat tiles and "Quick Actions" — the template dashboard. -> Lead with the next deadline(s); the greeting can go.

Minor
- src/components/UIButton.tsx:27,37-41 transition-all and hover:scale-[1.02] with growing shadows on every button. -> Transition color/background/shadow only; drop the scale.
- src/components/shell/sidebar.tsx:95 Pink glow shadow on the sidebar edge.
- src/app/layout.tsx:2 Inter as the only face.
- Assignments tab, search and filters are not in the URL, so back/share lose them.

Ask first
- src/app/globals.css:186,240,377,388,438 and UIButton primary: pink gradients and gradient text. The sakura pink is the brand; the gradients on top of it are the generic part. Keep the colour, flatten the gradients?
- src/components/shell/sidebar.tsx:92 Sidebar is lg:w-96 (384px), about 30% of a 1280 screen for nav. Narrow it?

Worth keeping
- The sakura petal canvas and pink accent: specific to this product, and it honours prefers-reduced-motion (SakuraCanvas.tsx:52).
- Assignments: real data, error banner with Try again, virtualized list, Canvas links with accessible names, visible focus on every control, keyboard reaches every row at normal pace, no horizontal scroll at 375/768, content capped and centred at 1920.

Not checked
- Performance: not profiled.
- Contrast: not measured (oklch colours over the canvas background defeated the quick script; no Lighthouse run). Small 12px coloured type/status labels are the likeliest failures.
- 200% zoom, screen reader pass, other pages (units, exams, calendar, settings), the sign-in flow.
- The "Try again" error banner (could not force a failure in the pane).
- Detector: 78 hits across src; only those on the reviewed screens were verified above.
