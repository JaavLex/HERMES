# Phase 3 — Field-Deployment Hardening

**Goal:** Move HERMES from "solid OWASP-grade web app" to "deployable in contested-environment military ops with sensitive recon/convoy/personnel data."

**Premise:** Phase 1 + 2 closed remote-internet attacker vectors. Phase 3 closes device-capture, coercion, supply-chain, nation-state, and OPSEC vectors. After Phase 3, the residual risk profile should be acceptable for Class-II / FOUO-equivalent workloads on hardened endpoints in private networks. True classified workloads still require formal accreditation outside this codebase.

**Scope guardrails:**
- No "boil-the-ocean." Every milestone ships independently and produces measurable risk reduction.
- Backwards-compatible deploy switches where possible (env flags) so single-tenant civilian deploys don't regress.
- Plain Node/Postgres stack remains. No rewrite to Rust/Go in this phase — we instrument the existing stack.

---

## Threat additions vs Phase 2

| Vector | Phase-2 posture | Phase-3 target |
|---|---|---|
| Device capture (server) | DB+secrets readable from disk | Keys sealed to TPM/HSM; DB at rest needs unsealed key in RAM only |
| Device capture (client) | Browser bundle, no remote wipe | Hardened endpoint policy + duress flow + auto-lock |
| Coercion / rubber-hose | Vault password = single point of failure | Duress password wipes vault, panic-button revokes session globally |
| Supply chain | Dependabot + CodeQL | Reproducible builds + SBOM + signed releases + SLSA-3 provenance |
| Nation-state TLS interception | TLS only | mTLS client certs + cert pinning |
| OPSEC leak via 3rd-party APIs | Nominatim/OSRM/Overpass calls | Self-hosted tiles + routing + offline mode |
| Tamper of audit log | Hash-chain on same box | Off-box append-only signed sink (WORM) |
| Compromised admin | RLS + sudo gate | Quorum approvals for destructive admin ops |

---

## Milestones

### M1 — Threat model + classification framework (foundational)
**Risk reduction:** Drives all subsequent prioritization. Without this, Phase 3 work is unprincipled.

- Write `docs/security/threat-model.md` (STRIDE + LINDDUN). Include adversary tiers (curious user → insider → criminal → nation-state → battlefield-capable).
- Define data-classification labels: `PUBLIC | INTERNAL | SENSITIVE | RESTRICTED`.
- Add `classification` enum column to `ReconReport`, `Convoy`, `Order`, `JournalEntry`, `Personnel`. Default `INTERNAL`.
- UI: classification badge on each record + filter. Print artefacts watermark with label.
- RLS extension: deny `RESTRICTED` to anyone without `clearanceLevel >= RESTRICTED` on User.
- Migration: add `User.clearanceLevel` enum default `INTERNAL`.

**Files:** `prisma/schema.prisma`, `server/utils/rls.ts`, `src/components/ClassificationBadge.tsx`, `src/types/*.ts`, all list views.

**Exit criteria:** every entity has classification, RLS enforces, print watermark visible.

---

### M2 — Key custody to TPM / HSM / KMS
**Risk reduction:** Captured server box no longer = total compromise. Attacker gets ciphertext only.

- Abstract `server/utils/keyVault.ts` interface: `getJwtSecret()`, `getTotpKek()`, `getBackupKey()`, `getRefreshSigningKey()`.
- Three backends:
  1. **TPM2** via `tpm2-pkcs11` (Linux servers with TPM).
  2. **HashiCorp Vault Transit** for cloud / air-gap-with-vault.
  3. **softhsm fallback** for dev (with loud warning at startup).
- Boot sequence: server reads sealed key from TPM at start, holds in RAM only. Reboot → re-seal needed (operator unsealing ceremony with hardware token).
- DB column-level encryption for high-sensitivity columns: `Personnel.fullName`, `Personnel.phone`, `ReconReport.coordinates`, `ReconReport.ownerContact`, `User.email`. Use AES-256-GCM with KEK from keyVault.
- Per-record DEK in column, KEK in TPM. Rotation = re-encrypt DEKs.
- Bump Argon2id params for at-rest threat: `m=256MiB, t=4, p=4` (with a KDF-version column so existing hashes still verify).

**Files:** new `server/utils/keyVault.ts`, `server/utils/columnCrypto.ts`, schema migration adds `_enc` suffix columns + `kdfVersion` column on User.

**Exit criteria:** `cat $(prisma db ...) | grep <known-name>` returns nothing. JWT_SECRET no longer in `.env` in production install path.

---

### M3 — Reproducible builds + SBOM + signed releases
**Risk reduction:** Detects supply-chain implant. Auditor can verify the running binary matches source.

- Switch to `pnpm` with frozen lockfile (deterministic install).
- Pin Node version via `.nvmrc` + `engines`.
- Build inside Docker with pinned base image digest. Output deterministic tarball.
- Generate SBOM via `cyclonedx-bom` on every release. Publish alongside artefact.
- Sign release artefacts with `cosign` keyless (Sigstore) → SLSA-3 provenance attestation.
- CI: build twice on different runners, diff hashes; fail if mismatch.
- Server boot prints `Build hash: <sha256>` + GPG-verifies its own bundle against an embedded public key (tripwire).

