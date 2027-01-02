"""Say how many Netlify credits are left for deploys in this billing period.

Netlify's API has no credit balance. It has the billing period, the credits
of the plan, and the list of deploys. A production deploy costs 15 credits,
so this script counts the production deploys of every site of the account
since the period began. Other use (bandwidth, requests) also costs credits,
so the true balance can be a little lower: the team's billing page has it.

Ends with status 1 when fewer than 15 credits are left, so `just deploy`
stops before a deploy that Netlify would refuse.

Run with: python3 -I scripts/netlify-credits.py (or `just credits`)
"""

import json
import subprocess
import sys

A_DEPLOY = 15


def api(operation, data=None):
    command = ["netlify", "api", operation]
    if data:
        command += ["--data", json.dumps(data)]
    return json.loads(subprocess.run(command, check=True, capture_output=True, text=True).stdout)


def main():
    account = api("listAccountsForUser")[0]
    since = account["current_usage_period_start"]
    plan = account.get("plan_credits") or 0
    deploys = 0
    for site in api("listSites"):
        listed = api("listSiteDeploys", {"site_id": site["id"], "per_page": 100})
        # Both times are in ISO form; the first ten characters are the day.
        count = sum(1 for d in listed
                    if d["context"] == "production" and d["state"] == "ready" and d["created_at"][:10] >= since[:10])
        if count:
            print(f"  {site['name']}: {count} production deploys")
        deploys += count
    used = deploys * A_DEPLOY
    left = plan - used
    print(f"Netlify {account.get('type_name')} plan: {plan} credits from {since[:10]} to {account['next_usage_period_start'][:10]}")
    print(f"Used by deploys: {used} ({deploys} x {A_DEPLOY}). Left: {max(0, left)}, enough for {max(0, left) // A_DEPLOY} deploys.")
    if left < A_DEPLOY:
        print(f"No deploy is possible before {account['next_usage_period_start'][:10]}.")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
