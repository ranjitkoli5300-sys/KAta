export const ENV = {
  API_URL:
    (typeof __KATA_API_URL__ !== 'undefined' ? __KATA_API_URL__ : null) ||
    (typeof process !== 'undefined' && process.env?.VITE_API_URL) ||
    'http://localhost:5000/api',
  GOOGLE_CLIENT_ID:
    (typeof __KATA_GOOGLE_CLIENT_ID__ !== 'undefined' ? __KATA_GOOGLE_CLIENT_ID__ : null) ||
    (typeof process !== 'undefined' && process.env?.VITE_GOOGLE_CLIENT_ID) ||
    '',
  RAZORPAY_KEY_ID:
    (typeof __KATA_RAZORPAY_KEY_ID__ !== 'undefined' ? __KATA_RAZORPAY_KEY_ID__ : null) ||
    (typeof process !== 'undefined' && process.env?.VITE_RAZORPAY_KEY_ID) ||
    '',
};