**Files:** `Dockerfile.release`, `.github/workflows/release.yml`, `scripts/verify-bundle.sh`, server startup banner.

**Exit criteria:** two CI runners produce byte-identical artefacts; `cosign verify` succeeds; SBOM lists every dep with version + hash.

---

### M4 — Auth hardening: FIDO2-mandatory + duress
**Risk reduction:** Removes password as primary auth. Removes single-secret coercion path.

- New env `AUTH_REQUIRE_PASSKEY=1`: after first login + passkey enrollment, password login disabled for that user.
- WebAuthn attestation enforced in production: `attestation: 'direct'`, allowlist of FIDO2-certified authenticator AAGUIDs (YubiKey 5, SoloKey, etc.). Rejects software passkeys / unattested.
- Step-up for sensitive ops (vault recovery rekey, classification downgrade, user delete, RLS bypass): require fresh passkey assertion within last 60 s. Extends current `requireSudo`.
- **Duress password**: optional secondary password set in `/security`. Logging in with duress password:
  - succeeds visually (returns success, no warning),
  - silently revokes all refresh tokens,
  - wipes user's encrypted vault keys (sets `encryptedPrivateKey = NULL`),
  - emits high-priority alert to `AdminAlert` table + push to admin Slack/email,
  - records `duressActivatedAt` on User.
- **Panic endpoint**: `POST /api/auth/panic` (no auth, takes only email + duress code). Same effect as duress login. Designed for "destroy your account from someone else's device."
- **Auto-lock**: client locks vault after N minutes idle (configurable, default 5). Re-unlock requires passkey + password.

**Files:** `server/routes/auth.ts`, `server/utils/duress.ts`, `src/contexts/MemberVaultContext.tsx`, `src/pages/SecuritySettings.tsx`, schema migration adds `duressHash`, `duressActivatedAt`, `AdminAlert` table.

**Exit criteria:** software passkey rejected on prod build; duress password tested end-to-end (admin sees alert, vault unrecoverable, user looks normal).

---

### M5 — Transport: mTLS + cert pinning + air-gap mode
**Risk reduction:** Defeats local TLS-MITM (rogue CA, captive portal, BGP hijack on cert authorities).

- mTLS at reverse proxy (Caddy / nginx). Each issued endpoint = one client cert from internal CA.
- Server validates client cert chain + CRL/OCSP-stapling. Rejects bare TLS in prod.
- Client cert provisioning flow: admin generates `.p12` per device, distributed out-of-band.
- HSTS already on; add **HPKP-equivalent via SRI** on the React bundle (script-src includes hash, not just nonce).
- New env `AIRGAP=1`:
  - disables HIBP (forces HIBP_DISABLE).
  - blocks egress to nominatim / OSRM / overpass / open-meteo (CSP `connect-src 'self'` only).
  - enables M8 (self-hosted tiles).
  - boot banner: `🛰 AIRGAP MODE`.

**Files:** `docs/deploy/mtls-caddy.md`, `server/index.ts` (CSP variant), new `scripts/issue-client-cert.sh`, `src/utils/maps/tileSource.ts`.

**Exit criteria:** plain `curl https://hermes/...` without client cert returns 401 at proxy; airgap=1 install passes full smoke test with no internet.

---

### M6 — OPSEC features
**Risk reduction:** Reduces shoulder-surf, screen-capture, accidental disclosure.

- **Sensitive-view blur**: `RESTRICTED` records auto-blur on focus loss / window blur / N seconds idle. Tap to reveal (re-auths via passkey if N > 30s).
- **No-screenshot hint**: send `X-Frame-Options DENY` (have) + `cross-origin-opener-policy same-origin` (have) + Service Worker that watches `visibilitychange` and locks.
- **Print throttle**: rate-limit `/api/print` to 5/hour/user; require step-up for print of `RESTRICTED`.
- **Watermark on every printed page**: user email + timestamp + classification (already partly present, extend).
- **Geolocation gate**: never auto-fetch location unless user explicitly asks. Default `geolocation=()` in Permissions-Policy on prod (currently `(self)`).
- **Wipe on tab close (opt-in)**: per-user setting "always wipe vault on tab close" → clears IndexedDB on `beforeunload`.

**Files:** `src/components/SensitiveView.tsx`, `src/hooks/useAutoLock.ts`, `server/routes/print.ts`, `server/index.ts`.

**Exit criteria:** RESTRICTED record blurs after focus loss; print of RESTRICTED requires re-auth.

---

### M7 — Off-box append-only audit
**Risk reduction:** Tamper detection survives box capture.

- New `audit-sink` daemon (separate process, separate box ideally).
- HERMES streams `ActivityLog` rows over TLS+mTLS to sink as they're written.
- Sink writes to:
  - local append-only file (`chattr +a` on ext4),
  - upstream syslog (loghost) if configured,
  - optional S3 Object Lock bucket.
