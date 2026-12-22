import '@fontsource/baloo-2/latin-600.css';

const app = document.querySelector<HTMLDivElement>('#screens');
if (app) {
  app.textContent = "Who's Asking? The desk is being set up.";
  app.style.cssText = "font:600 28px 'Baloo 2',sans-serif;padding:48px;color:#1B1B1E";
}
