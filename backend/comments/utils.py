from collections import defaultdict
from typing import Iterable, Dict


def compute_descendant_counts(comments: Iterable) -> Dict[int, int]:
    """
    Given an iterable of Comment-like objects (with `.id` and `.parent_id`),
    return a dict mapping comment_id -> number_of_descendant_replies.

    This is implemented in Python and is memoized per-call; it's intended
    for use on reasonably sized sets (e.g. comments for one or a small set
    of posts). For very large datasets consider denormalizing or caching.
    """
    all_comments = list(comments)
    children = defaultdict(list)
    id_set = set()
    for c in all_comments:
        id_set.add(c.id)
        children[c.parent_id].append(c.id)

    descendant_cache = {}

    def count_desc(cid):
        if cid in descendant_cache:
            return descendant_cache[cid]
        total = 0
        for child_id in children.get(cid, []):
            total += 1 + count_desc(child_id)
        descendant_cache[cid] = total
        return total

    # compute for all known ids
    for cid in list(id_set):
        count_desc(cid)

    return descendant_cache
