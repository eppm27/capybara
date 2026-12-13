// ---------- The love letter ----------
const letterDialog = document.getElementById('letter');
const letterFrame = document.getElementById('letter-frame');
// The card loads quietly once the spring is up, so tapping the letter doesn't stall while it loads.
const loadCard = () => {
  if (letterFrame.getAttribute('src') !== 'card.html') letterFrame.setAttribute('src', 'card.html');
};
// (The spring's code can start after the page has finished loading, so it doesn't wait for that then.)
if (document.readyState === 'complete') setTimeout(loadCard, 1500);
else addEventListener('load', () => setTimeout(loadCard, 1500));
// The card shows its front until it's tapped open. Any origin will do for the message that shuts it:
// it carries nothing private, and a page opened from a file or inside a preview frame has no origin to name.
const tellCard = (message) => {
  if (letterFrame.contentWindow) letterFrame.contentWindow.postMessage(message, '*');
};
// Opening a panel puts focus on the panel itself rather than its first button, which would otherwise
// wear a dark focus ring as if it had been picked. Tab still moves through the buttons from there.
const openPanel = (dialog) => { dialog.showModal(); dialog.focus({ preventScroll: true }); };
const openLetter = () => {
  loadCard();
  if (letterDialog.open) return;
  // It was shut when the letter was put away; asking again makes sure it's on its cover.
  tellCard('shut');
  openPanel(letterDialog);
  // A phone sends the end of the tap that opened the letter to whatever is under the finger by then:
  // the card. For a moment the card takes no taps, so it stays on its cover until tapped on purpose.
  letterFrame.style.pointerEvents = 'none';
  setTimeout(() => { letterFrame.style.pointerEvents = ''; }, 450);
};
document.getElementById('letter-close').addEventListener('click', () => letterDialog.close());
