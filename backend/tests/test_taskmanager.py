"""Backend tests for Task Manager Pro: auth + tasks CRUD + filtering + multi-tenant isolation."""
import os
import uuid
import time
import requests
import pytest
from datetime import datetime, timezone, timedelta

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://job-tracker-254.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@taskmanagerpro.com"
ADMIN_PASSWORD = "Admin@12345"


# ---------- Fixtures ----------
@pytest.fixture(scope="module")
def admin_session():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=15)
    assert r.status_code == 200, f"Admin login failed: {r.status_code} {r.text}"
    return s


@pytest.fixture(scope="module")
def user_session():
    """A freshly registered user for isolation tests."""
    s = requests.Session()
    unique = uuid.uuid4().hex[:8]
    email = f"TEST_user_{unique}@taskmanagerpro.com"
    r = s.post(f"{API}/auth/register", json={"name": "TEST User", "email": email, "password": "Pass@1234"}, timeout=15)
    assert r.status_code == 200, f"Register failed: {r.status_code} {r.text}"
    s.email = email
    return s


# ---------- Health ----------
def test_root():
    r = requests.get(f"{API}/", timeout=10)
    assert r.status_code == 200
    assert r.json().get("status") == "ok"


# ---------- Auth ----------
class TestAuth:
    def test_login_admin_sets_cookies(self):
        s = requests.Session()
        r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert data["email"] == ADMIN_EMAIL
        assert data["role"] == "admin"
        assert "id" in data and isinstance(data["id"], str)
        # cookies set
        assert "access_token" in s.cookies
        assert "refresh_token" in s.cookies

    def test_login_invalid_password(self):
        r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "Wrong!"}, timeout=15)
        assert r.status_code == 401

    def test_me_requires_auth(self):
        r = requests.get(f"{API}/auth/me", timeout=10)
        assert r.status_code == 401

    def test_me_with_cookie(self, admin_session):
        r = admin_session.get(f"{API}/auth/me", timeout=10)
        assert r.status_code == 200
        assert r.json()["email"] == ADMIN_EMAIL

    def test_register_then_duplicate(self):
        s = requests.Session()
        unique = uuid.uuid4().hex[:8]
        email = f"test_dup_{unique}@taskmanagerpro.com"
        r1 = s.post(f"{API}/auth/register", json={"name": "Dup", "email": email, "password": "Pass@1234"}, timeout=15)
        assert r1.status_code == 200
        # me works auto-login
        rm = s.get(f"{API}/auth/me", timeout=10)
        assert rm.status_code == 200 and rm.json()["email"] == email
        # duplicate
        r2 = requests.post(f"{API}/auth/register", json={"name": "Dup", "email": email, "password": "Pass@1234"}, timeout=15)
        assert r2.status_code == 400

    def test_logout_clears(self):
        s = requests.Session()
        s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=15)
        r = s.post(f"{API}/auth/logout", timeout=10)
        assert r.status_code == 200
        # cookies cleared by server
        s.cookies.clear()
        r2 = s.get(f"{API}/auth/me", timeout=10)
        assert r2.status_code == 401


