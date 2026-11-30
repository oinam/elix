// Panel controls shared by every topic page, 3D or 2D. No Three.js here.

// A slider with a live readout in <output id="<id>-out">. Calls onChange now
// and on every move.
export function bindSlider(id, format, onChange) {
  const input = document.getElementById(id);
  const out = document.getElementById(`${id}-out`);
  const update = () => {
    const value = Number(input.value);
    out.textContent = format(value);
    onChange(value);
  };
  input.addEventListener('input', update);
  update();
}

// A button that flips aria-pressed on each click.
export function bindToggle(id, onChange) {
  const button = document.getElementById(id);
  button.addEventListener('click', () => {
    const on = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(on));
    onChange(on);
  });
}
