/**
 * Non-blocking status toast helper for player feedback.
 */

export function createToast(toastEl) {
  let timer = null;
  return function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  };
}