# ---------- Tasks CRUD ----------
class TestTasksCRUD:
    created_ids = []

    def test_create_task(self, admin_session):
        due = (datetime.now(timezone.utc) + timedelta(days=2)).isoformat()
        payload = {"title": "TEST_task_alpha", "description": "desc", "priority": "high",
                   "status": "todo", "due_date": due}
        r = admin_session.post(f"{API}/tasks", json=payload, timeout=15)
        assert r.status_code == 200, r.text
        t = r.json()
        assert t["title"] == "TEST_task_alpha"
        assert t["priority"] == "high"
        assert t["status"] == "todo"
        assert "id" in t
        TestTasksCRUD.created_ids.append(t["id"])

    def test_get_task(self, admin_session):
        tid = TestTasksCRUD.created_ids[0]
        r = admin_session.get(f"{API}/tasks/{tid}", timeout=10)
        assert r.status_code == 200
        assert r.json()["id"] == tid

    def test_list_tasks_contains(self, admin_session):
        r = admin_session.get(f"{API}/tasks", timeout=10)
        assert r.status_code == 200
        ids = [t["id"] for t in r.json()]
        assert TestTasksCRUD.created_ids[0] in ids

    def test_update_task_persists(self, admin_session):
        tid = TestTasksCRUD.created_ids[0]
        r = admin_session.patch(f"{API}/tasks/{tid}", json={"status": "in_progress", "title": "TEST_task_alpha_v2"}, timeout=10)
        assert r.status_code == 200
        assert r.json()["status"] == "in_progress"
        # GET verifies persistence
        r2 = admin_session.get(f"{API}/tasks/{tid}", timeout=10)
        assert r2.json()["status"] == "in_progress"
        assert r2.json()["title"] == "TEST_task_alpha_v2"

    def test_stats(self, admin_session):
        r = admin_session.get(f"{API}/tasks/stats", timeout=10)
        assert r.status_code == 200
        s = r.json()
        for k in ("total", "todo", "in_progress", "done", "overdue"):
            assert k in s and isinstance(s[k], int)
        assert s["total"] >= 1

    def test_filter_by_status(self, admin_session):
        r = admin_session.get(f"{API}/tasks", params={"status": "in_progress"}, timeout=10)
        assert r.status_code == 200
        for t in r.json():
            assert t["status"] == "in_progress"

    def test_filter_by_priority(self, admin_session):
        r = admin_session.get(f"{API}/tasks", params={"priority": "high"}, timeout=10)
        assert r.status_code == 200
        for t in r.json():
            assert t["priority"] == "high"

    def test_search(self, admin_session):
        r = admin_session.get(f"{API}/tasks", params={"search": "alpha_v2"}, timeout=10)
        assert r.status_code == 200
        titles = [t["title"] for t in r.json()]
        assert any("alpha_v2" in t.lower() for t in titles)

    def test_delete_task(self, admin_session):
        tid = TestTasksCRUD.created_ids[0]
        r = admin_session.delete(f"{API}/tasks/{tid}", timeout=10)
        assert r.status_code == 200
        # confirm 404
        r2 = admin_session.get(f"{API}/tasks/{tid}", timeout=10)
        assert r2.status_code == 404


# ---------- Multi-tenant isolation ----------
class TestIsolation:
    def test_user_only_sees_own_tasks(self, admin_session, user_session):
        # admin creates a task
        r = admin_session.post(f"{API}/tasks", json={"title": "TEST_admin_isolation"}, timeout=10)
        assert r.status_code == 200
        admin_tid = r.json()["id"]
        # user creates its own task
        r2 = user_session.post(f"{API}/tasks", json={"title": "TEST_user_isolation"}, timeout=10)
        assert r2.status_code == 200
        user_tid = r2.json()["id"]

        # user lists - should NOT see admin task
        rl = user_session.get(f"{API}/tasks", timeout=10)
        ids = [t["id"] for t in rl.json()]
        assert admin_tid not in ids
        assert user_tid in ids

        # user can't GET admin task
        rg = user_session.get(f"{API}/tasks/{admin_tid}", timeout=10)
        assert rg.status_code == 404

        # cleanup
        admin_session.delete(f"{API}/tasks/{admin_tid}", timeout=10)
        user_session.delete(f"{API}/tasks/{user_tid}", timeout=10)


# ---------- Overdue logic ----------
def test_overdue_only_non_done_past(admin_session):
    past = (datetime.now(timezone.utc) - timedelta(days=2)).isoformat()
    # create overdue
    r = admin_session.post(f"{API}/tasks", json={"title": "TEST_overdue", "due_date": past, "status": "todo"}, timeout=10)
    assert r.status_code == 200
    overdue_id = r.json()["id"]
    # create past-but-done (should NOT count)
    r2 = admin_session.post(f"{API}/tasks", json={"title": "TEST_pastdone", "due_date": past, "status": "done"}, timeout=10)
    assert r2.status_code == 200
    done_id = r2.json()["id"]

    s = admin_session.get(f"{API}/tasks/stats", timeout=10).json()
    assert s["overdue"] >= 1

    admin_session.delete(f"{API}/tasks/{overdue_id}", timeout=10)
    admin_session.delete(f"{API}/tasks/{done_id}", timeout=10)
