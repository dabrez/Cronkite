from datetime import datetime, timedelta, timezone

from main import FeedItem, deduplicate, infer_tags, relative_date, stable_id


def make_item(**overrides) -> FeedItem:
    base = dict(
        id="x",
        type="paper",
        title="t",
        venue="v",
        date="now",
        authors="a",
        abstract="abs",
        tags=["LLMs"],
        score=1,
        citations=None,
        url="https://example.com",
        arxiv_id=None,
    )
    base.update(overrides)
    return FeedItem(**base)


class TestInferTags:
    def test_keyword_match_llm(self):
        tags = infer_tags("a new transformer language model", "")
        assert "LLMs" in tags

    def test_primary_category_maps(self):
        tags = infer_tags("nothing relevant here", "cs.CV")
        assert "Vision" in tags

    def test_unrecognised_text_falls_back_to_llms(self):
        assert infer_tags("zzz qqq", "") == ["LLMs"]

    def test_robotics_no_longer_force_tagged_as_rl(self):
        # cs.RO used to incorrectly map to "RL"; now it should fall through
        # to keyword inference and yield the default fallback when no RL
        # keywords appear in the text.
        tags = infer_tags("a humanoid manipulation study", "cs.RO")
        assert "RL" not in tags

    def test_rl_keyword_still_tags_rl(self):
        tags = infer_tags("policy gradient reinforcement learning", "")
        assert "RL" in tags


class TestRelativeDate:
    def test_just_now(self):
        now = datetime.now(timezone.utc)
        assert relative_date(now) == "just now"

    def test_hours(self):
        dt = datetime.now(timezone.utc) - timedelta(hours=3)
        assert relative_date(dt).endswith("h ago")

    def test_one_day(self):
        dt = datetime.now(timezone.utc) - timedelta(days=1, hours=1)
        assert relative_date(dt) == "1d ago"

    def test_weeks(self):
        dt = datetime.now(timezone.utc) - timedelta(days=20)
        assert relative_date(dt).endswith("w ago")

    def test_naive_datetime_assumed_utc(self):
        # naive input must not raise
        dt = datetime.utcnow() - timedelta(hours=2)
        assert "ago" in relative_date(dt)


class TestStableId:
    def test_deterministic(self):
        assert stable_id("arxiv", "1234.5678") == stable_id("arxiv", "1234.5678")

    def test_source_changes_id(self):
        assert stable_id("arxiv", "x") != stable_id("hf", "x")

    def test_length(self):
        assert len(stable_id("a", "b")) == 12


class TestDeduplicate:
    def test_dedupes_by_arxiv_id(self):
        a = make_item(id="1", title="Paper A", arxiv_id="2401.00001")
        b = make_item(id="2", title="Paper A duplicate", arxiv_id="2401.00001")
        out = deduplicate([a, b])
        assert len(out) == 1
        assert out[0].id == "1"

    def test_dedupes_by_normalized_title(self):
        a = make_item(id="1", title="Hello, World!")
        b = make_item(id="2", title="HELLO WORLD")
        out = deduplicate([a, b])
        assert len(out) == 1

    def test_keeps_distinct(self):
        a = make_item(id="1", title="Paper A", arxiv_id="x1")
        b = make_item(id="2", title="Paper B", arxiv_id="x2")
        assert len(deduplicate([a, b])) == 2

    def test_preserves_first_occurrence_order(self):
        a = make_item(id="hf", title="Same Paper", arxiv_id="2401.0001")
        b = make_item(id="ax", title="Same Paper", arxiv_id="2401.0001")
        out = deduplicate([a, b])
        assert out[0].id == "hf"
