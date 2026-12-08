import os
import tempfile

_tmp = tempfile.mkdtemp()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp}/test.db"

import pytest  # noqa: E402

from db import db  # noqa: E402
from main import app  # noqa: E402


@pytest.fixture
def client():
    db.exec("DELETE FROM books")
    return app.test_client()


DUNE = {"title": "Dune", "author": "Frank Herbert", "quantity": 2}


def test_list_starts_empty(client):
    r = client.get("/api/books")
    assert r.status_code == 200
    assert r.json == []


def test_create_returns_book_with_id(client):
    r = client.post("/api/books", json=DUNE)
    assert r.status_code == 201
    assert r.json == {**DUNE, "id": r.json["id"]}


def test_created_book_is_listed(client):
    client.post("/api/books", json=DUNE)
    assert [b["title"] for b in client.get("/api/books").json] == ["Dune"]


def test_list_is_sorted_by_title(client):
    for title in ["Zorro", "Anna Karenina", "Moby Dick"]:
        client.post("/api/books", json={**DUNE, "title": title})
    titles = [b["title"] for b in client.get("/api/books").json]
    assert titles == ["Anna Karenina", "Moby Dick", "Zorro"]
