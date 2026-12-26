# Enable persistent Google Drive sync for FaithWords

The app continues to work with its legacy Google sign-in when the new backend is not configured. To enable offline-access authorization and automatic token renewal:

1. In Google Cloud Console, select the existing web OAuth client ID `999791744914-ceuciqlqc638itlu16h3q4bc3btqkcch.apps.googleusercontent.com`. Add the authorized redirect URI `https://faithcraft.agency/sling/auth/callback`. Keep the FaithCraft domain as an authorized JavaScript origin. Ensure the Drive API is enabled and the OAuth consent screen is published for intended users.
2. In Cloudflare Workers & Pages → faithcraft-agency → Settings → Variables and Secrets, add **encrypted secrets**:
   - `FAITHWORDS_GOOGLE_CLIENT_SECRET`: the OAuth web client secret from Google Cloud.
   - `FAITHWORDS_SESSION_KEY`: a new high-entropy random secret, at least 32 characters (for example generate with `openssl rand -hex 32`).
   Never place either secret in GitHub source code or browser JavaScript.
3. Deploy the Worker and check `https://faithcraft.agency/sling/auth/session`: it should return `{"configured":true,"account":null}` before sign-in.
4. Players who previously used browser-only Google sign-in must authorize automatic sync once. New users receive offline access when signing in. Thereafter the Worker renews tokens without a user click until explicit sign-out, Google revocation, or session expiration.

Test with two devices and ensure progress restores, including spent hint points; close and reopen the PWA; verify that logout prevents recovery. Offline and forced termination are handled by local saves and retry on entry. Authorization endpoints are deliberately excluded from the service worker cache. The encrypted HttpOnly cookie expires after 180 days for security; Google can independently revoke a refresh token. No raw refresh token is sent to client JavaScript.
