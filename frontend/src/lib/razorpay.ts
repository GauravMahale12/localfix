declare global {
    interface Window {
      Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
    }
  }
  
  // Loads Razorpay's checkout script once
  export function loadRazorpay(): Promise<boolean> {
    return new Promise((resolve) => {
      if (window.Razorpay) return resolve(true);
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  }