/**
 * Razorpay Payment Integration for SolarShare
 *
 * This loads the Razorpay checkout script on demand and opens the payment modal.
 * In production, you would generate the order from your backend.
 * For this demo, we create a mock order on the client side.
 */

// Razorpay API Key - Replace with your actual key in production
// Get your keys from https://dashboard.razorpay.com/app/keys
const RAZORPAY_KEY_ID = import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_XXXXXXXXXXXXXXXX';

interface RazorpayOptions {
  key: string;
  amount: number;       // Amount in paise (₹1 = 100 paise)
  currency: string;
  name: string;
  description: string;
  order_id?: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  handler: (response: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }) => void;
  modal?: {
    ondismiss?: () => void;
  };
}

/**
 * Load Razorpay checkout script dynamically
 */
function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as any).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

/**
 * Open Razorpay payment modal
 *
 * @param options - Payment configuration
 * @returns Promise that resolves with payment response or rejects on error
 */
export async function openRazorpayPayment(options: {
  amount: number;           // Amount in rupees (e.g., 500 for ₹500)
  currency?: string;
  name?: string;
  description?: string;
  prefill?: { name?: string; email?: string; contact?: string };
  notes?: Record<string, string>;
  themeColor?: string;
}): Promise<{
  success: boolean;
  paymentId?: string;
  orderId?: string;
  signature?: string;
  error?: string;
}> {
  try {
    const loaded = await loadRazorpayScript();
    if (!loaded) {
      return { success: false, error: 'Failed to load Razorpay SDK. Please check your internet connection.' };
    }

    // In production, you would call your backend to create an order:
    // POST /api/create-order { amount, currency } -> { order_id }
    // For demo, we use a mock order ID (real integration requires backend)
    
    const amountPaise = Math.round(options.amount * 100); // Convert to paise

    return new Promise((resolve) => {
      const razorpayOptions: RazorpayOptions = {
        key: RAZORPAY_KEY_ID,
        amount: amountPaise,
        currency: options.currency || 'INR',
        name: options.name || 'SolarShare',
        description: options.description || 'Energy Transaction Payment',
        prefill: {
          name: options.prefill?.name || '',
          email: options.prefill?.email || '',
          contact: options.prefill?.contact || '',
        },
        notes: options.notes || {},
        theme: {
          color: options.themeColor || '#2563eb',
        },
        handler: (response) => {
          resolve({
            success: true,
            paymentId: response.razorpay_payment_id,
            orderId: response.razorpay_order_id,
            signature: response.razorpay_signature,
          });
        },
        modal: {
          ondismiss: () => {
            resolve({ success: false, error: 'Payment cancelled by user' });
          },
        },
      };

      const razorpay = new (window as any).Razorpay(razorpayOptions);
      razorpay.open();
    });
  } catch (err: any) {
    return { success: false, error: err.message || 'Payment failed' };
  }
}

/**
 * Format amount in Indian Rupee format
 */
export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
}