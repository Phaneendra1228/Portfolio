# Owner sign-in migration

For the existing portfolio, leave supabase-setup.sql alone. Keep a private backup of portfolio_store, the portfolio-files bucket, and the current policies. Never publish that backup.

1. In Supabase Authentication → Users, confirm you control the verified email and its recovery inbox. Use a new unique password. If there is no owner account, create and verify one. Do not reuse the exposed password.
2. Paste 01-verify.sql into the project's SQL Editor. Replace REPLACE_WITH_OWNER_UUID in the editor with the verified user's UUID. Run it once. This grants no new table or storage access.
3. Open the local index.html, sign in through Admin with the new Supabase account, then sign out and sign back in. Confirm the expected projects and certificates are visible. Avoid editing until cutover. If verification fails, stop here. The live login is unchanged.
4. Publish the updated site. Confirm the live owner login in a fresh browser session. Run 02-protect.sql within 30 minutes of sign-in. This script is transactional and for one-time use. If it fails, roll back the transaction and review the error. Do not restore anonymous write policies.
5. Test public browsing, owner uploads and saving, sign-out and owner recovery. Public bucket files remain publicly readable. Visitor counters can be incremented by visitors, so they are not independently verified statistics.
6. Keep dashboard access for recovery. If the owner loses a password, reset it through Supabase Auth for the same UUID. A replacement owner requires an intentional transfer by the database administrator. Never place service-role credentials in this repository.
