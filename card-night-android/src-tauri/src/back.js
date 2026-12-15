// Injected by lib.rs before the page loads. MainActivity calls this for the
// Android back button. Returns true when the page used the press, false when
// the app should go to the background.
Object.defineProperty(window, '__cardNightBack', {
  value() {
    const K = window.K;
    if (!K || !K.show) return false;

    const open = document.querySelectorAll('dialog[open]');
    const dialog = open[open.length - 1];
    if (dialog) {
      // Same as Esc on a keyboard: the page may react to "cancel" first. The
      // Teen Patti lobby uses that to go home when there is no table yet.
      if (dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) dialog.close();
      // These games open their setup dialog from show() when there is no
      // table. If it comes straight back, there was nothing behind it.
      if (dialog.id === 'gd' && ['poker', 'rummy', 'callbreak'].includes(K.view)) {
        K.games[K.view].show();
        if (dialog.open) {
          dialog.close();
          K.show('home');
        }
      }
      return true;
    }

    if (K.view && K.view !== 'home') {
      K.show('home');
      return true;
    }
    return false;
  },
});
