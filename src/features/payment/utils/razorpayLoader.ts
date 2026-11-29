/**
 * Asynchronously and safely loads the official Razorpay Checkout SDK script.
 * Injects script tag only once, avoiding duplicates or race conditions.
 */
const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

let scriptLoadingPromise: Promise<boolean> | null = null;

export function loadRazorpayCheckoutScript(): Promise<boolean> {
  // If running outside the browser (e.g. SSR or unit test without DOM), return false gracefully
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(false);
  }

  // If Razorpay SDK is already loaded on the window object
  if (typeof window.Razorpay === 'function') {
    return Promise.resolve(true);
  }

  // If a script load is already in-flight, reuse the existing promise
  if (scriptLoadingPromise) {
    return scriptLoadingPromise;
  }

  scriptLoadingPromise = new Promise<boolean>((resolve) => {
    // Check if script tag is already in DOM
    const existingScript = document.querySelector(`script[src="${RAZORPAY_SCRIPT_URL}"]`);
    if (existingScript) {
      if (typeof window.Razorpay === 'function') {
        resolve(true);
      } else {
        existingScript.addEventListener('load', () => resolve(true));
        existingScript.addEventListener('error', () => resolve(false));
      }
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.crossOrigin = 'anonymous';

    script.onload = () => {
      resolve(typeof window.Razorpay === 'function');
    };

    script.onerror = () => {
      console.warn('Failed to load Razorpay Checkout SDK script.');
      scriptLoadingPromise = null;
      resolve(false);
    };

    document.head.appendChild(script);
  });

  return scriptLoadingPromise;
}
