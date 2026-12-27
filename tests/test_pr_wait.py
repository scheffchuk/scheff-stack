import importlib.machinery
import importlib.util
import tempfile
import unittest
from pathlib import Path
from unittest import mock

REPO_ROOT = Path(__file__).resolve().parent.parent
PR_WAIT_PATH = REPO_ROOT / "skills" / "babysit-pr" / "scripts" / "pr-wait"

loader = importlib.machinery.SourceFileLoader("pr_wait", str(PR_WAIT_PATH))
spec = importlib.util.spec_from_loader("pr_wait", loader)
assert spec is not None
pr_wait = importlib.util.module_from_spec(spec)
loader.exec_module(pr_wait)


def make_pr(
    *,
    head: str = "aaaaaaa1111111",
    base: str = "main",
    state: str = "OPEN",
    title: str = "feat: improve reliability",
    is_draft: bool = False,
    review_decision: str | None = "APPROVED",
    merge_state: str = "CLEAN",
    reviews: list | None = None,
    threads: list | None = None,
    comments: list | None = None,
):
    return {
        "url": "https://github.com/acme/app/pull/42",
        "state": state,
        "title": title,
        "isDraft": is_draft,
        "reviewDecision": review_decision,
        "headRefOid": head,
        "baseRefName": base,
        "mergeStateStatus": merge_state,
        "autoMergeRequest": None,
        "author": {"login": "author"},
        "viewer": "author",
        "baseRef": {"target": {"oid": "bbbbbbb2222222"}},
        "comments": {"pageInfo": {"hasPreviousPage": False}, "nodes": comments or []},
        "reviews": {"pageInfo": {"hasPreviousPage": False}, "nodes": reviews or []},
        "reviewThreads": {
            "pageInfo": {"hasPreviousPage": False, "startCursor": None},
            "nodes": threads or [],
        },
    }


class PrWaitTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.state_patch = mock.patch.object(pr_wait, "STATE_DIR", Path(self.tmp.name))
        self.state_patch.start()
        self.addCleanup(self.state_patch.stop)

    def _run_polls(self, watcher, pr_seq, checks_seq, req=(set(), True, None)):
        with (
            mock.patch.object(pr_wait, "required_checks", return_value=req),
            mock.patch.object(watcher, "fetch_pr", side_effect=pr_seq),
            mock.patch.object(watcher, "fetch_checks", side_effect=checks_seq),
            mock.patch.object(watcher, "behind", return_value=""),
        ):
            for _ in range(len(pr_seq)):
                try:
                    watcher.poll()
                    watcher.baseline = False
                except SystemExit as exc:
                    return exc.code
        return None

    def test_draft_pr_exits_1_not_ready(self) -> None:
        w = pr_wait.Watcher("acme/app", 42, "ready", 5, gating_bots="none")
        checks = {"verify": {"name": "verify", "bucket": "pass", "link": "", "description": ""}}
        code = self._run_polls(w, [make_pr(is_draft=True), make_pr(is_draft=True)], [checks, checks])
        self.assertEqual(code, 1)

    def test_blocked_merge_state_exits_1_not_ready(self) -> None:
        w = pr_wait.Watcher("acme/app", 42, "ready", 5, gating_bots="none")
        checks = {"verify": {"name": "verify", "bucket": "pass", "link": "", "description": ""}}
        code = self._run_polls(
            w,
            [make_pr(merge_state="BLOCKED"), make_pr(merge_state="BLOCKED")],
            [checks, checks],
        )
        self.assertEqual(code, 1)

    def test_human_changes_requested_exits_1(self) -> None:
        w = pr_wait.Watcher("acme/app", 42, "ready", 5, gating_bots="none")
        checks = {"verify": {"name": "verify", "bucket": "pass", "link": "", "description": ""}}
        reviews = [
            {
                "id": "r1",
                "url": "https://github.com/acme/app/pull/42#pullrequestreview-1",
                "state": "CHANGES_REQUESTED",
                "body": "Fix edge case",
                "commit": {"oid": "aaaaaaa1111111"},
                "author": {"login": "reviewer", "__typename": "User"},
            }
        ]
        pr = make_pr(review_decision="CHANGES_REQUESTED", reviews=reviews)
        code = self._run_polls(w, [pr, pr], [checks, checks])
        self.assertEqual(code, 1)

    def test_failed_gating_bot_exits_1_never_ready(self) -> None:
        w = pr_wait.Watcher("acme/app", 42, "ready", 5, gating_bots="auto", bot_grace=0)
        checks = {
            "verify": {"name": "verify", "bucket": "pass", "link": "https://ci/1", "description": ""},
            "Greptile Review": {"name": "Greptile Review", "bucket": "fail", "link": "https://ci/2", "description": ""},
        }
        code = self._run_polls(w, [make_pr(), make_pr()], [checks, checks])
        self.assertEqual(code, 1)

    def test_pending_second_gating_bot_waits(self) -> None:
        w = pr_wait.Watcher("acme/app", 42, "ready", 5, gating_bots="auto", bot_grace=0)
        checks = {
            "verify": {"name": "verify", "bucket": "pass", "link": "", "description": ""},
            "Greptile Review": {"name": "Greptile Review", "bucket": "pass", "link": "", "description": ""},
            "Macroscope": {"name": "Macroscope", "bucket": "pending", "link": "", "description": ""},
        }
        code = self._run_polls(w, [make_pr(), make_pr()], [checks, checks])
        self.assertIsNone(code)

    def test_head_change_resets_stability_snapshot(self) -> None:
        w = pr_wait.Watcher("acme/app", 42, "green", 5, gating_bots="none")
        checks = {"verify": {"name": "verify", "bucket": "pass", "link": "", "description": ""}}
        code = self._run_polls(
            w,
            [make_pr(head="aaaaaaa1111111"), make_pr(head="ccccccc3333333")],
            [checks, checks],
        )
        self.assertIsNone(code)

    def test_unknown_required_checks_never_reports_ready(self) -> None:
        w = pr_wait.Watcher("acme/app", 42, "ready", 5, gating_bots="none")
        checks = {"verify": {"name": "verify", "bucket": "pass", "link": "", "description": ""}}
        code = self._run_polls(w, [make_pr(), make_pr()], [checks, checks], req=(set(), False, None))
        self.assertIsNone(code)

    def test_permanent_required_checks_error_exits_1(self) -> None:
        w = pr_wait.Watcher("acme/app", 42, "ready", 5, gating_bots="none")
        checks = {"verify": {"name": "verify", "bucket": "pass", "link": "", "description": ""}}
        code = self._run_polls(w, [make_pr()], [checks], req=(set(), False, "HTTP 403 Forbidden"))
        self.assertEqual(code, 1)

    def test_bot_only_repo_without_ci_checks_completes(self) -> None:
        w = pr_wait.Watcher(
            "acme/app", 42, "ready", 5, gating_bots="auto", bot_grace=0, no_checks_grace=0
        )
        checks = {
            "Greptile Review": {"name": "Greptile Review", "bucket": "pass", "link": "", "description": ""},
        }
        code = self._run_polls(w, [make_pr(), make_pr()], [checks, checks])
        self.assertEqual(code, 0)

    def test_until_green_ignores_non_required_gating_bot_failure(self) -> None:
        w = pr_wait.Watcher("acme/app", 42, "green", 5, gating_bots="auto", bot_grace=0)
        checks = {
            "verify": {"name": "verify", "bucket": "pass", "link": "", "description": ""},
            "Greptile Review": {"name": "Greptile Review", "bucket": "fail", "link": "", "description": ""},
        }
        code = self._run_polls(w, [make_pr(), make_pr()], [checks, checks])
        self.assertEqual(code, 0)

    def test_auto_bots_and_zero_checks_complete_after_grace(self) -> None:
        w = pr_wait.Watcher(
            "acme/app", 42, "ready", 5, gating_bots="auto", bot_grace=0, no_checks_grace=0
        )
        code = self._run_polls(w, [make_pr(), make_pr()], [{}, {}])
        self.assertEqual(code, 0)


if __name__ == "__main__":
    unittest.main()
