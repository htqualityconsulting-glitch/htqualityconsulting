# HT Quality Consulting V9

## Review and design

The V8 homepage leads visitors to consulting, the store and Academy. A QA manager looking for an official annex or a current inspection example previously had no dedicated route. V9 connects two public pages from the site and keeps paid resources in the Store and Academy. Visitors can go from a source to a self-audit question and then request consultation. Neither page requires an account.

- /library/ groups 23 references and five dated updates by ISO, EU GMP, EAEU GMP and FDA. Dates distinguish publication, adoption and applicability. ISO links point to the catalogue. Full standards may require purchase.
- /findings/ separates seven selected Forms 483 from four warning letters. Sort by posting date when available. A form records inspection observations. Avoid treating observations as final decisions or assuming a letter remains open. Review responses and closeout information before relying on a case.
- Bookmarks stay in the current browser. Search, topic filters, EN/VI and print work locally. The standalone preview includes both pages. It skips the live feed and links to the existing site for other services.

## Upgrade an existing V8 Worker

1. Save the current commit and Cloudflare deployment ID. Extract the ZIP locally. Keep the existing repository and deployment settings. Do not upload the ZIP as a single file or put the Worker code inside dist.
2. On a branch in the HTQC repository, add insights.mjs and the entire dist/insights, dist/library and dist/findings directories. Merge worker.mjs, dist/index.html, dist/app.js, dist/style.css, dist/learn/index.html and dist/learn/shop.js at their original paths. If you are on unchanged V8 you can copy those files directly. Keep tests/insights.mjs and rebuild.py for maintenance.
3. Preview the branch with Cloudflare Workers using the existing wrangler.jsonc. The main file is worker.mjs and static assets come from dist. Keep /api/* routed to the Worker and preserve secrets, bindings and the booking cron. No new variables, SQL, Supabase Auth or SMTP changes are needed. Older guides and migrations are for historical reference only.
4. Open /library/ and /findings/ directly and from the homepage. Switch languages, search OOS, save a case, print and open a source. Check /api/fda-index for a checked timestamp and two feeds with ok true. Verify a link from each against the FDA site. If either feed is unavailable, use the direct FDA links and check Worker logs, upstream access and table layout. Check the existing store, Academy and booking pages.
5. Merge to the connected production branch and confirm the deployment in Cloudflare. For a manually deployed Worker use npx wrangler deploy from the project root after verifying the target account and Worker name. Repeat the checks on production. Roll back by restoring the previous Worker deployment and reverting the release commit.

## Publication workflow

The findings page requests /api/fda-index on page load. The Worker reads only the first public page of each FDA index, up to 30 matching rows per index. Cache lifetime is six hours on success and ten minutes after incomplete checks, per cache location. This is an on-demand check. It does not crawl every PDF, send alerts or automatically write summaries. An unavailable feed does not mean there are no new publications. The hand-selected cards remain available.

Review the FDA Reading Room and Warning Letters weekly and the other linked authorities for amendments. Confirm the document, scope, dates and current status. Keep the official observation separate from the HTQC self-audit prompt. Check both translations before release.

To publish, duplicate a similar object in dist/insights/records.js and retain the JSON format after the assignment. Choose a unique short alphanumeric id, the correct kind and group, a trusted official HTTPS url and ISO dates YYYY-MM-DD. Include en and vi. For findings fill ask and vn with the HTQC questions and posted with the publication date if known. For library entries leave ask and vn empty. Preserve the room, warn and s52 source IDs. Update the editorial date in dist/insights/hub.js after a new review. Run python3 rebuild.py from the repository root to regenerate static pages and the standalone preview in the parent directory. Run node tests/insights.mjs with modern Node.js, then preview and redeploy. No build is needed for the supplied version.