- Each batch signed with HERMES Ed25519 print-signing key (already exists).
- Recovery tool: `scripts/audit-verify.ts` — compares local hash-chain to off-box copy and prints discrepancies.

**Files:** new `tools/audit-sink/` (separate package), `server/utils/auditSink.ts`, `scripts/audit-verify.ts`.

**Exit criteria:** kill HERMES box mid-operation, restore from backup, verify off-box log proves what attacker tampered.

---

### M8 — Self-hosted tiles + routing + weather
**Risk reduction:** Removes OPSEC leak via map queries (each Nominatim hit reveals AOI to OpenStreetMap.org).

- Bundle `osm-pbf` extract for theatre of operations (operator chooses region, `aria/europe-latest.osm.pbf` etc.).
- Ship `tegola` or `martin` for vector tiles, `valhalla` or `osrm` for routing, both as systemd units.
- Switch `connect-src` to local: `http://localhost:8080`.
- Weather: drop open-meteo, embed last-known METAR/forecast bundle, refreshed manually by operator from cleared source.
- Tile cache mounted read-only in airgap mode.

**Files:** `docker-compose.airgap.yml`, `src/utils/maps/tileSource.ts`, `src/services/weatherService.ts`.

**Exit criteria:** `tcpdump -i any host nominatim.openstreetmap.org` shows zero packets during a full convoy planning session.

---

### M9 — Quorum admin + privileged op approvals
**Risk reduction:** Single compromised admin can't unilaterally exfil.

- M-of-N approval gate on:
  - `User.delete`, `User.role=ADMIN` promotion,
  - bulk export endpoints,
  - vault recovery rekey of another user,
  - classification downgrade.
- Approval = passkey assertion from M distinct admins within 10 min window.
- Implementation: `PendingApproval` table, polling UI for admins, audit-logged.

**Files:** new `server/utils/quorum.ts`, `server/routes/admin/approvals.ts`, `src/pages/admin/Approvals.tsx`, schema migration.

**Exit criteria:** delete-user request creates pending row; second admin approves via passkey; only then user deleted.

---

### M10 — External validation
**Risk reduction:** Independent confirmation. Without this, the codebase is "founder claims X."

- Engage cleared red team for time-boxed (2 week) black-box pen test against a staging instance.
- Static analysis with Semgrep + Snyk on top of CodeQL.
- Cryptography review (1 week, external) of all `server/utils/*.ts` crypto code paths.
- Publish remediation tracker; gate v1.0 release on zero `critical` + zero `high` findings open.

**Exit criteria:** signed report from red team + crypto reviewer; all critical/high closed.

---

## Sequencing

```
M1 (threat model)
  ├─ M2 (key custody)         ──┐
  ├─ M3 (reproducible build)  ──┤
  └─ M5 (mTLS + airgap)       ──┤
                               M4 (FIDO2 + duress)  ──┐
                               M8 (self-host maps)  ──┤
                                                      M6 (OPSEC UX)
                                                      M7 (off-box audit)
                                                      M9 (quorum admin)
                                                                       └─ M10 (red team)
```

M1 first. M2/M3/M5 parallelizable. M10 last and gates v1.0.

---

## Out of scope (Phase 4 candidates)

- Full TEMPEST / emanation hardening — hardware concern.
- Anti-forensic on-disk encryption (LUKS-on-LUKS, plausible deniability) — OS/distro concern.
- Tor / mesh / store-and-forward sync — major rearchitecture.
- Memory-safe rewrite of crypto-touching paths.
- Offline-first conflict-free replication.
- Formal verification of RLS policies.

---

## Estimated effort

- M1: 1 week (schema + UI badges)
- M2: 3 weeks (TPM + Vault + column crypto + migration)
- M3: 1 week (CI plumbing)
- M4: 2 weeks (FIDO2 enforcement + duress flow + tests)
- M5: 1 week (proxy config + airgap mode)
- M6: 1 week
- M7: 2 weeks (sink daemon + verification tooling)
- M8: 2 weeks (compose + tile/route services + offline weather)
- M9: 1 week
- M10: 3 weeks elapsed (calendar time, mostly waiting on external)

**Total:** ~17 weeks of focused dev + ~3 weeks external. Realistic ship: Q4 2026.

---

## Open questions

1. **Deployment target** — single hardened laptop running everything? Or fielded server + thin clients? Drives M2 (TPM-on-laptop vs HSM-in-rack) and M5 (mTLS topology).
2. **Custodian model** — who holds Shamir shards in real ops? Officers? Out-of-network HQ? Drives M9 quorum sizing.
3. **Classification authority** — who can label data RESTRICTED? Drives M1 RBAC.
4. **Acceptable build-time deps** — can we ship Docker + cosign + tegola? Adds 800 MB to install footprint.
5. **Connectivity reality** — fully air-gapped, or intermittent satcom? Drives M7 sink reachability assumptions and M8 tile freshness story.
