# Session Log

## 2026-12-09 - Learner Dashboard Video Visibility Fix

- Backend 	raining-videos/controller.ts:
  - Learner filter no longer uses hidden: false in Prisma (legacy docs omit hidden,
    so Prisma's hidden: false excluded ALL of them).
  - hidden filtering moved to JS (.hidden !== true) so absent field counts as not hidden.
  - eleaseDate filter uses { lte: now() } which includes null release dates in Prisma MongoDB.
  - Course-ACTIVE check enforced via getActiveCourseIds().
  - getTrainingVideo learner path requires course ACTIVE.
- Verified via direct API call as learner suresh: 7 eligible videos returned.
- Backend type-check: passed.
- Frontend build: passed.

