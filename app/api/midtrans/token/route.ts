
import { NextResponse } from "next/server";
// @ts-expect-error -- midtrans-client does not publish TypeScript declarations.
import midtransClient from "midtrans-client";


const serverKey = process.env.MIDTRANS_SERVER_KEY;

const snap = serverKey
  ? new midtransClient.Snap({
      isProduction: false,
      serverKey: serverKey,
    })
  : null;

export async function POST(request: Request) {
  try {
    // Validasi konfigurasi
    if (!serverKey || !snap) {
      console.error("MIDTRANS_SERVER_KEY belum dikonfigurasi.");

      return NextResponse.json(
        {
          success: false,
          message: "Konfigurasi Midtrans belum tersedia.",
        },
        { status: 500 }
      );
    }

    const {
      name,
      email,
      phone,
      packageTitle,
      amount,
    } = await request.json();

    // Validasi input
    if (
      !name ||
      !email ||
      !phone ||
      !packageTitle ||
      !Number.isSafeInteger(amount) ||
      amount <= 0
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Data transaksi tidak valid.",
        },
        { status: 400 }
      );
    }

    // Generate Order ID
    const orderId = `GYM88-${Date.now()}-${Math.floor(
      Math.random() * 1000
    )}`;

    // Parameter transaksi
    const parameter = {
      transaction_details: {
        order_id: orderId,
        gross_amount: amount,
      },
      item_details: [
        {
          id: orderId,
          price: amount,
          quantity: 1,
          name: `Paket Gym 88: ${packageTitle}`,
        },
      ],
      customer_details: {
        first_name: name,
        email: email,
        phone: phone,
      },
    };

    // Request Snap Token
    const transaction = await snap.createTransaction(parameter);

    return NextResponse.json({
      success: true,
      snapToken: transaction.token,
      redirectUrl: transaction.redirect_url,
      orderId,
    });

  } catch (error: any) {
    console.error("MIDTRANS ERROR:", {
      status: error?.httpStatusCode,
      response: error?.ApiResponse,
      message: error?.message,
    });

    return NextResponse.json(
      {
        success: false,
        message:
          error?.ApiResponse?.error_messages?.join(", ") ||
          "Gagal membuat transaksi Midtrans.",
      },
      {
        status: error?.httpStatusCode || 500,
      }
    );
  }
}
