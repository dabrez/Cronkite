import json

import httpx
import pytest
import respx
from fastapi.testclient import TestClient

import main as backend


ARXIV_ATOM = """<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xmlns:arxiv="http://arxiv.org/schemas/atom">
  <entry>
    <id>http://arxiv.org/abs/2401.00001v1</id>
    <title>A Transformer Language Model Study</title>
    <summary>We study language models with transformers.</summary>
    <published>2026-04-20T00:00:00Z</published>
    <author><name>Alice</name></author>
    <author><name>Bob</name></author>
    <arxiv:primary_category term="cs.CL"/>
  </entry>
  <entry>
    <id>http://arxiv.org/abs/2401.00002v1</id>
    <title>Diffusion for Image Generation</title>
    <summary>A vision diffusion paper.</summary>
    <published>2026-04-19T00:00:00Z</published>
    <author><name>Carol</name></author>
    <arxiv:primary_category term="cs.CV"/>
  </entry>
</feed>
"""

HF_DAILY = [
    {
        "paper": {
            "id": "2401.00001",
            "title": "A Transformer Language Model Study",
            "summary": "Same paper as on arXiv.",
            "authors": [{"name": "Alice"}, {"name": "Bob"}],
        },
        "publishedAt": "2026-04-20T00:00:00Z",
        "upvotes": 5,
        "numComments": 2,
    },
    {
        "paper": {
            "id": "2402.99999",
            "title": "HF-Only Paper",
            "summary": "An HF-exclusive paper.",
            "authors": [{"name": "Dee"}],
        },
        "publishedAt": "2026-04-21T00:00:00Z",
        "upvotes": 10,
        "numComments": 1,
    },
]


@pytest.fixture
def client():
    with TestClient(backend.app) as c:
        yield c


@respx.mock
def test_feed_combines_and_dedupes(client):
    respx.get("http://export.arxiv.org/api/query").mock(
        return_value=httpx.Response(200, text=ARXIV_ATOM)
    )
    respx.get("https://huggingface.co/api/daily_papers").mock(
        return_value=httpx.Response(200, json=HF_DAILY)
    )

    res = client.get("/api/feed")
    assert res.status_code == 200
    data = res.json()
    titles = [d["title"] for d in data]

    # Duplicate paper appears once
    assert titles.count("A Transformer Language Model Study") == 1
    # Both unique items present
    assert "HF-Only Paper" in titles
    assert "Diffusion for Image Generation" in titles


@respx.mock
def test_feed_survives_one_source_failure(client):
    respx.get("http://export.arxiv.org/api/query").mock(
        return_value=httpx.Response(500, text="boom")
    )
    respx.get("https://huggingface.co/api/daily_papers").mock(
        return_value=httpx.Response(200, json=HF_DAILY)
    )

    res = client.get("/api/feed")
    assert res.status_code == 200
    titles = [d["title"] for d in res.json()]
    assert "HF-Only Paper" in titles


@respx.mock
def test_feed_is_cached(client):
    arxiv_route = respx.get("http://export.arxiv.org/api/query").mock(
        return_value=httpx.Response(200, text=ARXIV_ATOM)
    )
    respx.get("https://huggingface.co/api/daily_papers").mock(
        return_value=httpx.Response(200, json=HF_DAILY)
    )

    client.get("/api/feed")
    client.get("/api/feed")
    assert arxiv_route.call_count == 1


def test_health(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


@respx.mock
def test_explain_404_when_item_unknown(client, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "fake")
    respx.get("http://export.arxiv.org/api/query").mock(
        return_value=httpx.Response(200, text=ARXIV_ATOM)
    )
    respx.get("https://huggingface.co/api/daily_papers").mock(
        return_value=httpx.Response(200, json=HF_DAILY)
    )

    res = client.get("/api/explain/does-not-exist")
    assert res.status_code == 404


@respx.mock
def test_explain_503_without_api_key(client, monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    respx.get("http://export.arxiv.org/api/query").mock(
        return_value=httpx.Response(200, text=ARXIV_ATOM)
    )
    respx.get("https://huggingface.co/api/daily_papers").mock(
        return_value=httpx.Response(200, json=HF_DAILY)
    )
    feed = client.get("/api/feed").json()
    item_id = feed[0]["id"]

    res = client.get(f"/api/explain/{item_id}")
    assert res.status_code == 503


@respx.mock
def test_explain_happy_path(client, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "fake")
    respx.get("http://export.arxiv.org/api/query").mock(
        return_value=httpx.Response(200, text=ARXIV_ATOM)
    )
    respx.get("https://huggingface.co/api/daily_papers").mock(
        return_value=httpx.Response(200, json=HF_DAILY)
    )

    payload = {
        "simple": "It's about language models.",
        "intermediate": "It studies transformers.",
        "technical": "Contribution is a new attention scheme.",
        "prerequisites": [
            {"concept": "Attention", "description": "How transformers focus."},
        ],
    }

    class FakeResponse:
        text = json.dumps(payload)

    class FakeModel:
        def __init__(self, *_args, **_kwargs):
            pass

        async def generate_content_async(self, _prompt):
            return FakeResponse()

    monkeypatch.setattr(backend.genai, "GenerativeModel", FakeModel)

    feed = client.get("/api/feed").json()
    item_id = feed[0]["id"]

    res = client.get(f"/api/explain/{item_id}")
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["simple"] == payload["simple"]
    assert body["prerequisites"][0]["concept"] == "Attention"


@respx.mock
def test_explain_503_on_malformed_model_output(client, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "fake")
    respx.get("http://export.arxiv.org/api/query").mock(
        return_value=httpx.Response(200, text=ARXIV_ATOM)
    )
    respx.get("https://huggingface.co/api/daily_papers").mock(
        return_value=httpx.Response(200, json=HF_DAILY)
    )

    class FakeResponse:
        text = "this is not json at all"

    class FakeModel:
        def __init__(self, *_args, **_kwargs):
            pass

        async def generate_content_async(self, _prompt):
            return FakeResponse()

    monkeypatch.setattr(backend.genai, "GenerativeModel", FakeModel)

    feed = client.get("/api/feed").json()
    item_id = feed[0]["id"]
    res = client.get(f"/api/explain/{item_id}")
    assert res.status_code == 503
