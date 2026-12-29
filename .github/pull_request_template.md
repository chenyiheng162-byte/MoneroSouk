## Summary

- 

## Files Changed

- 

## Verification Commands & Results

- [ ] `node scripts/check-critical-pins.mjs`
- [ ] `npm run lint`
- [ ] `npm test`
- [ ] CI green on exact head commit SHA before merge

## Critical-Code Checklist

- [ ] No protected files touched, OR owner commented `CRITICAL-APPROVED` on this PR and regression tests fail before / pass after.
- [ ] Zero new NPM dependencies, zero new external network hosts, and no lint/size gate changes mixed with feature or fix commits.
