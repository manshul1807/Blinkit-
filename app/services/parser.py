"""Turn a free-form WhatsApp message into draft-list line items.

This is a small, dependency-free "naive" parser: it splits a message into
segments, strips common filler/connector words, pulls out a quantity (digit
or a Hindi number word), and matches what's left against known item aliases
and canonical names (exact match, then substring match for short aliases
embedded in a longer phrase). Anything left over becomes a new
`needs_review` catalog item so it shows up on the dashboard for the user to
rename/merge.

A future phase can replace the matching step with rapidfuzz (and/or an LLM
fallback) without changing this module's interface.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.item import Item, ItemAlias

# Words that carry no item information on their own - addressing,
# politeness, connectors, or a "running low" signal (treated the same as
# not specifying a quantity, i.e. falls back to the item's default).
_STOPWORDS = {
    "mummy", "mama", "maa", "mom", "papa", "dad", "bhaiya", "didi",
    "ko", "ke", "liye", "lana", "le", "aana", "se",
    "bhi", "thoda", "thodi", "zara", "please", "plz", "and", "the", "a", "an", "some",
    "chahiye", "hai", "hain", "ho", "gaya", "gayi", "gya",
    "kam", "khatam", "khatm", "khtm", "over", "finished", "empty",
}

# Hindi/Hinglish number words -> integer quantity.
_HINDI_NUMBERS = {
    "ek": 1, "do": 2, "teen": 3, "char": 4, "chaar": 4, "paanch": 5, "panch": 5,
}

_NUMBER_RE = re.compile(r"^\d+(?:\.\d+)?$")

# Split on commas, newlines, and the word "and"/"aur" (English/Hinglish "also").
_SPLIT_PATTERN = re.compile(r"[,\n]+|\b(?:and|aur)\b", re.IGNORECASE)


@dataclass
class ParsedItemMatch:
    item: Item
    quantity: float
    is_new: bool = False


@dataclass
class ParsedMessage:
    matches: list[ParsedItemMatch] = field(default_factory=list)
    unmatched_phrases: list[str] = field(default_factory=list)


def _extract(phrase: str) -> tuple[list[str], float | None]:
    """Split a segment into (remaining item-name tokens, quantity)."""
    tokens = re.findall(r"[a-zA-Z]+|\d+(?:\.\d+)?", phrase.lower())

    quantity: float | None = None
    remaining: list[str] = []

    for tok in tokens:
        if tok in _STOPWORDS:
            continue
        elif _NUMBER_RE.match(tok):
            quantity = float(tok)
        elif tok in _HINDI_NUMBERS:
            quantity = float(_HINDI_NUMBERS[tok])
        else:
            remaining.append(tok)

    return remaining, quantity


def _match_existing(remaining_text: str, name_map: dict[str, Item], alias_map: dict[str, Item]) -> Item | None:
    if remaining_text in name_map:
        return name_map[remaining_text]
    if remaining_text in alias_map:
        return alias_map[remaining_text]

    # Substring fallback (longest candidates first) - lets short aliases
    # like "doodh" match within a longer phrase such as "mummy ko doodh".
    candidates = sorted({**alias_map, **name_map}.items(), key=lambda kv: -len(kv[0]))
    for text, item in candidates:
        if text and re.search(rf"\b{re.escape(text)}\b", remaining_text):
            return item
    return None


def parse_message(db: Session, text: str) -> ParsedMessage:
    result = ParsedMessage()
    if not text or not text.strip():
        return result

    name_map: dict[str, Item] = {
        item.canonical_name.lower(): item for item in db.scalars(select(Item)).all()
    }
    alias_map: dict[str, Item] = {
        alias.alias.lower(): alias.item for alias in db.scalars(select(ItemAlias)).all()
    }

    for segment in _SPLIT_PATTERN.split(text):
        segment = segment.strip()
        if not segment:
            continue

        tokens, quantity = _extract(segment)
        if not tokens:
            result.unmatched_phrases.append(segment)
            continue

        remaining_text = " ".join(tokens)
        item = _match_existing(remaining_text, name_map, alias_map)

        if item is None:
            item = Item(
                canonical_name=remaining_text.title(),
                unit="pc",
                default_quantity=quantity or 1.0,
                needs_review=True,
            )
            item.aliases.append(ItemAlias(alias=remaining_text))
            db.add(item)
            name_map[item.canonical_name.lower()] = item
            alias_map[remaining_text] = item
            result.matches.append(ParsedItemMatch(item=item, quantity=quantity or 1.0, is_new=True))
            continue

        final_quantity = quantity if quantity is not None else item.default_quantity
        result.matches.append(ParsedItemMatch(item=item, quantity=final_quantity, is_new=False))

    return result
