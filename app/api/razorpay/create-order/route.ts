import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { getServerSettings } from '@/lib/server-repo';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      amountInr: number;
      receipt?: string;
      keyId?: string;
      keySecret?: string;
    };

    const amountInr = Number(body.amountInr);
    if (!amountInr || amountInr <= 0) {
      return NextResponse.json({ error: 'Invalid order amount' }, { status: 400 });
    }

    const settings = getServerSettings();
    const keyId = body.keyId || process.env.RAZORPAY_KEY_ID || settings.razorpayKeyId;
    const keySecret = body.keySecret || process.env.RAZORPAY_KEY_SECRET || settings.razorpayKeySecret;

    const isDemoPlaceholder =
      !keyId ||
      !keySecret ||
      keyId.includes('demo') ||
      keySecret.includes('demo');

    if (!isDemoPlaceholder) {
      try {
        const instance = new Razorpay({ key_id: keyId, key_secret: keySecret });
        const rzpOrder = await instance.orders.create({
          amount: Math.round(amountInr * 100),
          currency: 'INR',
          receipt: body.receipt || `rcpt_${Date.now()}`,
        });

        return NextResponse.json({
          mode: 'razorpay_live_test',
          razorpayOrderId: rzpOrder.id,
          amountPaise: rzpOrder.amount,
          currency: rzpOrder.currency,
          keyId,
        });
      } catch {
        // Fallback cleanly to interactive test mode if provided keys fail network/auth
      }
    }

    const simulatedOrderId = `order_test_${Math.random().toString(36).slice(2, 12)}`;
    return NextResponse.json({
      mode: 'simulated_test',
      razorpayOrderId: simulatedOrderId,
      amountPaise: Math.round(amountInr * 100),
      currency: 'INR',
      keyId: keyId || 'rzp_test_demo_tapbite',
    });
  } catch {
    return NextResponse.json({ error: 'Unable to create Razorpay order' }, { status: 500 });
  }
}
