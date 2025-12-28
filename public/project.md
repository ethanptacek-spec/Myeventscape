+# MyEventScape.com Product Definition Requirements (PDR)
+
+## 1. Executive summary
+MyEventScape.com streamlines event planning within a city by uniting customers, vendors, and public safety/city officials on a single platform. The public marketing site educates prospects, while the secure, subscription-backed dashboard provides tools to request permits, create events, design interactive vendor maps with Google Maps, and collaborate via shared inboxes. An AI co-pilot enforces municipal rules and guidelines, offering proactive suggestions to keep submissions compliant before they are sent to the city.
+
+## 2. Product goals
+1. **Centralize municipal event workflows** so planners no longer juggle email, PDFs, and multiple portals.
+2. **Increase permit approval speed** by catching errors and missing data with AI before the city reviews submissions.
+3. **Provide real-time situational awareness** to vendors and public safety with live maps and messaging.
+4. **Deliver a premium, user-friendly experience** that justifies subscription revenue via a paywalled dashboard.
+
+## 3. Target users & personas
+| Persona | Description | Key needs |
+| --- | --- | --- |
+| *City Event Planner (Primary)* | Coordinates street fairs, races, parades. | Submit permits, track approvals, coordinate with officials.
+| *Vendor Manager* | Manages booth placements, vendor onboarding. | View maps, assign spaces, communicate changes quickly.
+| *Public Safety Official* | Police, fire, EMS liaisons. | Review plans, highlight safety requirements, respond via inbox.
+| *City Permit Officer* | Municipal staff reviewing submissions. | Receive complete, compliant packages and respond within platform.
+| *Prospective Planner Visitor* | Evaluates platform on marketing site. | Understand value, pricing, and features before paying.
+
+## 4. User journeys
+1. **Discover & Subscribe**
+   - Visitor lands on marketing site → reads feature sections, testimonials, pricing → starts free trial → creates account and pays → redirected to dashboard.
+2. **Create an event & permit package**
+   - Planner logs in → completes AI-assisted intake wizard → AI validates compliance → planner submits permit → city official reviews and responds.
+3. **Design vendor map**
+   - Planner opens map studio → draws footprint with Google Maps drawing tools → drops vendor pins and asset layers → shares interactive map with vendors.
+4. **Collaborate via Inbox**
+   - Messages thread between planners, vendors, and public safety, with role-based tagging and attachments.
+5. **Vendor onboarding**
+   - Vendor receives share link → authenticates (lightweight vendor portal) → views assigned booth, uploads documents, chats with planner.
+
+## 5. Functional requirements
+### 5.1 Public marketing site
+- Hero section with value proposition and CTA to request demo/free trial.
+- Feature highlights, screenshots, testimonials, and pricing tiers.
+- Knowledge base/FAQ preview, footer links to privacy/terms.
+- Authentication entry point that leads to paywall & dashboard.
+
+### 5.2 Authentication & paywall
+- Supabase Auth for email/password, SSO-ready architecture.
+- Subscription gating (Stripe or similar) prior to dashboard access.
+- Role-based access (Planner Admin, Planner Staff, Vendor, Public Safety, City Reviewer).
+
+### 5.3 Dashboard modules
+1. **Permit Center**
+   - Guided form builder for city permit types (parade, block party, etc.).
+   - Upload attachments, insurance certificates.
+   - Status tracker with timestamps and city feedback history.
+   - AI compliance checks referencing local ordinance rules.
+2. **Event Manager**
+   - Event list, calendar, and timeline views.
+   - Task assignments, reminders, and dependency tracking.
+   - Exportable summary packet (PDF) for stakeholders.
+3. **Map Studio**
+   - Google Maps API integration with draw tools (polygons, polylines, pins).
+   - Layer management (vendors, utilities, emergency services).
+   - Vendor booths can have metadata (power needs, arrival time).
+   - Save map versions, share read-only links, embed in vendor portal.
+4. **Vendor Portal**
+   - Vendors authenticate to see assignments, download passes, update inventory.
+   - Accept/decline participation and request changes via messaging.
+5. **Inbox & Notifications**
+   - Real-time messaging threads with tagging and attachments.
+   - System notifications for permit status updates, map changes, AI warnings.
+6. **AI Guidance**
+   - Rule engine seeded with city guidelines (uploadable or templated).
+   - Pre-submission checklist suggestions (e.g., missing barricade plan).
+   - Auto-generated draft responses to city feedback and vendor questions.
+7. **Admin & Settings**
+   - Organization settings, billing, user management, API keys.
+   - Audit logs for compliance.
+
+## 6. Non-functional requirements
+- **Tech stack**: Supabase backend (Auth, Postgres, Storage, Edge Functions). Frontend likely Next.js/React + TypeScript.
+- **Map tech**: Google Maps JavaScript API with Drawing Library, Tiles, and Geocoding.
+- **AI**: Utilize Supabase Edge Functions calling OpenAI or similar, with rule prompts referencing stored city guideline docs.
+- **Security**: Role-based policies enforced via Supabase Row-Level Security (RLS). Encrypt storage, audit logging.
+- **Performance**: Dashboard interactions <200ms perceived latency; map rendering optimized with clustering.
+- **Availability**: 99.5% uptime target, multi-region backups.
+- **Compliance**: SOC 2-ready controls, GDPR-compliant data handling.
+
+## 7. Data model (high-level)
+- `organizations`: name, subscription tier, settings.
+- `users`: profile, role, organization_id.
+- `events`: metadata, schedule, status, organization_id.
+- `permits`: type, event_id, form_payload (JSONB), status, reviewer_notes.
+- `maps`: event_id, geojson payload, versioning metadata.
+- `vendor_assignments`: vendor_id, map_id, booth_details.
+- `messages`: thread_id, sender_id, recipients, body, attachments.
+- `ai_guidelines`: city_id, rules_text, last_updated.
+- `notifications`: user_id, type, payload, read_at.
+
+## 8. Integrations
+- **Supabase** for backend, auth, storage, Postgres, Edge Functions.
+- **Stripe** (or comparable) for subscription billing and paywall enforcement.
+- **Google Maps API** for map visualization and drawing features.
+- **Email/SMS** (SendGrid/Twilio) for external notifications.
+- **Document e-signature** (optional add-on, e.g., DocuSign) for city forms requiring signatures.
+
+## 9. AI feature details
+- Upload or configure city-specific rules/guidelines; store as structured prompt templates.
+- AI assistant reviews permit forms and map layers before submission, scoring compliance.
+- Suggestions displayed inline with actionable tasks ("Add EMT staging area within 500 ft of finish line").
+- Conversational assistant in inbox for quick answers and auto-generated replies.
+- Continuous learning loop: when city rejects or comments, feed outcome into rule set.
+
+## 10. User experience & design principles
+- Clean split between marketing site (storytelling, trust signals) and dashboard (productivity focus).
+- Responsive layout for tablet/desktop primary, mobile-friendly vendor portal.
+- Wizard-style flows for complex tasks; autosave everywhere.
+- Accessibility AA compliance, high-contrast map overlays, keyboard navigation.
+- Contextual help tooltips and guided onboarding.
+
+## 11. Success metrics
+- Time from permit draft to city submission reduced by 40% compared to manual process.
+- 90% of permits pass AI pre-check without critical issues.
+- Vendor satisfaction (CSAT) > 4.5/5 within portal.
+- Monthly active organizations retention > 85%.
+- Marketing site conversion rate to trial > 6%.
+
+## 12. Roadmap (phased)
+1. **MVP (Months 0-3)**: Marketing site, authentication/paywall, basic dashboard with permit forms, Google Maps drawing, messaging, Supabase backend.
+2. **Phase 2 (Months 3-6)**: Vendor portal, AI rule engine, map versioning, Stripe billing, notifications.
+3. **Phase 3 (Months 6-9)**: Advanced automation (AI responses), analytics, mobile app wrappers, integrations (DocuSign, Twilio).
+4. **Phase 4 (Months 9-12)**: Marketplace for approved vendors, public event directory, white-label city portals.
+
+## 13. Open questions & risks
+- How to onboard city-specific rules quickly? Need admin tooling.
+- Will every municipality accept digital submissions from platform or require PDF export? Need fallback.
+- Handling sensitive safety data; may require additional encryption/key management.
+- Google Maps API cost management for heavy draw usage.
+- Determining pricing tiers that balance SMB planners vs. enterprise cities.
+
+## 14. Appendices
+- Glossary of terms (event packet, AI co-pilot, vendor pod).
+- Competitive analysis references (OnePlan, EventHub, Permitium).
+- Inspiration for future features: IoT crowd density feed, AR navigation for attendees, city open-data integration.
