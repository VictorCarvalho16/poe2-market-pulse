# 06 · AWS (deferred)

**Goal:** a public link that stays current on its own for under US$1 a month.

## Shape

```
EventBridge (hourly) -> Lambda (sync, then price) -> S3 (raw + public JSON)
CloudFront -> S3 (page + public JSON)
```

The page already reads static JSON, so this plan has no read API and no DynamoDB, unlike the earlier sketch in the main README.

## Scope

- An S3 implementation of the storage interface.
- Terraform for all resources, with a budget alert.
- An alarm when no new hour arrives for 3 hours.
- Write-up: architecture, measured cost, what I would do differently.

## To decide when this starts

AWS account and region, domain name, whether to keep raw hours beyond the window, and whether the project name may contain "PoE" (not checked yet, see [API notes](../api-notes.md)).
