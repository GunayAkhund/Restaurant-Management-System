# Deployment, Monitoring & Rollback Guide

## Live Service
- **Platform:** Render (Docker runtime)
- **Branch:** `deployment`
- **Live URL:** https://restaurant-management-system-v4si.onrender.com
- **Health Check:** https://restaurant-management-system-v4si.onrender.com/health

## Monitoring (PW#8)
- **Tool:** UptimeRobot (`HTTP(s)` monitors)
- **Target URLs:**
  - `https://restaurant-management-system-v4si.onrender.com/health`
  - `https://restaurant-management-system-v4si.onrender.com`
- **Interval:** Every 5 minutes
- **Logs:** Render Dashboard → `Restaurant-Management-System` → **Logs**

## Rollback Procedure
If a deployment introduces a bug or fails health checks:
1. Open **Render Dashboard** → `Restaurant-Management-System` → **Deploys**.
2. Find the previous working deploy (green checkmark).
3. Click the three dots / **Rollback** button next to that deploy to restore the previous working version.
4. For code-level rollback in Git:
   ```bash
   git log --oneline
   git revert <bad-commit-hash>
   git push origin deployment
