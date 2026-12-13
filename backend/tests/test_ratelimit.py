from app import ratelimit


def test_per_minute_and_per_day_limits():
    assert all(ratelimit.check("a", 3, 5, now=1000 + i) for i in range(3))
    assert not ratelimit.check("a", 3, 5, now=1003)  # fourth inside one minute
    assert ratelimit.check("a", 3, 5, now=1100)
    assert ratelimit.check("a", 3, 5, now=1200)
    assert not ratelimit.check("a", 3, 5, now=1300)  # daily cap of five
    assert ratelimit.check("a", 3, 5, now=1000 + ratelimit.DAY + 5)  # old hits expire
    assert ratelimit.check("b", 3, 5, now=1003)  # other visitors unaffected
