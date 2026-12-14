// Boxes: every dialog over the spring (dinner, flights, paper boats, the wardrobe, pairing) opens here.
// They share one look, in css/boxes.css (the .box class); on an upright phone each is a sheet at the
// bottom of the screen.

// Opening a box puts focus on the box itself rather than its first button, which would otherwise wear a
// dark focus ring as if it had been picked. Tab still moves through the buttons from there. A shake
// left over from last time (a wrong code, say) is cleared, so the box opens still.
const openPanel = (dialog) => {
  dialog.classList.remove('shake');
  dialog.showModal();
  dialog.focus({ preventScroll: true });
};

// While typing in a box, the keyboard's room is handled in js/spring/screen.js (aboveKeyboard).
