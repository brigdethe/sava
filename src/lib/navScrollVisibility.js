export function createNavScrollVisibility(initialY = 0) {
  let previous = Math.max(0, initialY), direction = 0, distance = 0, hidden = false;
  const reset = (y = 0) => {
    previous = Math.max(0, y);
    direction = 0;
    distance = 0;
    hidden = false;
    return hidden;
  };
  return {
    reset,
    update(y, keepVisible = false) {
      y = Math.max(0, y);
      if (keepVisible || y <= 80) return reset(y);
      const delta = y - previous;
      previous = y;
      if (!delta) return hidden;
      const nextDirection = Math.sign(delta);
      distance = nextDirection === direction ? distance + Math.abs(delta) : Math.abs(delta);
      direction = nextDirection;
      if (direction > 0 && distance >= 24) hidden = true;
      if (direction < 0 && distance >= 10) hidden = false;
      return hidden;
    },
  };
}
