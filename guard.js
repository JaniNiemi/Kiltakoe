function guard(s) {
  var input = s || {};

  function numberOr(value, fallback) {
    return typeof value === "number" && isFinite(value) ? value : fallback;
  }

  function point(actor, fallback) {
    actor = actor || {};
    return {
      x: numberOr(actor.x, fallback.x),
      y: numberOr(actor.y, fallback.y)
    };
  }

  function distance(a, b) {
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function live(actor) {
    return !!actor && actor.hp > 0;
  }

  function place(origin, dx, dy, length, amount, fallbackX, fallbackY) {
    if (length > 0 && isFinite(length)) {
      return {
        x: origin.x + dx / length * amount,
        y: origin.y + dy / length * amount
      };
    }
    return {x: origin.x + fallbackX, y: origin.y + fallbackY};
  }

  var leader = point(input.leader, {x: 0, y: 0});
  var healer = point(input.healer, leader);
  var boss = point(input.boss, healer);
  var knight = point(input.knight, leader);
  var healerRange = distance(leader, healer);
  var bossRange = distance(healer, boss);
  var canGuard = live(input.healer) && live(input.boss) && healerRange <= 260;
  var threshold = input.previous === "guard" ? 140 : 100;
  var mode = canGuard && bossRange <= threshold ? "guard" : "follow";
  var target;

  if (mode === "guard") {
    target = place(
      healer,
      boss.x - healer.x,
      boss.y - healer.y,
      bossRange,
      Math.min(45, bossRange / 2),
      0,
      0
    );
  } else {
    target = place(
      leader,
      knight.x - leader.x,
      knight.y - leader.y,
      distance(knight, leader),
      45,
      45,
      0
    );
  }

  return {
    mode: mode,
    x: isFinite(target.x) ? target.x : leader.x,
    y: isFinite(target.y) ? target.y : leader.y
  };
}
