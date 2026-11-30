// Drag a piece onto a spot, for 2D lessons. Pointer events, so it works with a
// finger, a mouse, or a pen. A tap works too: tap a piece to pick it up, then
// tap a spot to put it there (and Enter on a focused piece or spot does the
// same, since pieces and spots are buttons).
//
// The page decides what a drop means: canDrop(piece, spot) is false for a move
// the rule doesn't allow, and the piece springs back. onDrop(piece, spot) runs
// for an allowed one, and the page moves things where they belong.
//
//   const drag = createDrag({
//     root: stageEl,
//     pieces: '[data-piece]',      // selector, looked up on every press
//     spots: '[data-spot]',
//     canDrop: (piece, spot) => …, // optional, default true
//     onDrop: (piece, spot) => {},
//     onRefuse: (piece, spot) => {}, // optional: Cello says why
//   });
//   drag.cancel(); // drop whatever is picked up

export function createDrag({ root, pieces, spots, canDrop = () => true, onDrop, onRefuse = null }) {
  let picked = null; // tap-picked piece
  let press = null; // { piece, x, y, id, moved }

  const spotAt = (x, y) => document.elementsFromPoint(x, y)
    .map((el) => el.closest(spots))
    .find((el) => el && root.contains(el)) ?? null;

  function setPicked(piece) {
    picked?.classList.remove('picked');
    picked = piece;
    picked?.classList.add('picked');
    root.classList.toggle('picking', Boolean(picked));
  }

  function drop(piece, spot) {
    if (!spot) return false;
    if (!canDrop(piece, spot)) {
      onRefuse?.(piece, spot);
      piece.classList.add('refused');
      setTimeout(() => piece.classList.remove('refused'), 450);
      return false;
    }
    onDrop(piece, spot);
    return true;
  }

  function release() {
    if (!press) return;
    press.piece.classList.remove('dragging');
    press.piece.style.transform = '';
    press = null;
  }

  root.addEventListener('pointerdown', (e) => {
    const piece = e.target.closest(pieces);
    if (!piece || !root.contains(piece) || piece.disabled || e.button > 0) return;
    press = { piece, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
  });

  root.addEventListener('pointermove', (e) => {
    if (!press || e.pointerId !== press.id) return;
    const dx = e.clientX - press.x;
    const dy = e.clientY - press.y;
    if (!press.moved && Math.hypot(dx, dy) < 8) return;
    if (!press.moved) {
      press.moved = true;
      press.piece.setPointerCapture?.(e.pointerId);
      press.piece.classList.add('dragging');
      setPicked(null);
    }
    press.piece.style.transform = `translate(${dx}px, ${dy}px)`;
    e.preventDefault();
  });

  root.addEventListener('pointerup', (e) => {
    if (!press || e.pointerId !== press.id) return;
    if (press.moved) {
      const { piece } = press;
      // Look under the piece, not at it.
      piece.style.visibility = 'hidden';
      const spot = spotAt(e.clientX, e.clientY);
      piece.style.visibility = '';
      release();
      drop(piece, spot);
      piece.dataset.justDragged = '1'; // the click that follows isn't a tap
      setTimeout(() => delete piece.dataset.justDragged, 0);
    } else {
      release();
    }
  });

  root.addEventListener('pointercancel', release);

  // Taps (and keyboard): pick a piece, then a spot.
  root.addEventListener('click', (e) => {
    const piece = e.target.closest(pieces);
    if (piece && root.contains(piece)) {
      if (piece.dataset.justDragged) return;
      setPicked(picked === piece ? null : piece);
      return;
    }
    const spot = e.target.closest(spots);
    if (spot && root.contains(spot) && picked) {
      const piece0 = picked;
      setPicked(null);
      drop(piece0, spot);
    }
  });

  return { cancel: () => { setPicked(null); release(); }, picked: () => picked };
}
