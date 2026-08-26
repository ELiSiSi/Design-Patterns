# Rizlive SDK Fixtures

> **SANITIZED, MINIMAL, PROVENANCE-TAGGED.** No credentials, Authorization,
> signed URLs, guest PII, full production responses, or booking/payment fields.
>
> Per `docs/specs/week3/testing-fixtures.spec.md`.

## Layout (to be populated in Day 3)
```
packages/supplier-sdk-rizlive/src/__tests__/fixtures/
  search/
    success-multiple-hotels-rates.json
    success-missing-optional-fields.json
    no-availability.json
    invalid-price.json
    currency-mismatch.json
    unknown-currency.json
    missing-content.json
    known-meals.json
    unknown-meals.json
    refundable.json
    non-refundable.json
    complex-cancellation.json
    modern-hid.json
    legacy-id.json
    conflicting-id.json
    embedded-error-in-200.json
    http-auth-error.json
    http-429.json
    http-5xx.json
    malformed-json.json
    malformed-schema.json
    timeout.json
  errors/
    error-envelope.json
  content/hotels/
    full-hotel-records.jsonl
    incremental-records.jsonl
    closed-hotel.json
    deleted-tombstone.json
    duplicate-id.json
    invalid-coordinates.json
  content/incremental/
    new-hotel.json
    changed-hotel.json
  content/regions/
    region-records.jsonl
    region-hotel-relation.json
  content/static/
    meals-fragment.json
    taxes-fragment.json
```

## Provenance (required in every fixture)
```json
{
  "provenance": "official sample | sanitized production | synthetic edge case",
  "capturedAt": "ISO timestamp or null for synthetic",
  "redactionNotes": "what was removed/altered"
}
```

## Day 2 status
Fixture files are NOT yet present. They are populated after Day 2 discovery
samples are available and sanitized. Day 3 implementation consumes them.
