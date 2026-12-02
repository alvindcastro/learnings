# Learnings

## Service desk practice lab

Use this offline TypeScript console to practice requesting Reports access, checking ticket status, and reviewing requests. The lab uses fictional employees and Node.js’s built-in SQLite module. The [employee runbook](service-desk/runbook.txt) describes the access and ticket visibility policies.

### Run the lab

Use Node.js 22.22.2. From the repository root, run the following commands.

```sh
node service-desk/verify.ts
node service-desk/desk.ts
```

The verifier checks policy responses, ticket ownership, cancellation, repeated confirmation, and review decisions using an in-memory database. The interactive console saves tickets between runs in `service-desk/practice.sqlite`.

### Walk through a request

1. As Avery, enter `How do I request access?` to read the Reports access policy.
2. Enter `request reports: monthly close` to draft a request. Enter `confirm` to submit it and copy the ticket ID that appears. Use `cancel` to discard a draft.
3. Enter `reviewer` to open the simulated reviewer view. At the prompts, enter the numeric part of your ticket ID and choose `Approved` or `Denied`.
4. Enter `status` followed by the full ticket ID, for example `status T-1003`, to see the recorded decision.
5. Enter `quit` to exit.
